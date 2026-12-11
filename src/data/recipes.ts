import type { AttributeId, Element, RecipeDef } from '../engine/types';
import { ARMOUR_BASE_LIST } from './armour';
import { armourItemId, canInfuse, ELEMENT_INFO, ITEMS, weaponItemId } from './items';
import { FAMILY_NAMES, WEAPON_BASE_LIST } from './weapons';

const r = (output: string, inputs: Record<string, number>, time: number, level: number, xp: number, group: string, attr?: AttributeId, qty = 1): RecipeDef => ({
  id: output, output, qty, inputs, time, level, xp, group, attr,
});

const TIME = [0, 10, 20, 30, 45];
const LEVEL = [0, 1, 5, 10, 15];
const XP = [0, 12, 35, 70, 150];

/** Materials per tier: [main, wood, extra]. */
const METAL = [
  null,
  { main: 'copper_ore', wood: 'oak_log', extra: null },
  { main: 'iron_ore', wood: 'pine_log', extra: 'coal' },
  { main: 'silver_ore', wood: 'willow_log', extra: 'coal' },
  { main: 'moonstone', wood: 'ghostwood', extra: 'silver_ore' },
] as const;
const WOOD = [null, ['oak_log', 'hide'], ['pine_log', 'harpy_feather'], ['willow_log', 'wisp_essence'], ['ghostwood', 'ectoplasm']] as const;
const QTY_MAIN = [0, 6, 14, 24, 36];
const QTY_WOOD = [0, 2, 4, 7, 10];
const QTY_EXTRA = [0, 0, 6, 10, 14];

function scaled(inputs: Record<string, number>, mult: number) {
  return Object.fromEntries(Object.entries(inputs).map(([k, q]) => [k, Math.max(1, Math.round(q * mult))]));
}

const generated: RecipeDef[] = [];
for (const base of WEAPON_BASE_LIST) {
  const size = base.hands === 'two' || base.hands === 'pair' ? 1.5 : base.hands === 'off' && !base.block ? 0.8 : 1;
  for (let t = 1; t <= 4; t++) {
    let inputs: Record<string, number>;
    if (base.material === 'metal') {
      const m = METAL[t]!;
      inputs = { [m.main]: QTY_MAIN[t], [m.wood]: QTY_WOOD[t] };
      if (m.extra) inputs[m.extra] = QTY_EXTRA[t];
    } else {
      const [wood, extra] = WOOD[t]!;
      inputs = { [wood]: QTY_MAIN[t], [extra]: Math.ceil(QTY_MAIN[t] / 3) };
    }
    const out = weaponItemId(base, t);
    generated.push(
      r(out, scaled(inputs, size), TIME[t], LEVEL[t] + (size > 1 ? 1 : 0), XP[t], FAMILY_NAMES[base.family], base.material === 'metal' ? 'str' : 'dex'),
    );
  }
}

const ARMOUR_MATS: Record<string, Record<string, number>[]> = {
  light: [{}, { healroot: 4, hide: 3 }, { sage: 8, harpy_feather: 6 }, { glowcap: 12, wisp_essence: 8 }, { grave_moss: 16, ectoplasm: 12 }],
  medium: [{}, { hide: 6, copper_ore: 2 }, { hide: 14, iron_ore: 6 }, { hide: 24, silver_ore: 8 }, { hide: 30, moonstone: 10 }],
  heavy: [{}, { copper_ore: 10, hide: 3 }, { iron_ore: 24, coal: 10, hide: 6 }, { silver_ore: 36, coal: 14, hide: 8 }, { moonstone: 44, silver_ore: 16 }],
};
const ARMOUR_GROUP = { light: 'Light armour', medium: 'Medium armour', heavy: 'Heavy armour' };
for (const base of ARMOUR_BASE_LIST) {
  for (let t = 1; t <= 4; t++) {
    generated.push(r(armourItemId(base, t), ARMOUR_MATS[base.weight][t], TIME[t] + 5, LEVEL[t] + 1, XP[t] + 5, ARMOUR_GROUP[base.weight], base.weight === 'heavy' ? 'str' : 'dex'));
  }
}

