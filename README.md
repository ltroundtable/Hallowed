# Hallowed

An idle RPG about a **party** of adventurers. Instead of one hero, you manage several members and decide who explores, who gathers and who crafts. Exploration is the spine of the game: every gathering spot, recruit, treasure cache and boss is found by sending the party out into the world.

## Play

```bash
npm install
npm run dev        # http://localhost:5173
```

The game saves to `localStorage` every 10 seconds and keeps running while you're away (up to 8 hours of catch-up, with a "While you were away" summary).

## How it plays

**Explore → Gather → Craft → Fight → Explore further.**

- **Explore.** Members set to 🧭 Explore form the expedition. They reveal the selected region bit by bit (more explorers and the Scout's Table upgrade make it faster). Points of interest appear at set exploration percentages:
  - **Gathering spots**: a new resource node (wood, ore, herbs, fish) members can work.
  - **Recruits**: a new party member joins (up to 8 total).
  - **Caches**: one-off loot and gold.
  - At 100% the region's **guardian** appears. Beat it to unlock the next region.
- **Combat.** Explorers get ambushed as they go. Fights are automatic, in real time, and follow each hero's **tactics** (condition → action rules, more slots as they level) plus party **orders** (focus, protect, retreat, hold back):
  - Six classes: 🗡️ Squire, 🏹 Scout, 🛡️ Guard, 🔮 Initiate, ✨ Acolyte, 🎵 Songweaver. Each has 4 abilities with upgrades, 3 passives, a capstone and 3 specialisation picks on a 100-level ladder.
  - Enemies pick targets by **threat**. Melee fighters hold enemies off the back line.
  - Damage is physical (slashing, piercing, bludgeoning) or magical (force or an element). Enemies can be weak, resistant or immune to a type; ten kills reveal which.

  The expedition eats food between fights and uses salves mid-fight. It stops to rest when worn down. Knocked-out members are carried back to camp and recover there.
- **Gather.** Any discovered spot can be worked by members who are *not* exploring. Each skill (woodcutting, mining, foraging, fishing) levels per member. Tools and class bonuses speed it up, and some spots need a minimum skill level.
- **Craft.** Members set to 🔨 Craft work the workbench queue. A recipe shows up once you've obtained any of its inputs. Make weapons, armor, gathering tools, food and salves. Later regions' gear costs more, and you'll need it for the guardians.
- **Camp.** Spend gold (from fights and selling) on upgrades for exploring, crafting, recovery, combat XP and gathering.

### Attributes and classes

Six attributes grow by **use**: Strength, Dexterity, Endurance, Intellect, Awareness and Charisma. Fighting trains them (hitting, being hit, healing, casting, resisting), and so do gathering and crafting. Class XP comes from attribute XP and from winning fights. **Combat level** = 60% class level + 40% average attribute.

Weapons and armour come in tiers, with attribute requirements from tier 2 on, and each class can only use certain weapon families and armour weights. Casting weapons from tier 2 can be infused with an element.

Every combat number is in [`docs/numbers.md`](docs/numbers.md) (generated from `src/data`) and every formula constant is in `src/data/balance.ts`. The full design is in [`docs/design-notes.md`](docs/design-notes.md).

The core tension is **who goes out vs. who stays home**. More explorers make expeditions faster and safer. More workers mean more materials and better gear.

### World

| Region | Level | Guardian | Notable finds |
| --- | --- | --- | --- |
| 🌲 Whispering Woods | 1 | Old Thornback | oak, berries, trout, copper, healroot · recruit Wren (Initiate) |
| ⛰️ Stonefall Hills | 8 | Stonefall Golem | pine, coal, iron, sage · recruits Pip (Songweaver), Tobin (Guard) |
| 🌫️ Mirelake Fens | 16 | Mire Hag | willow, eels, glowcaps, silver · recruits Sister Odile (Acolyte), Morwen (Initiate) |
| ⚰️ Hallowed Crypts | 24 | The Hollow King | grave moss, ghostwood, moonstone |

## Project layout

```
src/
  data/       Pure game content: classes, items, enemies, regions (+ POIs), recipes, upgrades
  engine/     Framework-free simulation: state, tick loop, exploration, combat, gathering/crafting, actions, saves
  ui/         Preact components (one per tab) + useGame hook (game loop, autosave, offline catch-up)
              icons.generated.ts is built by `npm run icons`
scripts/sim.ts  Balance simulator: a bot plays the game and reports milestone times
scripts/build-icons.ts  Extracts the game-icons.net icons the game uses
scripts/numbers-doc.ts  Writes docs/numbers.md
tests/          Vitest engine tests
```

The engine is plain TypeScript: no DOM, a seeded RNG stored in the state, and a fixed-step `tick(state, dt)`. That makes it deterministic, unit-testable, and fast enough to simulate hours of offline play instantly.

Balance knobs live in `src/data/*`: content tables plus `balance.ts`, which holds every formula constant.

## Icons

All icons come from [game-icons.net](https://game-icons.net) by Lorc, Delapouite and contributors, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The credit also appears in the game's Camp tab, and it must stay there.

Each content entry in `src/data` names its icon (e.g. `icon: 'wolf-head'`) plus an optional tint `color`. Interface icons live in `src/ui/uiIcons.ts`. To change one, find a name on game-icons.net (the last part of the icon's URL), put it in the data, and run `npm run icons`. That copies only the icons in use from the `@iconify-json/game-icons` package into `src/ui/icons.generated.ts`, and it fails if a name doesn't exist. A test also checks that nothing referenced is missing.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run build:single` | Build a single self-contained `dist-single/index.html` |
| `npm test` | Run engine tests |
| `npm run sim -- [hours] [seed]` | Simulate a bot playthrough and print when each guardian falls |
| `npm run icons` | Regenerate `src/ui/icons.generated.ts` after changing any icon name |
| `npm run numbers` | Regenerate `docs/numbers.md` from the data tables |

With the current numbers, the simulator bot clears all four regions in roughly 5–5.5 hours of game time. It plays near-perfectly and checks in every 5 seconds, so a real player will take longer.
