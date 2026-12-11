// Player actions. Each returns an error string on failure, or null on success.
import { ABILITIES, SONGS } from '../data/abilities';
import { CLASSES, PASSIVE_LEVELS, UPGRADE_LEVELS, tacticSlots } from '../data/classes';
import { canInfuse, ITEMS } from '../data/items';
import { POI_MAP, REGION_MAP } from '../data/regions';
import { RECIPES } from '../data/recipes';
import { SPECS } from '../data/specs';
import { CONDITIONS } from '../data/tactics';
import { UPGRADES, upgradeCost } from '../data/upgrades';
import { WEAPON_BASES } from '../data/weapons';
import { nodeFor } from './camp';
import { activeTactics, addItem, isRegionUnlocked, memberById, removeItem } from './state';
import { equipBlocker, maxHp, setCount, setSlots, specChoiceDue } from './stats';
import type { Activity, ConditionId, EquipSlot, FocusRule, GameState, Member, PartyOrders, Tactic } from './types';

export function setActivity(state: GameState, memberId: number, activity: Activity): string | null {
  const m = memberById(state, memberId);
  if (!m) return 'No such member.';
  if (activity.type === 'gather') {
    const entry = POI_MAP[activity.nodeId];
    const node = nodeFor(activity.nodeId);
    if (!entry || !node) return 'Unknown gathering spot.';
    if (!state.regions[entry.region.id].discovered.includes(activity.nodeId)) return 'Not discovered yet.';
    if (m.skills[node.skill].level < node.level) return `${m.name} needs ${node.skill} ${node.level}.`;
    if (m.activity.type !== 'gather' || m.activity.nodeId !== activity.nodeId) m.gatherTimer = 0;
  }
  m.activity = activity;
  return null;
}

export function setExpeditionRegion(state: GameState, regionId: string): string | null {
  if (!REGION_MAP[regionId]) return 'Unknown region.';
  if (!isRegionUnlocked(state, regionId)) return 'That region is still locked.';
  if (state.expedition.combat) return 'Finish the current fight first.';
  state.expedition.regionId = regionId;
  state.expedition.challengeBoss = false;
  return null;
}

export function setChallengeBoss(state: GameState, on: boolean): string | null {
  const rs = state.regions[state.expedition.regionId];
  if (on && rs.progress < 100) return 'Explore the region fully first.';
  if (on && rs.bossDefeated) return 'Already defeated.';
  state.expedition.challengeBoss = on;
  return null;
}

export function queueCraft(state: GameState, recipeId: string, qty: number): string | null {
  if (!RECIPES[recipeId]) return 'Unknown recipe.';
  if (qty < 1) return 'Bad quantity.';
  const last = state.craftQueue[state.craftQueue.length - 1];
  if (last && last.recipeId === recipeId) last.remaining += qty;
  else state.craftQueue.push({ recipeId, remaining: qty, progress: 0, paid: false });
  return null;
}

export function cancelCraft(state: GameState, index: number): string | null {
  const job = state.craftQueue[index];
  if (!job) return 'No such job.';
  if (job.paid) {
    for (const [id, q] of Object.entries(RECIPES[job.recipeId].inputs)) addItem(state, id, q);
  }
  state.craftQueue.splice(index, 1);
  return null;
}

/** Keep HP in step with a max HP change (equipment, grip). */
function withHp(m: Member, change: () => void) {
  const before = maxHp(m);
  change();
  const after = maxHp(m);
  m.hp = Math.max(1, Math.min(after, m.hp + Math.max(0, after - before)));
}

function inFight(state: GameState, m: Member): boolean {
  return !!state.expedition.combat?.participants.includes(m.id) && m.activity.type === 'explore' && !m.downed;
}

