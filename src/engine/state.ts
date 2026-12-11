import { ATTRIBUTE_IDS, ATTRIBUTES } from '../data/attributes';
import { B } from '../data/balance';
import { CLASSES, SKILL_PASSIVE_LEVELS, tacticSlots } from '../data/classes';
import { SONGS } from '../data/abilities';
import { ITEMS } from '../data/items';
import { REGIONS, REGION_MAP } from '../data/regions';
import { UPGRADE_LIST } from '../data/upgrades';
import { heroProfile, knownActives, setCount } from './stats';
import type { AttributeId, ClassId, GameState, LogKind, Member, RecipeDef, SkillId, Tactic } from './types';

export const SAVE_VERSION = 3;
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

/**
 * New heroes start at class level 1 with every attribute at 1. Recruits found further out have
 * already trained: class level and attributes in line with the region they're found in.
 */
export function createMember(state: GameState, name: string, classId: ClassId, regionLevel = 1): Member {
  const cls = CLASSES[classId];
  const skills = Object.fromEntries(SKILLS.map((s) => [s, { level: 1, xp: 0 }])) as Member['skills'];
  const L = Math.max(0, regionLevel - 1);
  const attributes = Object.fromEntries(
    ATTRIBUTE_IDS.map((a) => {
      const share = a === cls.main ? 1.3 : (cls.bonusXp[a] ?? 0) > 0 ? 0.7 : 0.35;
      return [a, { level: Math.min(B.cap, 1 + Math.round(share * L)), xp: 0 }];
    }),
  ) as Member['attributes'];
  const m: Member = {
    id: state.nextId++,
    name,
    classId,
    level: Math.min(B.cap, 1 + Math.round(L * 1.3)),
    xp: 0,
    hp: 1,
    skills,
    attributes,
    equipment: { main: cls.starter.main, armor: cls.starter.armor, ...(cls.starter.off ? { off: cls.starter.off } : {}) },
    twoHand: [false, false, false],
    activeSet: 0,
    picks: { upgrades: [null, null, null, null], specs: [], specUpgraded: false, passiveUpgrade: null },
    tactics: [],
    tacticsAuto: true,
    quarryRule: 'weakest',
    song: 'valour',
    song2: 'rest',
    activity: { type: 'rest' },
    gatherTimer: 0,
    downed: false,
  };
  if (classId === 'squire') m.equipment.main2 = 'worn_club';
  m.hp = heroProfile(m).maxHp;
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
    orders: { focus: 'none', protect: null, retreat: 'off', holdBack: false },
    known: [],
    bestiary: {},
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
    ['Bram', 'squire'],
    ['Lyra', 'scout'],
    ['Ilsa', 'acolyte'],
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

/** Attribute XP for the next point. */
export function attrXpToNext(value: number): number {
  return Math.round(B.attrXp.base + B.attrXp.mult * Math.pow(value, B.attrXp.pow));
}

/** Class XP for the next class level. */
export function classXpToNext(level: number): number {
  return Math.round(B.classXp.base + B.classXp.mult * Math.pow(level, B.classXp.pow));
}

export function skillXpToNext(level: number): number {
  return Math.floor(25 * Math.pow(1.25, level - 1));
}

/** Class XP. Levels unlock ladder rewards (see data/classes LADDER). */
export function gainClassXp(state: GameState, m: Member, amount: number): void {
  if (amount <= 0 || m.level >= B.cap) return;
  m.xp += amount * (1 + 0.1 * (state.upgrades.training ?? 0));
  while (m.level < B.cap && m.xp >= classXpToNext(m.level)) {
    m.xp -= classXpToNext(m.level);
    const before = heroProfile(m).maxHp;
    m.level++;
    m.hp += heroProfile(m).maxHp - before;
    addLog(state, `${m.name} reached ${CLASSES[m.classId].name} level ${m.level}!`, 'level', CLASSES[m.classId].icon);
  }
  if (m.level >= B.cap) m.xp = 0;
}

/**
 * Attribute XP, with the class's bonus XP applied. A share also goes to class XP
 * (main attribute counts 1.5×).
 */
export function gainAttrXp(state: GameState, m: Member, attr: AttributeId, amount: number): void {
  const a = m.attributes[attr];
  if (!a || amount <= 0) return;
  const cls = CLASSES[m.classId];
  const xp = amount * (1 + (cls.bonusXp[attr] ?? 0));
  gainClassXp(state, m, xp * (attr === cls.main ? B.classShareMain : B.classShare));
  if (a.level >= B.cap) return;
  a.xp += xp;
  while (a.level < B.cap && a.xp >= attrXpToNext(a.level)) {
    a.xp -= attrXpToNext(a.level);
    const before = attr === 'end' ? heroProfile(m).maxHp : 0;
    a.level++;
    if (attr === 'end') m.hp += heroProfile(m).maxHp - before;
    if (a.level % 5 === 0) addLog(state, `${m.name}'s ${ATTRIBUTES[attr].name} rose to ${a.level}.`, 'level', ATTRIBUTES[attr].icon);
  }
}

/** Split XP across weights by proportion (weights over 100% don't give extra). */
export function gainWeightedXp(state: GameState, m: Member, weights: Partial<Record<AttributeId, number>>, amount: number): void {
  const total = Object.values(weights).reduce((s, v) => s + (v ?? 0), 0);
  if (total <= 0) return;
  for (const [a, v] of Object.entries(weights) as [AttributeId, number][]) gainAttrXp(state, m, a, (amount * v) / total);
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

// ---------- Tactics ----------

export function actionKnown(m: Member, action: string): boolean {
  if (action.startsWith('swap:')) return setCount(m) > 1;
  if (action.startsWith('song:')) {
    const song = SONGS[action.slice(5)];
    return m.classId === 'songweaver' && !!song && m.level >= song.unlock;
  }
  if (action.startsWith('ammo:')) return true;
  return knownActives(m).includes(action);
}

/** The rules in effect: class defaults (filtered to what's learned) or the player's own, cut to the slot count. */
export function activeTactics(m: Member): Tactic[] {
  const slots = tacticSlots(m.level);
  if (!m.tacticsAuto) return m.tactics.slice(0, slots);
  const list = CLASSES[m.classId].tactics.filter((t) => actionKnown(m, t.action));
  // When slots are short, class defaults give up weapon-swap rules before abilities.
  const isSwap = (t: Tactic) => t.action.startsWith('swap:');
  let room = slots - list.filter((t) => !isSwap(t)).length;
  return list.filter((t) => !isSwap(t) || room-- > 0).slice(0, slots);
}


// ---------- Skill passives ----------

/** Strength of a skill passive (0 until gained), growing every class level after. */
export function skillPassive(m: Member, id: string): number {
  const cls = CLASSES[m.classId];
  const i = cls.skillPassives.findIndex((p) => p.id === id);
  if (i < 0 || m.level < SKILL_PASSIVE_LEVELS[i]) return 0;
  const p = cls.skillPassives[i];
  return p.base + p.perLevel * (m.level - SKILL_PASSIVE_LEVELS[i]);
}

/** The strongest copy of a skill passive among these members. */
export function bestPassive(members: Member[], id: string): number {
  return members.reduce((a, m) => Math.max(a, skillPassive(m, id)), 0);
}

/** Speed multiplier for a member doing a skill (level, tool, camp upgrade, skill passives). */
export function skillSpeed(state: GameState, m: Member, skill: SkillId, recipe?: RecipeDef): number {
  const lvl = m.skills[skill].level;
  let mult = 1 + 0.05 * (lvl - 1);
  const tool = m.equipment.tool ? ITEMS[m.equipment.tool]?.tool : null;
  if (tool && tool.skill === skill) mult *= tool.mult;
  if (skill === 'crafting') mult *= 1 + 0.2 * (state.upgrades.workshop ?? 0);
  else mult *= 1 + 0.08 * (state.upgrades.tools ?? 0);
  if (skill === 'woodcutting' || skill === 'mining') mult *= 1 + skillPassive(m, 'strong_back');
  if (skill === 'foraging') mult *= 1 + skillPassive(m, 'herbalist');
  if (recipe) {
    if (recipe.attr === 'str' && recipe.group !== 'Tools') mult *= 1 + skillPassive(m, 'weapon_care');
    if (recipe.group === 'Food & salves' && recipe.attr === 'cha') mult *= 1 + skillPassive(m, 'hearth_songs');
    if (recipe.group === 'Infusions') mult *= 1 + skillPassive(m, 'enchanter');
  }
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
