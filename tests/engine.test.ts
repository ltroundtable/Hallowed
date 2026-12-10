import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { RECIPE_LIST } from '../src/data/recipes';
import { ITEMS } from '../src/data/items';
import { ENEMIES } from '../src/data/enemies';
import { cancelCraft, equip, queueCraft, sell, setActivity, setChallengeBoss, setExpeditionRegion, unequip, buyUpgrade } from '../src/engine/actions';
import { startCombat } from '../src/engine/combat';
import { deserialize, serialize } from '../src/engine/save';
import { addItem, createMember, isRegionUnlocked, memberStats, newGame } from '../src/engine/state';
import { catchUp, simulate } from '../src/engine/tick';

describe('data integrity', () => {
  it('every referenced item, enemy and recipe input exists', () => {
    for (const r of RECIPE_LIST) {
      expect(ITEMS[r.output], r.id).toBeDefined();
      for (const id of Object.keys(r.inputs)) expect(ITEMS[id], `${r.id} input ${id}`).toBeDefined();
    }
    for (const region of REGIONS) {
      expect(ENEMIES[region.boss]).toBeDefined();
      for (const e of region.enemies) expect(ENEMIES[e], e).toBeDefined();
      for (const p of region.pois) {
        if (p.type === 'node') expect(ITEMS[p.node.item], p.id).toBeDefined();
        if (p.type === 'cache') for (const id of Object.keys(p.items)) expect(ITEMS[id], id).toBeDefined();
      }
    }
    for (const e of Object.values(ENEMIES)) for (const d of e.drops) expect(ITEMS[d.item], d.item).toBeDefined();
  });

  it('POI ids are unique', () => {
    const ids = REGIONS.flatMap((r) => r.pois.map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('exploration', () => {
  it('starts with three explorers in the first region', () => {
    const s = newGame(1);
    expect(s.members).toHaveLength(3);
    expect(s.members.every((m) => m.activity.type === 'explore')).toBe(true);
    expect(isRegionUnlocked(s, 'woods')).toBe(true);
    expect(isRegionUnlocked(s, 'hills')).toBe(false);
  });

  it('reveals gathering spots, recruits and caches as progress grows', () => {
    const s = newGame(1);
    simulate(s, 3600, 0.5);
    const woods = s.regions.woods;
    expect(woods.progress).toBe(100);
    expect(woods.discovered).toEqual(REGIONS[0].pois.map((p) => p.id));
    expect(s.members.some((m) => m.name === 'Wren')).toBe(true);
    expect(s.stats.kills).toBeGreaterThan(0);
  });

  it('does not progress with nobody exploring', () => {
    const s = newGame(1);
    for (const m of s.members) setActivity(s, m.id, { type: 'rest' });
    simulate(s, 600);
    expect(s.regions.woods.progress).toBe(0);
    expect(s.expedition.status).toBe('idle');
  });

  it('locks regions until the previous guardian falls', () => {
    const s = newGame(1);
    expect(setExpeditionRegion(s, 'hills')).toMatch(/locked/);
    s.regions.woods.bossDefeated = true;
    expect(setExpeditionRegion(s, 'hills')).toBeNull();
  });

  it('only allows a boss challenge after full exploration', () => {
    const s = newGame(1);
    expect(setChallengeBoss(s, true)).toMatch(/Explore/);
    s.regions.woods.progress = 100;
    expect(setChallengeBoss(s, true)).toBeNull();
  });
});

describe('gathering', () => {
  it('requires a discovered spot and enough skill', () => {
    const s = newGame(1);
    const m = s.members[0];
    expect(setActivity(s, m.id, { type: 'gather', nodeId: 'fallen_timber' })).toMatch(/Not discovered/);
    s.regions.woods.discovered.push('fallen_timber', 'herb_hollow');
    expect(setActivity(s, m.id, { type: 'gather', nodeId: 'herb_hollow' })).toMatch(/needs foraging 3/);
    expect(setActivity(s, m.id, { type: 'gather', nodeId: 'fallen_timber' })).toBeNull();
    simulate(s, 40);
    expect(s.inventory.oak_log).toBe(10);
    expect(m.skills.woodcutting.xp + m.skills.woodcutting.level).toBeGreaterThan(1);
  });

  it('tools speed up the matching skill', () => {
    const s = newGame(1);
    s.regions.woods.discovered.push('fallen_timber');
    const [a, b] = s.members;
    setActivity(s, a.id, { type: 'gather', nodeId: 'fallen_timber' });
    setActivity(s, b.id, { type: 'rest' });
    addItem(s, 'copper_hatchet', 1);
    expect(equip(s, a.id, 'copper_hatchet')).toBeNull();
    simulate(s, 40);
    expect(s.inventory.oak_log).toBeGreaterThan(10);
  });
});

describe('crafting', () => {
  it('needs a crafter, consumes inputs and produces output', () => {
    const s = newGame(1);
    for (const m of s.members) setActivity(s, m.id, { type: 'rest' });
    addItem(s, 'hide', 5);
    queueCraft(s, 'hide_vest', 1);
    simulate(s, 30);
    expect(s.inventory.hide_vest).toBeUndefined();
    setActivity(s, s.members[0].id, { type: 'craft' });
    simulate(s, 30);
    expect(s.inventory.hide_vest).toBe(1);
    expect(s.inventory.hide).toBeUndefined();
    expect(s.craftQueue).toHaveLength(0);
  });

  it('skips jobs it cannot do yet and works on the next one', () => {
    const s = newGame(1);
    for (const m of s.members) setActivity(s, m.id, { type: 'rest' });
    setActivity(s, s.members[0].id, { type: 'craft' });
    addItem(s, 'copper_ore', 6);
    addItem(s, 'oak_log', 2);
    addItem(s, 'hide', 5);
    queueCraft(s, 'copper_blade', 1); // needs crafting 2
    queueCraft(s, 'hide_vest', 1);
    simulate(s, 30);
    expect(s.inventory.hide_vest).toBe(1);
    expect(s.craftQueue.map((j) => j.recipeId)).toEqual(['copper_blade']);
  });

  it('refunds paid inputs when cancelled', () => {
    const s = newGame(1);
    addItem(s, 'hide', 5);
    setActivity(s, s.members[0].id, { type: 'craft' });
    queueCraft(s, 'hide_vest', 1);
    simulate(s, 1);
    expect(s.inventory.hide).toBeUndefined();
    cancelCraft(s, 0);
    expect(s.inventory.hide).toBe(5);
  });
});

describe('combat', () => {
  it('a full-strength party beats a woods skirmish and earns xp and gold', () => {
    const s = newGame(3);
    s.regions.woods.progress = 10;
    startCombat(s, s.members, false);
    for (let i = 0; i < 400 && s.expedition.combat; i++) simulate(s, 0.25, 0.25);
    expect(s.expedition.combat).toBeNull();
    expect(s.members.some((m) => m.xp > 0)).toBe(true);
    expect(s.stats.kills).toBeGreaterThan(0);
  });

  it('a lone level-1 member is routed by the stonefall golem', () => {
    const s = newGame(3);
    const solo = s.members[0];
    for (const m of s.members.slice(1)) setActivity(s, m.id, { type: 'rest' });
    s.expedition.regionId = 'hills';
    startCombat(s, [solo], true);
    for (let i = 0; i < 2000 && s.expedition.combat; i++) simulate(s, 0.25, 0.25);
    expect(solo.downed).toBe(true);
    expect(s.stats.wipes).toBe(1);
    expect(s.regions.hills.bossDefeated).toBe(false);
  });

  it('knocked-out members recover at camp', () => {
    const s = newGame(3);
    const m = s.members[0];
    m.hp = 0;
    m.downed = true;
    simulate(s, 120);
    expect(m.downed).toBe(false);
    expect(m.hp).toBe(memberStats(m).maxHp);
  });
});

describe('equipment, economy and saves', () => {
  it('equips and unequips through the inventory', () => {
    const s = newGame(1);
    const m = s.members[0];
    const base = memberStats(m).atk;
    addItem(s, 'copper_blade', 1);
    expect(equip(s, m.id, 'copper_blade')).toBeNull();
    expect(memberStats(m).atk).toBe(base + 4);
    expect(s.inventory.copper_blade).toBeUndefined();
    unequip(s, m.id, 'weapon');
    expect(s.inventory.copper_blade).toBe(1);
  });

  it('sells items and buys upgrades', () => {
    const s = newGame(1);
    addItem(s, 'copper_ore', 20);
    sell(s, 'copper_ore', 20);
    expect(s.gold).toBe(60);
    expect(buyUpgrade(s, 'scout')).toBeNull();
    expect(s.upgrades.scout).toBe(1);
    expect(buyUpgrade(s, 'scout')).toMatch(/gold/);
  });

  it('round-trips through serialize/deserialize', () => {
    const s = newGame(5);
    simulate(s, 300);
    const copy = deserialize(serialize(s))!;
    expect(copy).toEqual(s);
    expect(deserialize('not json')).toBeNull();
  });

  it('catches up on offline time and reports gains', () => {
    const s = newGame(9);
    s.members.push(createMember(s, 'Extra', 'ranger'));
    s.regions.woods.discovered.push('fallen_timber');
    setActivity(s, s.members[3].id, { type: 'gather', nodeId: 'fallen_timber' });
    const report = catchUp(s, 1800);
    expect(report.seconds).toBe(1800);
    expect(report.items.oak_log).toBeGreaterThan(0);
    expect(report.discoveries.length).toBeGreaterThan(0);
  });

  it('caps offline time at 8 hours', () => {
    const s = newGame(9);
    expect(catchUp(s, 100 * 3600).seconds).toBe(8 * 3600);
  });
});

describe('icons', () => {
  it('every icon the game references is in the generated icon file (run `npm run icons` if not)', async () => {
    const { ICONS } = await import('../src/ui/icons.generated');
    const { UI } = await import('../src/ui/uiIcons');
    const { CLASSES } = await import('../src/data/classes');
    const { UPGRADE_LIST } = await import('../src/data/upgrades');
    const names = [
      ...Object.values(UI),
      ...Object.values(CLASSES).map((c) => c.icon),
      ...Object.values(ENEMIES).map((e) => e.icon),
      ...Object.values(ITEMS).map((i) => i.icon),
      ...UPGRADE_LIST.map((u) => u.icon),
      ...REGIONS.flatMap((r) => [r.icon, ...r.pois.map((p) => p.icon)]),
    ];
    const missing = names.filter((n) => !ICONS[n]);
    expect(missing).toEqual([]);
  });
});
