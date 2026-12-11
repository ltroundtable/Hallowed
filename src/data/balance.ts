// Numbers v1. Every combat formula's constants live here so they can be tuned in one place.
// docs/numbers.md is generated from this file and the data tables (npm run numbers).

export const B = {
  // ---- Attributes and levels ----
  /** Attribute XP needed for the next point: base + mult × value^pow. */
  attrXp: { base: 10, mult: 4, pow: 1.6 },
  /** Class XP needed for the next class level. */
  classXp: { base: 20, mult: 28, pow: 1.7 },
  /** One "unit" in the training map, in attribute XP. */
  xpUnit: 3,
  /** Enemy-level factor: (enemy combat level ÷ hero combat level), clamped. */
  levelFactor: { min: 0.2, max: 1.5 },
  /** Class XP per attribute XP; main attribute counts 1.5. */
  classShare: 1,
  classShareMain: 1.5,
  /** Class XP for winning a fight, per enemy: base + perLevel × enemy level (bosses ×bossMult). */
  winXp: { base: 4, perLevel: 2.5, bossMult: 6 },
  combatLevel: { classWeight: 0.6, attrWeight: 0.4 },
  cap: 100,
  /** Share of a gathering action's skill XP that trains its attribute (gathering is slow). */
  gatherAttrShare: 0.15,
  craftAttrShare: 0.15,

  // ---- Combat stats ----
  hp: { base: 90, perEnd: 10 },
  /** HP regen per second in a fight, per point of Endurance. */
  regenPerEnd: 0.04,
  /** Damage per weighted attribute point: (class weight + weapon weight) × attribute × this. */
  scaling: 0.5,
  /** Every hero's magical attack power gets this much per point of Intellect on top of weights. */
  intPower: 0.2,
  /** Healing power per point of Awareness. */
  healPerAwa: 0.8,
  attackSpeedPerDex: 0.005,
  /** Haste rating = DEX ½ + INT ½; cast times and cooldowns divide by (1 + rating × this). */
  hastePerPoint: 0.005,
  cooldownFloor: 0.5,
  crit: { base: 0.05, perPoint: 0.0025, max: 0.75 },
  critDamage: { base: 1.5, perStr: 0.0075 },
  /** Flat pen per weighted point. */
  armourPen: 0.3,
  magicPen: 0.3,
  /** Magic resistance from END ⅔ / INT ⅓, per weighted point. */
  mrPerPoint: 0.4,
  /** Mitigation: damage × 100 / (100 + effective armour). */
  mitigation: 100,
  /** Hit chance = base + (accuracy − evasion) × perPoint, clamped. Magic can't be dodged. */
  hit: { base: 0.92, perPoint: 0.004, min: 0.6, max: 0.99 },
  tenacity: { resistMax: 0.35, resistHalf: 80, durationHalf: 100 },
  triangle: 0.15,
  tag: { weak: 2, resist: 0.5, immune: 0 },
  /** Variance on every hit: ×(1 − v … 1 + v). */
  variance: 0.12,
  /** Ranged attackers held in melee hit for less unless they throw. */
  rangedInMelee: 0.8,
  /** Off-hand melee weapons without Dual Wielder: damage, slower swings. */
  offHand: { dmg: 0.5, interval: 1.5 },
  dualWield: { dmg: 0.8 },
  /** Spell bases grow with class level: base × (1 + this × (class level − 1)). */
  spellBaseGrowth: 0.05,
  /** Arsenal swap costs this much time. */
  swapTime: 1,

  // ---- Armour weights ----
  armourWeight: {
    light: { evasion: 6, slow: 0, threat: 0.9 },
    medium: { evasion: 0, slow: 0, threat: 1 },
    heavy: { evasion: -10, slow: 0.08, threat: 1.25 },
  },
  /** Armour traits: "sometimes" and "often" glance-off chances. */
  glance: { sometimes: 0.15, often: 0.3 },

  // ---- Gear tiers ----
  /** Base damage of a Medium weapon, and spell/heal power of a Medium casting weapon, per tier. */
  tierDamage: [4, 6, 12, 20, 30],
  tierPower: [3, 5, 10, 17, 26],
  tierArmour: [0.6, 1, 2, 3.2, 4.6],
  /** Attribute needed in the weapon's main attribute to equip each tier. */
  weaponReq: [0, 0, 8, 16, 24],
  armourReq: [0, 0, 5, 10, 16],
  elementalReq: 4,

  // ---- Threat ----
  threat: {
    base: 10,
    melee: 1.5,
    ranged: 0.7,
    classLow: 0.7,
    classNormal: 1,
    classHigh: 1.6,
    /** Charisma moves baseline threat by this much per point, in the class's direction. */
    perCha: 0.004,
    chaMax: 0.4,
    /** Damage share: threat += share × this. Above ~30% pulls more than normal, above ~60% more than a tank. */
    share: 40,
    /** Being hit: threat on the attacker += (damage ÷ own max HP) × this. */
    hurt: 30,
    heal: 20,
    kill: 8,
    taunt: 40,
    crit: 2,
    /** Event threat fades by this fraction per second. */
    decay: 0.08,
    /** An enemy that slipped past the holders draws this much from ranged heroes and melee damage dealers. */
    slipped: 15,
    focus: 12,
    protect: 15,
  },
  /** Melee fighters each hold this many melee attackers. */
  hold: 1,

  // ---- Statuses ----
  status: {
    stun: 1.5,
    knockdown: 1.5,
    slow: 0.3,
    bleedShare: 0.3,
    poisonShare: 0.2,
    burnShare: 0.3,
    armourBreak: 0.3,
    mrStrip: 0.3,
  },

  // ---- Enemies ----
  enemy: {
    /** Attribute budget at a level: base + perLevel × level, spread by the enemy's weights. */
    budget: { base: 4, perLevel: 6 },
    /** Enemy HP = (hpBase + hp.perEnd × END) × the enemy's hpMult. */
    hpBase: 50,
    bossLevel: 4,
    bossHp: 7,
    /** Bosses get this much more attribute budget. */
    bossBudget: 2,
  },
  /** Ambush size: party − 1 enemies at most until `fullAt`% explored, party until `extraAt`%, then party + 1. */
  encounter: { maxEnemies: 5, fullAt: 25, extraAt: 50 },
} as const;

/** Relative words from the design tables, as numbers. */
export const REL = {
  veryLow: 0.5,
  low: 0.7,
  lowMed: 0.85,
  med: 1,
  medHigh: 1.15,
  high: 1.3,
  veryHigh: 1.5,
} as const;

/** Attack intervals (seconds) for the speed words. */
export const SPEED = {
  veryFast: 1.4,
  fast: 1.7,
  normal: 2,
  slow: 2.5,
  verySlow: 3,
} as const;

export const TIER_NAMES = {
  metal: ['Worn', 'Copper', 'Iron', 'Silver', 'Moonsteel'],
  wood: ['Worn', 'Oak', 'Pine', 'Willow', 'Ghostwood'],
  light: ['Worn', 'Homespun', 'Fine', 'Wispweave', 'Shroudweave'],
  medium: ['Worn', 'Hide', 'Toughened', 'Fenhide', 'Gravehide'],
  heavy: ['Worn', 'Copper', 'Iron', 'Silver', 'Moonsteel'],
} as const;

export const TIER_COLORS = ['#a39a8c', '#d9824a', '#aab3bd', '#e2e8f0', '#9fb6ff'];
export const WOOD_COLORS = ['#a39a8c', '#b9804a', '#d4a96a', '#a3b86e', '#c8d6e0'];
