import type { ArmourBase, AttributeId, Element, ItemDef, WeaponBase } from '../engine/types';
import { ARMOUR_BASE_LIST, ARMOUR_BASES } from './armour';
import { B, TIER_COLORS, TIER_NAMES, WOOD_COLORS } from './balance';
import { mainAttrs, WEAPON_BASE_LIST, WEAPON_BASES } from './weapons';

const resources: ItemDef[] = [
  // --- Whispering Woods ---
  { id: 'oak_log', name: 'Oak Log', icon: 'log', color: '#b9804a', value: 2, kind: 'resource' },
  { id: 'berries', name: 'Wild Berries', icon: 'elderberry', color: '#9a7fe6', value: 1, kind: 'resource' },
  { id: 'trout', name: 'River Trout', icon: 'salmon', color: '#e89a8a', value: 3, kind: 'resource' },
  { id: 'copper_ore', name: 'Copper Ore', icon: 'ore', color: '#d9824a', value: 3, kind: 'resource' },
  { id: 'healroot', name: 'Healroot', icon: 'herbs-bundle', color: '#7cc47f', value: 4, kind: 'resource' },
  { id: 'hide', name: 'Beast Hide', icon: 'animal-hide', color: '#b08560', value: 4, kind: 'resource' },
  { id: 'thornback_tusk', name: 'Thornback Tusk', icon: 'boar-tusks', color: '#e8dcc0', value: 40, kind: 'resource' },
  // --- Stonefall Hills ---
  { id: 'pine_log', name: 'Pine Log', icon: 'half-log', color: '#d4a96a', value: 5, kind: 'resource' },
  { id: 'iron_ore', name: 'Iron Ore', icon: 'ore', color: '#aab3bd', value: 7, kind: 'resource' },
  { id: 'coal', name: 'Coal', icon: 'coal-pile', color: '#8f8a99', value: 5, kind: 'resource' },
  { id: 'sage', name: 'Mountain Sage', icon: 'sprout', color: '#a8cf8e', value: 7, kind: 'resource' },
  { id: 'harpy_feather', name: 'Harpy Feather', icon: 'feather', color: '#d9c9ef', value: 8, kind: 'resource' },
  { id: 'golem_core', name: 'Golem Core', icon: 'mineral-heart', color: '#5fc7d6', value: 90, kind: 'resource' },
  // --- Mirelake Fens ---
  { id: 'willow_log', name: 'Willow Log', icon: 'wood-pile', color: '#a3b86e', value: 10, kind: 'resource' },
  { id: 'silver_ore', name: 'Silver Ore', icon: 'ore', color: '#e2e8f0', value: 14, kind: 'resource' },
  { id: 'glowcap', name: 'Glowcap', icon: 'spotted-mushroom', color: '#6fd6e8', value: 12, kind: 'resource' },
  { id: 'mire_eel', name: 'Mire Eel', icon: 'eel', color: '#7fae8c', value: 11, kind: 'resource' },
  { id: 'wisp_essence', name: 'Wisp Essence', icon: 'drop', color: '#9fe0ff', value: 16, kind: 'resource' },
  { id: 'hag_eye', name: "Hag's Eye", icon: 'eyeball', color: '#cfe07a', value: 160, kind: 'resource' },
  // --- Hallowed Crypts ---
  { id: 'ghostwood', name: 'Ghostwood', icon: 'dead-wood', color: '#c8d6e0', value: 20, kind: 'resource' },
  { id: 'moonstone', name: 'Moonstone', icon: 'crystal-cluster', color: '#9fb6ff', value: 26, kind: 'resource' },
  { id: 'grave_moss', name: 'Grave Moss', icon: 'clover', color: '#86b894', value: 22, kind: 'resource' },
  { id: 'ectoplasm', name: 'Ectoplasm', icon: 'slime', color: '#b6f0a0', value: 28, kind: 'resource' },
  { id: 'hollow_crown', name: 'Hollow Crown', icon: 'crenel-crown', color: '#f2d479', value: 1000, kind: 'resource' },
];