/** The slot an item goes to by default: armour, tool, or the main (or off) hand of the active set. */
export function defaultSlot(m: Member, itemId: string): EquipSlot | null {
  const item = ITEMS[itemId];
  if (!item?.slot) return null;
  if (item.slot !== 'weapon') return item.slot;
  const [ms, os] = setSlots(m.activeSet < setCount(m) ? m.activeSet : 0);
  return WEAPON_BASES[item.weapon!.base].hands === 'off' ? os : ms;
}

export function equip(state: GameState, memberId: number, itemId: string, slot?: EquipSlot): string | null {
  const m = memberById(state, memberId);
  const item = ITEMS[itemId];
  if (!m || !item?.slot) return 'Cannot equip that.';
  if (inFight(state, m)) return 'Not in the middle of a fight.';
  const to = slot ?? defaultSlot(m, itemId);
  if (!to) return 'Cannot equip that.';
  const blocker = equipBlocker(m, item, to);
  if (blocker) return blocker;
  if (!removeItem(state, itemId, 1)) return 'Not in inventory.';
  withHp(m, () => {
    const prev = m.equipment[to];
    if (prev) addItem(state, prev, 1);
    m.equipment[to] = itemId;
    // A two-handed main hand empties the off hand of that set.
    if (item.weapon && !to.startsWith('off')) {
      const set = to === 'main' ? 0 : to === 'main2' ? 1 : 2;
      const base = WEAPON_BASES[item.weapon.base];
      if (base.hands !== 'versatile') m.twoHand[set] = false;
      const two = base.hands === 'two' || base.hands === 'pair' || (base.hands === 'versatile' && m.twoHand[set]);
      const off = setSlots(set)[1];
      if (two && m.equipment[off]) {
        addItem(state, m.equipment[off]!, 1);
        delete m.equipment[off];
      }
    }
  });
  return null;
}

export function unequip(state: GameState, memberId: number, slot: EquipSlot): string | null {
  const m = memberById(state, memberId);
  const prev = m?.equipment[slot];
  if (!m || !prev) return 'Nothing equipped.';
  if (inFight(state, m)) return 'Not in the middle of a fight.';
  withHp(m, () => {
    delete m.equipment[slot];
    addItem(state, prev, 1);
  });
  return null;
}

/** Hold a versatile main-hand weapon in one or two hands (two hands empties the off hand). */
export function setGrip(state: GameState, memberId: number, set: number, twoHand: boolean): string | null {
  const m = memberById(state, memberId);
  if (!m) return 'No such member.';
  const id = m.equipment[setSlots(set)[0]];
  if (!id || WEAPON_BASES[ITEMS[id].weapon!.base].hands !== 'versatile') return 'That weapon has only one grip.';
  if (inFight(state, m)) return 'Not in the middle of a fight.';
  withHp(m, () => {
    m.twoHand[set] = twoHand;
    const off = setSlots(set)[1];
    if (twoHand && m.equipment[off]) {
      addItem(state, m.equipment[off]!, 1);
      delete m.equipment[off];
    }
  });
  return null;
}

// ---------- Class ladder ----------

export function pickUpgrade(state: GameState, memberId: number, activeIndex: number, upgradeId: string): string | null {
  const m = memberById(state, memberId);
  if (!m) return 'No such member.';
  const abilityId = CLASSES[m.classId].actives[activeIndex];
  if (!abilityId || m.level < UPGRADE_LEVELS[activeIndex]) return 'Not unlocked yet.';
  if (m.picks.upgrades[activeIndex]) return 'Already chosen.';
  if (!ABILITIES[abilityId].upgrades.some((u) => u.id === upgradeId)) return 'Unknown upgrade.';
  m.picks.upgrades[activeIndex] = upgradeId;
  return null;
}

