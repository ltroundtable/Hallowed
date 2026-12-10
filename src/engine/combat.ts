import { ENEMIES } from '../data/enemies';
import { ITEMS } from '../data/items';
import { REGIONS, REGION_MAP } from '../data/regions';
import {
  addItem,
  addLog,
  attackProfile,
  gainAttrXp,
  gainXp,
  memberById,
  memberStats,
  pick,
  rand,
  randInt,
  removeItem,
} from './state';
import type { Combat, EnemyUnit, GameState, Member } from './types';

const FEED_LINES = 7;
const SALVE_THRESHOLD = 0.4;
const CLERIC_HEAL_THRESHOLD = 0.65;

export function enemyScale(level: number): number {
  return 1 + 0.26 * (level - 1);
}

export function makeEnemy(state: GameState, defId: string, level: number): EnemyUnit {
  const d = ENEMIES[defId];
  const f = enemyScale(level);
  const hp = Math.round(d.hp * f);
  return {
    uid: state.nextId++,
    defId,
    name: d.name,
    icon: d.icon,
    level,
    hp,
    maxHp: hp,
    atk: d.atk * f,
    def: d.def * f,
    spd: d.spd,
    aoe: !!d.aoe,
    timer: rand(state) * 0.5,
  };
}

/** Members currently fighting: started the fight, still assigned to explore, still standing. */
export function combatParty(state: GameState, c: Combat): Member[] {
  return c.participants
    .map((id) => memberById(state, id))
    .filter((m): m is Member => !!m && m.activity.type === 'explore' && !m.downed);
}

export function startCombat(state: GameState, party: Member[], boss: boolean): void {
  const exp = state.expedition;
  const region = REGION_MAP[exp.regionId];
  const progress = state.regions[region.id].progress;
  const enemies: EnemyUnit[] = [];
  if (boss) {
    enemies.push(makeEnemy(state, region.boss, region.level + 4));
  } else {
    const maxCount = Math.min(5, 1 + Math.ceil(party.length / 2));
    const n = randInt(state, 1, maxCount);
    const maxBonus = Math.min(4, Math.floor(progress / 25));
    for (let i = 0; i < n; i++) {
      enemies.push(makeEnemy(state, pick(state, region.enemies), region.level + randInt(state, 0, maxBonus)));
    }
  }
  exp.combat = {
    enemies,
    boss,
    participants: party.map((m) => m.id),
    timers: Object.fromEntries(party.map((m) => [m.id, rand(state) * 0.5])),
    salveCooldown: 0,
    feed: [],
    loot: {},
    gold: 0,
    slain: [],
  };
  exp.status = 'combat';
  const names = enemies.map((e) => e.name);
  if (boss) addLog(state, `The party challenges ${names[0]}!`, 'danger', enemies[0].icon);
  else feed(exp.combat, `Ambushed by ${names.join(', ')}!`);
}

function feed(c: Combat, line: string) {
  c.feed.push(line);
  if (c.feed.length > FEED_LINES) c.feed.shift();
}

function rollDamage(state: GameState, atk: number, def: number): number {
  const base = (atk * atk) / (atk + Math.max(0, def));
  return Math.max(1, base * (0.85 + 0.3 * rand(state)));
}

function useSalve(state: GameState, c: Combat, party: Member[]) {
  if (c.salveCooldown > 0) return;
  let worst: Member | null = null;
  let worstRatio = 1;
  for (const m of party) {
    const r = m.hp / memberStats(m).maxHp;
    if (r < worstRatio) {
      worst = m;
      worstRatio = r;
    }
  }
  if (!worst || worstRatio >= SALVE_THRESHOLD) return;
  // Use the strongest salve available.
  const salves = Object.keys(state.inventory)
    .map((id) => ITEMS[id])
    .filter((it) => it?.consumable?.type === 'salve')
    .sort((a, b) => b.consumable!.heal - a.consumable!.heal);
  const salve = salves[0];
  if (!salve || !removeItem(state, salve.id, 1)) return;
  const max = memberStats(worst).maxHp;
  worst.hp = Math.min(max, worst.hp + max * salve.consumable!.heal);
  c.salveCooldown = 3;
  feed(c, `${worst.name} uses a ${salve.name}.`);
}

