import type { EnemyDef } from '../engine/types';

// Base stats are at level 1; units are scaled by their encounter level (see engine/combat.ts).
const list: EnemyDef[] = [
  // Whispering Woods
  { id: 'wolf', name: 'Grey Wolf', icon: '🐺', hp: 34, atk: 9, def: 1, spd: 1.2, xp: 8, gold: 1, drops: [{ item: 'hide', chance: 0.5, min: 1, max: 1 }] },
  { id: 'sprite', name: 'Bramble Sprite', icon: '🧚', hp: 25, atk: 10, def: 0, spd: 1.0, xp: 7, gold: 2, drops: [{ item: 'healroot', chance: 0.2, min: 1, max: 1 }, { item: 'berries', chance: 0.4, min: 1, max: 3 }] },
  { id: 'bandit', name: 'Woodland Bandit', icon: '🥷', hp: 46, atk: 10, def: 3, spd: 0.9, xp: 12, gold: 6, drops: [{ item: 'copper_ore', chance: 0.25, min: 1, max: 2 }] },
  { id: 'thornback', name: 'Old Thornback', icon: '🐗', hp: 620, atk: 20, def: 5, spd: 1.0, xp: 150, gold: 60, drops: [{ item: 'thornback_tusk', chance: 1, min: 1, max: 1 }, { item: 'hide', chance: 1, min: 3, max: 5 }] },

  // Stonefall Hills
  { id: 'goblin', name: 'Goblin Raider', icon: '👺', hp: 39, atk: 11, def: 3, spd: 1.1, xp: 14, gold: 6, drops: [{ item: 'iron_ore', chance: 0.25, min: 1, max: 2 }, { item: 'coal', chance: 0.25, min: 1, max: 2 }] },
  { id: 'crawler', name: 'Rock Crawler', icon: '🦂', hp: 57, atk: 10, def: 8, spd: 0.7, xp: 16, gold: 3, drops: [{ item: 'hide', chance: 0.4, min: 1, max: 2 }] },
  { id: 'harpy', name: 'Harpy', icon: '🦅', hp: 32, atk: 12, def: 2, spd: 1.5, xp: 15, gold: 4, drops: [{ item: 'harpy_feather', chance: 0.45, min: 1, max: 2 }] },
  { id: 'golem', name: 'Stonefall Golem', icon: '🗿', hp: 780, atk: 17, def: 12, spd: 0.6, aoe: true, xp: 400, gold: 150, drops: [{ item: 'golem_core', chance: 1, min: 1, max: 1 }, { item: 'iron_ore', chance: 1, min: 5, max: 10 }] },

  // Mirelake Fens
  { id: 'lurker', name: 'Bog Lurker', icon: '🐊', hp: 63, atk: 12, def: 5, spd: 0.9, xp: 24, gold: 8, drops: [{ item: 'hide', chance: 0.5, min: 1, max: 2 }, { item: 'mire_eel', chance: 0.2, min: 1, max: 1 }] },
  { id: 'wisp', name: "Will-o'-Wisp", icon: '🔥', hp: 34, atk: 11, def: 1, spd: 1.3, aoe: true, xp: 22, gold: 6, drops: [{ item: 'wisp_essence', chance: 0.5, min: 1, max: 2 }] },
  { id: 'drowned', name: 'The Drowned', icon: '🧟', hp: 69, atk: 14, def: 4, spd: 0.8, xp: 26, gold: 12, drops: [{ item: 'silver_ore', chance: 0.25, min: 1, max: 2 }] },
  { id: 'hag', name: 'Mire Hag', icon: '🧙', hp: 700, atk: 16, def: 10, spd: 0.8, aoe: true, xp: 900, gold: 400, drops: [{ item: 'hag_eye', chance: 1, min: 1, max: 1 }, { item: 'glowcap', chance: 1, min: 4, max: 8 }] },

  // Hallowed Crypts
  { id: 'skeleton', name: 'Skeleton Guard', icon: '💀', hp: 69, atk: 14, def: 8, spd: 0.9, xp: 36, gold: 14, drops: [{ item: 'moonstone', chance: 0.15, min: 1, max: 1 }] },
  { id: 'wraith', name: 'Wraith', icon: '👻', hp: 52, atk: 15, def: 2, spd: 1.2, aoe: true, xp: 38, gold: 12, drops: [{ item: 'ectoplasm', chance: 0.5, min: 1, max: 2 }] },
  { id: 'ghoul', name: 'Ghoul', icon: '🧟', hp: 80, atk: 15, def: 5, spd: 1.0, xp: 40, gold: 10, drops: [{ item: 'grave_moss', chance: 0.3, min: 1, max: 2 }] },
  { id: 'hollow_king', name: 'The Hollow King', icon: '☠️', hp: 900, atk: 18, def: 12, spd: 0.9, aoe: true, xp: 3000, gold: 2000, drops: [{ item: 'hollow_crown', chance: 1, min: 1, max: 1 }] },
];

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(list.map((e) => [e.id, e]));
