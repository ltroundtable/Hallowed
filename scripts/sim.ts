// Balance simulator: a simple bot plays the game and prints milestone times.
// Run with `npm run sim` (optionally: npm run sim -- <hours> <seed>).
import { ABILITIES } from '../src/data/abilities';
import { CLASSES } from '../src/data/classes';
import { ITEMS } from '../src/data/items';
import { REGIONS } from '../src/data/regions';
import { RECIPE_LIST } from '../src/data/recipes';
import { UPGRADE_LIST, upgradeCost } from '../src/data/upgrades';
import {
  buyUpgrade, cancelCraft, defaultSlot, equip, pickPassiveUpgrade, pickSpec, pickUpgrade, queueCraft, setActivity, setChallengeBoss,
  setExpeditionRegion,
} from '../src/engine/actions';
import { activeJobIndex, canAfford, jobBlocker, nodeFor } from '../src/engine/camp';
import { isRegionUnlocked, newGame } from '../src/engine/state';
import { combatLevel, equipBlocker, heroProfile, specActive, specChoiceDue } from '../src/engine/stats';
import { tick } from '../src/engine/tick';
import type { EquipSlot, GameState, ItemDef, Member } from '../src/engine/types';

const hours = Number(process.argv[2] ?? 6);
const seed = Number(process.argv[3] ?? 42);
const s = newGame(seed);

const fmt = (t: number) => `${Math.floor(t / 60)}m${String(Math.floor(t % 60)).padStart(2, '0')}s`;

/** Rough fighting value of a hero's current kit. */
function fitness(m: Member): number {
  const p = heroProfile(m);
  const hit = ((p.main?.dmg ?? 2) + p.scale) / (p.main?.interval ?? 1.7);
  return hit + p.spellPower * 0.4 + p.healPower * 0.3 + p.maxHp * 0.03 + p.armour * 0.15 + p.mr * 0.1 + (p.shield ? 3 : 0);
}

/** Bases the hero already fights with (the bot keeps each hero's style). */
function keepsStyle(m: Member, it: ItemDef, slot: EquipSlot): boolean {
  const cur = m.equipment[slot];
  if (!cur) return false;
  const c = ITEMS[cur];
  if (it.weapon && c.weapon) return it.weapon.base === c.weapon.base;
  if (it.armour && c.armour) return it.armour.base === c.armour.base;
  return false;
}

/** Fitness gain if the hero wore this item, or −1 if it doesn't fit. */
function gain(m: Member, id: string): number {
  const it = ITEMS[id];
  const slot = it.slot === 'armor' ? 'armor' : defaultSlot(m, id);
  if (!slot || slot === 'tool' || !keepsStyle(m, it, slot) || equipBlocker(m, it, slot)) return -1;
  const before = fitness(m);
  const prev = m.equipment[slot];
  m.equipment[slot] = id;
  const after = fitness(m);
  m.equipment[slot] = prev;
  return after - before;
}

function bestGear(state: GameState) {
  for (const m of state.members) {
    if (state.expedition.combat && m.activity.type === 'explore') continue;
    for (const id of Object.keys(state.inventory)) {
      const it = ITEMS[id];
      if (!it.slot || it.slot === 'tool') continue;
      if (gain(m, id) > 0.01) equip(state, m.id, id, it.slot === 'armor' ? 'armor' : undefined);
    }
  }
}

/** Ladder picks: first upgrade option, first specialisation that suits the hero's kit, then upgrade it. */
function ladder(state: GameState) {
  for (const m of state.members) {
    const cls = CLASSES[m.classId];
    cls.actives.forEach((a, i) => {
      if (!m.picks.upgrades[i]) pickUpgrade(state, m.id, i, ABILITIES[a].upgrades[0].id);
    });
    if (m.level >= 95 && !m.picks.passiveUpgrade) pickPassiveUpgrade(state, m.id, cls.passives[0].id);
    const due = specChoiceDue(m);
    if (!due) continue;
    if (due !== 'first' && !m.picks.specUpgraded) {
      pickSpec(state, m.id, 'upgrade');
      continue;
    }
    const p = heroProfile(m);
    const fits = cls.specs.filter((id) => !m.picks.specs.includes(id) && specActive(id, p.main, p.offItem, p.armourWeight));
    if (fits[0]) pickSpec(state, m.id, fits[0]);
  }
}

function owned(state: GameState, id: string) {
  return (state.inventory[id] ?? 0) + state.members.filter((m) => Object.values(m.equipment).includes(id)).length;
}

