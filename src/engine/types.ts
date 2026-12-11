// ---------- Static definitions (game data) ----------

export type SkillId = 'woodcutting' | 'mining' | 'foraging' | 'fishing' | 'crafting';
export type GatherSkillId = Exclude<SkillId, 'crafting'>;
export type ClassId = 'squire' | 'scout' | 'guard' | 'initiate' | 'acolyte' | 'songweaver';
export type AttributeId = 'str' | 'dex' | 'end' | 'int' | 'awa' | 'cha';
/** Attribute weights as fractions: 0.6 = 60%. */
export type Weights = Partial<Record<AttributeId, number>>;

export type PhysicalType = 'bludgeoning' | 'piercing' | 'slashing';
export type MagicType = 'force' | 'earth' | 'water' | 'air' | 'fire' | 'light' | 'dark' | 'psychic';
export type DamageType = PhysicalType | MagicType;
export type Element = Exclude<MagicType, 'force'>;
export type TagLevel = 'weak' | 'resist' | 'immune';
/** 'magic' is the category tag: it covers every magical type, and is the only way force is resisted. */
export type Tags = Partial<Record<DamageType | 'magic', TagLevel>>;

export type Reach = 'melee' | 'ranged';
/** Triangle class: melee beats ranged, ranged beats magic, magic beats melee. */
export type Style = 'melee' | 'ranged' | 'magic';
export type Family =
  | 'swords' | 'knives' | 'axes' | 'bludgeons' | 'polearms' | 'fist' | 'shields'
  | 'bows' | 'crossbows' | 'launchers' | 'staffs' | 'implements' | 'natural';
export type Hands = 'one' | 'two' | 'versatile' | 'off' | 'pair';
export type ArmourWeight = 'light' | 'medium' | 'heavy';

export const WEAPON_SLOTS = ['main', 'off', 'main2', 'off2', 'main3', 'off3'] as const;
export const ACCESSORY_SLOTS = ['head', 'hands', 'feet', 'neck', 'ring', 'cloak', 'belt'] as const;
export type WeaponSlot = (typeof WEAPON_SLOTS)[number];
export type AccessorySlot = (typeof ACCESSORY_SLOTS)[number];
export type EquipSlot = WeaponSlot | 'armor' | 'tool' | AccessorySlot;

export interface AttributeDef {
  id: AttributeId;
  name: string;
  short: string;
  icon: string;
  color: string;
  desc: string;
  trainedBy: string;
}

/** One weapon type (a longsword), before tier and material are applied. */
export interface WeaponBase {
  id: string;
  name: string;
  family: Family;
  hands: Hands;
  reach: Reach;
  style: Style;
  types: DamageType[];
  /** split: half each. best: whichever hurts the target more (morningstar, halberd, spiked gauntlets). */
  typeMode: 'split' | 'best';
  /** Base damage multiplier (Medium = 1.0). */
  dmg: number;
  /** Seconds per basic attack before Dexterity / haste. */
  interval: number;
  weights: Weights;
  /** Versatile weapons held in two hands. */
  twoHand?: { weights: Weights; dmg: number; interval: number };
  /** Spell and healing power multipliers (Medium = 1.0); casting weapons only. */
  spell?: number;
  heal?: number;
  thrown?: boolean;
  common?: boolean;
  /** Off-hand implements don't attack. */
  noAttack?: boolean;
  /** Shields. */
  block?: { chance: number; strength: number; evasion?: number; slow?: number };
  trait: string;
  traitName: string;
  traitDesc: string;
  icon: string;
  /** Holds extra melee attackers (pike, tower shield). */
  hold?: number;
  /** Material family used for its tier names and recipes. */
  material: 'metal' | 'wood';
  /** Natural weapons are enemy-only and never dropped. */
  natural?: boolean;
}

export interface ArmourBase {
  id: string;
  name: string;
  weight: ArmourWeight;
  /** Armour and magic resistance at tier 1. */
  armour: number;
  mr: number;
  trait: string;
  traitName: string;
  traitDesc: string;
  icon: string;
}

export interface ItemDef {
  id: string;
  name: string;
  icon: string;
  color?: string;
  value: number;
  kind: 'resource' | 'equipment' | 'consumable';
  desc?: string;
  /** Equipment slot group. Weapons fit main/off slots depending on hands. */
  slot?: 'weapon' | 'armor' | 'tool';
  tool?: { skill: SkillId; mult: number };
  weapon?: { base: string; tier: number; element?: Element; bonus?: number };
  armour?: { base: string; tier: number; bonus?: number };
  /** Attribute threshold to equip. */
  req?: { attrs: AttributeId[]; value: number };
  consumable?: { type: 'salve' | 'food'; heal: number };
  /** Special ammunition, fired through tactics. */
  ammo?: { for: 'bows' | 'crossbows' | 'launchers'; type: DamageType; effect: 'burn' | 'poison' | 'slow' | 'pierce' | 'venom' | 'splash' | 'holy' };
}

