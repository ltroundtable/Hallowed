import type { PoiDef, RegionDef } from '../engine/types';

export const REGIONS: RegionDef[] = [
  {
    id: 'woods',
    name: 'Whispering Woods',
    icon: 'forest',
    color: '#7cc47f',
    desc: 'A quiet forest at the edge of camp. Wolves prowl between the oaks.',
    level: 1,
    size: 1,
    enemies: ['wolf', 'wolf', 'sprite', 'bandit', 'bandit_archer'],
    boss: 'thornback',
    pois: [
      { id: 'fallen_timber', type: 'node', name: 'Fallen Timber', icon: 'axe-in-log', at: 4, desc: 'Storm-felled oaks, easy to cut.', node: { skill: 'woodcutting', item: 'oak_log', level: 1, time: 4, xp: 5 } },
      { id: 'berry_thicket', type: 'node', name: 'Berry Thicket', icon: 'berry-bush', at: 10, desc: 'Brambles heavy with fruit.', node: { skill: 'foraging', item: 'berries', level: 1, time: 4, xp: 5 } },
      { id: 'creek_bend', type: 'node', name: 'Creek Bend', icon: 'fishing', at: 20, desc: 'Trout gather in the slow water.', node: { skill: 'fishing', item: 'trout', level: 1, time: 6, xp: 7 } },
      { id: 'mossy_outcrop', type: 'node', name: 'Mossy Outcrop', icon: 'stone-pile', at: 32, desc: 'Green streaks of copper in the rock.', node: { skill: 'mining', item: 'copper_ore', level: 1, time: 5, xp: 6 } },
      { id: 'abandoned_cart', type: 'cache', name: 'Abandoned Cart', icon: 'cartwheel', at: 45, desc: 'Someone left in a hurry.', items: { healing_salve: 3, hide: 3 }, gold: 25 },
      { id: 'wanderers_camp', type: 'recruit', name: "Wanderer's Camp", icon: 'campfire', at: 58, desc: 'A lone initiate of the arcane, glad of company.', recruit: { name: 'Wren', classId: 'initiate' } },
      { id: 'herb_hollow', type: 'node', name: 'Herb Hollow', icon: 'leaf-swirl', at: 72, desc: 'Healroot thrives in the damp shade.', node: { skill: 'foraging', item: 'healroot', level: 3, time: 6, xp: 9 } },
      { id: 'thornback_den', type: 'cache', name: 'Trampled Den', icon: 'paw-print', at: 90, desc: 'Huge tracks. Something big lives here.', items: { hide: 4 }, gold: 15 },
    ],
  },
  {
    id: 'hills',
    name: 'Stonefall Hills',
    icon: 'mountains',
    color: '#c9b07a',
    desc: 'Rocky slopes full of iron, with goblins and harpies about.',
    level: 8,
    size: 3,
    enemies: ['goblin', 'goblin', 'goblin_slinger', 'crawler', 'harpy'],
    boss: 'golem',
    pois: [
      { id: 'pine_ridge', type: 'node', name: 'Pine Ridge', icon: 'pine-tree', at: 6, desc: 'Tall pines on a windy crest.', node: { skill: 'woodcutting', item: 'pine_log', level: 5, time: 5, xp: 11 } },
      { id: 'coal_pit', type: 'node', name: 'Coal Pit', icon: 'coal-wagon', at: 15, desc: 'A black seam near the surface.', node: { skill: 'mining', item: 'coal', level: 4, time: 5, xp: 10 } },
      { id: 'iron_seam', type: 'node', name: 'Iron Seam', icon: 'gold-mine', at: 28, desc: 'Rust-red rock, rich with iron.', node: { skill: 'mining', item: 'iron_ore', level: 6, time: 6, xp: 13 } },
      { id: 'goblin_cage', type: 'recruit', name: 'Goblin Cage', icon: 'cage', at: 34, desc: 'A travelling songweaver, caged by goblins and still singing.', recruit: { name: 'Pip', classId: 'songweaver' } },
      { id: 'goblin_stash', type: 'cache', name: 'Goblin Stash', icon: 'open-treasure-chest', at: 40, desc: 'Shiny things hoarded under a rock.', items: { iron_ore: 6, coal: 6 }, gold: 80 },
      { id: 'sage_meadow', type: 'node', name: 'Sage Meadow', icon: 'ground-sprout', at: 52, desc: 'Sweet-smelling herbs on high ground.', node: { skill: 'foraging', item: 'sage', level: 5, time: 6, xp: 12 } },
      { id: 'collapsed_mine', type: 'recruit', name: 'Collapsed Mine', icon: 'mountain-cave', at: 66, desc: 'A guard trapped in the rubble, shield still raised.', recruit: { name: 'Tobin', classId: 'guard' } },
      { id: 'tarn', type: 'node', name: 'Mountain Tarn', icon: 'boat-fishing', at: 80, desc: 'Cold, clear, and full of fish.', node: { skill: 'fishing', item: 'trout', level: 3, time: 3.5, xp: 8 } },
    ],
  },
  {
    id: 'fens',
    name: 'Mirelake Fens',
    icon: 'swamp',
    color: '#7fb3a6',
    desc: 'Misty marshland. Lights in the fog lure travellers into the bog.',
    level: 16,
    size: 5,
    enemies: ['lurker', 'wisp', 'drowned', 'drowned', 'cultist'],
    boss: 'hag',
    pois: [
      { id: 'willow_grove', type: 'node', name: 'Weeping Grove', icon: 'willow-tree', at: 6, desc: 'Willows trailing in black water.', node: { skill: 'woodcutting', item: 'willow_log', level: 10, time: 6, xp: 20 } },
      { id: 'eel_shallows', type: 'node', name: 'Eel Shallows', icon: 'fishing-net', at: 16, desc: 'Something wriggles in the reeds.', node: { skill: 'fishing', item: 'mire_eel', level: 8, time: 6, xp: 18 } },
      { id: 'glowcap_ring', type: 'node', name: 'Glowcap Ring', icon: 'mushrooms', at: 30, desc: 'Mushrooms glowing faint blue.', node: { skill: 'foraging', item: 'glowcap', level: 10, time: 7, xp: 21 } },
      { id: 'sunken_shrine', type: 'recruit', name: 'Sunken Shrine', icon: 'shinto-shrine', at: 45, desc: 'An acolyte keeping a lonely vigil.', recruit: { name: 'Sister Odile', classId: 'acolyte' } },
      { id: 'silver_vein', type: 'node', name: 'Drowned Quarry', icon: 'minerals', at: 60, desc: 'Silver glints beneath the water.', node: { skill: 'mining', item: 'silver_ore', level: 10, time: 7, xp: 22 } },
      { id: 'hermit_hut', type: 'recruit', name: "Hermit's Hut", icon: 'hut', at: 70, desc: 'An initiate who studies the wisps.', recruit: { name: 'Morwen', classId: 'initiate' } },
      { id: 'smugglers_skiff', type: 'cache', name: "Smuggler's Skiff", icon: 'canoe', at: 78, desc: 'A half-sunk boat with cargo intact.', items: { sage_tonic: 4, smoked_eel: 4 }, gold: 250 },
    ],
  },
  {
    id: 'crypts',
    name: 'Hallowed Crypts',
    icon: 'crypt-entrance',
    color: '#a99be0',
    desc: 'Catacombs beneath a ruined abbey. The Hollow King stirs below.',
    level: 24,
    size: 7,
    enemies: ['skeleton', 'skeleton', 'skeleton_archer', 'wraith', 'ghoul'],
    boss: 'hollow_king',
    pois: [
      { id: 'ossuary_garden', type: 'node', name: 'Ossuary Garden', icon: 'graveyard', at: 8, desc: 'Moss creeping over old bones.', node: { skill: 'foraging', item: 'grave_moss', level: 14, time: 7, xp: 30 } },
      { id: 'ghostwood_nave', type: 'node', name: 'Ghostwood Nave', icon: 'evil-tree', at: 22, desc: 'Pale trees grow through the floor.', node: { skill: 'woodcutting', item: 'ghostwood', level: 15, time: 7, xp: 32 } },
      { id: 'reliquary', type: 'cache', name: 'Reliquary', icon: 'egyptian-urns', at: 38, desc: 'Offerings left for the dead.', items: { glow_elixir: 3, moonstone: 5 }, gold: 600 },
      { id: 'moonstone_lode', type: 'node', name: 'Moonstone Lode', icon: 'crystal-cluster', at: 55, desc: 'Stone that glows in the dark.', node: { skill: 'mining', item: 'moonstone', level: 15, time: 8, xp: 35 } },
      { id: 'kings_antechamber', type: 'cache', name: "King's Antechamber", icon: 'temple-door', at: 85, desc: 'The air is cold. He is close.', items: { ectoplasm: 6 }, gold: 300 },
    ],
  },
];

export const REGION_MAP: Record<string, RegionDef> = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

/** All POIs keyed by id, with their region. */
export const POI_MAP: Record<string, { poi: PoiDef; region: RegionDef }> = Object.fromEntries(
  REGIONS.flatMap((region) => region.pois.map((poi) => [poi.id, { poi, region }])),
);
