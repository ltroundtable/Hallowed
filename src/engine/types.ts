// ---------- Static definitions (game data) ----------

export type SkillId = 'woodcutting' | 'mining' | 'foraging' | 'fishing' | 'crafting';
export type GatherSkillId = Exclude<SkillId, 'crafting'>;
export type ClassId = 'warrior' | 'ranger' | 'mage' | 'cleric';
export type EquipSlot = 'weapon' | 'armor' | 'tool';
/** Attributes grow by use. Only Strength is defined so far; the rest arrive one pass at a time. */
export type AttributeId = 'str';
export type WeaponTypeId = 'longsword' | 'mace' | 'battleaxe' | 'bow' | 'staff';

export interface AttributeDef {
  id: AttributeId;
  name: string;
  short: string;
  icon: string;
  color: string;
  desc: string;
  /** Plain-language list of what trains it, for the UI. */
  trainedBy: string;
}

export interface WeaponTypeDef {
  id: WeaponTypeId;
  name: string;
  /** The attribute this weapon attacks with. null = not yet defined (uses the legacy ATK stat). */
  attribute: AttributeId | null;
  /** Multiplies attack speed. */
  speed: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  /** game-icons.net icon name. */
  icon: string;
  color: string;
  desc: string;
  hp: number;
  atk: number;
  def: number;
  /** Attacks per 2 seconds. 1.0 = one action every 2s. */
  spd: number;
  crit: number;
  /** Skill speed multipliers, e.g. warriors mine faster. */
  skillBonus: Partial<Record<SkillId, number>>;
  /** Starting attribute values at level 1. */
  attributes: Record<AttributeId, number>;
  /** How much of each attribute a recruit joining at a higher level has already built up, per level. */
  attributeGrowth: Record<AttributeId, number>;
  /** Weapon every new hero of this class starts with. */
  starterWeapon: string;
}

export interface Stats {
  hp?: number;
  atk?: number;
  def?: number;
  spd?: number;
  crit?: number;
}

export interface ItemDef {
  id: string;
  name: string;
  /** game-icons.net icon name. */
  icon: string;
  /** Tint for the icon. */
  color?: string;
  value: number;
  kind: 'resource' | 'equipment' | 'consumable';
  desc?: string;
  slot?: EquipSlot;
  stats?: Stats;
  tool?: { skill: SkillId; mult: number };
  /** Weapons: their type (which sets the attack attribute and speed) and base damage. */
  weapon?: { type: WeaponTypeId; damage: number };
  /** salve: used mid-combat on a hurt ally. food: eaten between fights. Heal is a fraction of max HP. */
  consumable?: { type: 'salve' | 'food'; heal: number };
}

export interface RecipeDef {
  id: string;
  output: string;
  qty: number;
  inputs: Record<string, number>;
  /** Seconds of work at crafting speed 1. */
  time: number;
  level: number;
  xp: number;
}

export interface Drop {
  item: string;
  chance: number;
  min: number;
  max: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  icon: string;
  color?: string;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  /** Hits the whole party for reduced damage. */
  aoe?: boolean;
  xp: number;
  gold: number;
  drops: Drop[];
}

export interface NodeDef {
  skill: GatherSkillId;
  item: string;
  level: number;
  /** Seconds per item at skill level 1 with no tool. */
  time: number;
  xp: number;
}

interface PoiBase {
  id: string;
  name: string;
  icon: string;
  /** Exploration % at which this is discovered. */
  at: number;
  desc: string;
}

export type PoiDef =
  | (PoiBase & { type: 'node'; node: NodeDef })
  | (PoiBase & { type: 'recruit'; recruit: { name: string; classId: ClassId } })
  | (PoiBase & { type: 'cache'; items: Record<string, number>; gold: number });

export interface RegionDef {
  id: string;
  name: string;
  icon: string;
  color: string;
  desc: string;
  level: number;
  /** Bigger regions take longer to explore. */
  size: number;
  enemies: string[];
  boss: string;
  pois: PoiDef[];
}

export interface UpgradeDef {
  id: string;
  name: string;
  icon: string;
  color?: string;
  desc: string;
  max: number;
  baseCost: number;
  costMult: number;
}

// ---------- Mutable game state ----------

export interface SkillState {
  level: number;
  xp: number;
}

/** An attribute's current value (its level) and progress toward the next point. */
export interface AttributeState {
  level: number;
  xp: number;
}

export type Activity =
  | { type: 'rest' }
  | { type: 'explore' }
  | { type: 'gather'; nodeId: string }
  | { type: 'craft' };

export interface Member {
  id: number;
  name: string;
  classId: ClassId;
  level: number;
  xp: number;
  hp: number;
  skills: Record<SkillId, SkillState>;
  attributes: Record<AttributeId, AttributeState>;
  equipment: Partial<Record<EquipSlot, string>>;
  activity: Activity;
  /** Seconds accumulated toward the next gathered item. */
  gatherTimer: number;
  /** Knocked out: recovers at camp until fully healed. */
  downed: boolean;
}

export interface EnemyUnit {
  uid: number;
  defId: string;
  name: string;
  icon: string;
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  aoe: boolean;
  timer: number;
}

export interface Combat {
  enemies: EnemyUnit[];
  boss: boolean;
  /** Member ids that started this fight. */
  participants: number[];
  timers: Record<number, number>;
  salveCooldown: number;
  feed: string[];
  /** Rewards collected so far, summarized in the log when the fight ends. */
  loot: Record<string, number>;
  gold: number;
  slain: string[];
}

export type ExpeditionStatus = 'idle' | 'exploring' | 'combat' | 'resting';

export interface Expedition {
  regionId: string;
  status: ExpeditionStatus;
  combat: Combat | null;
  challengeBoss: boolean;
}

export interface RegionState {
  progress: number;
  discovered: string[];
  bossDefeated: boolean;
}

export interface CraftJob {
  recipeId: string;
  remaining: number;
  progress: number;
  /** Inputs for the current unit have been taken from the inventory. */
  paid: boolean;
}

export type LogKind = 'info' | 'discover' | 'combat' | 'loot' | 'level' | 'danger' | 'craft';

export interface LogEntry {
  t: number;
  text: string;
  kind: LogKind;
  /** Optional icon name shown beside the entry. */
  icon?: string;
}

export interface GameState {
  version: number;
  /** Total simulated seconds. */
  time: number;
  rng: number;
  gold: number;
  members: Member[];
  nextId: number;
  regions: Record<string, RegionState>;
  expedition: Expedition;
  inventory: Record<string, number>;
  /** Items the party has ever obtained; recipes appear once all inputs are seen. */
  seen: string[];
  craftQueue: CraftJob[];
  upgrades: Record<string, number>;
  log: LogEntry[];
  stats: { kills: number; bosses: number; gathered: number; crafted: number; wipes: number };
  won: boolean;
  lastSaved: number;
}