export interface RecipeDef {
  id: string;
  output: string;
  qty: number;
  inputs: Record<string, number>;
  time: number;
  level: number;
  xp: number;
  /** Attribute trained by crafting it (smithing STR, woodworking DEX, cooking CHA...). */
  attr?: AttributeId;
  /** Grouping for the craft tab. */
  group: string;
}

export interface Drop {
  item: string;
  chance: number;
  min: number;
  max: number;
}

export interface EnemyAbilityDef {
  id: string;
  name: string;
  /** Wind-up or cast time (s); interruptible. A "big" attack is one the Acolyte's Omens can read. */
  windup: number;
  cooldown: number;
  /** Damage as a multiple of a basic hit. */
  mult: number;
  type?: DamageType;
  aoe?: boolean;
  spell?: boolean;
  status?: { id: StatusId; dur: number; val?: number };
}

export interface EnemyDef {
  id: string;
  name: string;
  icon: string;
  color?: string;
  /** How its attribute budget is spread (fractions summing to ~1). */
  spread: Partial<Record<AttributeId, number>>;
  /** Multiplies its HP (beasts and bosses are sturdier). */
  hpMult: number;
  /** Class-style weights for damage. */
  weights: Weights;
  weapon: string;
  offhand?: string;
  armour?: string;
  tags?: Tags;
  /** Threat modifier, like a class's (1 = normal). */
  threat?: number;
  ability?: EnemyAbilityDef;
  /** Chance to parry a melee hit. */
  parry?: number;
  /** Its casting weapon deals this element instead of force. */
  element?: Element;
  boss?: boolean;
  xp: number;
  gold: number;
  drops: Drop[];
}

export interface NodeDef {
  skill: GatherSkillId;
  item: string;
  level: number;
  time: number;
  xp: number;
}

interface PoiBase {
  id: string;
  name: string;
  icon: string;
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
  size: number;
  /** Enemy pool; repeated ids are more common. */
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

// ---------- Classes, abilities, specialisations, tactics ----------

export type AbilityKind = 'martial' | 'spell' | 'heal' | 'utility';
export type TargetRule = 'enemy' | 'all_enemies' | 'self' | 'hurt_ally' | 'threatened_ally' | 'party' | 'none';

export interface AbilityDef {
  id: string;
  name: string;
  classId: ClassId;
  icon: string;
  kind: AbilityKind;
  target: TargetRule;
  /** Wind-up or cast time in seconds (shortened by haste). */
  cast: number;
  cooldown: number;
  desc: string;
  /** Long-cooldown abilities the Hold back order saves for bosses and elites. */
  big?: boolean;
  /** The ability's numbers (damage %, spell base and coefficient, durations), read by the engine. */
  v: Record<string, number>;
  upgrades: [UpgradeChoice, UpgradeChoice];
}

export interface UpgradeChoice {
  id: string;
  name: string;
  desc: string;
}

export interface PassiveDef {
  id: string;
  name: string;
  desc: string;
  /** Combat passive upgrade offered at 95. */
  upgrade?: UpgradeChoice;
}

export interface SkillPassiveDef {
  id: string;
  name: string;
  desc: string;
  /** Strength at the level it's gained, and growth per class level after. */
  base: number;
  perLevel: number;
  /** false: the skill it helps isn't in the game yet. */
  live: boolean;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  icon: string;
  color: string;
  desc: string;
  main: AttributeId;
  weights: Weights;
  bonusXp: Partial<Record<AttributeId, number>>;
  weapons: Family[];
  armour: ArmourWeight[];
  /** Base threat multiplier, and how each point of Charisma moves it. */
  threat: number;
  chaThreat: 1 | -1;
  hold: number;
  signature: { name: string; desc: string };
  actives: [string, string, string, string];
  passives: [PassiveDef, PassiveDef, PassiveDef];
  skillPassives: [SkillPassiveDef, SkillPassiveDef, SkillPassiveDef];
  capstone: { name: string; desc: string; upgradeName: string; upgradeDesc: string };
  specs: string[];
  starter: { main: string; off?: string; armor: string };
  /** Default tactics, highest priority first. */
  tactics: Tactic[];
}

export interface SpecDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  upgradeDesc: string;
  /** Plain words for when it's active, e.g. "a one-handed melee weapon and an empty off hand". */
  needs: string;
  /** Opens weapon families (Unarmed opens fist weapons, Spellblade opens swords...). */
  opens?: Family[];
  unique?: ClassId;
}

export type ConditionId =
  | 'always' | 'fight_start' | 'boss' | 'enemies_2' | 'enemies_3'
  | 'self_hurt' | 'ally_hurt' | 'ally_critical' | 'party_hurt' | 'being_attacked' | 'ally_attacked'
  | 'enemy_casting' | 'target_healthy' | 'target_low'
  | 'target_weak_other' | 'target_resists_mine' | 'target_weak_ammo' | 'slipped';

export interface Tactic {
  cond: ConditionId;
  /** Ability id, 'swap:N', 'song:<id>', 'ammo:<itemId>'. */
  action: string;
}

