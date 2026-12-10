import type { ItemDef } from '../engine/types';

const list: ItemDef[] = [
  // --- Whispering Woods resources ---
  { id: 'oak_log', name: 'Oak Log', icon: '🪵', value: 2, kind: 'resource' },
  { id: 'berries', name: 'Wild Berries', icon: '🫐', value: 1, kind: 'resource' },
  { id: 'trout', name: 'River Trout', icon: '🐟', value: 3, kind: 'resource' },
  { id: 'copper_ore', name: 'Copper Ore', icon: '🟠', value: 3, kind: 'resource' },
  { id: 'healroot', name: 'Healroot', icon: '🌿', value: 4, kind: 'resource' },
  { id: 'hide', name: 'Beast Hide', icon: '🟫', value: 4, kind: 'resource' },
  { id: 'thornback_tusk', name: 'Thornback Tusk', icon: '🦷', value: 40, kind: 'resource' },

  // --- Stonefall Hills ---
  { id: 'pine_log', name: 'Pine Log', icon: '🌲', value: 5, kind: 'resource' },
  { id: 'iron_ore', name: 'Iron Ore', icon: '⚫', value: 7, kind: 'resource' },
  { id: 'coal', name: 'Coal', icon: '🪨', value: 5, kind: 'resource' },
  { id: 'sage', name: 'Mountain Sage', icon: '🌱', value: 7, kind: 'resource' },
  { id: 'harpy_feather', name: 'Harpy Feather', icon: '🪶', value: 8, kind: 'resource' },
  { id: 'golem_core', name: 'Golem Core', icon: '💠', value: 90, kind: 'resource' },

  // --- Mirelake Fens ---
  { id: 'willow_log', name: 'Willow Log', icon: '🌳', value: 10, kind: 'resource' },
  { id: 'silver_ore', name: 'Silver Ore', icon: '⚪', value: 14, kind: 'resource' },
  { id: 'glowcap', name: 'Glowcap', icon: '🍄', value: 12, kind: 'resource' },
  { id: 'mire_eel', name: 'Mire Eel', icon: '🐍', value: 11, kind: 'resource' },
  { id: 'wisp_essence', name: 'Wisp Essence', icon: '💧', value: 16, kind: 'resource' },
  { id: 'hag_eye', name: "Hag's Eye", icon: '👁️', value: 160, kind: 'resource' },

  // --- Hallowed Crypts ---
  { id: 'ghostwood', name: 'Ghostwood', icon: '🕯️', value: 20, kind: 'resource' },
  { id: 'moonstone', name: 'Moonstone', icon: '🌙', value: 26, kind: 'resource' },
  { id: 'grave_moss', name: 'Grave Moss', icon: '☘️', value: 22, kind: 'resource' },
  { id: 'ectoplasm', name: 'Ectoplasm', icon: '👻', value: 28, kind: 'resource' },
  { id: 'hollow_crown', name: 'Hollow Crown', icon: '👑', value: 1000, kind: 'resource' },

  // --- Weapons ---
  { id: 'copper_blade', name: 'Copper Blade', icon: '🗡️', value: 30, kind: 'equipment', slot: 'weapon', stats: { atk: 4 } },
  { id: 'tusk_spear', name: 'Tusk Spear', icon: '🔱', value: 90, kind: 'equipment', slot: 'weapon', stats: { atk: 6, crit: 0.05 } },
  { id: 'iron_sword', name: 'Iron Sword', icon: '⚔️', value: 110, kind: 'equipment', slot: 'weapon', stats: { atk: 10 } },
  { id: 'feather_bow', name: 'Featherwind Bow', icon: '🏹', value: 160, kind: 'equipment', slot: 'weapon', stats: { atk: 9, spd: 0.25 } },
  { id: 'silver_saber', name: 'Silver Saber', icon: '🗡️', value: 320, kind: 'equipment', slot: 'weapon', stats: { atk: 18 } },
  { id: 'wisp_staff', name: 'Wispfire Staff', icon: '🪄', value: 380, kind: 'equipment', slot: 'weapon', stats: { atk: 15, crit: 0.1, spd: 0.15 } },
  { id: 'moonsteel_blade', name: 'Moonsteel Blade', icon: '⚔️', value: 900, kind: 'equipment', slot: 'weapon', stats: { atk: 30, crit: 0.05 } },

  // --- Armor ---
  { id: 'hide_vest', name: 'Hide Vest', icon: '🦺', value: 25, kind: 'equipment', slot: 'armor', stats: { def: 3, hp: 15 } },
  { id: 'copper_mail', name: 'Copper Mail', icon: '🥋', value: 60, kind: 'equipment', slot: 'armor', stats: { def: 5, hp: 25 } },
  { id: 'iron_mail', name: 'Iron Mail', icon: '🛡️', value: 150, kind: 'equipment', slot: 'armor', stats: { def: 9, hp: 50 } },
  { id: 'silver_mail', name: 'Silver Mail', icon: '🛡️', value: 380, kind: 'equipment', slot: 'armor', stats: { def: 15, hp: 100 } },
  { id: 'hallowed_plate', name: 'Hallowed Plate', icon: '🛡️', value: 1000, kind: 'equipment', slot: 'armor', stats: { def: 24, hp: 180 } },

  // --- Tools ---
  { id: 'copper_pickaxe', name: 'Copper Pickaxe', icon: '⛏️', value: 25, kind: 'equipment', slot: 'tool', tool: { skill: 'mining', mult: 1.3 } },
  { id: 'copper_hatchet', name: 'Copper Hatchet', icon: '🪓', value: 25, kind: 'equipment', slot: 'tool', tool: { skill: 'woodcutting', mult: 1.3 } },
  { id: 'oak_rod', name: 'Oak Fishing Rod', icon: '🎣', value: 20, kind: 'equipment', slot: 'tool', tool: { skill: 'fishing', mult: 1.3 } },
  { id: 'hide_satchel', name: "Forager's Satchel", icon: '🎒', value: 20, kind: 'equipment', slot: 'tool', tool: { skill: 'foraging', mult: 1.3 } },
  { id: 'crafting_kit', name: 'Tinker Kit', icon: '🧰', value: 30, kind: 'equipment', slot: 'tool', tool: { skill: 'crafting', mult: 1.3 } },
  { id: 'iron_pickaxe', name: 'Iron Pickaxe', icon: '⛏️', value: 90, kind: 'equipment', slot: 'tool', tool: { skill: 'mining', mult: 1.6 } },
  { id: 'iron_hatchet', name: 'Iron Hatchet', icon: '🪓', value: 90, kind: 'equipment', slot: 'tool', tool: { skill: 'woodcutting', mult: 1.6 } },
  { id: 'pine_rod', name: 'Pine Fishing Rod', icon: '🎣', value: 80, kind: 'equipment', slot: 'tool', tool: { skill: 'fishing', mult: 1.6 } },
  { id: 'iron_sickle', name: 'Iron Sickle', icon: '🌾', value: 80, kind: 'equipment', slot: 'tool', tool: { skill: 'foraging', mult: 1.6 } },
  { id: 'iron_tools', name: 'Artisan Tools', icon: '🧰', value: 110, kind: 'equipment', slot: 'tool', tool: { skill: 'crafting', mult: 1.6 } },
  { id: 'silver_pickaxe', name: 'Silver Pickaxe', icon: '⛏️', value: 300, kind: 'equipment', slot: 'tool', tool: { skill: 'mining', mult: 2 } },
  { id: 'silver_hatchet', name: 'Silver Hatchet', icon: '🪓', value: 300, kind: 'equipment', slot: 'tool', tool: { skill: 'woodcutting', mult: 2 } },
  { id: 'willow_rod', name: 'Willow Fishing Rod', icon: '🎣', value: 260, kind: 'equipment', slot: 'tool', tool: { skill: 'fishing', mult: 2 } },
  { id: 'silver_sickle', name: 'Silver Sickle', icon: '🌾', value: 260, kind: 'equipment', slot: 'tool', tool: { skill: 'foraging', mult: 2 } },

  // --- Consumables ---
  { id: 'healing_salve', name: 'Healing Salve', icon: '🧴', value: 12, kind: 'consumable', consumable: { type: 'salve', heal: 0.35 }, desc: 'Used mid-fight on an ally below 40% HP.' },
  { id: 'sage_tonic', name: 'Sage Tonic', icon: '🧪', value: 30, kind: 'consumable', consumable: { type: 'salve', heal: 0.6 }, desc: 'Used mid-fight on an ally below 40% HP.' },
  { id: 'glow_elixir', name: 'Glowcap Elixir', icon: '⚗️', value: 70, kind: 'consumable', consumable: { type: 'salve', heal: 1 }, desc: 'Used mid-fight on an ally below 40% HP.' },
  { id: 'grilled_trout', name: 'Grilled Trout', icon: '🍢', value: 8, kind: 'consumable', consumable: { type: 'food', heal: 0.3 }, desc: 'Eaten between fights by the expedition.' },
  { id: 'berry_tart', name: 'Berry Tart', icon: '🥧', value: 10, kind: 'consumable', consumable: { type: 'food', heal: 0.35 }, desc: 'Eaten between fights by the expedition.' },
  { id: 'smoked_eel', name: 'Smoked Eel', icon: '🍖', value: 30, kind: 'consumable', consumable: { type: 'food', heal: 0.6 }, desc: 'Eaten between fights by the expedition.' },
];

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(list.map((i) => [i.id, i]));
export const ITEM_LIST = list;