const tools: ItemDef[] = [
  { id: 'copper_pickaxe', name: 'Copper Pickaxe', icon: 'war-pick', color: '#d9824a', value: 25, kind: 'equipment', slot: 'tool', tool: { skill: 'mining', mult: 1.3 } },
  { id: 'copper_hatchet', name: 'Copper Hatchet', icon: 'hatchet', color: '#d9824a', value: 25, kind: 'equipment', slot: 'tool', tool: { skill: 'woodcutting', mult: 1.3 } },
  { id: 'oak_rod', name: 'Oak Fishing Rod', icon: 'fishing-pole', color: '#b9804a', value: 20, kind: 'equipment', slot: 'tool', tool: { skill: 'fishing', mult: 1.3 } },
  { id: 'hide_satchel', name: "Forager's Satchel", icon: 'knapsack', color: '#b08560', value: 20, kind: 'equipment', slot: 'tool', tool: { skill: 'foraging', mult: 1.3 } },
  { id: 'crafting_kit', name: 'Tinker Kit', icon: 'toolbox', color: '#d9824a', value: 30, kind: 'equipment', slot: 'tool', tool: { skill: 'crafting', mult: 1.3 } },
  { id: 'iron_pickaxe', name: 'Iron Pickaxe', icon: 'war-pick', color: '#aab3bd', value: 90, kind: 'equipment', slot: 'tool', tool: { skill: 'mining', mult: 1.6 } },
  { id: 'iron_hatchet', name: 'Iron Hatchet', icon: 'hatchet', color: '#aab3bd', value: 90, kind: 'equipment', slot: 'tool', tool: { skill: 'woodcutting', mult: 1.6 } },
  { id: 'pine_rod', name: 'Pine Fishing Rod', icon: 'fishing-pole', color: '#d4a96a', value: 80, kind: 'equipment', slot: 'tool', tool: { skill: 'fishing', mult: 1.6 } },
  { id: 'iron_sickle', name: 'Iron Sickle', icon: 'sickle', color: '#aab3bd', value: 80, kind: 'equipment', slot: 'tool', tool: { skill: 'foraging', mult: 1.6 } },
  { id: 'iron_tools', name: 'Artisan Tools', icon: 'gear-hammer', color: '#aab3bd', value: 110, kind: 'equipment', slot: 'tool', tool: { skill: 'crafting', mult: 1.6 } },
  { id: 'silver_pickaxe', name: 'Silver Pickaxe', icon: 'war-pick', color: '#e2e8f0', value: 300, kind: 'equipment', slot: 'tool', tool: { skill: 'mining', mult: 2 } },
  { id: 'silver_hatchet', name: 'Silver Hatchet', icon: 'hatchet', color: '#e2e8f0', value: 300, kind: 'equipment', slot: 'tool', tool: { skill: 'woodcutting', mult: 2 } },
  { id: 'willow_rod', name: 'Willow Fishing Rod', icon: 'fishing-pole', color: '#a3b86e', value: 260, kind: 'equipment', slot: 'tool', tool: { skill: 'fishing', mult: 2 } },
  { id: 'silver_sickle', name: 'Silver Sickle', icon: 'sickle', color: '#e2e8f0', value: 260, kind: 'equipment', slot: 'tool', tool: { skill: 'foraging', mult: 2 } },
];

const consumables: ItemDef[] = [
  { id: 'healing_salve', name: 'Healing Salve', icon: 'round-potion', color: '#e8766c', value: 12, kind: 'consumable', consumable: { type: 'salve', heal: 0.35 }, desc: 'Used mid-fight on an ally below 40% HP.' },
  { id: 'sage_tonic', name: 'Sage Tonic', icon: 'bubbling-flask', color: '#a8cf8e', value: 30, kind: 'consumable', consumable: { type: 'salve', heal: 0.6 }, desc: 'Used mid-fight on an ally below 40% HP.' },
  { id: 'glow_elixir', name: 'Glowcap Elixir', icon: 'magic-potion', color: '#6fd6e8', value: 70, kind: 'consumable', consumable: { type: 'salve', heal: 1 }, desc: 'Used mid-fight on an ally below 40% HP.' },
  { id: 'grilled_trout', name: 'Grilled Trout', icon: 'fried-fish', color: '#e0a24a', value: 8, kind: 'consumable', consumable: { type: 'food', heal: 0.3 }, desc: 'Eaten between fights by the expedition.' },
  { id: 'berry_tart', name: 'Berry Tart', icon: 'pie-slice', color: '#b78ae6', value: 10, kind: 'consumable', consumable: { type: 'food', heal: 0.35 }, desc: 'Eaten between fights by the expedition.' },
  { id: 'smoked_eel', name: 'Smoked Eel', icon: 'fish-cooked', color: '#c98a5a', value: 30, kind: 'consumable', consumable: { type: 'food', heal: 0.6 }, desc: 'Eaten between fights by the expedition.' },
];

