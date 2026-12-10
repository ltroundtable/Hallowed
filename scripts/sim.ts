// Balance simulator: a simple bot plays the game and prints milestone times.
// Run with `npm run sim` (optionally: npm run sim -- <hours> <seed>).
import { ITEMS } from '../src/data/items';
import { WEAPON_TYPES } from '../src/data/attributes';
import { REGIONS } from '../src/data/regions';
import { RECIPE_LIST } from '../src/data/recipes';
import { UPGRADE_LIST, upgradeCost } from '../src/data/upgrades';
import { buyUpgrade, cancelCraft, equip, queueCraft, setActivity, setChallengeBoss, setExpeditionRegion } from '../src/engine/actions';
import { activeJobIndex, canAfford, jobBlocker, nodeFor } from '../src/engine/camp';
import { isRegionUnlocked, newGame } from '../src/engine/state';
import { tick } from '../src/engine/tick';
import type { GameState, ItemDef, Member } from '../src/engine/types';

const hours = Number(process.argv[2] ?? 6);
const seed = Number(process.argv[3] ?? 42);
const s = newGame(seed);

const fmt = (t: number) => `${Math.floor(t / 60)}m${String(Math.floor(t % 60)).padStart(2, '0')}s`;

function score(it: ItemDef, m?: Member): number {
  const st = it.stats ?? {};
  let s = (st.atk ?? 0) * 2 + (st.def ?? 0) * 2 + (st.hp ?? 0) * 0.2 + (st.spd ?? 0) * 30 + (st.crit ?? 0) * 60;
  if (it.weapon) {
    const type = WEAPON_TYPES[it.weapon.type];
    const wantsStr = !m || m.classId === 'warrior' || m.classId === 'cleric';
    const fits = type.attribute === 'str' ? wantsStr : (it.weapon.type === 'bow') === (m?.classId === 'ranger') && (it.weapon.type === 'staff') === (m?.classId === 'mage');
    if (!fits) return -1;
    s += it.weapon.damage * 2 * type.speed;
  }
  return s;
}

function bestGear(state: GameState) {
  for (const m of state.members) {
    for (const id of Object.keys(state.inventory)) {
      const it = ITEMS[id];
      if (!it.slot || it.slot === 'tool') continue;
      const cur = m.equipment[it.slot];
      if (score(it, m) < 0) continue;
      if (!cur || score(it, m) > score(ITEMS[cur], m)) equip(state, m.id, id);
    }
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
    const avgLvl = lead.reduce((a, m) => a + m.level, 0) / Math.max(1, lead.length);
    if (avgLvl >= region.level + 2) setChallengeBoss(state, true);
  }

  // Crafting: want gear for every member, a tool per worker, and a stock of consumables.
  const crew = state.members.filter((m) => m.activity.type === 'craft');
  const craftLvl = Math.max(1, ...crew.map((m) => m.skills.crafting.level));
  const bestCraft = Math.max(...state.members.filter((m) => m.activity.type !== 'explore').map((m) => m.skills.crafting.level), 1);
  if (state.craftQueue.length && activeJobIndex(state) < 0 && !jobBlocker(state, state.craftQueue[0])?.startsWith('Assign')) cancelCraft(state, 0);
  const desired = RECIPE_LIST.filter((r) => {
    if (!Object.keys(r.inputs).some((id) => state.seen.includes(id)) || r.level > Math.max(craftLvl, bestCraft)) return false;
    const it = ITEMS[r.output];
    if (it.slot && it.slot !== 'tool') {
      // Only worth making if it beats someone's current gear.
      const better = state.members.filter((m) => score(it, m) >= 0 && (!m.equipment[it.slot!] || score(it, m) > score(ITEMS[m.equipment[it.slot!]!], m))).length;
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

  // Assignments: strongest fighters explore, one crafter, the rest gather what recipes need.
  const fighters = [...state.members].sort((a, b) => b.level - a.level);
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

const seenBoss = new Set<string>();
const seenDisc = new Set<string>();
let lastLog = 0;
for (let t = 0; t < hours * 3600; t++) {
  tick(s, 1);
  if (t % 5 === 0) bot(s);
  for (const r of REGIONS) {
    const rs = s.regions[r.id];
    for (const d of rs.discovered) if (!seenDisc.has(d)) { seenDisc.add(d); }
    if (rs.bossDefeated && !seenBoss.has(r.id)) {
      seenBoss.add(r.id);
      const lv = s.members.map((m) => `${m.name}:${m.level}/STR${m.attributes.str.level}`).join(' ');
      console.log(`[${fmt(s.time)}] Boss of ${r.name} defeated. Levels ${lv}. Wipes so far ${s.stats.wipes}`);
    }
  }
  if (s.time - lastLog >= 1800) {
    lastLog = s.time;
    const r = s.expedition.regionId;
    console.log(`[${fmt(s.time)}] region=${r} ${s.regions[r].progress.toFixed(0)}% gold=${s.gold} kills=${s.stats.kills} wipes=${s.stats.wipes} members=${s.members.length} lv=${s.members.map((m) => m.level).join('/')}`);
  }
  if (s.won) break;
}
console.log(`\nFinished at ${fmt(s.time)}. won=${s.won}`);
console.log('Stats', s.stats, 'gold', s.gold, 'upgrades', s.upgrades);
console.log('Gear', s.members.map((m) => `${m.name}(${m.classId} L${m.level} STR${m.attributes.str.level}): ${Object.values(m.equipment).join(',')}`));
console.log('Skills', s.members.map((m) => `${m.name}: ` + Object.entries(m.skills).map(([k, v]) => `${k[0]}${v.level}`).join(' ')));
