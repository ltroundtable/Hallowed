import { describe, expect, it } from 'vitest';
import { ABILITIES, SONGS } from '../src/data/abilities';
import { ARMOUR_BASES } from '../src/data/armour';
import { B } from '../src/data/balance';
import { CLASS_LIST, CLASSES, tacticSlots } from '../src/data/classes';
import { ENEMIES } from '../src/data/enemies';
import { ITEMS } from '../src/data/items';
import { RECIPE_LIST, RECIPES } from '../src/data/recipes';
import { REGIONS } from '../src/data/regions';
import { SPECS } from '../src/data/specs';
import { WEAPON_BASES } from '../src/data/weapons';
import {
  buyUpgrade, cancelCraft, equip, pickSpec, pickUpgrade, queueCraft, resetTactics, sell, setActivity, setChallengeBoss,
  setExpeditionRegion, setGrip, setTactics, unequip,
} from '../src/engine/actions';
import { enemyFighter, startCombat, tickCombat } from '../src/engine/combat';
import { deserialize, serialize } from '../src/engine/save';
import { activeTactics, addItem, createMember, isRegionUnlocked, newGame } from '../src/engine/state';
import { combatLevel, enemyProfile, equipBlocker, heroProfile, maxHp, specChoiceDue } from '../src/engine/stats';
import { catchUp, simulate } from '../src/engine/tick';
import type { EquipSlot, GameState } from '../src/engine/types';
import { usedIconNames } from '../scripts/icon-names';

/** Run the current fight to its end in small steps. */
function fight(s: GameState, maxSeconds = 600) {
  for (let t = 0; t < maxSeconds && s.expedition.combat; t += 0.25) tickCombat(s, 0.25);
}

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
    for (const e of Object.values(ENEMIES)) {
      for (const d of e.drops) expect(ITEMS[d.item], d.item).toBeDefined();
      expect(WEAPON_BASES[e.weapon], `${e.id} weapon`).toBeDefined();
      if (e.offhand) expect(WEAPON_BASES[e.offhand], `${e.id} offhand`).toBeDefined();
      if (e.armour) expect(ARMOUR_BASES[e.armour], `${e.id} armour`).toBeDefined();
    }
  });

  it('every class references real abilities, specialisations, starters and tactic actions', () => {
    for (const c of CLASS_LIST) {
      for (const a of c.actives) expect(ABILITIES[a], a).toBeDefined();
      for (const sp of c.specs) expect(SPECS[sp], sp).toBeDefined();
      expect(ITEMS[c.starter.main], c.starter.main).toBeDefined();
      expect(ITEMS[c.starter.armor], c.starter.armor).toBeDefined();
      for (const t of c.tactics) {
        const ok = ABILITIES[t.action] || t.action.startsWith('swap:') || (t.action.startsWith('song:') && SONGS[t.action.slice(5)]);
        expect(ok, `${c.id} tactic ${t.action}`).toBeTruthy();
      }
    }
  });

  it('every starter can equip its own gear', () => {
    const s = newGame(1);
    for (const c of CLASS_LIST) {
      const m = createMember(s, 'T', c.id);
      for (const [slot, id] of Object.entries(m.equipment)) expect(equipBlocker(m, ITEMS[id!], slot as EquipSlot), `${c.id} ${id}`).toBeNull();
    }
  });

  it('POI ids are unique', () => {
    const ids = REGIONS.flatMap((r) => r.pois.map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every icon the game references is in the generated icon file (run `npm run icons` if not)', async () => {
    const { ICONS } = await import('../src/ui/icons.generated');
    expect(usedIconNames().filter((n) => !ICONS[n])).toEqual([]);
  });
});

