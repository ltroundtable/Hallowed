// Derived combat stats. Heroes and enemies go through the same formulas (buildProfile).
import { ABILITIES } from '../data/abilities';
import { ARMOUR_BASES } from '../data/armour';
import { ATTRIBUTE_IDS } from '../data/attributes';
import { B } from '../data/balance';
import { CLASSES, SPEC_LEVELS, UPGRADE_LEVELS, ACTIVE_LEVELS, PASSIVE_LEVELS } from '../data/classes';
import { ENEMIES } from '../data/enemies';
import { ITEMS } from '../data/items';
import { SPECS } from '../data/specs';
import { gripOf, WEAPON_BASES } from '../data/weapons';
import type {
  ArmourBase, ArmourWeight, AttributeId, DamageType, Element, EquipSlot, Family, ItemDef, Member, Reach, Style, Tags, WeaponBase, Weights,
} from './types';

export interface Held {
  base: WeaponBase;
  tier: number;
  element?: Element;
  /** Base damage for this tier and grip. */
  dmg: number;
  interval: number;
  weights: Weights;
  types: DamageType[];
  two: boolean;
  spell: number;
  heal: number;
}

export interface Profile {
  attrs: Record<AttributeId, number>;
  level: number;
  maxHp: number;
  regen: number;
  classWeights: Weights;
  /** Main-hand weapon (null = fists). */
  main: Held | null;
  /** Off-hand weapon that attacks on its own (dual wielding, hand crossbow). */
  off: Held | null;
  /** Anything held in the off hand (shield, orb, weapon). */
  offItem: Held | null;
  shield: { chance: number; strength: number } | null;
  reach: Reach;
  style: Style;
  /** Scaling added to weapon hits: Σ (class + weapon weight) × attribute × B.scaling. */
  scale: number;
  offScale: number;
  spellPower: number;
  healPower: number;
  /** Basic attacks per second multiplier (Dexterity). */
  attackSpeed: number;
  /** Cast and wind-up speed multiplier (haste). */
  castSpeed: number;
  /** Cooldown multiplier (haste, class, gear), floored at B.cooldownFloor. */
  cdMult: number;
  crit: number;
  critDmg: number;
  armourPen: number;
  magicPen: number;
  armour: number;
  mr: number;
  evasion: number;
  accuracy: number;
  tenacity: number;
  armourWeight: ArmourWeight | null;
  armourTrait: string | null;
  traits: string[];
  hold: number;
  /** Baseline threat multiplier (class, Charisma, armour, specs), before reach. */
  threat: number;
  tags: Tags;
  specs: string[];
  specsUp: string[];
}

const FISTS: WeaponBase = {
  id: 'fists', name: 'Fists', family: 'fist', hands: 'pair', reach: 'melee', style: 'melee', types: ['bludgeoning'], typeMode: 'split',
  dmg: 0.5, interval: 1.7, weights: { str: 0.5, dex: 0.5 }, trait: 'none', traitName: '', traitDesc: '', icon: 'fist', material: 'metal',
};

export function heldFrom(item: ItemDef | undefined, twoHand: boolean, element?: Element): Held | null {
  const w = item?.weapon;
  if (!w) return null;
  const base = WEAPON_BASES[w.base];
  const grip = gripOf(base, twoHand);
  const bonus = w.bonus ?? 1;
  const el = w.element ?? element;
  const types = el ? base.types.map((t) => (t === 'force' ? el : t)) : base.types;
  return {
    base,
    tier: w.tier,
    element: el,
    dmg: B.tierDamage[w.tier] * grip.dmg * bonus,
    interval: grip.interval,
    weights: grip.weights,
    types,
    two: base.hands === 'two' || base.hands === 'pair' || (base.hands === 'versatile' && twoHand),
    spell: (base.spell ?? 0) * B.tierPower[w.tier] * bonus,
    heal: (base.heal ?? 0) * B.tierPower[w.tier] * bonus,
  };
}

function weighted(attrs: Record<AttributeId, number>, ...ws: Weights[]): number {
  let s = 0;
  for (const w of ws) for (const [a, v] of Object.entries(w) as [AttributeId, number][]) s += v * attrs[a];
  return s;
}

function addTags(into: Tags, from?: Tags) {
  if (from) Object.assign(into, from);
}

interface ProfileInput {
  attrs: Record<AttributeId, number>;
  level: number;
  classWeights: Weights;
  main: Held | null;
  offItem: Held | null;
  armour: { base: ArmourBase; tier: number; bonus: number } | null;
  threat: number;
  chaThreat: 1 | -1;
  hold: number;
  hpBase: number;
  hpMult: number;
  tags?: Tags;
  specs: string[];
  specsUp: string[];
}

