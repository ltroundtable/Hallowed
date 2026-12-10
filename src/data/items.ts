import type { ItemDef } from '../engine/types';

const list: ItemDef[] = [
  // --- Whispering Woods resources ---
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

  // --- Weapons ---
  // Strength weapons: damage + Strength per hit. Longswords are quick, maces slower, battleaxes slowest and heaviest.
  { id: 'worn_longsword', name: 'Worn Longsword', icon: 'rusty-sword', color: '#a39a8c', value: 8, kind: 'equipment', slot: 'weapon', weapon: { type: 'longsword', damage: 5 } },
  { id: 'oak_cudgel', name: 'Oak Cudgel', icon: 'wood-club', color: '#b9804a', value: 8, kind: 'equipment', slot: 'weapon', weapon: { type: 'mace', damage: 6 } },
  { id: 'copper_longsword', name: 'Copper Longsword', icon: 'broadsword', color: '#d9824a', value: 30, kind: 'equipment', slot: 'weapon', weapon: { type: 'longsword', damage: 10 } },
  { id: 'copper_mace', name: 'Copper Mace', icon: 'flanged-mace', color: '#d9824a', value: 32, kind: 'equipment', slot: 'weapon', weapon: { type: 'mace', damage: 11 } },
  { id: 'tusk_battleaxe', name: 'Tusk Battleaxe', icon: 'battered-axe', color: '#e8dcc0', value: 90, kind: 'equipment', slot: 'weapon', weapon: { type: 'battleaxe', damage: 16 }, stats: { crit: 0.05 } },
  { id: 'iron_longsword', name: 'Iron Longsword', icon: 'pointy-sword', color: '#aab3bd', value: 110, kind: 'equipment', slot: 'weapon', weapon: { type: 'longsword', damage: 18 } },
  { id: 'iron_mace', name: 'Iron Mace', icon: 'flanged-mace', color: '#aab3bd', value: 115, kind: 'equipment', slot: 'weapon', weapon: { type: 'mace', damage: 20 } },
  { id: 'iron_battleaxe', name: 'Iron Battleaxe', icon: 'battle-axe', color: '#aab3bd', value: 120, kind: 'equipment', slot: 'weapon', weapon: { type: 'battleaxe', damage: 25 } },
  { id: 'silver_longsword', name: 'Silver Longsword', icon: 'piercing-sword', color: '#e2e8f0', value: 320, kind: 'equipment', slot: 'weapon', weapon: { type: 'longsword', damage: 28 } },
  { id: 'silver_mace', name: 'Silver Mace', icon: 'flanged-mace', color: '#e2e8f0', value: 330, kind: 'equipment', slot: 'weapon', weapon: { type: 'mace', damage: 31 } },
  { id: 'silver_battleaxe', name: 'Silver Battleaxe', icon: 'battle-axe', color: '#e2e8f0', value: 340, kind: 'equipment', slot: 'weapon', weapon: { type: 'battleaxe', damage: 38 } },
  { id: 'moonsteel_longsword', name: 'Moonsteel Longsword', icon: 'shining-sword', color: '#9fb6ff', value: 900, kind: 'equipment', slot: 'weapon', weapon: { type: 'longsword', damage: 40 }, stats: { crit: 0.05 } },
  { id: 'moonsteel_mace', name: 'Moonsteel Mace', icon: 'spiked-mace', color: '#9fb6ff', value: 920, kind: 'equipment', slot: 'weapon', weapon: { type: 'mace', damage: 44 } },
  { id: 'moonsteel_battleaxe', name: 'Moonsteel Battleaxe', icon: 'battle-axe', color: '#9fb6ff', value: 940, kind: 'equipment', slot: 'weapon', weapon: { type: 'battleaxe', damage: 54 } },
  // Bows and staves still use the legacy ATK stat until Agility and Spirit get their passes.
  { id: 'hunting_bow', name: 'Hunting Bow', icon: 'bow-string', color: '#b9804a', value: 8, kind: 'equipment', slot: 'weapon', weapon: { type: 'bow', damage: 0 }, stats: { atk: 1 } },
  { id: 'feather_bow', name: 'Featherwind Bow', icon: 'pocket-bow', color: '#d9c9ef', value: 160, kind: 'equipment', slot: 'weapon', weapon: { type: 'bow', damage: 0 }, stats: { atk: 9, spd: 0.25 } },
  { id: 'apprentice_staff', name: 'Apprentice Staff', icon: 'crescent-staff', color: '#b9804a', value: 8, kind: 'equipment', slot: 'weapon', weapon: { type: 'staff', damage: 0 }, stats: { atk: 1 } },
  { id: 'wisp_staff', name: 'Wispfire Staff', icon: 'crystal-wand', color: '#9fe0ff', value: 380, kind: 'equipment', slot: 'weapon', weapon: { type: 'staff', damage: 0 }, stats: { atk: 15, crit: 0.1, spd: 0.15 } },

  // --- Armor ---
  { id: 'hide_vest', name: 'Hide Vest', icon: 'leather-vest', color: '#b08560', value: 25, kind: 'equipment', slot: 'armor', stats: { def: 3, hp: 15 } },
  { id: 'copper_mail', name: 'Copper Mail', icon: 'chain-mail', color: '#d9824a', value: 60, kind: 'equipment', slot: 'armor', stats: { def: 5, hp: 25 } },
  { id: 'iron_mail', name: 'Iron Mail', icon: 'scale-mail', color: '#aab3bd', value: 150, kind: 'equipment', slot: 'armor', stats: { def: 9, hp: 50 } },
  { id: 'silver_mail', name: 'Silver Mail', icon: 'breastplate', color: '#e2e8f0', value: 380, kind: 'equipment', slot: 'armor', stats: { def: 15, hp: 100 } },
  { id: 'hallowed_plate', name: 'Hallowed Plate', icon: 'chest-armor', color: '#f2d479', value: 1000, kind: 'equipment', slot: 'armor', stats: { def: 24, hp: 180 } },

  // --- Tools ---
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

  // --- Consumables ---
  { id: 'healing_salve', name: 'Healing Salve', icon: 'round-potion', color: '#e8766c', value: 12, kind: 'consumable', consumable: { type: 'salve', heal: 0.35 }, desc: 'Used mid-fight on an ally below 40% HP.' },
  { id: 'sage_tonic', name: 'Sage Tonic', icon: 'bubbling-flask', color: '#a8cf8e', value: 30, kind: 'consumable', consumable: { type: 'salve', heal: 0.6 }, desc: 'Used mid-fight on an ally below 40% HP.' },
  { id: 'glow_elixir', name: 'Glowcap Elixir', icon: 'magic-potion', color: '#6fd6e8', value: 70, kind: 'consumable', consumable: { type: 'salve', heal: 1 }, desc: 'Used mid-fight on an ally below 40% HP.' },
  { id: 'grilled_trout', name: 'Grilled Trout', icon: 'fried-fish', color: '#e0a24a', value: 8, kind: 'consumable', consumable: { type: 'food', heal: 0.3 }, desc: 'Eaten between fights by the expedition.' },
  { id: 'berry_tart', name: 'Berry Tart', icon: 'pie-slice', color: '#b78ae6', value: 10, kind: 'consumable', consumable: { type: 'food', heal: 0.35 }, desc: 'Eaten between fights by the expedition.' },
  { id: 'smoked_eel', name: 'Smoked Eel', icon: 'fish-cooked', color: '#c98a5a', value: 30, kind: 'consumable', consumable: { type: 'food', heal: 0.6 }, desc: 'Eaten between fights by the expedition.' },
];

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(list.map((i) => [i.id, i]));
export const ITEM_LIST = list;