describe('exploration', () => {
  it('starts with three explorers in the first region', () => {
    const s = newGame(1);
    expect(s.members.map((m) => m.classId)).toEqual(['squire', 'scout', 'acolyte']);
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
  it('requires a discovered spot and enough skill, and trains the skill’s attribute', () => {
    const s = newGame(1);
    const m = s.members[0];
    expect(setActivity(s, m.id, { type: 'gather', nodeId: 'fallen_timber' })).toMatch(/Not discovered/);
    s.regions.woods.discovered.push('fallen_timber', 'herb_hollow');
    expect(setActivity(s, m.id, { type: 'gather', nodeId: 'herb_hollow' })).toMatch(/needs foraging 3/);
    expect(setActivity(s, m.id, { type: 'gather', nodeId: 'fallen_timber' })).toBeNull();
    simulate(s, 40);
    expect(s.inventory.oak_log).toBe(10);
    expect(m.attributes.str.xp + m.attributes.str.level).toBeGreaterThan(1);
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
  it('needs a crafter, consumes inputs, produces output and trains the recipe’s attribute', () => {
    const s = newGame(1);
    for (const m of s.members) setActivity(s, m.id, { type: 'rest' });
    addItem(s, 'copper_ore', 6);
    addItem(s, 'oak_log', 2);
    queueCraft(s, 'copper_longsword', 1);
    simulate(s, 30);
    expect(s.inventory.copper_longsword).toBeUndefined();
    const smith = s.members[0];
    setActivity(s, smith.id, { type: 'craft' });
    simulate(s, 30);
    expect(s.inventory.copper_longsword).toBe(1);
    expect(s.inventory.copper_ore).toBeUndefined();
    expect(s.craftQueue).toHaveLength(0);
    expect(smith.attributes.str.xp + smith.attributes.str.level).toBeGreaterThan(1);
  });

  it('skips jobs it cannot do yet and works on the next one', () => {
    const s = newGame(1);
    for (const m of s.members) setActivity(s, m.id, { type: 'rest' });
    setActivity(s, s.members[0].id, { type: 'craft' });
    addItem(s, 'hide', 6);
    addItem(s, 'copper_ore', 8);
    addItem(s, 'oak_log', 2);
    queueCraft(s, 'hide_leather_armour', 1); // needs crafting 2
    queueCraft(s, 'copper_longsword', 1);
    simulate(s, 15);
    expect(s.inventory.copper_longsword).toBe(1);
    expect(s.craftQueue.map((j) => j.recipeId)).toEqual(['hide_leather_armour']);
  });

  it('refunds paid inputs when cancelled', () => {
    const s = newGame(1);
    addItem(s, 'copper_ore', 6);
    addItem(s, 'oak_log', 2);
    setActivity(s, s.members[0].id, { type: 'craft' });
    queueCraft(s, 'copper_longsword', 1);
    simulate(s, 1);
    expect(s.inventory.copper_ore).toBeUndefined();
    cancelCraft(s, 0);
    expect(s.inventory.copper_ore).toBe(6);
  });

  it('infuses casting weapons with an element', () => {
    const r = RECIPES['infuse:pine_scholars_staff@fire'];
    expect(r.inputs).toEqual({ pine_scholars_staff: 1, coal: 10 });
    expect(ITEMS['pine_scholars_staff@fire'].weapon!.element).toBe('fire');
    expect(ITEMS['pine_scholars_staff@fire'].req!.value).toBe(ITEMS.pine_scholars_staff.req!.value + B.elementalReq);
    expect(RECIPES['infuse:oak_scholars_staff@fire']).toBeUndefined(); // tier 1 is too weak to hold an element
    expect(RECIPES['infuse:iron_longsword@fire']).toBeUndefined();
  });
});

describe('heroes and stats', () => {
  it('new heroes start at class level 1 with every attribute at 1', () => {
    const s = newGame(1);
    const m = s.members[0];
    expect(m.level).toBe(1);
    expect(Object.values(m.attributes).every((a) => a.level === 1)).toBe(true);
    expect(maxHp(m)).toBe(B.hp.base + B.hp.perEnd);
    expect(combatLevel(m)).toBe(1);
  });

  it('recruits found further out arrive trained for their region', () => {
    const s = newGame(1);
    const tobin = createMember(s, 'Tobin', 'guard', 8);
    expect(tobin.level).toBe(1 + Math.round(7 * 1.3));
    expect(tobin.attributes.end.level).toBeGreaterThan(tobin.attributes.int.level);
  });

  it('combat level is 60% class level and 40% average attribute', () => {
    const s = newGame(1);
    const m = s.members[0];
    m.level = 20;
    for (const a of Object.values(m.attributes)) a.level = 10;
    expect(combatLevel(m)).toBe(Math.floor(0.6 * 20 + 0.4 * 10));
  });

  it('a versatile weapon held in two hands hits harder and slower, and empties the off hand', () => {
    const s = newGame(1);
    const g = createMember(s, 'G', 'guard');
    s.members.push(g);
    const one = heroProfile(g).main!;
    expect(g.equipment.off).toBe('worn_round_shield');
    expect(setGrip(s, g.id, 0, true)).toBeNull();
    const two = heroProfile(g).main!;
    expect(two.dmg).toBeGreaterThan(one.dmg);
    expect(two.interval).toBeGreaterThan(one.interval);
    expect(g.equipment.off).toBeUndefined();
    expect(s.inventory.worn_round_shield).toBe(1);
  });

  it('classes are held to their weapon families, armour weights and attribute thresholds', () => {
    const s = newGame(1);
    const sq = s.members[0];
    const init = createMember(s, 'I', 'initiate');
    expect(equipBlocker(init, ITEMS.copper_longsword, 'main')).toMatch(/can’t use swords/);
    expect(equipBlocker(init, ITEMS.copper_chain_mail, 'armor')).toMatch(/heavy/);
    expect(equipBlocker(sq, ITEMS.iron_longsword, 'main')).toMatch(/Needs/);
    sq.attributes.str.level = B.weaponReq[2];
    expect(equipBlocker(sq, ITEMS.iron_longsword, 'main')).toBeNull();
    expect(equipBlocker(init, ITEMS.copper_dagger, 'main')).toBeNull(); // daggers are common to everyone
  });

  it('shields block; crossbows hit harder than bows; sabres swing faster than greatswords', () => {
    const s = newGame(1);
    expect(heroProfile(createMember(s, 'G', 'guard')).shield).not.toBeNull();
    expect(WEAPON_BASES.light_crossbow.dmg).toBeGreaterThan(WEAPON_BASES.shortbow.dmg);
    expect(WEAPON_BASES.sabre.interval).toBeLessThan(WEAPON_BASES.greatsword.interval);
  });

  it('enemies get stronger with level, and bosses much more so', () => {
    const lo = enemyProfile('wolf', 1);
    const hi = enemyProfile('wolf', 10);
    expect(hi.maxHp).toBeGreaterThan(lo.maxHp);
    expect(hi.scale).toBeGreaterThan(lo.scale);
    expect(enemyProfile('thornback', 5).maxHp).toBeGreaterThan(enemyProfile('wolf', 5).maxHp * B.enemy.bossHp);
  });
});

describe('class ladder and tactics', () => {
  it('abilities, upgrades and specialisations unlock on the ladder', () => {
    const s = newGame(1);
    const m = s.members[0];
    const abilities = () => activeTactics(m).map((t) => t.action).filter((a) => !a.startsWith('swap:'));
    expect(abilities()).toEqual([]); // nothing learned yet (weapon swaps work from the start)
    m.level = 5;
    m.tactics = [];
    expect(abilities()).toContain('power_strike');
    expect(pickUpgrade(s, m.id, 0, 'crushing')).toMatch(/Not unlocked/);
    m.level = 15;
    expect(specChoiceDue(m)).toBe('first');
    expect(pickSpec(s, m.id, 'upgrade')).toMatch(/Nothing/);
    expect(pickSpec(s, m.id, 'duelist')).toBeNull();
    expect(pickUpgrade(s, m.id, 0, 'crushing')).toBeNull();
    expect(pickUpgrade(s, m.id, 0, 'swift')).toMatch(/Already/);
    m.level = 45;
    expect(pickSpec(s, m.id, 'upgrade')).toBeNull();
    m.level = 65;
    expect(pickSpec(s, m.id, 'heavy_weapons')).toBeNull();
    expect(m.picks.specs).toEqual(['duelist', 'heavy_weapons']);
    expect(specChoiceDue(m)).toBeNull();
  });

  it('tactics follow class defaults until edited, and are cut to the slot count', () => {
    const s = newGame(1);
    const m = s.members[0];
    m.level = 80;
    expect(activeTactics(m)).toHaveLength(Math.min(tacticSlots(80), CLASSES.squire.tactics.length));
    expect(setTactics(s, m.id, [{ cond: 'always', action: 'cleave' }])).toBeNull();
    expect(m.tacticsAuto).toBe(false);
    expect(activeTactics(m)).toEqual([{ cond: 'always', action: 'cleave' }]);
    resetTactics(s, m.id);
    expect(m.tacticsAuto).toBe(true);
    expect(tacticSlots(1)).toBe(2);
    expect(tacticSlots(90)).toBe(10);
  });
});

describe('combat', () => {
  it('a full-strength party beats a woods skirmish and earns class XP, attribute XP and gold', () => {
    const s = newGame(3);
    s.regions.woods.progress = 10;
    startCombat(s, s.members, false);
    fight(s);
    expect(s.expedition.combat).toBeNull();
    expect(s.stats.wipes).toBe(0);
    expect(s.members.some((m) => m.xp > 0 || m.level > 1)).toBe(true);
    expect(s.members.some((m) => m.attributes.end.xp > 0 || m.attributes.end.level > 1)).toBe(true);
    expect(s.stats.kills).toBeGreaterThan(0);
    expect(s.gold).toBeGreaterThan(0);
  });

  it('a lone level-1 hero is routed by the stonefall golem', () => {
    const s = newGame(3);
    const solo = s.members[0];
    for (const m of s.members.slice(1)) setActivity(s, m.id, { type: 'rest' });
    s.expedition.regionId = 'hills';
    startCombat(s, [solo], true);
    fight(s, 2000);
    expect(solo.downed).toBe(true);
    expect(s.stats.wipes).toBe(1);
    expect(s.regions.hills.bossDefeated).toBe(false);
  });

  it('a melee enemy going for the back line is held by the guard', () => {
    const s = newGame(4);
    const guard = createMember(s, 'G', 'guard');
    guard.activity = { type: 'explore' };
    s.members.push(guard);
    const scout = s.members[1];
    for (const m of s.members) if (m !== guard && m !== scout) setActivity(s, m.id, { type: 'rest' });
    startCombat(s, [guard, scout], false);
    const c = s.expedition.combat!;
    c.fighters = c.fighters.filter((f) => f.side === 'hero');
    const bandit = enemyFighter(s, 'bandit', 1);
    bandit.maxHp = bandit.hp = 100000;
    c.fighters.unshift(bandit);
    const gf = c.fighters.find((f) => f.memberId === guard.id)!;
    const targets = new Set<number>();
    for (let i = 0; i < 120; i++) {
      tickCombat(s, 0.25);
      if (bandit.target != null) targets.add(bandit.target);
    }
    expect([...targets]).toEqual([gf.uid]);
  });

  it('enemies are immune, resistant or weak to damage types', () => {
    expect(ENEMIES.wisp.tags?.fire).toBe('immune');
    expect(ENEMIES.skeleton.tags?.bludgeoning).toBe('weak');
    expect(ENEMIES.wraith.tags?.light).toBe('weak');
  });

  it('ten kills of a kind reveal its weaknesses', () => {
    const s = newGame(5);
    for (let i = 0; i < 10; i++) {
      startCombat(s, s.members, false);
      const c = s.expedition.combat!;
      c.fighters = c.fighters.filter((f) => f.side === 'hero');
      const w = enemyFighter(s, 'wolf', 1);
      w.hp = w.maxHp = 1;
      c.fighters.unshift(w);
      fight(s);
    }
    expect(s.bestiary.wolf).toBe(10);
    expect(s.known).toContain('wolf');
  });

  it('knocked-out members recover at camp', () => {
    const s = newGame(3);
    for (const x of s.members) setActivity(s, x.id, { type: 'rest' });
    const m = s.members[0];
    m.hp = 0;
    m.downed = true;
    simulate(s, 120);
    expect(m.downed).toBe(false);
    simulate(s, 1200);
    expect(m.downed).toBe(false);
    expect(m.hp).toBe(maxHp(m));
  });
});

describe('equipment, economy and saves', () => {
  it('equips and unequips through the inventory', () => {
    const s = newGame(1);
    const m = s.members[0];
    expect(m.equipment.main).toBe('worn_longsword');
    const before = heroProfile(m).main!.dmg;
    addItem(s, 'copper_longsword', 1);
    expect(equip(s, m.id, 'copper_longsword')).toBeNull();
    expect(heroProfile(m).main!.dmg).toBeGreaterThan(before);
    expect(s.inventory.copper_longsword).toBeUndefined();
    expect(s.inventory.worn_longsword).toBe(1);
    unequip(s, m.id, 'main');
    expect(s.inventory.copper_longsword).toBe(1);
    expect(heroProfile(m).main).toBeNull();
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
    s.members.push(createMember(s, 'Extra', 'scout'));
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

  it('upgrades a version 2 save: new classes, slots and item names', () => {
    const skills = newGame(1).members[0].skills;
    const old = {
      version: 2,
      rng: 7,
      gold: 50,
      members: [
        { id: 1, name: 'Bram', classId: 'warrior', level: 10, xp: 0, hp: 50, skills, attributes: { str: { level: 10, xp: 0 } },
          equipment: { weapon: 'copper_longsword', armor: 'hide_vest' }, activity: { type: 'explore' }, gatherTimer: 0, downed: false },
        { id: 2, name: 'Lyra', classId: 'ranger', level: 3, xp: 0, hp: 40, skills, attributes: { str: { level: 1, xp: 0 } },
          equipment: { weapon: 'hunting_bow' }, activity: { type: 'rest' }, gatherTimer: 0, downed: false },
      ],
      inventory: { feather_bow: 1, oak_cudgel: 2, gone_item: 3 },
      seen: ['feather_bow'],
      craftQueue: [],
    };
    const up = deserialize(JSON.stringify(old))!;
    expect(up.version).toBe(3);
    expect(up.members.map((m) => m.classId)).toEqual(['squire', 'scout']);
    expect(up.members[0].equipment.main).toBe('copper_longsword');
    expect(up.members[0].equipment.armor).toBe('hide_leather_armour');
    expect(up.members[1].equipment.main).toBe('oak_shortbow');
    expect(up.members[0].level).toBeGreaterThan(5);
    expect(up.inventory).toEqual({ pine_recurve_bow: 1, copper_club: 2 });
    expect(up.orders.focus).toBe('none');
    expect(up.known).toEqual([]);
  });
});
