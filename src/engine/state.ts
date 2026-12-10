import { CLASSES } from '../data/classes';
import { ITEMS } from '../data/items';
import { REGIONS, REGION_MAP } from '../data/regions';
import { UPGRADE_LIST } from '../data/upgrades';
import type { ClassId, GameState, LogKind, Member, SkillId, Stats } from './types';

export const SAVE_VERSION = 1;
export const SKILLS: SkillId[] = ['woodcutting', 'mining', 'foraging', 'fishing', 'crafting'];
export const MAX_LOG = 120;

// ---------- RNG (seeded, stored in state so runs are reproducible) ----------

export function rand(state: GameState): number {
  // mulberry32
  let t = (state.rng = (state.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(state: GameState, min: number, max: number): number {
  return min + Math.floor(rand(state) * (max - min + 1));
}

export function pick<T>(state: GameState, arr: readonly T[]): T {
  return arr[Math.floor(rand(state) * arr.length)];
}

// ---------- Creation ----------

export function createMember(state: GameState, name: string, classId: ClassId, level = 1): Member {
  const skills = Object.fromEntries(SKILLS.map((s) => [s, { level: 1, xp: 0 }])) as Member['skills'];
  const m: Member = {
    id: state.nextId++,
    name,
    classId,
    level,
    xp: 0,
    hp: CLASSES[classId].hp,
    skills,
    equipment: {},
    activity: { type: 'rest' },
    gatherTimer: 0,
    downed: false,
  };
  m.hp = memberStats(m).maxHp;
  return m;
}

export function newGame(seed = Date.now()): GameState {
  const state: GameState = {
    version: SAVE_VERSION,
    time: 0,
    rng: seed | 0,
    gold: 0,
    members: [],
    nextId: 1,
    regions: Object.fromEntries(REGIONS.map((r) => [r.id, { progress: 0, discovered: [], bossDefeated: false }])),
    expedition: { regionId: REGIONS[0].id, status: 'idle', combat: null, challengeBoss: false },
    inventory: {},
    seen: [],
    craftQueue: [],
    upgrades: Object.fromEntries(UPGRADE_LIST.map((u) => [u.id, 0])),
    log: [],
    stats: { kills: 0, bosses: 0, gathered: 0, crafted: 0, wipes: 0 },
    won: false,
    lastSaved: Date.now(),
  };
  const starters: [string, ClassId][] = [
    ['Bram', 'warrior'],
    ['Lyra', 'ranger'],
    ['Ilsa', 'cleric'],
  ];
  for (const [name, cls] of starters) {
    const m = createMember(state, name, cls);
    m.activity = { type: 'explore' };
    state.members.push(m);
  }
  addLog(state, 'Your party makes camp at the edge of the Whispering Woods. Time to explore.', 'info');
  return state;
}

// ---------- Log ----------

export function addLog(state: GameState, text: string, kind: LogKind = 'info', icon?: string): void {
  state.log.push(icon ? { t: state.time, text, kind, icon } : { t: state.time, text, kind });
  if (state.log.length > MAX_LOG) state.log.splice(0, state.log.length - MAX_LOG);
}

// ---------- Progression ----------

export function xpToNext(level: number): number {
  return Math.floor(50 * Math.pow(1.3, level - 1));
}

export function skillXpToNext(level: number): number {
  return Math.floor(25 * Math.pow(1.25, level - 1));
}

export function gainXp(state: GameState, m: Member, amount: number): void {
  m.xp += amount;
  while (m.xp >= xpToNext(m.level)) {
    m.xp -= xpToNext(m.level);
    const before = memberStats(m).maxHp;
    m.level++;
    m.hp += memberStats(m).maxHp - before;
    addLog(state, `${m.name} reached level ${m.level}!`, 'level');
  }
}

export function gainSkillXp(state: GameState, m: Member, skill: SkillId, amount: number): void {
  const s = m.skills[skill];
  s.xp += amount;
  while (s.xp >= skillXpToNext(s.level)) {
    s.xp -= skillXpToNext(s.level);
    s.level++;
    addLog(state, `${m.name}'s ${skill} rose to ${s.level}.`, 'level');
  }
}

// ---------- Derived stats ----------

export interface DerivedStats {
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
}

export function memberStats(m: Member): DerivedStats {
  const cls = CLASSES[m.classId];
  const growth = 1 + 0.12 * (m.level - 1);
  const s: DerivedStats = {
    maxHp: Math.round(cls.hp * growth),
    atk: cls.atk * growth,
    def: cls.def * growth,
    spd: cls.spd,
    crit: cls.crit,
  };
  for (const itemId of Object.values(m.equipment)) {
    const st: Stats | undefined = itemId ? ITEMS[itemId]?.stats : undefined;
    if (!st) continue;
    s.maxHp += st.hp ?? 0;
    s.atk += st.atk ?? 0;
    s.def += st.def ?? 0;
    s.spd += st.spd ?? 0;
    s.crit += st.crit ?? 0;
  }
  return s;
}

/** Speed multiplier for a member doing a skill (level, class, tool, camp upgrade). */
export function skillSpeed(state: GameState, m: Member, skill: SkillId): number {
  const lvl = m.skills[skill].level;
  let mult = 1 + 0.05 * (lvl - 1);
  mult *= CLASSES[m.classId].skillBonus[skill] ?? 1;
  const tool = m.equipment.tool ? ITEMS[m.equipment.tool]?.tool : undefined;
  if (tool && tool.skill === skill) mult *= tool.mult;
  if (skill === 'crafting') mult *= 1 + 0.2 * (state.upgrades.workshop ?? 0);
  else mult *= 1 + 0.08 * (state.upgrades.tools ?? 0);
  return mult;
}

// ---------- Inventory ----------

export function addItem(state: GameState, id: string, qty: number): void {
  if (qty <= 0) return;
  state.inventory[id] = (state.inventory[id] ?? 0) + qty;
  if (!state.seen.includes(id)) state.seen.push(id);
}

export function removeItem(state: GameState, id: string, qty: number): boolean {
  if ((state.inventory[id] ?? 0) < qty) return false;
  state.inventory[id] -= qty;
  if (state.inventory[id] <= 0) delete state.inventory[id];
  return true;
}

export function count(state: GameState, id: string): number {
  return state.inventory[id] ?? 0;
}

// ---------- Regions ----------

export function isRegionUnlocked(state: GameState, regionId: string): boolean {
  const idx = REGIONS.findIndex((r) => r.id === regionId);
  if (idx <= 0) return idx === 0;
  return state.regions[REGIONS[idx - 1].id].bossDefeated;
}

export function regionDef(id: string) {
  return REGION_MAP[id];
}

export function memberById(state: GameState, id: number): Member | undefined {
  return state.members.find((m) => m.id === id);
}