export function buildProfile(p: ProfileInput): Profile {
  const a = p.attrs;
  const main = p.main;
  const offItem = p.offItem;
  const mainBase = main?.base ?? FISTS;
  const shieldBase = offItem?.base.block ? offItem.base : null;
  const off = offItem && !offItem.base.noAttack && !offItem.base.block ? offItem : null;
  const traits = [mainBase.trait, offItem?.base.trait].filter((t): t is string => !!t && t !== 'none');
  const armourW = p.armour ? B.armourWeight[p.armour.base.weight] : B.armourWeight.medium;
  const at = p.armour ? B.tierArmour[p.armour.tier] * p.armour.bonus : 0;

  const mainWeights = main?.weights ?? FISTS.weights;
  const casting = [main, offItem].filter((h): h is Held => !!h && h.spell > 0);
  const castWeights = casting.map((h) => h.weights);

  const haste = (a.dex + a.int) / 2;
  const castSpeed = (1 + haste * B.hastePerPoint) / (1 + armourW.slow + (shieldBase?.block?.slow ?? 0));
  let cdMult = 1 / (1 + haste * B.hastePerPoint);
  cdMult = Math.max(B.cooldownFloor, cdMult);

  let threat = p.threat * armourW.threat;
  threat *= 1 + p.chaThreat * Math.min(B.threat.chaMax, a.cha * B.threat.perCha);
  if (p.armour?.base.trait === 'quiet') threat *= 0.8;
  if (p.specs.includes('taunting')) threat *= 1.4;
  if (p.specs.includes('evasive')) threat *= 0.8;

  let hold = p.hold + (main?.base.hold ?? 0) + (shieldBase?.hold ?? 0);
  if (p.specs.includes('shielded')) hold += 1;
  if (p.specs.includes('protection')) hold += 1;

  let evasion = (2 / 3) * a.dex + (1 / 3) * a.awa + armourW.evasion + (shieldBase?.block?.evasion ?? 0);
  if (p.specs.includes('evasive')) evasion += 15;

  const tags: Tags = {};
  addTags(tags, p.tags);

  let shield = shieldBase?.block ? { chance: shieldBase.block.chance, strength: shieldBase.block.strength } : null;
  if (!shield && mainBase.trait === 'guarded_fists') shield = { chance: 0.15, strength: 0.4 };

  return {
    attrs: a,
    level: p.level,
    maxHp: Math.round((p.hpBase + B.hp.perEnd * a.end) * p.hpMult),
    regen: B.regenPerEnd * a.end,
    classWeights: p.classWeights,
    main,
    off,
    offItem,
    shield,
    reach: mainBase.reach,
    style: mainBase.style,
    scale: weighted(a, p.classWeights, mainWeights) * B.scaling,
    offScale: off ? weighted(a, p.classWeights, off.weights) * B.scaling : 0,
    spellPower: casting.reduce((s, h) => s + h.spell, 0) + weighted(a, p.classWeights, ...castWeights) * B.scaling + a.int * B.intPower,
    healPower: casting.reduce((s, h) => s + h.heal, 0) + a.awa * B.healPerAwa,
    attackSpeed: (1 + a.dex * B.attackSpeedPerDex) / (1 + armourW.slow + (shieldBase?.block?.slow ?? 0)),
    castSpeed,
    cdMult,
    crit: Math.min(B.crit.max, B.crit.base + B.crit.perPoint * ((2 / 3) * a.awa + (1 / 3) * a.dex)),
    critDmg: B.critDamage.base + B.critDamage.perStr * a.str,
    armourPen: B.armourPen * ((2 / 3) * a.str + (1 / 3) * a.dex),
    magicPen: B.magicPen * ((2 / 3) * a.awa + (1 / 3) * a.int),
    armour: p.armour ? p.armour.base.armour * at : 0,
    mr: (p.armour ? p.armour.base.mr * at : 0) + B.mrPerPoint * ((2 / 3) * a.end + (1 / 3) * a.int),
    evasion,
    accuracy: (2 / 3) * a.awa + (1 / 3) * a.dex,
    tenacity: (a.end + a.cha) / 2,
    armourWeight: p.armour?.base.weight ?? null,
    armourTrait: p.armour?.base.trait ?? null,
    traits,
    hold,
    threat,
    tags,
    specs: p.specs,
    specsUp: p.specsUp,
  };
}

// ---------- Heroes ----------

export function attrValues(m: Member): Record<AttributeId, number> {
  return Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, m.attributes[id]?.level ?? 1])) as Record<AttributeId, number>;
}

export function combatLevel(m: Member): number {
  const avg = ATTRIBUTE_IDS.reduce((s, id) => s + (m.attributes[id]?.level ?? 1), 0) / ATTRIBUTE_IDS.length;
  return Math.max(1, Math.floor(B.combatLevel.classWeight * m.level + B.combatLevel.attrWeight * avg));
}

