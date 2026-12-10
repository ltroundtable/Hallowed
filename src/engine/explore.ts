import { CLASSES } from '../data/classes';
import { ENEMIES } from '../data/enemies';
import { ITEMS } from '../data/items';
import { REGION_MAP } from '../data/regions';
import { startCombat, tickCombat } from './combat';
import { addItem, addLog, createMember, memberStats, rand, removeItem } from './state';
import type { GameState, Member, PoiDef, RegionDef } from './types';

/** Chance per second of an encounter while exploring. */
export const ENCOUNTER_RATE = 0.06;
const FIELD_REGEN = 0.004;
const REST_REGEN = 0.015;
const REST_ENTER = 0.5;
const REST_EXIT = 0.95;
const FOOD_THRESHOLD = 0.6;

export function explorers(state: GameState): Member[] {
  return state.members.filter((m) => m.activity.type === 'explore' && !m.downed);
}

/** Percent of the region revealed per second. */
export function exploreRate(state: GameState, partySize: number, region: RegionDef): number {
  if (partySize === 0) return 0;
  const sizeBonus = 1 + 0.2 * (partySize - 1);
  const scout = 1 + 0.12 * (state.upgrades.scout ?? 0);
  return (0.06 * sizeBonus * scout) / region.size;
}

function hpRatio(m: Member) {
  return m.hp / memberStats(m).maxHp;
}

function eat(state: GameState, party: Member[]) {
  const foods = Object.keys(state.inventory)
    .map((id) => ITEMS[id])
    .filter((it) => it?.consumable?.type === 'food')
    .sort((a, b) => a.consumable!.heal - b.consumable!.heal);
  if (foods.length === 0) return;
  for (const m of party) {
    const r = hpRatio(m);
    if (r >= FOOD_THRESHOLD) continue;
    const missing = 1 - r;
    const food = foods.find((f) => f.consumable!.heal >= missing && (state.inventory[f.id] ?? 0) > 0)
      ?? [...foods].reverse().find((f) => (state.inventory[f.id] ?? 0) > 0);
    if (!food || !removeItem(state, food.id, 1)) return;
    const max = memberStats(m).maxHp;
    m.hp = Math.min(max, m.hp + max * food.consumable!.heal);
  }
}

function discover(state: GameState, region: RegionDef, poi: PoiDef) {
  state.regions[region.id].discovered.push(poi.id);
  switch (poi.type) {
    case 'node':
      addLog(state, `Discovered ${poi.name}: ${ITEMS[poi.node.item].name} can now be gathered (${poi.node.skill} ${poi.node.level}).`, 'discover', poi.icon);
      break;
    case 'recruit': {
      const m = createMember(state, poi.recruit.name, poi.recruit.classId, region.level);
      state.members.push(m);
      addLog(state, `At ${poi.name}, ${m.name} the ${CLASSES[m.classId].name} joins your party!`, 'discover', poi.icon);
      break;
    }
    case 'cache': {
      state.gold += poi.gold;
      const parts = Object.entries(poi.items).map(([id, q]) => {
        addItem(state, id, q);
        return `${q} ${ITEMS[id].name}`;
      });
      addLog(state, `Found ${poi.name}: ${[`${poi.gold} gold`, ...parts].join(', ')}.`, 'discover', poi.icon);
      break;
    }
  }
}

export function tickExpedition(state: GameState, dt: number): void {
  const exp = state.expedition;
  if (exp.combat) {
    tickCombat(state, dt);
    return;
  }
  const party = explorers(state);
  if (party.length === 0) {
    exp.status = 'idle';
    return;
  }
  const region = REGION_MAP[exp.regionId];
  const rs = state.regions[region.id];

  for (const m of party) {
    const max = memberStats(m).maxHp;
    m.hp = Math.min(max, m.hp + max * (exp.status === 'resting' ? REST_REGEN : FIELD_REGEN) * dt);
  }
  eat(state, party);

  const avg = party.reduce((a, m) => a + hpRatio(m), 0) / party.length;
  if (exp.status === 'resting') {
    if (party.every((m) => hpRatio(m) >= REST_EXIT)) exp.status = 'exploring';
    else return;
  } else if (avg < REST_ENTER) {
    exp.status = 'resting';
    return;
  }
  exp.status = 'exploring';

  if (exp.challengeBoss && rs.progress >= 100 && !rs.bossDefeated) {
    startCombat(state, party, true);
    return;
  }

  if (rs.progress < 100) {
    rs.progress = Math.min(100, rs.progress + exploreRate(state, party.length, region) * dt);
    for (const poi of region.pois) {
      if (poi.at <= rs.progress && !rs.discovered.includes(poi.id)) discover(state, region, poi);
    }
    if (rs.progress >= 100) {
      addLog(state, `${region.name} fully explored! ${ENEMIES[region.boss].name} awaits — challenge it when ready.`, 'discover', 'treasure-map');
    }
  }

  if (rand(state) < ENCOUNTER_RATE * dt) startCombat(state, party, false);
}