/** Special ammunition: fired through tactics, one per shot. */
const ammo: ItemDef[] = [
  { id: 'fire_arrow', name: 'Fire Arrows', icon: 'flaming-arrow', color: '#ff9a4a', value: 3, kind: 'consumable', ammo: { for: 'bows', type: 'fire', effect: 'burn' }, desc: 'Bows. Adds 40% fire damage and a burn.' },
  { id: 'frost_arrow', name: 'Frost Arrows', icon: 'frozen-arrow', color: '#9fe0ff', value: 3, kind: 'consumable', ammo: { for: 'bows', type: 'water', effect: 'slow' }, desc: 'Bows. Adds 40% water damage and slows.' },
  { id: 'blessed_arrow', name: 'Blessed Arrows', icon: 'winged-arrow', color: '#f2d479', value: 4, kind: 'consumable', ammo: { for: 'bows', type: 'light', effect: 'holy' }, desc: 'Bows. Adds 40% light damage.' },
  { id: 'bodkin_arrow', name: 'Bodkin Arrows', icon: 'arrowhead', color: '#aab3bd', value: 3, kind: 'consumable', ammo: { for: 'bows', type: 'piercing', effect: 'pierce' }, desc: 'Bows. Ignores half the target’s armour.' },
  { id: 'venom_bolt', name: 'Venom Bolts', icon: 'striking-arrows', color: '#9fd66f', value: 4, kind: 'consumable', ammo: { for: 'crossbows', type: 'piercing', effect: 'poison' }, desc: 'Crossbows. Adds a strong poison.' },
  { id: 'incendiary_bolt', name: 'Incendiary Bolts', icon: 'flaming-arrow', color: '#ff7a4a', value: 4, kind: 'consumable', ammo: { for: 'crossbows', type: 'fire', effect: 'burn' }, desc: 'Crossbows. Adds 40% fire damage and a burn.' },
  { id: 'fire_pot', name: 'Clay Fire Pots', icon: 'fire-bomb', color: '#ff8a4a', value: 4, kind: 'consumable', ammo: { for: 'launchers', type: 'fire', effect: 'splash' }, desc: 'Slings. Fire damage that splashes to every enemy.' },
  { id: 'venom_dart', name: 'Venom Darts', icon: 'dart', color: '#9fd66f', value: 4, kind: 'consumable', ammo: { for: 'launchers', type: 'piercing', effect: 'venom' }, desc: 'Blowguns. Poison that also halves healing on the target.' },
];

// ---------- Generated weapons and armour ----------

const TIER_VALUE = [5, 20, 80, 240, 700];