const list: RecipeDef[] = [
  // Food (cooking: Charisma) and salves (alchemy: Intellect)
  r('grilled_trout', { trout: 2, oak_log: 1 }, 4, 1, 4, 'Food & salves', 'cha', 2),
  r('berry_tart', { berries: 4, oak_log: 1 }, 4, 1, 4, 'Food & salves', 'cha', 2),
  r('healing_salve', { healroot: 2, berries: 2 }, 6, 2, 6, 'Food & salves', 'int', 2),
  r('sage_tonic', { sage: 3, healroot: 2 }, 10, 5, 14, 'Food & salves', 'int', 2),
  r('smoked_eel', { mire_eel: 2, willow_log: 1 }, 8, 9, 14, 'Food & salves', 'cha', 2),
  r('glow_elixir', { glowcap: 3, sage: 2 }, 14, 10, 24, 'Food & salves', 'int', 2),
  // Tools
  r('copper_hatchet', { copper_ore: 4, oak_log: 3 }, 10, 1, 12, 'Tools', 'str'),
  r('copper_pickaxe', { copper_ore: 4, oak_log: 3 }, 10, 1, 12, 'Tools', 'str'),
  r('oak_rod', { oak_log: 5, berries: 2 }, 8, 1, 10, 'Tools', 'dex'),
  r('hide_satchel', { hide: 3, oak_log: 2 }, 8, 1, 10, 'Tools', 'dex'),
  r('crafting_kit', { copper_ore: 3, oak_log: 3, hide: 1 }, 10, 1, 12, 'Tools', 'str'),
  r('iron_pickaxe', { iron_ore: 12, coal: 6, pine_log: 6 }, 18, 5, 30, 'Tools', 'str'),
  r('iron_hatchet', { iron_ore: 12, coal: 6, pine_log: 6 }, 18, 5, 30, 'Tools', 'str'),
  r('pine_rod', { pine_log: 16, harpy_feather: 2 }, 16, 5, 28, 'Tools', 'dex'),
  r('iron_sickle', { iron_ore: 10, coal: 4, pine_log: 4 }, 16, 5, 28, 'Tools', 'str'),
  r('iron_tools', { iron_ore: 16, coal: 8, pine_log: 8 }, 22, 6, 40, 'Tools', 'str'),
  r('silver_pickaxe', { silver_ore: 24, willow_log: 12 }, 26, 10, 60, 'Tools', 'str'),
  r('silver_hatchet', { silver_ore: 24, willow_log: 12 }, 26, 10, 60, 'Tools', 'str'),
  r('willow_rod', { willow_log: 30, wisp_essence: 2 }, 24, 10, 55, 'Tools', 'dex'),
  r('silver_sickle', { silver_ore: 18, willow_log: 9 }, 24, 10, 55, 'Tools', 'str'),
  // Ammunition
  r('fire_arrow', { oak_log: 2, coal: 2 }, 6, 4, 8, 'Ammunition', 'dex', 10),
  r('bodkin_arrow', { oak_log: 2, iron_ore: 2 }, 6, 5, 8, 'Ammunition', 'dex', 10),
  r('frost_arrow', { pine_log: 2, wisp_essence: 1 }, 6, 9, 10, 'Ammunition', 'dex', 10),
  r('blessed_arrow', { willow_log: 2, moonstone: 1 }, 6, 14, 12, 'Ammunition', 'dex', 10),
  r('venom_bolt', { iron_ore: 2, glowcap: 1 }, 6, 9, 10, 'Ammunition', 'str', 8),
  r('incendiary_bolt', { iron_ore: 2, coal: 3 }, 6, 5, 8, 'Ammunition', 'str', 8),
  r('fire_pot', { coal: 2, berries: 2 }, 6, 4, 8, 'Ammunition', 'int', 8),
  r('venom_dart', { oak_log: 1, glowcap: 1 }, 6, 9, 10, 'Ammunition', 'dex', 10),
  // Boss-material uniques
  r('tusk_battleaxe', { thornback_tusk: 1, oak_log: 6, copper_ore: 4 }, 20, 4, 40, 'Axes', 'str'),
  r('hallowed_plate', { hollow_crown: 1, moonstone: 30, ectoplasm: 12, silver_ore: 12 }, 60, 16, 200, 'Heavy armour', 'str'),
  ...generated,
];

const base: Record<string, RecipeDef> = Object.fromEntries(list.map((x) => [x.id, x]));

/** Infusing a casting weapon with an element: "infuse:iron_scholars_staff@fire". */
export function infusionRecipe(itemId: string, el: Element): RecipeDef | undefined {
  const it = ITEMS[itemId];
  if (!canInfuse(it)) return undefined;
  const t = it.weapon!.tier;
  return {
    id: `infuse:${itemId}@${el}`,
    output: `${itemId}@${el}`,
    qty: 1,
    inputs: { [itemId]: 1, [ELEMENT_INFO[el].essence]: 4 + 3 * t },
    time: 15 + 8 * t,
    level: 4 + 3 * t,
    xp: 20 * t,
    group: 'Infusions',
    attr: 'int',
  };
}

export const RECIPES: Record<string, RecipeDef> = new Proxy(base, {
  get(target, key) {
    if (typeof key !== 'string') return undefined;
    if (key in target) return target[key];
    if (key.startsWith('infuse:')) {
      const [id, el] = key.slice(7).split('@');
      return infusionRecipe(id, el as Element);
    }
    return undefined;
  },
});
export const RECIPE_LIST = list;
