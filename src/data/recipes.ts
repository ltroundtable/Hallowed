import type { RecipeDef } from '../engine/types';
import { ITEMS } from './items';

const r = (
  output: string,
  inputs: Record<string, number>,
  time: number,
  level: number,
  xp: number,
  qty = 1,
): RecipeDef => ({ id: output, output, qty, inputs, time, level, xp });

/** Equipment in later tiers costs more materials; consumables stay cheap. */
const tier = (mult: number, recipes: RecipeDef[]): RecipeDef[] =>
  recipes.map((x) =>
    ITEMS[x.output].kind === 'equipment'
      ? { ...x, inputs: Object.fromEntries(Object.entries(x.inputs).map(([k, q]) => [k, ITEMS[k].value >= 40 ? q : Math.ceil(q * mult)])) }
      : x,
  );

// A recipe shows up once the party has obtained at least one of its inputs.
const list: RecipeDef[] = [
  ...tier(1, [
  // Tier 1: Whispering Woods
  r('grilled_trout', { trout: 2, oak_log: 1 }, 4, 1, 4, 2),
  r('berry_tart', { berries: 4, oak_log: 1 }, 4, 1, 4, 2),
  r('healing_salve', { healroot: 2, berries: 2 }, 6, 2, 6, 2),
  r('copper_hatchet', { copper_ore: 4, oak_log: 3 }, 10, 1, 12),
  r('copper_pickaxe', { copper_ore: 4, oak_log: 3 }, 10, 1, 12),
  r('oak_rod', { oak_log: 5, berries: 2 }, 8, 1, 10),
  r('hide_satchel', { hide: 3, oak_log: 2 }, 8, 1, 10),
  r('crafting_kit', { copper_ore: 3, oak_log: 3, hide: 1 }, 10, 1, 12),
  r('hide_vest', { hide: 5 }, 10, 1, 12),
  r('oak_cudgel', { oak_log: 4 }, 6, 1, 6),
  r('copper_longsword', { copper_ore: 6, oak_log: 2 }, 12, 2, 15),
  r('copper_mace', { copper_ore: 7, oak_log: 3 }, 12, 2, 15),
  r('copper_mail', { copper_ore: 10, hide: 3 }, 15, 3, 20),
  r('tusk_battleaxe', { thornback_tusk: 1, oak_log: 6, copper_ore: 4 }, 20, 4, 40),

  ]),
  ...tier(2, [
  // Tier 2: Stonefall Hills
  r('iron_longsword', { iron_ore: 8, coal: 4, pine_log: 2 }, 20, 5, 35),
  r('iron_mace', { iron_ore: 9, coal: 4, pine_log: 3 }, 20, 5, 35),
  r('iron_battleaxe', { iron_ore: 10, coal: 5, pine_log: 4 }, 22, 6, 40),
  r('iron_mail', { iron_ore: 10, coal: 5, hide: 6 }, 24, 6, 40),
  r('feather_bow', { pine_log: 8, harpy_feather: 6, iron_ore: 2 }, 22, 6, 40),
  r('iron_pickaxe', { iron_ore: 6, coal: 3, pine_log: 3 }, 18, 5, 30),
  r('iron_hatchet', { iron_ore: 6, coal: 3, pine_log: 3 }, 18, 5, 30),
  r('pine_rod', { pine_log: 8, harpy_feather: 2 }, 16, 5, 28),
  r('iron_sickle', { iron_ore: 5, coal: 2, pine_log: 2 }, 16, 5, 28),
  r('iron_tools', { iron_ore: 8, coal: 4, pine_log: 4 }, 22, 6, 40),
  r('sage_tonic', { sage: 3, healroot: 2 }, 10, 5, 14, 2),

  ]),
  ...tier(3, [
  // Tier 3: Mirelake Fens
  r('silver_longsword', { silver_ore: 10, coal: 6, willow_log: 3 }, 30, 10, 70),
  r('silver_mace', { silver_ore: 11, coal: 6, willow_log: 4 }, 30, 10, 70),
  r('silver_battleaxe', { silver_ore: 12, coal: 7, willow_log: 5 }, 32, 11, 80),
  r('wisp_staff', { willow_log: 8, wisp_essence: 6, silver_ore: 3 }, 32, 11, 80),
  r('silver_mail', { silver_ore: 12, iron_ore: 6, hide: 8 }, 34, 11, 80),
  r('silver_pickaxe', { silver_ore: 8, willow_log: 4 }, 26, 10, 60),
  r('silver_hatchet', { silver_ore: 8, willow_log: 4 }, 26, 10, 60),
  r('willow_rod', { willow_log: 10, wisp_essence: 2 }, 24, 10, 55),
  r('silver_sickle', { silver_ore: 6, willow_log: 3 }, 24, 10, 55),
  r('smoked_eel', { mire_eel: 2, willow_log: 1 }, 8, 9, 14, 2),
  r('glow_elixir', { glowcap: 3, sage: 2 }, 14, 10, 24, 2),

  ]),
  ...tier(4, [
  // Tier 4: Hallowed Crypts
  r('moonsteel_longsword', { moonstone: 12, silver_ore: 8, ghostwood: 4 }, 45, 15, 150),
  r('moonsteel_mace', { moonstone: 13, silver_ore: 8, ghostwood: 5 }, 45, 15, 150),
  r('moonsteel_battleaxe', { moonstone: 14, silver_ore: 9, ghostwood: 6 }, 48, 15, 160),
  r('hallowed_plate', { moonstone: 14, ectoplasm: 8, grave_moss: 6, silver_ore: 8 }, 50, 15, 160),
  ]),
];

export const RECIPES: Record<string, RecipeDef> = Object.fromEntries(list.map((x) => [x.id, x]));
export const RECIPE_LIST = list;