function bot(state: GameState) {
  const region = REGIONS.find((r) => r.id === state.expedition.regionId)!;
  const rs = state.regions[region.id];
  // Advance regions.
  if (rs.bossDefeated) {
    const next = REGIONS[REGIONS.indexOf(region) + 1];
    if (next && isRegionUnlocked(state, next.id) && !state.expedition.combat) setExpeditionRegion(state, next.id);
  }
  if (rs.progress >= 100 && !rs.bossDefeated && state.expedition.status !== 'combat') {
    const lead = state.members.filter((m) => m.activity.type === 'explore');
    const avgLvl = lead.reduce((a, m) => a + combatLevel(m), 0) / Math.max(1, lead.length);
    if (avgLvl >= region.level + 2) setChallengeBoss(state, true);
  }

  // Crafting: want gear for every member, a tool per worker, and a stock of consumables.
  const crew = state.members.filter((m) => m.activity.type === 'craft');
  const craftLvl = Math.max(1, ...crew.map((m) => m.skills.crafting.level));
  const bestCraft = Math.max(...state.members.filter((m) => m.activity.type !== 'explore').map((m) => m.skills.crafting.level), 1);
  if (state.craftQueue.length && activeJobIndex(state) < 0 && !jobBlocker(state, state.craftQueue[0])?.startsWith('Assign')) cancelCraft(state, 0);
  const usedBases = new Set(
    state.members.flatMap((m) => Object.values(m.equipment).map((id) => (id ? ITEMS[id].weapon?.base ?? ITEMS[id].armour?.base : undefined))),
  );
  const desired = RECIPE_LIST.filter((r) => {
    if (!Object.keys(r.inputs).some((id) => state.seen.includes(id)) || r.level > Math.max(craftLvl, bestCraft)) return false;
    const it = ITEMS[r.output];
    if (it.slot && it.slot !== 'tool') {
      if (!usedBases.has(it.weapon?.base ?? it.armour?.base ?? '')) return false;
      // Only worth making if it beats someone's current gear.
      const better = state.members.filter((m) => gain(m, r.output) > 0.01).length;
      return better > (state.inventory[r.output] ?? 0);
    }
    const want = it.kind === 'consumable' ? 8 : 1;
    return owned(state, r.output) < want;
  }).reverse(); // later tiers first
  if (state.craftQueue.length < 2) {
    const r = desired.find((x) => canAfford(state, x.inputs) && !state.craftQueue.some((j) => j.recipeId === x.id));
    if (r) queueCraft(state, r.id, 1);
  }
  const deficit: Record<string, number> = {};
  for (const r of desired.slice(0, 4)) {
    for (const [id, q] of Object.entries(r.inputs)) {
      const miss = q - (state.inventory[id] ?? 0);
      if (miss > 0) deficit[id] = (deficit[id] ?? 0) + miss;
    }
  }
  bestGear(state);
  ladder(state);

  // Assignments: strongest fighters explore, one crafter, the rest gather what recipes need.
  const fighters = [...state.members].sort((a, b) => combatLevel(b) - combatLevel(a));
  const n = state.members.length;
  const nExplore = n <= 3 ? 3 : n <= 5 ? 3 : 4;
  const exploreSet = new Set(fighters.slice(0, nExplore).map((m) => m.id));
  const workers: Member[] = state.members.filter((m) => !exploreSet.has(m.id));
  for (const m of state.members) if (exploreSet.has(m.id) && m.activity.type !== 'explore') setActivity(state, m.id, { type: 'explore' });
  const taken = new Set<string>();
  workers.forEach((m, i) => {
    if (i === 0 && state.craftQueue.length > 0) {
      if (m.activity.type !== 'craft') setActivity(state, m.id, { type: 'craft' });
      return;
    }
    const all = Object.values(state.regions).flatMap((r) => r.discovered).filter((id) => nodeFor(id));
    const nodes = all.filter((id) => m.skills[nodeFor(id)!.skill].level >= nodeFor(id)!.level);
    // Skills needed for deficit items we can't gather yet: train them on lower nodes.
    const trainSkills = new Map<string, number>();
    for (const id of all) {
      const n = nodeFor(id)!;
      if (m.skills[n.skill].level < n.level && deficit[n.item]) trainSkills.set(n.skill, (trainSkills.get(n.skill) ?? 0) + deficit[n.item] * 0.5);
    }
    const ranked = nodes
      .map((id) => ({ id, d: (deficit[nodeFor(id)!.item] ?? 0) + (trainSkills.get(nodeFor(id)!.skill) ?? 0) }))
      .sort((a, b) => b.d - a.d || nodes.indexOf(b.id) - nodes.indexOf(a.id));
    const pickNode = (ranked.find((x) => !taken.has(x.id)) ?? ranked[0])?.id;
    if (!pickNode) return;
    taken.add(pickNode);
    if (m.activity.type !== 'gather' || m.activity.nodeId !== pickNode) setActivity(state, m.id, { type: 'gather', nodeId: pickNode });
    const skill = nodeFor(pickNode)!.skill;
    const tool = Object.keys(state.inventory).filter((id) => ITEMS[id].tool?.skill === skill).sort((a, b) => ITEMS[b].tool!.mult - ITEMS[a].tool!.mult)[0];
    if (tool && (!m.equipment.tool || ITEMS[m.equipment.tool].tool!.mult < ITEMS[tool].tool!.mult || ITEMS[m.equipment.tool].tool!.skill !== skill)) equip(state, m.id, tool);
  });
  const crafter = workers[0];
  if (crafter) {
    const kit = Object.keys(state.inventory).filter((id) => ITEMS[id].tool?.skill === 'crafting')[0];
    if (kit) equip(state, crafter.id, kit);
  }

  // Upgrades.
  const cheapest = UPGRADE_LIST.filter((u) => (state.upgrades[u.id] ?? 0) < u.max).sort(
    (a, b) => upgradeCost(a, state.upgrades[a.id]) - upgradeCost(b, state.upgrades[b.id]),
  )[0];
  if (cheapest && state.gold >= upgradeCost(cheapest, state.upgrades[cheapest.id]) * 2) buyUpgrade(state, cheapest.id);
}