export type FocusRule = 'none' | 'weakest' | 'casters' | 'ranged' | 'strongest' | 'boss';
export type RetreatRule = 'off' | 'avg_low' | 'tank_down';

export interface PartyOrders {
  focus: FocusRule;
  /** Member id to protect, or null. */
  protect: number | null;
  retreat: RetreatRule;
  holdBack: boolean;
}

// ---------- Mutable game state ----------

export interface SkillState {
  level: number;
  xp: number;
}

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
  /** Class level and its XP. */
  level: number;
  xp: number;
  hp: number;
  skills: Record<SkillId, SkillState>;
  attributes: Record<AttributeId, AttributeState>;
  equipment: Partial<Record<EquipSlot, string>>;
  /** Two-handed grip for a versatile main-hand weapon, per weapon set. */
  twoHand: boolean[];
  /** Arsenal: which weapon set is in hand (0-2). */
  activeSet: number;
  /** Ladder picks: active upgrade per active index, specialisations, combat passive upgrade. */
  picks: {
    upgrades: (string | null)[];
    specs: string[];
    specUpgraded: boolean;
    passiveUpgrade: string | null;
  };
  tactics: Tactic[];
  /** Tactics follow the class defaults until the player edits them. */
  tacticsAuto: boolean;
  /** Scout: how the quarry is chosen. Songweaver: song to play when no tactic picks one. */
  quarryRule: FocusRule;
  song: string;
  song2: string;
  activity: Activity;
  gatherTimer: number;
  downed: boolean;
}

export type StatusId =
  | 'stun' | 'knockdown' | 'sleep' | 'fear' | 'charm' | 'silence' | 'slow' | 'root'
  | 'bleed' | 'poison' | 'burn' | 'dot' | 'regen' | 'shield'
  | 'armour_break' | 'mr_strip' | 'weaken' | 'blind' | 'daze' | 'curse' | 'venom'
  | 'taunt' | 'duel' | 'pin' | 'hidden' | 'fortify' | 'oath' | 'haste' | 'fury'
  | 'empower' | 'last_stand' | 'hooked' | 'mark' | 'freeze' | 'catch' | 'unravel' | 'lockout'
  | 'reflect' | 'mind' | 'dread';

export interface Status {
  id: StatusId;
  t: number;
  /** Strength: damage per second, % slow, shield amount... */
  v: number;
  /** Who applied it. */
  src: number;
  stacks?: number;
  /** Shield extras: reflect magic, block one debuff. */
  x?: string;
}

/** A combatant: the same shape for heroes and enemies, so the same rules apply to both. */
export interface Fighter {
  uid: number;
  side: 'hero' | 'enemy';
  memberId?: number;
  defId?: string;
  name: string;
  icon: string;
  level: number;
  hp: number;
  maxHp: number;
  attrs: Record<AttributeId, number>;
  /** Seconds until the next basic attack, per hand. */
  swing: number;
  offSwing: number;
  /** Full length of the current basic-attack timers, for the timer bars. */
  swingMax?: number;
  offSwingMax?: number;
  /** Wind-up or cast in progress. */
  cast: { ability: string; t: number; total: number; target: number } | null;
  cds: Record<string, number>;
  statuses: Status[];
  /** Threat this fighter holds toward each opponent, from things done to it (hits, taunts). */
  ev: Record<number, number>;
  dmgDone: number;
  /** The opponent it last attacked (used for holding). */
  target: number | null;
  /** Free counters for traits and passives. */
  n: Record<string, number>;
  dead: boolean;
}

export interface Combat {
  fighters: Fighter[];
  boss: boolean;
  time: number;
  participants: number[];
  salveCooldown: number;
  feed: string[];
  loot: Record<string, number>;
  gold: number;
  slain: string[];
  /** Initiate's analysed enemies, Scout's quarries. */
  analysed: number[];
  quarry: Record<number, number[]>;
  /** Fight-wide counters (Battle-hardened charges, Guardian Spirit uses...). */
  once: Record<string, number>;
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
  paid: boolean;
}

export type LogKind = 'info' | 'discover' | 'combat' | 'loot' | 'level' | 'danger' | 'craft';

export interface LogEntry {
  t: number;
  text: string;
  kind: LogKind;
  icon?: string;
}

export interface GameState {
  version: number;
  time: number;
  rng: number;
  gold: number;
  members: Member[];
  nextId: number;
  regions: Record<string, RegionState>;
  expedition: Expedition;
  orders: PartyOrders;
  /** Enemy types whose weaknesses the party has learned (Quarry, Analysis, or 10 kills reveal them). */
  known: string[];
  /** Kills per enemy type. */
  bestiary: Record<string, number>;
  inventory: Record<string, number>;
  seen: string[];
  craftQueue: CraftJob[];
  upgrades: Record<string, number>;
  log: LogEntry[];
  stats: { kills: number; bosses: number; gathered: number; crafted: number; wipes: number };
  won: boolean;
  lastSaved: number;
}