export function setSlots(set: number): ['main' | 'main2' | 'main3', 'off' | 'off2' | 'off3'] {
  return set === 0 ? ['main', 'off'] : set === 1 ? ['main2', 'off2'] : ['main3', 'off3'];
}

/** Weapon sets this hero can use: 1, or 2 for a Squire (3 with Third Set). */
export function setCount(m: Member): number {
  if (m.classId !== 'squire') return 1;
  return m.level >= 100 ? 3 : 2;
}

export function heroProfile(m: Member, set = m.activeSet): Profile {
  const cls = CLASSES[m.classId];
  const [ms, os] = setSlots(set);
  const two = m.twoHand[set] ?? false;
  const main = heldFrom(m.equipment[ms] ? ITEMS[m.equipment[ms]!] : undefined, two);
  const offItem = heldFrom(m.equipment[os] ? ITEMS[m.equipment[os]!] : undefined, false);
  const armourItem = m.equipment.armor ? ITEMS[m.equipment.armor] : undefined;
  const armour = armourItem?.armour ? { base: ARMOUR_BASES[armourItem.armour.base], tier: armourItem.armour.tier, bonus: armourItem.armour.bonus ?? 1 } : null;
  const specs = m.picks.specs.filter((id) => specActive(id, main, offItem, armour?.base.weight ?? null));
  const specsUp = specs.filter((id) => isSpecUpgraded(m, id));
  return buildProfile({
    attrs: attrValues(m),
    level: combatLevel(m),
    classWeights: cls.weights,
    main,
    offItem,
    armour,
    threat: cls.threat,
    chaThreat: cls.chaThreat,
    hold: cls.hold,
    hpBase: B.hp.base,
    hpMult: 1,
    specs,
    specsUp,
  });
}

export function maxHp(m: Member): number {
  return heroProfile(m).maxHp;
}

// ---------- Enemies ----------

export function enemyTier(level: number): number {
  return level < 4 ? 0 : level < 10 ? 1 : level < 18 ? 2 : level < 26 ? 3 : 4;
}

export function enemyAttrs(defId: string, level: number): Record<AttributeId, number> {
  const d = ENEMIES[defId];
  const budget = (B.enemy.budget.base + B.enemy.budget.perLevel * level) * (d.boss ? B.enemy.bossBudget : 1);
  return Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, Math.max(1, Math.round((d.spread[id] ?? 0.02) * budget))])) as Record<AttributeId, number>;
}

export function enemyProfile(defId: string, level: number): Profile {
  const d = ENEMIES[defId];
  const tier = Math.max(1, enemyTier(level));
  const fake = (base: string): ItemDef => ({ id: base, name: base, icon: '', value: 0, kind: 'equipment', weapon: { base, tier } });
  const main = heldFrom(fake(d.weapon), WEAPON_BASES[d.weapon].hands === 'versatile', d.element);
  if (main && WEAPON_BASES[d.weapon].natural && WEAPON_BASES[d.weapon].types.every((t) => t !== 'force')) {
    main.types = WEAPON_BASES[d.weapon].types;
  }
  const offItem = d.offhand ? heldFrom(fake(d.offhand), false) : null;
  const armour = d.armour ? { base: ARMOUR_BASES[d.armour], tier, bonus: 1 } : null;
  return buildProfile({
    attrs: enemyAttrs(defId, level),
    level,
    classWeights: d.weights,
    main,
    offItem,
    armour,
    threat: d.threat ?? 1,
    chaThreat: 1,
    hold: B.hold,
    hpBase: B.enemy.hpBase,
    hpMult: d.hpMult * (d.boss ? B.enemy.bossHp : 1),
    tags: d.tags,
    specs: [],
    specsUp: [],
  });
}

// ---------- Class ladder ----------

export function knownActives(m: Member): string[] {
  const cls = CLASSES[m.classId];
  return cls.actives.filter((_, i) => m.level >= ACTIVE_LEVELS[i]);
}

/** The upgrade picked for an active, if any. */
export function abilityUpgrade(m: Member, abilityId: string): string | null {
  const i = CLASSES[m.classId].actives.indexOf(abilityId);
  return i >= 0 && m.level >= UPGRADE_LEVELS[i] ? m.picks.upgrades[i] ?? null : null;
}

export function hasPassive(m: Member, id: string): boolean {
  const i = CLASSES[m.classId].passives.findIndex((p) => p.id === id);
  return i >= 0 && m.level >= PASSIVE_LEVELS[i];
}

export function passiveUpgraded(m: Member, id: string): boolean {
  return m.level >= 95 && m.picks.passiveUpgrade === id && hasPassive(m, id);
}

export function hasCapstone(m: Member): boolean {
  return m.level >= 75;
}

export function hasCapstoneUpgrade(m: Member): boolean {
  return m.level >= 100;
}