function describe(m: Member) {
  const a = m.attributes;
  return `${m.name}[${m.classId.slice(0, 3)} C${m.level} L${combatLevel(m)} ${a.str.level}/${a.dex.level}/${a.end.level}/${a.int.level}/${a.awa.level}/${a.cha.level}]`;
}

const seenBoss = new Set<string>();
const seenDisc = new Set<string>();
let lastLog = 0;
const fights = { n: 0, secs: 0, endHp: 0, lowest: 1, enemies: 0 };
let inFight = false;
let lastCombat: NonNullable<GameState['expedition']['combat']> | null = null;
const dmgBy: Record<string, number> = {};
const partyHp = () => {
  const xs = s.members.filter((m) => m.activity.type === 'explore');
  return xs.reduce((a, m) => a + (m.downed ? 0 : m.hp / heroProfile(m).maxHp), 0) / Math.max(1, xs.length);
};
for (let t = 0; t < hours * 3600; t++) {
  tick(s, 1);
  const c = s.expedition.combat;
  if (c) {
    if (!inFight) {
      fights.n++;
      fights.enemies += c.fighters.filter((f) => f.side === 'enemy').length;
    }
    inFight = true;
    lastCombat = c;
    fights.secs++;
    fights.lowest = Math.min(fights.lowest, ...c.fighters.filter((f) => f.side === 'hero' && !f.dead).map((f) => f.hp / f.maxHp));
  } else if (inFight) {
    inFight = false;
    fights.endHp += partyHp();
    for (const f of lastCombat!.fighters) if (f.side === 'hero') dmgBy[f.name] = (dmgBy[f.name] ?? 0) + f.dmgDone;
    if (lastCombat!.boss) {
      const heroes = lastCombat!.fighters.filter((f) => f.side === 'hero');
      const boss = lastCombat!.fighters.find((f) => f.side === 'enemy')!;
      console.log(`  boss fight: ${boss.name} L${boss.level} ${boss.maxHp}hp, ${lastCombat!.time.toFixed(0)}s, boss left ${(100 * Math.max(0, boss.hp) / boss.maxHp).toFixed(0)}%, heroes ${heroes.map((h) => (h.dead ? 'X' : (100 * h.hp / h.maxHp).toFixed(0) + '%')).join(' ')}`);
    }
  }
  if (t % 5 === 0) bot(s);
  for (const r of REGIONS) {
    const rs = s.regions[r.id];
    for (const d of rs.discovered) if (!seenDisc.has(d)) { seenDisc.add(d); }
    if (rs.bossDefeated && !seenBoss.has(r.id)) {
      seenBoss.add(r.id);
      const lv = s.members.map(describe).join(' ');
      console.log(`[${fmt(s.time)}] Boss of ${r.name} defeated. Levels ${lv}. Wipes so far ${s.stats.wipes}`);
    }
  }
  if (s.time - lastLog >= 1800) {
    lastLog = s.time;
    const r = s.expedition.regionId;
    console.log(`  fights=${fights.n} avg ${(fights.secs / Math.max(1, fights.n)).toFixed(1)}s, ${(fights.enemies / Math.max(1, fights.n)).toFixed(1)} enemies, party HP after ${(100 * fights.endHp / Math.max(1, fights.n)).toFixed(0)}%, lowest hero ${(100 * fights.lowest).toFixed(0)}%`);
    const tot = Object.values(dmgBy).reduce((a, b) => a + b, 0);
    console.log('  damage share ' + Object.entries(dmgBy).map(([k, v]) => `${k} ${(100 * v / tot).toFixed(0)}%`).join(', '));
    for (const k of Object.keys(dmgBy)) delete dmgBy[k];
    Object.assign(fights, { n: 0, secs: 0, endHp: 0, lowest: 1, enemies: 0 });
    console.log(`[${fmt(s.time)}] region=${r} ${s.regions[r].progress.toFixed(0)}% gold=${s.gold} kills=${s.stats.kills} wipes=${s.stats.wipes} members=${s.members.length} lv=${s.members.map((m) => `${m.level}/${combatLevel(m)}`).join(' ')}`);
  }
  if (s.won) break;
}
console.log(`\nFinished at ${fmt(s.time)}. won=${s.won}`);
console.log('Stats', s.stats, 'gold', s.gold, 'upgrades', s.upgrades);
console.log('Heroes\n' + s.members.map((m) => `  ${describe(m)} specs=${m.picks.specs.join(',')} gear=${Object.values(m.equipment).join(',')}`).join('\n'));
console.log('Known', s.known.join(','));
console.log('Skills', s.members.map((m) => `${m.name}: ` + Object.entries(m.skills).map(([k, v]) => `${k[0]}${v.level}`).join(' ')));
