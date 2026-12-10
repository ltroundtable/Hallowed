// Player actions. Each returns an error string on failure, or null on success.
import { ITEMS } from '../data/items';
import { POI_MAP, REGION_MAP } from '../data/regions';
import { RECIPES } from '../data/recipes';
import { UPGRADES, upgradeCost } from '../data/upgrades';
import { nodeFor } from './camp';
import { addItem, isRegionUnlocked, memberById, memberStats, removeItem } from './state';
import type { Activity, EquipSlot, GameState } from './types';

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

export function equip(state: GameState, memberId: number, itemId: string): string | null {
  const m = memberById(state, memberId);
  const item = ITEMS[itemId];
  if (!m || !item?.slot) return 'Cannot equip that.';
  if (!removeItem(state, itemId, 1)) return 'Not in inventory.';
  const prev = m.equipment[item.slot];
  if (prev) addItem(state, prev, 1);
  const before = memberStats(m).maxHp;
  m.equipment[item.slot] = itemId;
  m.hp = Math.max(1, m.hp + memberStats(m).maxHp - before);
  return null;
}

export function unequip(state: GameState, memberId: number, slot: EquipSlot): string | null {
  const m = memberById(state, memberId);
  const prev = m?.equipment[slot];
  if (!m || !prev) return 'Nothing equipped.';
  delete m.equipment[slot];
  addItem(state, prev, 1);
  m.hp = Math.min(m.hp, memberStats(m).maxHp);
  return null;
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