type MemberAction = { kind: 'heal'; target: Member } | { kind: 'spell' } | { kind: 'attack' };

/** Strength XP for one melee hit, scaled by the enemy's level. */
export function strXpPerHit(enemyLevel: number): number {
  return 1 + 0.35 * enemyLevel;
}

function chooseAction(m: Member, party: Member[]): MemberAction {
  if (m.classId === 'cleric') {
    let target: Member | null = null;
    let lowest = CLERIC_HEAL_THRESHOLD;
    for (const ally of party) {
      const r = ally.hp / memberStats(ally).maxHp;
      if (r < lowest) {
        lowest = r;
        target = ally;
      }
    }
    if (target) return { kind: 'heal', target };
  }
  if (m.classId === 'mage') return { kind: 'spell' };
  return { kind: 'attack' };
}

/** Time units an action costs: weapon attacks take longer with slow weapons; heals and spells don't. */
function actionCost(m: Member, action: MemberAction): number {
  if (action.kind !== 'attack') return 1;
  return 1 / (attackProfile(m).weaponType?.speed ?? 1);
}

function memberAct(state: GameState, c: Combat, m: Member, action: MemberAction) {
  const st = memberStats(m);
  const living = c.enemies.filter((e) => e.hp > 0);
  if (living.length === 0) return;

  if (action.kind === 'heal') {
    const target = action.target;
    const max = memberStats(target).maxHp;
    const amount = st.atk * 1.6 + max * 0.05;
    target.hp = Math.min(max, target.hp + amount);
    feed(c, `${m.name} heals ${target.name} for ${Math.round(amount)}.`);
    return;
  }

  const crit = rand(state) < st.crit;
  const mult = crit ? 2 : 1;
  if (action.kind === 'spell') {
    for (const e of living) e.hp -= rollDamage(state, st.atk, e.def) * 0.65 * mult;
    feed(c, `${m.name} ${crit ? 'unleashes a critical' : 'casts a'} firestorm on ${living.length} foe${living.length > 1 ? 's' : ''}.`);
    return;
  }
  // Rangers pick off the weakest; everyone else focuses the front enemy.
  const target = m.classId === 'ranger' ? living.reduce((a, b) => (b.hp < a.hp ? b : a)) : living[0];
  const profile = attackProfile(m);
  const dmg = rollDamage(state, profile.power, target.def) * mult;
  target.hp -= dmg;
  if (profile.attribute) gainAttrXp(state, m, profile.attribute, strXpPerHit(target.level));
  const verb = crit ? 'crits' : profile.weaponType ? 'hits' : 'punches';
  feed(c, `${m.name} ${verb} ${target.name} for ${Math.round(dmg)}.`);
}

function enemyAct(state: GameState, c: Combat, e: EnemyUnit, party: Member[]) {
  if (party.length === 0) return;
  if (e.aoe) {
    for (const m of party) m.hp -= rollDamage(state, e.atk, memberStats(m).def) * 0.5;
    feed(c, `${e.name} strikes the whole party!`);
  } else {
    // Warriors draw aggro.
    const weights = party.map((m) => (m.classId === 'warrior' ? 4 : 1));
    let roll = rand(state) * weights.reduce((a, b) => a + b, 0);
    let target = party[0];
    for (let i = 0; i < party.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        target = party[i];
        break;
      }
    }
    const dmg = rollDamage(state, e.atk, memberStats(target).def);
    target.hp -= dmg;
    feed(c, `${e.name} hits ${target.name} for ${Math.round(dmg)}.`);
  }
  for (const m of party) {
    if (m.hp <= 0 && !m.downed) {
      m.hp = 0;
      m.downed = true;
      feed(c, `${m.name} is knocked out!`);
      addLog(state, `${m.name} was knocked out and carried back to camp.`, 'danger');
    }
  }
}

