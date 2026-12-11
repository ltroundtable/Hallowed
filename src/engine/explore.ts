import { CLASSES } from '../data/classes';
import { ENEMIES } from '../data/enemies';
import { ITEMS } from '../data/items';
import { REGION_MAP } from '../data/regions';
import { startCombat, tickCombat } from './combat';
import { maxHp } from './stats';
import { addItem, addLog, bestPassive, createMember, rand, removeItem } from './state';
import type { GameState, Member, PoiDef, RegionDef } from './types';

/** Chance per second of an encounter while exploring. */
export const ENCOUNTER_RATE = 0.06;
const FIELD_REGEN = 0.004;
const REST_REGEN = 0.015;
const REST_ENTER = 0.5;
const REST_EXIT = 0.95;
const FOOD_THRESHOLD = 0.6;
/** Combat runs in steps no longer than this, so short casts and wind-ups resolve faithfully. */
const COMBAT_STEP = 0.25;

export function explorers(state: GameState): Member[] {
  return state.members.filter((m) => m.activity.type === 'explore' && !m.downed);
}

/** Percent of the region revealed per second. */
export function exploreRate(state: GameState, party: Member[], region: RegionDef): number {
  if (party.length === 0) return 0;
  const sizeBonus = 1 + 0.2 * (party.length - 1);
  const scout = 1 + 0.12 * (state.upgrades.scout ?? 0);
  const trail = 1 + bestPassive(party, 'trailbreaker');
  return (0.06 * sizeBonus * scout * trail) / region.size;
}

/** Ambushes per second while exploring (Night Watch cuts them, up to 40%). */
export function encounterRate(party: Member[]): number {
  return ENCOUNTER_RATE * (1 - Math.min(0.4, bestPassive(party, 'night_watch')));
}

function hpRatio(m: Member) {
  return m.hp / maxHp(m);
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
    const max = maxHp(m);
    m.hp = Math.min(max, m.hp + max * food.consumable!.heal);
  }
}

function discover(state: GameState, region: RegionDef, poi: PoiDef, party: Member[]) {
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
      // Keen Eye finds more in caches.
      const mult = 1 + bestPassive(party, 'keen_eye');
      const gold = Math.round(poi.gold * mult);
      state.gold += gold;
      const parts = Object.entries(poi.items).map(([id, q]) => {
        const n = Math.round(q * mult);
        addItem(state, id, n);
        return `${n} ${ITEMS[id].name}`;
      });
      addLog(state, `Found ${poi.name}: ${[`${gold} gold`, ...parts].join(', ')}.`, 'discover', poi.icon);
      break;
    }
  }
}

export function tickExpedition(state: GameState, dt: number): void {
  const exp = state.expedition;
  if (exp.combat) {
    for (let left = dt; left > 1e-9 && exp.combat; left -= COMBAT_STEP) tickCombat(state, Math.min(COMBAT_STEP, left));
    return;
  }
  const party = explorers(state);
  if (party.length === 0) {
    exp.status = 'idle';
    return;
  }
  const region = REGION_MAP[exp.regionId];
  const rs = state.regions[region.id];

  const restRegen = REST_REGEN * (1 + bestPassive(party, 'field_medic'));
  for (const m of party) {
    const max = maxHp(m);
    m.hp = Math.min(max, m.hp + max * (exp.status === 'resting' ? restRegen : FIELD_REGEN) * dt);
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

  // A boss challenge waits until nobody assigned to the expedition is still knocked out.
  const waiting = state.members.some((m) => m.activity.type === 'explore' && m.downed);
  if (exp.challengeBoss && rs.progress >= 100 && !rs.bossDefeated && !waiting) {
    startCombat(state, party, true);
    return;
  }

  if (rs.progress < 100) {
    rs.progress = Math.min(100, rs.progress + exploreRate(state, party, region) * dt);
    for (const poi of region.pois) {
      if (poi.at <= rs.progress && !rs.discovered.includes(poi.id)) discover(state, region, poi, party);
    }
    if (rs.progress >= 100) {
      addLog(state, `${region.name} fully explored! ${ENEMIES[region.boss].name} awaits — challenge it when ready.`, 'discover', 'treasure-map');
    }
  }

  if (rand(state) < encounterRate(party) * dt) startCombat(state, party, false);
}