function slug(s: string) {
  return s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export function weaponItemId(base: WeaponBase, tier: number): string {
  return `${slug(TIER_NAMES[base.material][tier])}_${base.id}`;
}

function weaponItem(base: WeaponBase, tier: number): ItemDef {
  const prefix = TIER_NAMES[base.material][tier];
  const colors = base.material === 'wood' ? WOOD_COLORS : TIER_COLORS;
  const two = base.hands === 'two' || base.hands === 'pair';
  return {
    id: weaponItemId(base, tier),
    name: `${prefix} ${base.name}`,
    icon: base.icon,
    color: colors[tier],
    value: Math.round(TIER_VALUE[tier] * (two ? 1.4 : 1)),
    kind: 'equipment',
    slot: 'weapon',
    weapon: { base: base.id, tier },
    req: B.weaponReq[tier] > 0 ? { attrs: mainAttrs(base.weights), value: B.weaponReq[tier] } : undefined,
  };
}

const ARMOUR_REQ: Record<ArmourBase['weight'], AttributeId[]> = {
  light: ['int', 'awa', 'cha'],
  medium: ['dex'],
  heavy: ['end'],
};

export function armourItemId(base: ArmourBase, tier: number): string {
  return `${slug(TIER_NAMES[base.weight][tier])}_${base.id}`;
}

function armourItem(base: ArmourBase, tier: number): ItemDef {
  return {
    id: armourItemId(base, tier),
    name: `${TIER_NAMES[base.weight][tier]} ${base.name}`,
    icon: base.icon,
    color: TIER_COLORS[tier],
    value: Math.round(TIER_VALUE[tier] * 1.3),
    kind: 'equipment',
    slot: 'armor',
    armour: { base: base.id, tier },
    req: B.armourReq[tier] > 0 ? { attrs: ARMOUR_REQ[base.weight], value: B.armourReq[tier] } : undefined,
  };
}

/** Starter gear (tier 0, "Worn"); never crafted. */
export const STARTER_WEAPONS = ['longsword', 'shortbow', 'round_shield', 'scholars_staff', 'pilgrims_staff', 'lute', 'dagger', 'club'];
export const STARTER_ARMOUR = ['leather_armour', 'chain_mail', 'robes', 'vestments', 'performers_garb'];

const weapons: ItemDef[] = [];
for (const base of WEAPON_BASE_LIST) {
  if (STARTER_WEAPONS.includes(base.id)) weapons.push(weaponItem(base, 0));
  for (let t = 1; t <= 4; t++) weapons.push(weaponItem(base, t));
}
const armours: ItemDef[] = [];
for (const base of ARMOUR_BASE_LIST) {
  if (STARTER_ARMOUR.includes(base.id)) armours.push(armourItem(base, 0));
  for (let t = 1; t <= 4; t++) armours.push(armourItem(base, t));
}

/** Boss-material uniques kept from earlier versions. */
const uniques: ItemDef[] = [
  { ...weaponItem(WEAPON_BASES.battleaxe, 1), id: 'tusk_battleaxe', name: 'Tusk Battleaxe', icon: 'battered-axe', color: '#e8dcc0', value: 90, weapon: { base: 'battleaxe', tier: 1, bonus: 1.4 }, req: { attrs: ['str'], value: 4 } },
  { ...armourItem(ARMOUR_BASES.plate_armour, 4), id: 'hallowed_plate', name: 'Hallowed Plate', icon: 'chest-armor', color: '#f2d479', value: 1000, armour: { base: 'plate_armour', tier: 4, bonus: 1.2 } },
];

const list: ItemDef[] = [...resources, ...weapons, ...uniques, ...armours, ...tools, ...consumables, ...ammo];

const base: Record<string, ItemDef> = Object.fromEntries(list.map((i) => [i.id, i]));

// ---------- Elemental versions ----------

export const ELEMENTS: Element[] = ['earth', 'water', 'air', 'fire', 'light', 'dark', 'psychic'];
export const ELEMENT_INFO: Record<Element, { name: string; color: string; essence: string }> = {
  earth: { name: 'Earthen', color: '#c9b07a', essence: 'sage' },
  water: { name: 'Tidal', color: '#6fb3e8', essence: 'mire_eel' },
  air: { name: 'Gale', color: '#d9e8ef', essence: 'harpy_feather' },
  fire: { name: 'Ember', color: '#ff8a4a', essence: 'coal' },
  light: { name: 'Radiant', color: '#f2d479', essence: 'moonstone' },
  dark: { name: 'Shadow', color: '#8a6fb3', essence: 'grave_moss' },
  psychic: { name: 'Mindful', color: '#e07ad6', essence: 'glowcap' },
};

/** Casting weapons (staffs, implements, caster melee) of tier 2+ can be infused with an element. */
export function canInfuse(it: ItemDef | undefined): boolean {
  if (!it?.weapon || it.weapon.element || it.weapon.tier < 2) return false;
  const b = WEAPON_BASES[it.weapon.base];
  return b.style === 'magic' && b.types.includes('force');
}

function elementalVariant(id: string): ItemDef | undefined {
  const [baseId, el] = id.split('@') as [string, Element];
  const it = base[baseId];
  if (!it || !canInfuse(it) || !ELEMENT_INFO[el]) return undefined;
  const info = ELEMENT_INFO[el];
  return {
    ...it,
    id,
    name: `${info.name} ${it.name}`,
    color: info.color,
    value: Math.round(it.value * 1.5),
    weapon: { ...it.weapon!, element: el },
    req: it.req ? { ...it.req, value: it.req.value + B.elementalReq } : undefined,
  };
}

const variants: Record<string, ItemDef> = {};

/** Every item, including elemental versions ("iron_scholars_staff@fire"), which are built on first use. */
export const ITEMS: Record<string, ItemDef> = new Proxy(base, {
  get(target, key) {
    if (typeof key !== 'string') return undefined;
    if (key in target) return target[key];
    if (key.includes('@')) return (variants[key] ??= elementalVariant(key)!);
    return undefined;
  },
  has(target, key) {
    return typeof key === 'string' && (key in target || (key.includes('@') && !!elementalVariant(key)));
  },
});
export const ITEM_LIST = list;