export function isSpecUpgraded(m: Member, specId: string): boolean {
  return m.picks.specUpgraded && m.picks.specs[0] === specId;
}

/** Specialisations the hero can still pick, and whether a pick is due. */
export function specChoiceDue(m: Member): 'first' | 'second' | 'third' | null {
  const n = m.picks.specs.length + (m.picks.specUpgraded ? 1 : 0);
  if (m.level >= SPEC_LEVELS[0] && n === 0) return 'first';
  if (m.level >= SPEC_LEVELS[1] && n === 1) return 'second';
  if (m.level >= SPEC_LEVELS[2] && n === 2) return 'third';
  return null;
}

export function specActive(id: string, main: Held | null, off: Held | null, armour: ArmourWeight | null): boolean {
  const meleeMain = !!main && main.base.reach === 'melee';
  switch (id) {
    case 'duelist':
      return meleeMain && !main!.two && !off;
    case 'dual_wielder':
      return meleeMain && !!off && !off.base.noAttack && !off.base.block && off.base.reach === 'melee';
    case 'heavy_weapons':
      return meleeMain && main!.two && main!.base.family !== 'fist';
    case 'sharpshooter':
      return !!main && main.base.reach === 'ranged' && !main.base.thrown && main.base.style === 'ranged';
    case 'thrower':
      return !!main?.base.thrown;
    case 'unarmed':
      return !main || main.base.family === 'fist';
    case 'shielded':
      return !!off?.base.block;
    case 'protection':
    case 'spellblade':
      return meleeMain;
    case 'evasive':
      return armour !== 'heavy';
    case 'lancer':
      return main?.base.family === 'polearms';
    default:
      return true;
  }
}

/** Weapon families the hero may use: class list, plus what their specialisations open. */
export function allowedFamilies(m: Member): Family[] {
  const fams = new Set<Family>(CLASSES[m.classId].weapons);
  for (const s of m.picks.specs) for (const f of SPECS[s]?.opens ?? []) fams.add(f);
  return [...fams];
}

export function meetsReq(m: Member, item: ItemDef): boolean {
  if (!item.req) return true;
  return item.req.attrs.some((a) => (m.attributes[a]?.level ?? 1) >= item.req!.value);
}

/** Why this hero can't put this item in this slot, or null if they can. */
export function equipBlocker(m: Member, item: ItemDef, slot: EquipSlot): string | null {
  if (item.slot === 'tool') return slot === 'tool' ? null : 'Tools go in the tool slot.';
  if (item.slot === 'armor') {
    if (slot !== 'armor') return 'Armour goes in the armour slot.';
    const base = ARMOUR_BASES[item.armour!.base];
    if (!CLASSES[m.classId].armour.includes(base.weight)) return `${CLASSES[m.classId].name}s can’t wear ${base.weight} armour.`;
    if (!meetsReq(m, item)) return `Needs ${item.req!.attrs.map((a) => a.toUpperCase()).join(' or ')} ${item.req!.value}.`;
    return null;
  }
  if (item.slot !== 'weapon' || !item.weapon) return 'Can’t equip that.';
  const base = WEAPON_BASES[item.weapon.base];
  const setIdx = slot === 'main' || slot === 'off' ? 0 : slot === 'main2' || slot === 'off2' ? 1 : slot === 'main3' || slot === 'off3' ? 2 : -1;
  if (setIdx < 0) return 'Weapons go in a weapon slot.';
  if (setIdx >= setCount(m)) return setIdx === 1 ? 'Only a Squire carries a second weapon set.' : 'The third set comes with Third Set (Squire 100).';
  if (!base.common && !allowedFamilies(m).includes(base.family)) return `${CLASSES[m.classId].name}s can’t use ${base.family}.`;
  if (!meetsReq(m, item)) return `Needs ${item.req!.attrs.map((a) => a.toUpperCase()).join(' or ')} ${item.req!.value}.`;
  const isOff = slot.startsWith('off');
  if (isOff) {
    const okOff = base.hands === 'off' || base.trait === 'off_hand_shot' || (base.hands === 'one' && base.reach === 'melee' && !base.thrown);
    if (!okOff) return `${base.name}s can’t go in the off hand.`;
    const [ms] = setSlots(setIdx);
    const mainId = m.equipment[ms];
    const mainBase = mainId ? WEAPON_BASES[ITEMS[mainId].weapon!.base] : null;
    if (mainBase && (mainBase.hands === 'two' || mainBase.hands === 'pair' || (mainBase.hands === 'versatile' && m.twoHand[setIdx]))) return 'The main hand needs both hands.';
  } else if (base.hands === 'off') {
    return `${base.name}s only go in the off hand.`;
  }
  return null;
}

/** Ability names the hero has learned, in ladder order. */
export function abilityName(id: string): string {
  return ABILITIES[id]?.name ?? id;
}