function onEnemyKilled(state: GameState, c: Combat, e: EnemyUnit, party: Member[]) {
  const d = ENEMIES[e.defId];
  state.stats.kills++;
  const lvlMult = 1 + 0.12 * (e.level - 1);
  const xp = Math.round(d.xp * lvlMult * (1 + 0.1 * (state.upgrades.training ?? 0)));
  for (const m of party) gainXp(state, m, xp);
  const gold = Math.round(d.gold * lvlMult);
  state.gold += gold;
  c.gold += gold;
  c.slain.push(e.name);
  for (const drop of d.drops) {
    if (rand(state) < drop.chance) {
      const q = randInt(state, drop.min, drop.max);
      addItem(state, drop.item, q);
      c.loot[drop.item] = (c.loot[drop.item] ?? 0) + q;
    }
  }
}

function summarize(names: string[]): string {
  const counts = new Map<string, number>();
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts].map(([n, k]) => (k > 1 ? `${n} ×${k}` : n)).join(', ');
}

export function tickCombat(state: GameState, dt: number): void {
  const exp = state.expedition;
  const c = exp.combat;
  if (!c) return;
  let party = combatParty(state, c);

  if (party.length === 0) {
    endCombat(state, c.participants.some((id) => memberById(state, id)?.downed) ? 'wipe' : 'retreat');
    return;
  }

  c.salveCooldown -= dt;
  useSalve(state, c, party);

  for (const m of party) {
    c.timers[m.id] = (c.timers[m.id] ?? 0) + (dt * memberStats(m).spd) / 2;
    for (;;) {
      const action = chooseAction(m, party);
      const cost = actionCost(m, action);
      if (c.timers[m.id] < cost) break;
      c.timers[m.id] -= cost;
      memberAct(state, c, m, action);
    }
  }

  for (const e of c.enemies) {
    if (e.hp <= 0 && e.maxHp > 0) {
      onEnemyKilled(state, c, e, party);
      e.maxHp = 0; // mark as processed
    }
  }
  c.enemies = c.enemies.filter((e) => e.maxHp > 0);
  if (c.enemies.length === 0) {
    endCombat(state, 'victory');
    return;
  }

  for (const e of c.enemies) {
    e.timer += (dt * e.spd) / 2;
    while (e.timer >= 1) {
      e.timer -= 1;
      enemyAct(state, c, e, party);
      party = party.filter((m) => !m.downed);
    }
  }

  if (party.length === 0) endCombat(state, 'wipe');
}

function endCombat(state: GameState, result: 'victory' | 'wipe' | 'retreat') {
  const exp = state.expedition;
  const c = exp.combat!;
  const region = REGION_MAP[exp.regionId];
  exp.combat = null;
  exp.status = 'exploring';

  if (result === 'victory' && !c.boss) {
    const loot = Object.entries(c.loot).map(([id, q]) => `${q} ${ITEMS[id].name}`);
    addLog(state, `Defeated ${summarize(c.slain)} (+${c.gold}g${loot.length ? ', ' + loot.join(', ') : ''}).`, 'loot');
  } else if (result === 'victory' && c.boss) {
    state.regions[region.id].bossDefeated = true;
    exp.challengeBoss = false;
    state.stats.bosses++;
    addLog(state, `${ENEMIES[region.boss].name} has been defeated!`, 'discover', 'trophy');
    const idx = REGIONS.indexOf(region);
    const next = REGIONS[idx + 1];
    if (next) {
      addLog(state, `A path opens to ${next.name}.`, 'discover', next.icon);
    } else if (!state.won) {
      state.won = true;
      addLog(state, 'The Hollow King falls. The crypts are hallowed once more. (You can keep playing!)', 'discover', 'crown');
    }
  } else if (result === 'wipe') {
    state.stats.wipes++;
    exp.status = 'idle';
    exp.challengeBoss = false;
    addLog(state, `The expedition into ${region.name} was routed. The party will regroup once recovered.`, 'danger', 'skull-crossed-bones');
  } else if (result === 'retreat') {
    addLog(state, 'The expedition pulled back from a fight.', 'info');
  }
}