/** Pick a new specialisation, or (at 45 or 65) upgrade the first one. */
export function pickSpec(state: GameState, memberId: number, specId: string | 'upgrade'): string | null {
  const m = memberById(state, memberId);
  if (!m) return 'No such member.';
  const due = specChoiceDue(m);
  if (!due) return 'No specialisation choice is due.';
  if (specId === 'upgrade') {
    if (due === 'first' || m.picks.specUpgraded) return 'Nothing to upgrade.';
    m.picks.specUpgraded = true;
    return null;
  }
  const spec = SPECS[specId];
  if (!spec || !CLASSES[m.classId].specs.includes(specId)) return 'Not available to this class.';
  if (m.picks.specs.includes(specId)) return 'Already learned.';
  if (m.picks.specs.length >= 2) return 'Two specialisations already.';
  m.picks.specs.push(specId);
  return null;
}

export function pickPassiveUpgrade(state: GameState, memberId: number, passiveId: string): string | null {
  const m = memberById(state, memberId);
  if (!m) return 'No such member.';
  if (m.level < 95) return 'Unlocks at level 95.';
  if (m.picks.passiveUpgrade) return 'Already chosen.';
  const i = CLASSES[m.classId].passives.findIndex((p) => p.id === passiveId);
  if (i < 0 || m.level < PASSIVE_LEVELS[i]) return 'Unknown passive.';
  m.picks.passiveUpgrade = passiveId;
  return null;
}

// ---------- Tactics and orders ----------

/** Replace a hero's tactics (the list is cut to their slot count). Switches off auto-tactics. */
export function setTactics(state: GameState, memberId: number, tactics: Tactic[]): string | null {
  const m = memberById(state, memberId);
  if (!m) return 'No such member.';
  for (const t of tactics) if (!CONDITIONS[t.cond as ConditionId]) return 'Unknown condition.';
  m.tactics = tactics.slice(0, tacticSlots(m.level)).map((t) => ({ ...t }));
  m.tacticsAuto = false;
  return null;
}

/** Go back to the class's default tactics (they keep up as new abilities arrive). */
export function resetTactics(state: GameState, memberId: number): string | null {
  const m = memberById(state, memberId);
  if (!m) return 'No such member.';
  m.tacticsAuto = true;
  m.tactics = activeTactics(m).map((t) => ({ ...t }));
  return null;
}

export function setQuarryRule(state: GameState, memberId: number, rule: FocusRule): string | null {
  const m = memberById(state, memberId);
  if (!m) return 'No such member.';
  m.quarryRule = rule;
  return null;
}

export function setSongs(state: GameState, memberId: number, song: string, song2: string): string | null {
  const m = memberById(state, memberId);
  if (!m || m.classId !== 'songweaver') return 'Only a Songweaver sings.';
  if (!SONGS[song] || !SONGS[song2]) return 'Unknown song.';
  m.song = song;
  m.song2 = song2;
  return null;
}

export function setOrders(state: GameState, orders: Partial<PartyOrders>): string | null {
  state.orders = { ...state.orders, ...orders };
  return null;
}

/** Queue an elemental infusion of a casting weapon. */
export function queueInfusion(state: GameState, itemId: string, element: string): string | null {
  const item = ITEMS[itemId];
  if (!item || !canInfuse(item)) return 'That can’t be infused.';
  return queueCraft(state, `infuse:${itemId}@${element}`, 1);
}

export function sell(state: GameState, itemId: string, qty: number): string | null {
  const item = ITEMS[itemId];
  if (!item) return 'Unknown item.';
  const n = Math.min(qty, state.inventory[itemId] ?? 0);
  if (n <= 0 || !removeItem(state, itemId, n)) return 'Nothing to sell.';
  state.gold += item.value * n;
  return null;
}

export function buyUpgrade(state: GameState, upgradeId: string): string | null {
  const def = UPGRADES[upgradeId];
  if (!def) return 'Unknown upgrade.';
  const lvl = state.upgrades[upgradeId] ?? 0;
  if (lvl >= def.max) return 'Maxed out.';
  const cost = upgradeCost(def, lvl);
  if (state.gold < cost) return 'Not enough gold.';
  state.gold -= cost;
  state.upgrades[upgradeId] = lvl + 1;
  return null;
}
