// Combat. Heroes and enemies are Fighters with Profiles built by the same formulas, and follow the
// same rules: weighted threat targeting, melee holding, the combat triangle and damage tags.
import { ABILITIES, SONGS } from '../data/abilities';
import { B } from '../data/balance';
import { CLASSES } from '../data/classes';
import { ENEMIES } from '../data/enemies';
import { ITEMS } from '../data/items';
import { REGIONS, REGION_MAP } from '../data/regions';
import { CONDITIONS } from '../data/tactics';
import {
  abilityUpgrade, combatLevel, enemyProfile, hasCapstone, hasCapstoneUpgrade, hasPassive, heroProfile, knownActives,
  passiveUpgraded, setCount, setSlots, type Held, type Profile,
} from './stats';
import { activeTactics, addItem, addLog, gainClassXp, gainWeightedXp, memberById, pick, rand, randInt, removeItem } from './state';
import type { AttributeId, Combat, DamageType, Fighter, GameState, Member, StatusId, Style, TagLevel, Weights } from './types';

const FEED_LINES = 8;
const SALVE_THRESHOLD = 0.4;
const MAGIC: DamageType[] = ['force', 'earth', 'water', 'air', 'fire', 'light', 'dark', 'psychic'];
const PHYSICAL: DamageType[] = ['bludgeoning', 'piercing', 'slashing'];
const BEATS: Record<Style, Style> = { melee: 'ranged', ranged: 'magic', magic: 'melee' };
const DISABLES: StatusId[] = ['stun', 'knockdown', 'sleep', 'freeze', 'fear'];
const DOTS: StatusId[] = ['bleed', 'poison', 'burn', 'dot', 'venom'];
const DEBUFFS: StatusId[] = [
  'stun', 'knockdown', 'sleep', 'fear', 'charm', 'silence', 'slow', 'root', 'daze', 'blind', 'weaken', 'curse',
  'armour_break', 'mr_strip', 'catch', 'freeze', 'pin', 'dread', 'hooked',
];
const SONG_IDS = Object.keys(SONGS);

export const isMagic = (t: DamageType) => MAGIC.includes(t);

// ---------- Profiles (cached per tick) ----------

let cache = new Map<number, Profile>();
const enemyCache = new Map<string, Profile>();

function prof(state: GameState, f: Fighter): Profile {
  let p = cache.get(f.uid);
  if (!p) {
    if (f.side === 'hero') p = heroProfile(memberById(state, f.memberId!)!);
    else {
      const key = `${f.defId}@${f.level}`;
      p = enemyCache.get(key) ?? enemyProfile(f.defId!, f.level);
      enemyCache.set(key, p);
    }
    cache.set(f.uid, p);
  }
  return p;
}

function memberOf(state: GameState, f: Fighter): Member | undefined {
  return f.side === 'hero' && f.memberId != null ? memberById(state, f.memberId) : undefined;
}

// ---------- Setup ----------

export function enemyFighter(state: GameState, defId: string, level: number): Fighter {
  const d = ENEMIES[defId];
  const p = enemyProfile(defId, level);
  const f: Fighter = {
    uid: state.nextId++, side: 'enemy', defId, name: d.name, icon: d.icon, level, hp: p.maxHp, maxHp: p.maxHp, attrs: p.attrs,
    swing: rand(state) * 0.8 + 0.3, offSwing: 1, cast: null,
    cds: d.ability ? { [d.ability.id]: d.ability.cooldown * (0.3 + 0.5 * rand(state)) } : {},
    statuses: [], ev: {}, dmgDone: 0, target: null, n: {}, dead: false,
  };
  f.swingMax = f.swing;
  f.offSwingMax = f.offSwing;
  return f;
}

function heroFighter(state: GameState, m: Member): Fighter {
  const p = heroProfile(m);
  const f: Fighter = {
    uid: state.nextId++, side: 'hero', memberId: m.id, name: m.name, icon: CLASSES[m.classId].icon, level: combatLevel(m),
    hp: Math.min(m.hp, p.maxHp), maxHp: p.maxHp, attrs: p.attrs, swing: rand(state) * 0.6 + 0.2, offSwing: 1, cast: null, cds: {},
    statuses: [], ev: {}, dmgDone: 0, target: null, n: {}, dead: false,
  };
  f.swingMax = f.swing;
  f.offSwingMax = f.offSwing;
  return f;
}

/** Members currently fighting: started the fight, still assigned to explore, still standing. */
export function combatParty(state: GameState, c: Combat): Member[] {
  return c.participants
    .map((id) => memberById(state, id))
    .filter((m): m is Member => !!m && m.activity.type === 'explore' && !m.downed);
}

export function heroFighters(c: Combat): Fighter[] {
  return c.fighters.filter((f) => f.side === 'hero');
}

export function startCombat(state: GameState, party: Member[], boss: boolean): void {
  const exp = state.expedition;
  const region = REGION_MAP[exp.regionId];
  const progress = state.regions[region.id].progress;
  const fighters: Fighter[] = [];
  if (boss) {
    fighters.push(enemyFighter(state, region.boss, region.level + B.enemy.bossLevel));
  } else {
    // Ambushes grow as a region is explored: up to party − 1 enemies at first, party from 25%, party + 1 from 50%.
    const E = B.encounter;
    const extra = (progress >= E.fullAt ? 1 : 0) + (progress >= E.extraAt ? 1 : 0) - 1;
    const lo = Math.max(1, Math.ceil(party.length / 2));
    const n = randInt(state, lo, Math.max(lo, Math.min(E.maxEnemies, party.length + extra)));
    const maxBonus = Math.min(4, Math.floor(progress / 25));
    for (let i = 0; i < n; i++) fighters.push(enemyFighter(state, pick(state, region.enemies), region.level + randInt(state, 0, maxBonus)));
  }
  for (const m of party) fighters.push(heroFighter(state, m));
  const c: Combat = {
    fighters, boss, time: 0, participants: party.map((m) => m.id), salveCooldown: 0, feed: [], loot: {}, gold: 0, slain: [],
    analysed: [], quarry: {}, once: {},
  };
  exp.combat = c;
  exp.status = 'combat';
  cache = new Map();
  fightStart(state, c);
  const names = fighters.filter((f) => f.side === 'enemy').map((f) => f.name);
  if (boss) addLog(state, `The party challenges ${names[0]}!`, 'danger', fighters[0].icon);
  else feed(c, `Ambushed by ${summarize(names)}!`);
}

function fightStart(state: GameState, c: Combat) {
  for (const f of heroFighters(c)) {
    const m = memberOf(state, f)!;
    const p = prof(state, f);
    if (p.specs.includes('ambusher')) f.statuses.push({ id: 'hidden', t: 30, v: 1, src: f.uid });
    if (p.traits.includes('loaded')) f.swing = 0;
    if (m.classId === 'initiate' && hasCapstone(m)) for (const e of living(c, 'enemy')) analyse(state, c, e);
    if (m.classId === 'scout') pickQuarry(state, c, f, m);
    if (m.classId === 'songweaver') {
      const i = SONG_IDS.indexOf(m.song);
      f.n.song = i >= 0 && m.level >= SONGS[m.song].unlock ? i : 0;
      f.n.cresc = 0;
    }
  }
}

// ---------- Small helpers ----------

function feed(c: Combat, line: string) {
  c.feed.push(line);
  if (c.feed.length > FEED_LINES) c.feed.shift();
}

export function living(c: Combat, side: 'hero' | 'enemy'): Fighter[] {
  return c.fighters.filter((f) => f.side === side && !f.dead);
}

function byUid(c: Combat, uid: number | null | undefined): Fighter | undefined {
  return uid == null ? undefined : c.fighters.find((f) => f.uid === uid);
}

function other(side: 'hero' | 'enemy'): 'hero' | 'enemy' {
  return side === 'hero' ? 'enemy' : 'hero';
}

function status(f: Fighter, id: StatusId) {
  return f.statuses.find((s) => s.id === id);
}

function has(f: Fighter, id: StatusId): boolean {
  return f.statuses.some((s) => s.id === id);
}

function sumStatus(f: Fighter, id: StatusId): number {
  return f.statuses.reduce((s, x) => (x.id === id ? s + x.v * (x.stacks ?? 1) : s), 0);
}

function hpFrac(f: Fighter) {
  return f.maxHp > 0 ? f.hp / f.maxHp : 0;
}

export function disabled(f: Fighter): boolean {
  return f.statuses.some((s) => DISABLES.includes(s.id));
}

/** Living heroes of a class, with their member. */
function classHeroes(state: GameState, c: Combat, classId: string): [Fighter, Member][] {
  const out: [Fighter, Member][] = [];
  for (const f of living(c, 'hero')) {
    const m = memberOf(state, f);
    if (m?.classId === classId) out.push([f, m]);
  }
  return out;
}

function partyHasSpec(state: GameState, c: Combat, spec: string, upgraded = false): Fighter | undefined {
  return living(c, 'hero').find((f) => (upgraded ? prof(state, f).specsUp : prof(state, f).specs).includes(spec));
}

function levelFactor(own: number, enemy: number) {
  return Math.max(B.levelFactor.min, Math.min(B.levelFactor.max, enemy / Math.max(1, own)));
}

function avgEnemyLevel(c: Combat) {
  const es = c.fighters.filter((f) => f.side === 'enemy');
  return es.reduce((s, e) => s + e.level, 0) / Math.max(1, es.length);
}

/** Training map: a hero gains XP split across weights, scaled by the enemy-level factor. */
function train(state: GameState, c: Combat, f: Fighter, weights: Weights, units: number, enemyLevel?: number) {
  if (f.side !== 'hero' || units <= 0) return;
  const m = memberOf(state, f);
  if (!m) return;
  gainWeightedXp(state, m, weights, units * B.xpUnit * levelFactor(f.level, enemyLevel ?? avgEnemyLevel(c)));
}

function trainAttr(state: GameState, c: Combat, f: Fighter, attr: AttributeId, units: number, enemyLevel?: number) {
  train(state, c, f, { [attr]: 1 }, units, enemyLevel);
}

function summarize(names: string[]): string {
  const counts = new Map<string, number>();
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts].map(([n, k]) => (k > 1 ? `${n} ×${k}` : n)).join(', ');
}

// ---------- Statuses ----------

/** Apply a status. Debuffs can be resisted (tenacity) or eaten by a Sanctify shield. Returns false if it didn't land. */
function addStatus(
  state: GameState, c: Combat, src: Fighter, target: Fighter, id: StatusId, dur: number, v: number,
  extra?: { maxStacks?: number; x?: string },
): boolean {
  if (target.dead) return false;
  if (DEBUFFS.includes(id) && src.side !== target.side) {
    const tm = memberOf(state, target);
    if (tm && id === 'knockdown' && hasPassive(tm, 'heavy_footing')) return false;
    if (tm && id === 'stun' && passiveUpgraded(tm, 'heavy_footing')) return false;
    if (ENEMIES[target.defId ?? '']?.boss && ['stun', 'sleep', 'charm', 'freeze', 'knockdown'].includes(id)) dur *= 0.5;
    const sanct = target.statuses.find((s) => s.id === 'shield' && s.x === 'sanctify');
    if (sanct) {
      sanct.x = undefined;
      return false;
    }
    const ten = prof(state, target).tenacity;
    if (rand(state) < B.tenacity.resistMax * (ten / (ten + B.tenacity.resistHalf))) {
      train(state, c, target, { end: 0.5, cha: 0.5 }, 1, src.level);
      return false;
    }
    dur *= B.tenacity.durationHalf / (B.tenacity.durationHalf + ten);
    if (target.side === 'hero' && living(c, 'hero').some((h) => prof(state, h).traits.includes('rallying_standard'))) dur *= 0.7;
  }
  const cur = target.statuses.find((s) => s.id === id && (id !== 'shield' || s.src === src.uid));
  if (cur) {
    if (extra?.maxStacks) cur.stacks = Math.min(extra.maxStacks, (cur.stacks ?? 1) + 1);
    cur.t = Math.max(cur.t, dur);
    cur.v = id === 'shield' ? cur.v + v : Math.max(cur.v, v);
    if (extra?.x) cur.x = extra.x;
    cur.src = src.uid;
    return true;
  }
  target.statuses.push({ id, t: dur, v, src: src.uid, ...(extra?.x ? { x: extra.x } : {}) });
  if (['stun', 'knockdown', 'sleep', 'freeze', 'silence', 'fear'].includes(id)) interrupt(state, c, target, true);
  return true;
}

function removeDebuff(target: Fighter): boolean {
  const i = target.statuses.findIndex((s) => DEBUFFS.includes(s.id) || DOTS.includes(s.id));
  if (i < 0) return false;
  target.statuses.splice(i, 1);
  return true;
}

function abilityLabel(f: Fighter, id: string): string {
  return f.side === 'hero' ? ABILITIES[id]?.name ?? id : ENEMIES[f.defId!].ability?.name ?? id;
}

/** Cancel a cast or wind-up. Composure and Focus protect a hero's own casts unless forced (stuns). */
function interrupt(state: GameState, c: Combat, f: Fighter, force = false): boolean {
  if (!f.cast) return false;
  if (f.side === 'hero' && !force) {
    const m = memberOf(state, f)!;
    if (prof(state, f).traits.includes('focus')) return false;
    if (hasPassive(m, 'composure') && (passiveUpgraded(m, 'composure') || !living(c, 'enemy').some((e) => e.target === f.uid))) return false;
  }
  const id = f.cast.ability;
  const cd = f.side === 'hero' ? ABILITIES[id]?.cooldown ?? 4 : ENEMIES[f.defId!].ability?.cooldown ?? 6;
  f.cds[id] = cd * 0.5;
  f.cast = null;
  feed(c, `${f.name}'s ${abilityLabel(f, id)} is interrupted!`);
  return true;
}

/** Stagger: interrupts a cast and delays the next swing a little. */
function stagger(state: GameState, c: Combat, f: Fighter) {
  interrupt(state, c, f);
  f.swing += 0.3;
}

// ---------- Threat and targeting ----------

function shareOf(c: Combat, f: Fighter) {
  const team = c.fighters.filter((x) => x.side === f.side).reduce((s, x) => s + x.dmgDone, 0);
  return team > 0 ? f.dmgDone / team : 0;
}

function reachOf(state: GameState, f: Fighter) {
  return has(f, 'hooked') ? 'melee' : prof(state, f).reach;
}

function focusMatches(state: GameState, c: Combat, e: Fighter): boolean {
  const rule = state.orders.focus;
  if (rule === 'none' || e.side !== 'enemy') return false;
  const es = living(c, 'enemy');
  if (!es.length) return false;
  const p = prof(state, e);
  switch (rule) {
    case 'weakest':
      return e === es.reduce((a, b) => (b.hp < a.hp ? b : a));
    case 'strongest':
      return e === es.reduce((a, b) => (b.maxHp > a.maxHp ? b : a));
    case 'casters':
      return p.style === 'magic';
    case 'ranged':
      return p.reach === 'ranged';
    case 'boss':
      return !!ENEMIES[e.defId!]?.boss;
  }
}

/** How much `x` wants to attack `y`. */
export function threatOf(state: GameState, c: Combat, x: Fighter, y: Fighter): number {
  const py = prof(state, y);
  let t = B.threat.base * (reachOf(state, y) === 'melee' ? B.threat.melee : B.threat.ranged) * py.threat;
  t += shareOf(c, y) * B.threat.share;
  t += (y.n.g ?? 0) + (x.ev[y.uid] ?? 0);
  if (x.side === 'hero') {
    if (focusMatches(state, c, y)) t += B.threat.focus;
    const prot = state.orders.protect;
    if (prot != null) {
      const pf = c.fighters.find((f) => f.memberId === prot && !f.dead);
      if (pf && y.target === pf.uid) t += B.threat.protect;
    }
    const xm = memberOf(state, x);
    if (y.n.slipped && (prof(state, x).reach === 'ranged' || xm?.classId !== 'guard')) t += B.threat.slipped;
  } else if (y.n.duelOn === x.uid) {
    t += 20;
  }
  return Math.max(0.1, t);
}

function targetable(f: Fighter) {
  return !f.dead && !has(f, 'hidden');
}

/** Weighted pick by threat² (Sharpshooters simply take the best). */
function weightedPick(state: GameState, c: Combat, x: Fighter, options: Fighter[], best = false): Fighter | undefined {
  if (options.length === 0) return undefined;
  const ws = options.map((y) => threatOf(state, c, x, y) ** 2);
  if (best) return options[ws.indexOf(Math.max(...ws))];
  let roll = rand(state) * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < options.length; i++) {
    roll -= ws[i];
    if (roll <= 0) return options[i];
  }
  return options[options.length - 1];
}

/** Melee fighters on a side with room to hold another melee attacker (Unbroken Line: Guards always). */
function holders(state: GameState, c: Combat, side: 'hero' | 'enemy', except?: Fighter): Fighter[] {
  return living(c, side).filter((h) => {
    if (reachOf(state, h) !== 'melee' || has(h, 'hidden') || disabled(h)) return false;
    const m = memberOf(state, h);
    if (m?.classId === 'guard' && hasCapstone(m)) return true;
    const held = c.fighters.filter((a) => a !== except && !a.dead && a.side !== side && a.target === h.uid && reachOf(state, a) === 'melee').length;
    return held < prof(state, h).hold;
  });
}

/**
 * Pick a target. Forced targets (taunt, hook, duel, pin) come first. A melee fighter attacked up close
 * must fight back unless its weapon has reach; a melee fighter going for a ranged target is intercepted
 * by an opposing melee fighter with room to hold it.
 */
function chooseTarget(state: GameState, c: Combat, f: Fighter): Fighter | undefined {
  const charmed = has(f, 'charm');
  const pool = (charmed ? living(c, f.side).filter((x) => x !== f) : living(c, other(f.side))).filter(targetable);
  if (pool.length === 0) return undefined;
  if (!charmed) {
    for (const id of ['taunt', 'hooked'] as StatusId[]) {
      const t = byUid(c, status(f, id)?.src);
      if (t && targetable(t)) return setTarget(state, c, f, t);
    }
    const duel = byUid(c, f.n.duelLocked);
    if (duel && targetable(duel)) return setTarget(state, c, f, duel);
    if (has(f, 'pin')) {
      const t = byUid(c, f.target);
      if (t && targetable(t)) return t;
    }
  }
  const p = prof(state, f);
  const m = memberOf(state, f);
  if (m?.classId === 'scout' && !charmed) {
    const q = (c.quarry[f.uid] ?? []).map((u) => byUid(c, u)).filter((x): x is Fighter => !!x && targetable(x));
    if (q.length && rand(state) < 0.7) return setTarget(state, c, f, q[0]);
  }
  const best = p.specs.includes('sharpshooter');
  if (reachOf(state, f) === 'melee' && !charmed) {
    const free = p.traits.includes('reach') || p.traits.includes('whirling_reach') || p.specs.includes('lancer');
    const engagers = pool.filter((e) => e.target === f.uid && reachOf(state, e) === 'melee');
    if (engagers.length && !free) return setTarget(state, c, f, weightedPick(state, c, f, engagers)!);
    let t = weightedPick(state, c, f, pool, best)!;
    if (reachOf(state, t) === 'ranged' && !p.traits.includes('whirling_reach') && !p.traits.includes('hurl')) {
      const hs = holders(state, c, other(f.side), f);
      if (hs.length) t = hs.reduce((a, b) => (threatOf(state, c, f, b) > threatOf(state, c, f, a) ? b : a));
    }
    return setTarget(state, c, f, t);
  }
  return setTarget(state, c, f, weightedPick(state, c, f, pool, best)!);
}

function setTarget(state: GameState, c: Combat, f: Fighter, t: Fighter): Fighter {
  const changed = f.target !== t.uid;
  f.target = t.uid;
  if (f.side === 'enemy' && t.side === 'hero') {
    const slipped = reachOf(state, f) === 'melee' && reachOf(state, t) === 'ranged' ? 1 : 0;
    if (slipped && !f.n.slipped) {
      // Lancers take a free swing at anything slipping past to the back line.
      const lancer = living(c, 'hero').find((h) => prof(state, h).specs.includes('lancer') && !disabled(h));
      if (lancer) weaponHit(state, c, lancer, f, { pct: 1, kind: 'proc', verb: 'skewers' });
    }
    f.n.slipped = slipped;
    if (changed) onTargeted(state, c, f, t);
  }
  return t;
}

/** First-targeted effects: Captivating (passive) and Performer's Garb. */
function onTargeted(state: GameState, c: Combat, e: Fighter, h: Fighter) {
  const m = memberOf(state, h);
  if (m && hasPassive(m, 'captivating')) {
    const key = `capt_${h.uid}`;
    if ((c.once[key] ?? 0) < (passiveUpgraded(m, 'captivating') ? 2 : 1)) {
      c.once[key] = (c.once[key] ?? 0) + 1;
      if (addStatus(state, c, h, e, 'charm', 3, 1)) feed(c, `${e.name} is captivated by ${h.name}.`);
    }
  }
  if (prof(state, h).armourTrait === 'captivating_garb' && !c.once[`garb_${h.uid}`]) {
    c.once[`garb_${h.uid}`] = 1;
    e.statuses.push({ id: 'lockout', t: 10, v: 1, src: h.uid });
  }
}

// ---------- Damage ----------

type HitKind = 'basic' | 'martial' | 'spell' | 'bolt' | 'proc';

interface Hit {
  raw: number;
  types: DamageType[];
  mode: 'split' | 'best';
  kind: HitKind;
  canDodge?: boolean;
  noBlock?: boolean;
  forceCrit?: boolean;
  noCrit?: boolean;
  critBonus?: number;
  /** Fraction of armour ignored. */
  pierce?: number;
  annihilate?: boolean;
  /** Attribute weights this hit trains, and how many units. */
  trains?: Weights;
  units?: number;
  hand?: 'main' | 'off';
  ability?: string;
  silent?: boolean;
  verb?: string;
}

interface HitResult {
  dmg: number;
  crit: boolean;
  dodged: boolean;
  blocked: boolean;
  parried: boolean;
  killed: boolean;
}

function tagMult(state: GameState, c: Combat, att: Fighter, def: Fighter, t: DamageType): number {
  const tags = prof(state, def).tags;
  let tag: TagLevel | undefined = tags[t];
  if (!tag && isMagic(t)) {
    tag = tags.magic;
    // Arcanist: force ignores magic resistance (but still finds magic weakness).
    if (t === 'force' && tag && tag !== 'weak' && prof(state, att).specs.includes('arcanist')) tag = undefined;
  }
  if (!tag) return 1;
  if (tag === 'weak') {
    const am = memberOf(state, att);
    if (am?.classId === 'initiate' && hasCapstoneUpgrade(am) && c.analysed.includes(def.uid)) return 3;
    return B.tag.weak;
  }
  return B.tag[tag];
}

/** The type an enemy is weak to, if any. */
function weakestType(state: GameState, def: Fighter, magicOnly: boolean): DamageType | null {
  const tags = prof(state, def).tags;
  const pool = magicOnly ? MAGIC : [...PHYSICAL, ...MAGIC];
  return pool.find((t) => tags[t] === 'weak') ?? null;
}

/** Analysis and Shared Insight turn damage against analysed enemies into their weakness. */
function convertTypes(state: GameState, c: Combat, att: Fighter, def: Fighter, types: DamageType[]): DamageType[] {
  if (att.side !== 'hero' || !c.analysed.includes(def.uid)) return types;
  const am = memberOf(state, att);
  const initiates = classHeroes(state, c, 'initiate').map(([, m]) => m);
  const insight = initiates.some((m) => hasPassive(m, 'shared_insight'));
  const insightPhys = initiates.some((m) => passiveUpgraded(m, 'shared_insight'));
  return types.map((t) => {
    if (t === 'force' && am?.classId === 'initiate') return weakestType(state, def, true) ?? t;
    if (isMagic(t) && insight) return weakestType(state, def, true) ?? t;
    if (!isMagic(t) && insightPhys) return weakestType(state, def, false) ?? t;
    return t;
  });
}

function mitigation(state: GameState, att: Fighter, def: Fighter, t: DamageType, hit: Hit, crit: boolean): number {
  if (hit.annihilate) return 1;
  const pa = prof(state, att);
  const pd = prof(state, def);
  if (isMagic(t)) {
    const mr = pd.mr * (1 - Math.min(0.8, sumStatus(def, 'mr_strip')));
    return B.mitigation / (B.mitigation + Math.max(0, mr - pa.magicPen));
  }
  if (crit && pa.traits.includes('precise') && hit.hand !== 'off') return 1;
  if (pa.traits.includes('armour_breaker') && pd.armourWeight === 'heavy') return 1;
  let armour = pd.armour * (1 - Math.min(0.8, sumStatus(def, 'armour_break')));
  armour *= 1 - (hit.pierce ?? 0);
  return B.mitigation / (B.mitigation + Math.max(0, armour - pa.armourPen));
}

/** Armour traits: chance a hit of this type glances off for half damage. */
const GLANCE: Record<string, Partial<Record<DamageType, 'sometimes' | 'often'>>> = {
  arrow_catcher: { piercing: 'sometimes' },
  padded: { bludgeoning: 'sometimes' },
  studs: { slashing: 'sometimes' },
  weatherproof: { water: 'sometimes' },
  riveted: { piercing: 'sometimes' },
  mail: { slashing: 'often' },
  scales: { piercing: 'often' },
  plate: { slashing: 'often', piercing: 'often' },
};

function glanceMult(state: GameState, def: Fighter, t: DamageType): number {
  const tr = prof(state, def).armourTrait;
  if (!tr) return 1;
  const g = GLANCE[tr]?.[t];
  if (g && rand(state) < B.glance[g]) return 0.5;
  if (tr === 'mail' && t === 'piercing' && rand(state) < B.glance.sometimes) return 1.25;
  return 1;
}

function damageDealtMult(state: GameState, c: Combat, att: Fighter, def: Fighter): number {
  let m = (1 + sumStatus(att, 'empower')) * (1 - Math.min(0.6, sumStatus(att, 'weaken') + sumStatus(att, 'curse') + sumStatus(att, 'catch')));
  if (att.side === 'hero') {
    m *= 1 + songStrength(state, c, 'valour') * 0.08;
    // Shoulder to Shoulder: allies hitting the Squire's target.
    if (classHeroes(state, c, 'squire').some(([sq, sm]) => sq !== att && hasPassive(sm, 'shoulder_to_shoulder') && sq.target === def.uid)) m *= 1.1;
    if (partyHasSpec(state, c, 'warleader') && focusMatches(state, c, def)) m *= 1.1;
  } else {
    m *= 1 - songStrength(state, c, 'dread') * 0.1;
    if (has(att, 'taunt') && partyHasSpec(state, c, 'taunting', true)) m *= 0.8;
  }
  return m;
}

function damageTakenMult(state: GameState, c: Combat, def: Fighter, att: Fighter, magical: boolean): number {
  let m = 1 - Math.min(0.75, sumStatus(def, 'fortify'));
  if (def.side === 'hero') {
    const wall = classHeroes(state, c, 'guard').some(
      ([g, gm]) => g !== def && hasPassive(gm, 'shield_wall') && (!magical || passiveUpgraded(gm, 'shield_wall')) &&
        living(c, 'enemy').some((e) => e.target === g.uid && reachOf(state, e) === 'melee'),
    );
    if (wall) m *= 0.9;
    if (classHeroes(state, c, 'squire').some(([sq, sm]) => sq !== def && passiveUpgraded(sm, 'shoulder_to_shoulder') && sq.target === att.uid)) m *= 0.9;
    if (state.orders.protect === def.memberId && partyHasSpec(state, c, 'warleader')) m *= 0.8;
  }
  return m;
}

interface WeaponHitOpts {
  pct: number;
  kind: HitKind;
  hand?: 'main' | 'off';
  /** Strike with another weapon set's weapon (Arsenal Strike). */
  held?: Held | null;
  scale?: number;
  ability?: string;
  forceCrit?: boolean;
  noDodge?: boolean;
  silent?: boolean;
  verb?: string;
}

/** A hit with a held weapon: (tier damage + scaling) × pct. */
function weaponHit(state: GameState, c: Combat, att: Fighter, def: Fighter, o: WeaponHitOpts): HitResult {
  const p = prof(state, att);
  const hand = o.hand ?? 'main';
  const held = o.held !== undefined ? o.held : hand === 'off' ? p.off : p.main;
  const scale = o.scale ?? (hand === 'off' ? p.offScale : p.scale);
  let raw = ((held ? held.dmg : B.tierDamage[1] * 0.5) + scale) * o.pct;
  const types = held ? held.types : (['bludgeoning'] as DamageType[]);
  const caster = !!held && held.base.style === 'magic' && held.base.reach === 'ranged';
  if (hand === 'off') raw *= p.specs.includes('dual_wielder') ? B.dualWield.dmg : B.offHand.dmg;
  // Spellblade: a charged melee hit adds half spell power as force.
  let extra = 0;
  if (att.n.sbCharge && p.specs.includes('spellblade') && reachOf(state, att) === 'melee') {
    att.n.sbCharge = 0;
    extra = 0.5 * p.spellPower;
  }
  const r = strike(state, c, att, def, {
    raw,
    types,
    mode: held?.base.typeMode ?? 'split',
    kind: caster && o.kind === 'basic' ? 'bolt' : o.kind,
    canDodge: !o.noDodge,
    forceCrit: o.forceCrit,
    trains: held?.weights ?? { str: 0.5, dex: 0.5 },
    units: o.kind === 'martial' ? 2 : o.kind === 'proc' ? 0 : 1,
    hand,
    ability: o.ability,
    silent: o.silent,
    verb: o.verb,
  });
  if (extra > 0 && !r.dodged && !r.parried && !def.dead) strike(state, c, att, def, { raw: extra, types: ['force'], mode: 'split', kind: 'proc', silent: true });
  return r;
}

/** Resolve one hit: dodge, parry, crit, mitigation, tags, triangle, block, redirects, damage, on-hit effects. */
function strike(state: GameState, c: Combat, att: Fighter, def: Fighter, hit: Hit): HitResult {
  const res: HitResult = { dmg: 0, crit: false, dodged: false, blocked: false, parried: false, killed: false };
  if (def.dead || att.dead) return res;
  const pa = prof(state, att);
  const pd = prof(state, def);
  const am = memberOf(state, att);
  const dm = memberOf(state, def);
  const physical = !hit.types.every(isMagic);
  const ranged = reachOf(state, att) === 'ranged';
  const weaponKind = hit.kind === 'basic' || hit.kind === 'martial' || hit.kind === 'bolt';
  const held = hit.hand === 'off' ? pa.off : pa.main;
  const traits = held ? [held.base.trait] : [];

  // --- Misses: magic can't be dodged ---
  if (hit.canDodge && physical && weaponKind) {
    let forcedMiss = false;
    if (dm?.classId === 'scout' && hasPassive(dm, 'slippery')) {
      const key = `slip_${def.uid}_${att.uid}`;
      if ((c.once[key] ?? 0) < (passiveUpgraded(dm, 'slippery') ? 2 : 1) && !ranged) {
        c.once[key] = (c.once[key] ?? 0) + 1;
        forcedMiss = true;
      }
    }
    if (pd.traits.includes('foresight') && !c.once[`fore_${def.uid}`]) {
      c.once[`fore_${def.uid}`] = 1;
      forcedMiss = true;
    }
    if (ranged && pd.traits.includes('deflect') && rand(state) < 0.2) forcedMiss = true;
    let acc = pa.accuracy - sumStatus(att, 'daze') - sumStatus(att, 'blind');
    // Screened: a ranged shot at a ranged target past an unengaged melee fighter.
    if (ranged && reachOf(state, def) === 'ranged' && !pa.specs.includes('sharpshooter') && !traits.includes('hurl') && holders(state, c, def.side).length) acc -= 15;
    let chance = Math.max(B.hit.min, Math.min(B.hit.max, B.hit.base + (acc - pd.evasion) * B.hit.perPoint));
    if (traits.includes('measured') && (att.n.swings ?? 0) % 4 === 0) chance = 1;
    if (traits.includes('steady_aim') && def.target !== att.uid) chance = 1;
    if (forcedMiss || rand(state) > chance) {
      res.dodged = true;
      onDodge(state, c, def, att);
      if (!hit.silent) feed(c, `${def.name} dodges ${att.name}'s ${hit.ability ? ABILITIES[hit.ability]?.name ?? 'attack' : 'attack'}.`);
      return res;
    }
  }
  // --- Parry: melee basic attacks ---
  if (hit.kind === 'basic' && !ranged && physical && !traits.includes('wide_blade') && !disabled(def)) {
    const parry = (ENEMIES[def.defId ?? '']?.parry ?? 0) + (pd.specs.includes('duelist') ? 0.15 : 0);
    if (parry > 0 && rand(state) < parry) {
      res.parried = true;
      if (!hit.silent) feed(c, `${def.name} parries ${att.name}.`);
      if (pd.specs.includes('duelist')) weaponHit(state, c, def, att, { pct: 0.5, kind: 'proc', silent: true });
      return res;
    }
  }

  // --- Crit ---
  let critChance = pa.crit + (hit.critBonus ?? 0);
  let forceCrit = !!hit.forceCrit;
  if (am?.classId === 'scout' && (c.quarry[att.uid] ?? []).includes(def.uid)) {
    critChance += 0.15;
    if (hasPassive(am, 'hunters_focus') && !att.n[`hf_${def.uid}`]) {
      att.n[`hf_${def.uid}`] = 1;
      forceCrit = true;
      if (passiveUpgraded(am, 'hunters_focus')) att.n.hfBleed = 1;
    }
  }
  if (traits.includes('opportunist') && def.target !== att.uid) critChance += 0.2;
  if (traits.includes('coup_de_grace') && hpFrac(def) < 0.25) forceCrit = true;
  if (traits.includes('opening_volley') && !att.n.volley) {
    att.n.volley = 1;
    forceCrit = true;
  }
  if (att.n.critNext && weaponKind) {
    att.n.critNext = 0;
    forceCrit = true;
  }
  if (has(att, 'hidden') && pa.specs.includes('ambusher')) forceCrit = true;
  if ((hit.kind === 'spell' || hit.kind === 'bolt') && status(def, 'mark')?.src === att.uid) forceCrit = true;
  res.crit = !hit.noCrit && (forceCrit || rand(state) < critChance);

  // --- Damage by type ---
  let raw = hit.raw * damageDealtMult(state, c, att, def) * (1 - B.variance + 2 * B.variance * rand(state));
  if (res.crit) raw *= pa.critDmg;
  if (traits.includes('clobber') && (has(def, 'stun') || has(def, 'knockdown'))) raw *= 2;
  if (traits.includes('skewer') && has(def, 'slow')) raw *= 2;
  // Ranged attackers held in melee hit for less (Throwers don't mind).
  if (ranged && hit.kind === 'basic' && pa.style !== 'magic' && living(c, def.side).some((e) => e.target === att.uid && reachOf(state, e) === 'melee')) {
    if (!(pa.specs.includes('thrower') && pa.main?.base.thrown)) raw *= B.rangedInMelee;
  }
  if (has(def, 'sleep') && att.side === 'hero' && partyHasSpec(state, c, 'lullabies', true)) raw *= 1.5;
  const triangle = BEATS[pa.style] === pd.style ? 1 + B.triangle : BEATS[pd.style] === pa.style ? 1 - B.triangle : 1;
  const types = convertTypes(state, c, att, def, hit.types);
  const factor = (t: DamageType) => mitigation(state, att, def, t, hit, res.crit) * tagMult(state, c, att, def, t);
  const parts: [DamageType, number][] =
    hit.mode === 'best' ? [[types.reduce((a, b) => (factor(b) > factor(a) ? b : a)), raw]] : types.map((t) => [t, raw / types.length]);
  let total = 0;
  let magicPart = 0;
  for (const [t, amount] of parts) {
    const d = amount * factor(t) * triangle * glanceMult(state, def, t);
    if (isMagic(t)) magicPart += d;
    total += d;
  }
  total *= damageTakenMult(state, c, def, att, magicPart > total / 2);

  // --- Block ---
  const hookOpen = traits.includes('hook') && (att.n.hookHit = (att.n.hookHit ?? 0) + 1) % 2 === 0;
  if (!hit.noBlock && pd.shield && !disabled(def) && !traits.includes('over_the_guard') && !hookOpen && total > 0) {
    const blocksMagic = pd.traits.includes('spellward') && !(pa.specs.includes('arcanist') && hit.types.includes('force'));
    if ((physical || blocksMagic) && hit.kind !== 'proc' && rand(state) < pd.shield.chance) {
      res.blocked = true;
      const stopped = total * (pd.specs.includes('shielded') ? Math.min(1, pd.shield.strength + 0.25) : pd.shield.strength);
      total -= stopped;
      onBlock(state, c, def, att, stopped);
    }
  }

  // --- Oaths and Protection redirect hits on heroes ---
  let victim = def;
  if (def.side === 'hero' && total > 0) {
    const oath = status(def, 'oath');
    const guard = byUid(c, oath?.src);
    if (oath && guard && !guard.dead && guard !== def) {
      const moved = total * oath.v;
      total -= moved;
      applyDamage(state, c, att, guard, moved, { kind: hit.kind, silent: true });
      const gm = memberOf(state, guard);
      if (gm && abilityUpgrade(gm, 'guardians_oath') === 'retaliate') {
        strike(state, c, guard, att, { raw: moved * 0.3, types: ['bludgeoning'], mode: 'split', kind: 'proc', noBlock: true, silent: true });
      }
    }
    const protector = living(c, 'hero').find((h) => h !== def && prof(state, h).specs.includes('protection') && !disabled(h));
    if (total > 0 && protector && rand(state) < (state.orders.protect === def.memberId ? 0.5 : 0.25)) {
      victim = protector;
      if (prof(state, protector).specsUp.includes('protection')) total *= 0.7;
    }
  }

  const before = victim.hp;
  applyDamage(state, c, att, victim, total, { kind: hit.kind, crit: res.crit, silent: hit.silent, verb: hit.verb, ability: hit.ability });
  res.dmg = Math.max(0, before - Math.max(0, victim.hp));
  res.killed = victim.dead;
  if (victim !== def) return res;

  // --- After the hit ---
  if (hit.trains && hit.units) train(state, c, att, hit.trains, hit.units, def.level);
  if (res.crit) att.n.g = (att.n.g ?? 0) + B.threat.crit;
  if (has(att, 'hidden') && att.side === 'hero' && hit.kind !== 'proc') att.statuses = att.statuses.filter((s) => s.id !== 'hidden');
  if (att.n.hfBleed && res.crit) {
    att.n.hfBleed = 0;
    addStatus(state, c, att, def, 'bleed', 6, (res.dmg * B.status.bleedShare) / 6, { maxStacks: 3 });
  }
  if (pd.traits.includes('spiked_guard') && !ranged && weaponKind) {
    strike(state, c, def, att, { raw: res.dmg * 0.15, types: ['piercing'], mode: 'split', kind: 'proc', noBlock: true, noCrit: true, silent: true });
  }
  if (pa.specs.includes('taunting')) def.ev[att.uid] = (def.ev[att.uid] ?? 0) + 5;
  if (hit.kind !== 'proc' && !res.killed) onHitEffects(state, c, att, def, hit, res, traits);
  return res;
}

interface DamageOpts {
  kind: HitKind | 'dot';
  crit?: boolean;
  silent?: boolean;
  verb?: string;
  ability?: string;
}

/** Take damage after mitigation: Defensive, Battle-hardened, shields, death saves. */
function applyDamage(state: GameState, c: Combat, att: Fighter, def: Fighter, amount: number, o: DamageOpts) {
  if (def.dead || amount <= 0) return;
  const dm = memberOf(state, def);
  const pd = prof(state, def);
  let dmg = amount;
  // Defensive: the part of a big hit above 20% of max HP is halved.
  if (pd.specs.includes('defensive') && dmg > def.maxHp * 0.2) dmg = def.maxHp * 0.2 + (dmg - def.maxHp * 0.2) / 2;
  if (dm && hasPassive(dm, 'battle_hardened') && def.hp >= def.maxHp / 2 && def.hp - dmg < def.maxHp / 2) {
    const key = `bh_${def.uid}`;
    if ((c.once[key] ?? 0) < (passiveUpgraded(dm, 'battle_hardened') ? 2 : 1)) {
      c.once[key] = (c.once[key] ?? 0) + 1;
      dmg /= 2;
    }
  }
  // Shields soak first.
  for (const s of def.statuses) {
    if (s.id !== 'shield' || dmg <= 0) continue;
    const take = Math.min(s.v, dmg);
    s.v -= take;
    dmg -= take;
    if ((s.x === 'reflect' || s.x === 'foresight') && o.kind !== 'dot' && !att.dead && att !== def) {
      strike(state, c, def, att, { raw: take * (s.x === 'reflect' ? 0.3 : 1), types: ['force'], mode: 'split', kind: 'proc', noBlock: true, noCrit: true, silent: true });
    }
  }
  def.statuses = def.statuses.filter((x) => x.id !== 'shield' || x.v > 0.5);
  if (dmg <= 0) return;

  const was = def.hp;
  def.hp -= dmg;
  if (def.hp < 1 && (has(def, 'last_stand') || status(def, 'fortify')?.x === 'unbreakable')) def.hp = 1;
  if (def.hp <= 0 && def.side === 'hero') {
    for (const [, am] of classHeroes(state, c, 'acolyte')) {
      const key = `gs_${am.id}`;
      if (hasPassive(am, 'guardian_spirit') && (c.once[key] ?? 0) < (passiveUpgraded(am, 'guardian_spirit') ? 2 : 1)) {
        c.once[key] = (c.once[key] ?? 0) + 1;
        def.hp = 1;
        feed(c, `A guardian spirit keeps ${def.name} standing!`);
        break;
      }
    }
    if (def.hp <= 0 && pd.specsUp.includes('defensive') && !c.once[`ls_${def.uid}`]) {
      c.once[`ls_${def.uid}`] = 1;
      def.hp = 1;
      def.statuses.push({ id: 'last_stand', t: 3, v: 1, src: def.uid });
    }
  }
  const lost = Math.max(0, was - Math.max(0, def.hp));
  if (att !== def) {
    att.dmgDone += lost;
    def.ev[att.uid] = (def.ev[att.uid] ?? 0) + (lost / def.maxHp) * B.threat.hurt;
  }
  if (o.kind !== 'dot') {
    const sl = status(def, 'sleep');
    if (sl) {
      def.statuses = def.statuses.filter((s) => s.id !== 'sleep');
      if (sl.x === 'nightmare') addStatus(state, c, att, def, 'fear', 3, 1);
    }
    def.n.momentum = 0;
  }
  if (def.side === 'hero' && lost > 0) {
    const frac = lost / def.maxHp;
    train(state, c, def, { end: 1 }, frac / 0.05, att.level);
    if (dm?.classId === 'guard') def.n.resolve = Math.min(100, (def.n.resolve ?? 0) + (o.kind === 'dot' ? 0 : 4) + Math.floor(frac * 50));
    if (pd.specs.includes('defensive') && def.hp > 0 && hpFrac(def) < 0.3 && !c.once[`sw_${def.uid}`]) {
      c.once[`sw_${def.uid}`] = 1;
      heal(state, c, def, def, def.maxHp * 0.25);
      feed(c, `${def.name} gets a second wind.`);
    }
    if (def.hp > 0 && hpFrac(def) < 0.25) {
      const horn = living(c, 'hero').find((h) => prof(state, h).traits.includes('rallying_call') && !c.once[`horn_${h.uid}`]);
      if (horn) {
        c.once[`horn_${horn.uid}`] = 1;
        for (const h of living(c, 'hero')) addStatus(state, c, horn, h, 'haste', 6, 0.2);
        feed(c, `${horn.name} sounds a rallying call!`);
      }
    }
  }
  if (!o.silent && lost > 0) {
    const verb = o.verb ?? (o.ability ? `uses ${ABILITIES[o.ability]?.name ?? o.ability} on` : o.crit ? 'crits' : o.kind === 'spell' || o.kind === 'bolt' ? 'blasts' : 'hits');
    feed(c, `${att.name} ${verb} ${def.name} for ${Math.round(lost)}${o.crit && o.ability ? ' (crit)' : ''}.`);
  }
  if (def.hp <= 0) die(state, c, def, att);
}

function heal(state: GameState, c: Combat, src: Fighter, target: Fighter, amount: number, o: { isSpell?: boolean } = {}): number {
  if (target.dead || amount <= 0) return 0;
  if (has(target, 'venom')) amount *= 0.5;
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  const healed = target.hp - before;
  if (amount > healed && o.isSpell && prof(state, src).specsUp.includes('radiant')) addStatus(state, c, src, target, 'shield', 8, amount - healed);
  if (src.side === 'hero' && healed > 0 && src !== target) {
    trainAttr(state, c, src, 'awa', healed / target.maxHp / 0.05);
    src.n.g = (src.n.g ?? 0) + (healed / target.maxHp) * B.threat.heal;
  }
  return healed;
}

function shieldAlly(state: GameState, c: Combat, src: Fighter, target: Fighter, amount: number, dur: number, x?: string) {
  if (target.dead || amount <= 0) return;
  if (!x && prof(state, src).traits.includes('sanctify')) x = 'sanctify';
  addStatus(state, c, src, target, 'shield', dur, amount, x ? { x } : undefined);
  trainAttr(state, c, src, 'awa', amount / target.maxHp / 0.05);
  src.n.g = (src.n.g ?? 0) + (amount / target.maxHp) * B.threat.heal * 0.5;
}

// ---------- Event hooks ----------

function onDodge(state: GameState, c: Combat, def: Fighter, att: Fighter) {
  train(state, c, def, { dex: 2 / 3, awa: 1 / 3 }, 1.5, att.level);
  const dm = memberOf(state, def);
  const pd = prof(state, def);
  if (dm && hasPassive(dm, 'quick_recovery')) {
    def.swing = Math.min(def.swing, 0.05);
    if (passiveUpgraded(dm, 'quick_recovery')) heal(state, c, def, def, def.maxHp * 0.03);
  }
  if (pd.specs.includes('evasive')) {
    weaponHit(state, c, def, att, { pct: 0.5, kind: 'proc', silent: true });
    def.n.dodgeRun = (def.n.dodgeRun ?? 0) + 1;
    if (pd.specsUp.includes('evasive') && def.n.dodgeRun >= 3) {
      def.n.dodgeRun = 0;
      def.n.critNext = 1;
    }
  }
}

function onBlock(state: GameState, c: Combat, def: Fighter, att: Fighter, stopped: number) {
  const pd = prof(state, def);
  train(state, c, def, pd.offItem?.base.block ? pd.offItem.weights : { end: 1 }, 1.5, att.level);
  if (memberOf(state, def)?.classId === 'guard') def.n.resolve = Math.min(100, (def.n.resolve ?? 0) + 6);
  if (pd.traits.includes('counter_guard')) def.swing = Math.min(def.swing, 0.05);
  if (pd.traits.includes('bash_back') && rand(state) < 0.25) stagger(state, c, att);
  if (pd.traits.includes('barbed_block')) {
    strike(state, c, def, att, { raw: stopped * 0.5, types: ['piercing'], mode: 'split', kind: 'proc', noBlock: true, noCrit: true, silent: true });
  }
  if (pd.specsUp.includes('shielded') && rand(state) < 0.25) addStatus(state, c, def, att, 'stun', 1, 1);
}

function bleed(state: GameState, c: Combat, att: Fighter, def: Fighter, dmg: number, share = B.status.bleedShare) {
  addStatus(state, c, att, def, 'bleed', 6, (dmg * share) / 6, { maxStacks: 3 });
}

function onHitEffects(state: GameState, c: Combat, att: Fighter, def: Fighter, hit: Hit, res: HitResult, traits: string[]) {
  const pa = prof(state, att);
  const weaponKind = hit.kind === 'basic' || hit.kind === 'martial' || hit.kind === 'bolt';
  if (weaponKind) {
    for (const tr of traits) {
      switch (tr) {
        case 'bleeding_cuts':
          if (rand(state) < 0.25) bleed(state, c, att, def, res.dmg);
          break;
        case 'rending_crits':
          if (res.crit) bleed(state, c, att, def, res.dmg);
          break;
        case 'puncture':
          if (prof(state, def).armour > 10) bleed(state, c, att, def, res.dmg);
          break;
        case 'spell_channel':
          for (const k of Object.keys(att.cds)) if (ABILITIES[k]?.kind === 'spell' || ABILITIES[k]?.kind === 'heal') att.cds[k] = Math.max(0, att.cds[k] - 0.5);
          break;
        case 'catch_blade':
          if (rand(state) < 0.2) addStatus(state, c, att, def, 'catch', 4, 0.3);
          break;
        case 'ritual_mark':
          addStatus(state, c, att, def, 'mark', 6, 1);
          break;
        case 'hamstring':
          addStatus(state, c, att, def, 'slow', 3, 0.2);
          break;
        case 'poisoned_tips':
          addStatus(state, c, att, def, 'poison', 6, (res.dmg * B.status.poisonShare) / 6 + 0.3, { maxStacks: 5 });
          break;
        case 'reaping_arc': {
          const ally = mostHurt(c, att.side);
          if (ally) heal(state, c, att, ally, res.dmg * 0.25);
          break;
        }
        case 'unravel':
          addStatus(state, c, att, def, 'mr_strip', 3, B.status.mrStrip);
          break;
        case 'notch':
          if (att.n.notchOn !== def.uid) {
            att.n.notchOn = def.uid;
            att.n.notch = 0;
          }
          att.n.notch = Math.min(5, (att.n.notch ?? 0) + 1);
          addStatus(state, c, att, def, 'armour_break', 4, 0.05 * att.n.notch);
          break;
        case 'tomahawk':
        case 'impact':
          stagger(state, c, def);
          break;
        case 'ancestral_call':
          att.n.ancestral = (att.n.ancestral ?? 0) + 1;
          if (att.n.ancestral % 5 === 0) for (const h of living(c, att.side)) addStatus(state, c, att, h, 'haste', 4, 0.15);
          break;
        case 'concussive':
          if (res.crit) addStatus(state, c, att, def, 'stun', 1, 1);
          break;
        case 'blessing': {
          const ally = mostHurt(c, att.side);
          if (ally) shieldAlly(state, c, att, ally, res.dmg * 0.2, 8);
          break;
        }
        case 'edict':
          att.n.edict = (att.n.edict ?? 0) + 1;
          if (att.n.edict % 4 === 0) addStatus(state, c, att, def, 'silence', 3, 1);
          break;
        case 'momentum':
          att.n.momentum = Math.min(5, (att.n.momentum ?? 0) + 1);
          break;
        case 'ringing_blow':
          addStatus(state, c, att, def, 'daze', 3, 20);
          break;
        case 'shove': {
          const dm = memberOf(state, def);
          if (!(dm && hasPassive(dm, 'heavy_footing'))) {
            def.target = null;
            def.swing += 0.5;
          }
          break;
        }
        case 'pin':
          addStatus(state, c, att, def, 'pin', 3, 1);
          break;
        case 'hook_and_pull':
          att.n.halberd = (att.n.halberd ?? 0) + 1;
          if (att.n.halberd % 4 === 0) {
            const r = living(c, def.side).find((e) => prof(state, e).reach === 'ranged' && !has(e, 'hooked'));
            if (r && addStatus(state, c, att, r, 'hooked', 6, 1)) feed(c, `${att.name} drags ${r.name} into melee.`);
          }
          break;
        case 'haymaker':
          if (res.crit) addStatus(state, c, att, def, 'knockdown', 1.5, 1);
          break;
        case 'knockdown':
          addStatus(state, c, att, def, 'knockdown', 0.8, 1);
          break;
        case 'cracking_shot':
          if (res.crit) interrupt(state, c, def);
          break;
        case 'sleep_dart':
          att.n.sleepDart = (att.n.sleepDart ?? 0) + 1;
          if (att.n.sleepDart % 5 === 0) addStatus(state, c, att, def, 'sleep', 4, 1);
          break;
        case 'beguile':
          att.n.beguile = (att.n.beguile ?? 0) + 1;
          if (att.n.beguile % 5 === 0) addStatus(state, c, att, def, 'charm', 3, 1);
          break;
        case 'lull':
          att.n.lull = (att.n.lull ?? 0) + 1;
          if (att.n.lull % 4 === 0) def.statuses.push({ id: 'lockout', t: 10, v: 1, src: att.uid });
          break;
        case 'overflow':
          if (res.crit) splash(state, c, att, def, res.dmg * 0.5, hit.types);
          break;
        case 'splash':
        case 'penetrating':
          splash(state, c, att, def, res.dmg * 0.5, hit.types);
          break;
      }
    }
  }
  // Specialisations on weapon hits.
  const melee = reachOf(state, att) === 'melee';
  if (hit.kind === 'basic' || hit.kind === 'martial') {
    if (pa.specs.includes('heavy_weapons') && melee) {
      splash(state, c, att, def, res.dmg * 0.4, hit.types);
      if (hit.kind === 'martial' || res.crit) stagger(state, c, def);
      if (res.crit && pa.specsUp.includes('heavy_weapons')) addStatus(state, c, att, def, 'armour_break', 6, 0.2);
    }
    if (pa.specs.includes('thrower') && pa.main?.base.thrown) {
      splash(state, c, att, def, res.dmg * 0.5, hit.types);
      att.n.throws = (att.n.throws ?? 0) + 1;
      if (pa.specsUp.includes('thrower') && att.n.throws % 5 === 0) addStatus(state, c, att, def, 'knockdown', 1.5, 1);
    }
    if (pa.specsUp.includes('sharpshooter')) {
      att.n.shots = (att.n.shots ?? 0) + 1;
      if (att.n.shots % 4 === 0) addStatus(state, c, att, def, 'pin', 4, 1);
    }
    if (pa.specsUp.includes('lancer')) addStatus(state, c, att, def, 'pin', 2, 1);
    if (pa.specs.includes('duelist')) {
      def.n.duelOn = att.uid;
      if (pa.specsUp.includes('duelist')) def.n.duelLocked = att.uid;
    }
    if (pa.specs.includes('spellblade') && melee) {
      att.n.sb = Math.min(1.5, (att.n.sb ?? 0) + 0.3);
      att.n.sbHits = (att.n.sbHits ?? 0) + 1;
      if (pa.specsUp.includes('spellblade') && att.n.sbHits % 5 === 0) freeSpell(state, c, att, def);
    }
    if (pa.specsUp.includes('dual_wielder') && hit.hand === 'off') {
      att.n.dw = (att.n.dw ?? 0) + 1;
      if (att.n.dw % 5 === 0 && !def.dead) {
        weaponHit(state, c, att, def, { pct: 1, kind: 'proc', silent: true });
        bleed(state, c, att, def, res.dmg);
      }
    }
    if (att.n.wmStagger) {
      att.n.wmStagger = 0;
      stagger(state, c, def);
    }
  }
  elementEffects(state, c, att, def, hit, res);
}

/** Elemental specialisations act on hits of their element. */
function elementEffects(state: GameState, c: Combat, att: Fighter, def: Fighter, hit: Hit, res: HitResult) {
  const pa = prof(state, att);
  const types = hit.types;
  if (def.dead) return;
  if (types.includes('fire') && pa.specs.includes('fiery')) addStatus(state, c, att, def, 'burn', 4, (res.dmg * B.status.burnShare) / 4, { maxStacks: 3 });
  if (types.includes('water') && pa.specs.includes('torrent')) {
    addStatus(state, c, att, def, 'slow', 4, 0.1, { maxStacks: 3 });
    if (pa.specsUp.includes('torrent') && (status(def, 'slow')?.stacks ?? 0) >= 3) {
      def.statuses = def.statuses.filter((x) => x.id !== 'slow');
      addStatus(state, c, att, def, 'freeze', 2, 1);
    }
  }
  if (types.includes('earth') && pa.specs.includes('grounded') && rand(state) < 0.15) addStatus(state, c, att, def, 'knockdown', 1, 1);
  if (types.includes('air') && pa.specs.includes('galed')) {
    if (rand(state) < 0.2) interrupt(state, c, def);
    if (hit.kind === 'spell') {
      const others = living(c, def.side).filter((e) => e !== def && targetable(e)).slice(0, pa.specsUp.includes('galed') ? 2 : 1);
      for (const o of others) strike(state, c, att, o, { raw: res.dmg * 0.5, types, mode: 'split', kind: 'proc', noCrit: true, silent: true });
    }
  }
  if (types.includes('light') && pa.specs.includes('radiant') && hit.kind === 'spell') {
    const ally = mostHurt(c, att.side);
    if (ally) heal(state, c, att, ally, res.dmg * 0.2, { isSpell: true });
  }
  if (types.includes('dark') && pa.specs.includes('shadowed')) {
    heal(state, c, att, att, res.dmg * 0.25);
    addStatus(state, c, att, def, 'curse', 6, 0.1);
    if (pa.specsUp.includes('shadowed')) {
      const o = living(c, def.side).find((e) => e !== def && !has(e, 'curse'));
      if (o) addStatus(state, c, att, o, 'curse', 6, 0.1);
    }
  }
  if (types.includes('psychic') && pa.specs.includes('telekinesis')) {
    def.target = null;
    if (rand(state) < 0.15) addStatus(state, c, att, def, 'charm', 2, 1);
  }
}

function splash(state: GameState, c: Combat, att: Fighter, def: Fighter, amount: number, types: DamageType[]) {
  const second = living(c, def.side).find((e) => e !== def && targetable(e));
  if (second && amount > 0) strike(state, c, att, second, { raw: amount, types, mode: 'split', kind: 'proc', noCrit: true, silent: true });
}

function mostHurt(c: Combat, side: 'hero' | 'enemy'): Fighter | undefined {
  const xs = living(c, side).filter((f) => f.hp < f.maxHp);
  return xs.length ? xs.reduce((a, b) => (hpFrac(b) < hpFrac(a) ? b : a)) : undefined;
}

function mostThreatened(c: Combat, side: 'hero' | 'enemy'): Fighter | undefined {
  const xs = living(c, side);
  if (!xs.length) return undefined;
  const attackers = (f: Fighter) => c.fighters.filter((e) => !e.dead && e.side !== side && e.target === f.uid).length;
  return xs.reduce((a, b) => (attackers(b) > attackers(a) || (attackers(b) === attackers(a) && hpFrac(b) < hpFrac(a)) ? b : a));
}

// ---------- Death ----------

function die(state: GameState, c: Combat, f: Fighter, killer: Fighter) {
  if (f.dead) return;
  f.dead = true;
  f.cast = null;
  if (f.side === 'enemy') {
    onEnemyKilled(state, c, f, killer);
    f.hp = 0;
    return;
  }
  f.hp = 0;
  const m = memberOf(state, f);
  if (m) {
    m.hp = 0;
    m.downed = true;
    feed(c, `${f.name} is knocked out!`);
    addLog(state, `${m.name} was knocked out and carried back to camp.`, 'danger');
  }
  onAllyDown(state, c, f);
}

function onAllyDown(state: GameState, c: Combat, f: Fighter) {
  for (const [g, gm] of classHeroes(state, c, 'guard')) {
    if (!hasPassive(gm, 'vengeful')) continue;
    g.n.resolve = 100;
    for (const e of living(c, 'enemy')) addStatus(state, c, g, e, 'taunt', 3, 1);
    if (passiveUpgraded(gm, 'vengeful')) heal(state, c, g, g, g.maxHp * 0.2);
    feed(c, `${g.name} roars in vengeance!`);
  }
  // Mending (25%) and Ballads upgrade (20%) bring a fallen ally back once per fight.
  for (const h of living(c, 'hero')) {
    const p = prof(state, h);
    const mending = p.specs.includes('mending');
    if ((mending || p.specsUp.includes('ballads')) && !c.once[`revive_${h.uid}`]) {
      c.once[`revive_${h.uid}`] = 1;
      revive(state, c, f, mending ? 0.25 : 0.2, h);
      return;
    }
  }
}

function revive(state: GameState, c: Combat, f: Fighter, frac: number, by: Fighter) {
  const m = memberOf(state, f);
  if (!m || m.activity.type !== 'explore') return;
  f.dead = false;
  f.hp = f.maxHp * frac;
  f.statuses = [];
  f.cast = null;
  m.downed = false;
  m.hp = f.hp;
  feed(c, `${by.name} brings ${f.name} back to their feet!`);
}

function learn(state: GameState, defId: string) {
  if (state.known.includes(defId)) return;
  state.known.push(defId);
  const d = ENEMIES[defId];
  const weak = Object.entries(d.tags ?? {}).filter(([, v]) => v === 'weak').map(([k]) => k);
  addLog(state, `Learned the ${d.name}'s weaknesses: ${weak.length ? `weak to ${weak.join(', ')}` : 'none'}.`, 'discover', d.icon);
}

function analyse(state: GameState, c: Combat, e: Fighter) {
  if (c.analysed.includes(e.uid)) return;
  c.analysed.push(e.uid);
  learn(state, e.defId!);
}

function onEnemyKilled(state: GameState, c: Combat, e: Fighter, killer: Fighter) {
  const d = ENEMIES[e.defId!];
  state.stats.kills++;
  state.bestiary[d.id] = (state.bestiary[d.id] ?? 0) + 1;
  if (state.bestiary[d.id] >= 10) learn(state, d.id);
  const gold = Math.round(d.gold * (1 + 0.12 * (e.level - 1)));
  state.gold += gold;
  c.gold += gold;
  c.slain.push(e.name);
  for (const drop of d.drops) {
    if (rand(state) < drop.chance) {
      const q = randInt(state, drop.min, drop.max);
      addItem(state, drop.item, q);
      c.loot[drop.item] = (c.loot[drop.item] ?? 0) + q;
    }
  }
  // Scouts move on to the next quarry.
  for (const [s, sm] of classHeroes(state, c, 'scout')) {
    const q = c.quarry[s.uid] ?? [];
    if (!q.includes(e.uid)) continue;
    c.quarry[s.uid] = q.filter((u) => u !== e.uid);
    pickQuarry(state, c, s, sm);
    if (s === killer && hasCapstoneUpgrade(sm)) s.cds = {};
  }
  if (killer.side !== 'hero' || killer.dead) return;
  const pk = prof(state, killer);
  train(state, c, killer, pk.main?.weights ?? pk.classWeights, 3, e.level);
  killer.n.g = (killer.n.g ?? 0) + B.threat.kill;
  if (pk.traits.includes('rampage')) killer.swing = Math.min(killer.swing, 0.05);
  if (pk.traits.includes('reap')) heal(state, c, killer, killer, killer.maxHp * 0.1);
  if (pk.traits.includes('cleave_through') && e.hp < 0) splash(state, c, killer, e, -e.hp, pk.main?.types ?? ['slashing']);
  if (pk.specsUp.includes('ambusher')) killer.statuses.push({ id: 'hidden', t: 2, v: 1, src: killer.uid });
  // Burns spread; the Fiery upgrade makes the body burst.
  const burn = status(e, 'burn');
  const burner = byUid(c, burn?.src);
  if (burn && burner && !burner.dead) {
    const next = living(c, 'enemy').find((x) => !has(x, 'burn'));
    if (next) addStatus(state, c, burner, next, 'burn', 4, burn.v, { maxStacks: 3 });
    if (prof(state, burner).specsUp.includes('fiery')) {
      for (const x of living(c, 'enemy')) strike(state, c, burner, x, { raw: prof(state, burner).spellPower, types: ['fire'], mode: 'split', kind: 'proc', noCrit: true, silent: true });
    }
  }
  if (partyHasSpec(state, c, 'dirges', true)) for (const x of living(c, 'enemy')) addStatus(state, c, killer, x, 'weaken', 4, 0.15);
  if (partyHasSpec(state, c, 'warleader', true)) for (const h of living(c, 'hero')) for (const k of Object.keys(h.cds)) h.cds[k] = Math.max(0, h.cds[k] - 2);
}

function pickQuarry(state: GameState, c: Combat, s: Fighter, m: Member) {
  const n = hasCapstone(m) ? 2 : 1;
  const cur = (c.quarry[s.uid] ?? []).filter((u) => byUid(c, u) && !byUid(c, u)!.dead);
  const pool = living(c, 'enemy').filter((e) => !cur.includes(e.uid));
  const score = (e: Fighter) => {
    const p = prof(state, e);
    switch (m.quarryRule) {
      case 'weakest':
        return -e.hp;
      case 'strongest':
        return e.maxHp;
      case 'casters':
        return (p.style === 'magic' ? 1000 : 0) - e.hp;
      case 'ranged':
        return (p.reach === 'ranged' ? 1000 : 0) - e.hp;
      case 'boss':
        return (ENEMIES[e.defId!].boss ? 1000 : 0) + e.maxHp;
      default:
        return threatOf(state, c, s, e);
    }
  };
  pool.sort((a, b) => score(b) - score(a));
  while (cur.length < n && pool.length) {
    const q = pool.shift()!;
    cur.push(q.uid);
    learn(state, q.defId!);
  }
  c.quarry[s.uid] = cur;
}

// ---------- Songs ----------

function crescendo(f: Fighter, m: Member): number {
  if (!hasPassive(m, 'crescendo')) return 0;
  return Math.min(0.5, Math.floor((f.n.cresc ?? 0) / 3) * 0.05 * (passiveUpgraded(m, 'crescendo') ? 2 : 1));
}

function playingSongs(f: Fighter, m: Member): string[] {
  const known = SONG_IDS.filter((s) => m.level >= SONGS[s].unlock);
  if (hasCapstoneUpgrade(m)) return known;
  const main = SONG_IDS[f.n.song ?? 0] ?? 'valour';
  if (!hasCapstone(m)) return [main];
  const second = known.find((s) => s !== main && s === m.song2) ?? known.find((s) => s !== main);
  return second ? [main, second] : [main];
}

/** Strength of a song across the party (0 if nobody plays it): (1 + 1% per Charisma) × (1 + Crescendo). */
function songStrength(state: GameState, c: Combat, song: string): number {
  let best = 0;
  for (const [f, m] of classHeroes(state, c, 'songweaver')) {
    if (disabled(f) || (f.n.switching ?? 0) > 0 || !playingSongs(f, m).includes(song)) continue;
    best = Math.max(best, (1 + 0.01 * f.attrs.cha) * (1 + crescendo(f, m)));
  }
  return best;
}

function songPlaying(state: GameState, c: Combat) {
  return classHeroes(state, c, 'songweaver').some(([f]) => !disabled(f) && !((f.n.switching ?? 0) > 0));
}

/** What a Songweaver is playing, for the UI. */
export function songOf(f: Fighter, m: Member): { songs: string[]; crescendo: number; switching: boolean } {
  return { songs: playingSongs(f, m), crescendo: crescendo(f, m), switching: (f.n.switching ?? 0) > 0 };
}

// ---------- Tactics ----------

function nextSet(m: Member): number {
  const n = setCount(m);
  for (let i = 1; i < n; i++) {
    const s = (m.activeSet + i) % n;
    if (m.equipment[setSlots(s)[0]]) return s;
  }
  return m.activeSet;
}

function conditionMet(state: GameState, c: Combat, f: Fighter, m: Member, cond: Member['tactics'][number]['cond'], action: string): boolean {
  const unlock = CONDITIONS[cond]?.unlock;
  if (unlock && !REGIONS.some((r) => r.boss === unlock && state.regions[r.id].bossDefeated)) return false;
  const allies = living(c, 'hero');
  const enemies = living(c, 'enemy');
  const target = byUid(c, f.target)?.dead === false ? byUid(c, f.target) : enemies[0];
  const known = (e?: Fighter) => !!e && state.known.includes(e.defId!);
  switch (cond) {
    case 'always':
      return true;
    case 'fight_start':
      return c.time < 3;
    case 'boss':
      return c.boss;
    case 'enemies_2':
      return enemies.length >= 2;
    case 'enemies_3':
      return enemies.length >= 3;
    case 'self_hurt':
      return hpFrac(f) < 0.5;
    case 'ally_hurt':
      return allies.some((a) => hpFrac(a) < 0.6);
    case 'ally_critical':
      return allies.some((a) => hpFrac(a) < 0.3);
    case 'party_hurt':
      return allies.reduce((s, a) => s + hpFrac(a), 0) / Math.max(1, allies.length) < 0.6;
    case 'being_attacked':
      return enemies.some((e) => e.target === f.uid);
    case 'ally_attacked':
      return enemies.some((e) => {
        const t = byUid(c, e.target);
        return !!t && t.side === 'hero' && t !== f && reachOf(state, t) === 'ranged';
      });
    case 'enemy_casting':
      return enemies.some((e) => !!e.cast);
    case 'target_healthy':
      return !!target && hpFrac(target) > 0.5;
    case 'target_low':
      return !!target && hpFrac(target) < 0.35;
    case 'slipped':
      return enemies.some((e) => e.n.slipped);
    case 'target_weak_other':
    case 'target_resists_mine': {
      if (!known(target) || setCount(m) < 2) return false;
      const tags = prof(state, target!).tags;
      const mine = prof(state, f).main?.types ?? (['bludgeoning'] as DamageType[]);
      if (cond === 'target_resists_mine') return mine.every((t) => tags[t] === 'resist' || tags[t] === 'immune');
      const next = nextSet(m);
      if (next === m.activeSet) return false;
      const theirs = heroProfile(m, next).main?.types ?? ['bludgeoning'];
      return theirs.some((t) => tags[t] === 'weak') && !mine.some((t) => tags[t] === 'weak');
    }
    case 'target_weak_ammo': {
      const ammo = action.startsWith('ammo:') ? ITEMS[action.slice(5)]?.ammo : undefined;
      return !!ammo && known(target) && prof(state, target!).tags[ammo.type] === 'weak';
    }
  }
  return false;
}

function hashId(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return h || 1;
}

function castTime(state: GameState, f: Fighter, m: Member, id: string, target?: Fighter): number {
  const ab = ABILITIES[id];
  const up = abilityUpgrade(m, id);
  const p = prof(state, f);
  let t = ab.cast;
  if (up === 'swift' || up === 'swift_mend') t = 0.3;
  if (up === 'quickened') t = 0.5;
  const magical = ab.kind === 'spell' || ab.kind === 'heal';
  if (ab.kind === 'heal' && target && hasPassive(m, 'triage') && hpFrac(target) < (passiveUpgraded(m, 'triage') ? 0.5 : 0.25)) return 0;
  if (magical && p.armourTrait === 'arcane_lining' && !f.n.lining) {
    f.n.lining = 1;
    return 0;
  }
  if (magical && f.n.surge) {
    f.n.surge = 0;
    return 0;
  }
  if (p.traits.includes('studied') && f.n.lastSpell && f.n.lastSpell !== hashId(id)) t *= 0.7;
  if (magical && f.n.sb) {
    t = Math.max(0, t - f.n.sb);
    f.n.sb = 0;
  }
  return t / ((p.castSpeed * (1 + sumStatus(f, 'haste'))) / (1 + sumStatus(f, 'slow')));
}

function cooldownOf(state: GameState, c: Combat, f: Fighter, m: Member, id: string): number {
  let cd = ABILITIES[id].cooldown;
  if (abilityUpgrade(m, id) === 'swift') cd = 5.5;
  let mult = prof(state, f).cdMult;
  if (state.orders.holdBack && partyHasSpec(state, c, 'warleader')) mult *= 0.9;
  return cd * Math.max(B.cooldownFloor, mult);
}

const ammoIds = new Map<number, string>();

/** Run the hero's tactics top to bottom; start the first that applies. Returns true if it acted. */
function heroThink(state: GameState, c: Combat, f: Fighter, m: Member): boolean {
  if (has(f, 'silence')) return false;
  for (const rule of activeTactics(m)) {
    const a = rule.action;
    if (!conditionMet(state, c, f, m, rule.cond, a)) continue;
    if (a.startsWith('swap:')) {
      const next = a === 'swap:next' ? nextSet(m) : Math.min(setCount(m) - 1, Number(a.slice(5)) || 0);
      if (next === m.activeSet || !m.equipment[setSlots(next)[0]] || (f.n.swapCd ?? 0) > 0) continue;
      swapSet(state, c, f, m, next);
      return true;
    }
    if (a.startsWith('song:')) {
      const idx = SONG_IDS.indexOf(a.slice(5));
      if (idx < 0 || idx === f.n.song || m.level < SONGS[SONG_IDS[idx]].unlock) continue;
      // Hysteresis: a song plays at least 5s before switching.
      if ((f.n.cresc ?? 0) < 5 && c.time > 3) return false;
      f.n.song = idx;
      f.n.cresc = 0;
      f.n.switching = 1.5;
      feed(c, `${f.name} begins the ${SONGS[SONG_IDS[idx]].name}.`);
      return true;
    }
    if (a.startsWith('ammo:')) {
      const id = a.slice(5);
      const ammo = ITEMS[id]?.ammo;
      if (!ammo || f.n.ammo || (state.inventory[id] ?? 0) <= 0 || prof(state, f).main?.base.family !== ammo.for) continue;
      f.n.ammo = hashId(id);
      ammoIds.set(f.n.ammo, id);
      continue;
    }
    if (!knownActives(m).includes(a) || (f.cds[a] ?? 0) > 0) continue;
    const ab = ABILITIES[a];
    if (ab.big && state.orders.holdBack && !c.boss) continue;
    const target = abilityTarget(state, c, f, m, a);
    if (target === null) continue;
    const t = castTime(state, f, m, a, target);
    if (ab.kind === 'spell' || ab.kind === 'heal') f.n.lastSpell = hashId(a);
    if (t <= 0.01) resolveAbility(state, c, f, m, a, target);
    else {
      f.cast = { ability: a, t, total: t, target: target?.uid ?? -1 };
      f.cds[a] = cooldownOf(state, c, f, m, a);
    }
    return true;
  }
  return false;
}

/** Target for an ability: undefined when it needs none, null when it can't be used now. */
function abilityTarget(state: GameState, c: Combat, f: Fighter, m: Member, id: string): Fighter | undefined | null {
  const ab = ABILITIES[id];
  const enemies = living(c, 'enemy').filter(targetable);
  if (!enemies.length && ab.target !== 'self' && ab.target !== 'hurt_ally') return null;
  switch (ab.target) {
    case 'enemy': {
      if (id === 'deadeye') {
        const q = (c.quarry[f.uid] ?? []).map((u) => byUid(c, u)).find((x) => x && targetable(x));
        if (q) return q;
      }
      if (id === 'challenge') {
        if (abilityUpgrade(m, id) === 'hook_challenge') {
          const r = enemies.find((e) => reachOf(state, e) === 'ranged');
          if (r) return r;
        }
        const loose = enemies.find((e) => {
          const t = byUid(c, e.target);
          return !!t && t !== f && t.side === 'hero';
        });
        return loose ?? null;
      }
      if (id === 'lullaby') {
        const awake = enemies.filter((e) => !has(e, 'sleep') && e.uid !== f.target);
        return awake.length ? awake.reduce((a, b) => (b.hp > a.hp ? b : a)) : null;
      }
      const t = byUid(c, f.target);
      return t && t.side === 'enemy' && targetable(t) ? t : chooseTarget(state, c, f) ?? null;
    }
    case 'hurt_ally': {
      const xs = living(c, 'hero').filter((h) => (id === 'guardians_oath' ? h !== f && hpFrac(h) < 0.5 : hpFrac(h) < 0.95));
      return xs.length ? xs.reduce((a, b) => (hpFrac(b) < hpFrac(a) ? b : a)) : null;
    }
    case 'threatened_ally':
      return mostThreatened(c, 'hero') ?? null;
    case 'self':
      if (id === 'second_wind' && hpFrac(f) > 0.8) return null;
      return f;
    default:
      return undefined;
  }
}

function swapSet(state: GameState, c: Combat, f: Fighter, m: Member, next: number) {
  m.activeSet = next;
  cache.delete(f.uid);
  const instant = hasCapstone(m);
  if (!instant) f.swing = Math.max(f.swing, 0) + B.swapTime;
  f.n.swapCd = 3;
  if (hasPassive(m, 'weapon_master')) {
    f.n.critNext = 1;
    if (passiveUpgraded(m, 'weapon_master')) f.n.wmStagger = 1;
  }
  const w = prof(state, f).main;
  feed(c, `${f.name} swaps to ${w ? w.base.name.toLowerCase() : 'fists'}.`);
  if (instant) {
    const t = byUid(c, f.target);
    if (t && !t.dead && t.side === 'enemy' && knownActives(m).includes('power_strike')) resolveAbility(state, c, f, m, 'power_strike', t, true);
  }
}

function grow(m: Member, base: number) {
  return base * (1 + B.spellBaseGrowth * (m.level - 1));
}

function spellDamage(m: Member, p: Profile, v: Record<string, number>) {
  return grow(m, v.base) + v.coef * p.spellPower;
}

function healAmount(m: Member, p: Profile, v: Record<string, number>) {
  return grow(m, v.base) + v.coef * p.healPower;
}

const ELEMENT_SPECS: Record<string, DamageType> = {
  fiery: 'fire', torrent: 'water', grounded: 'earth', galed: 'air', radiant: 'light', shadowed: 'dark', telekinesis: 'psychic',
};

/** A hero's spells deal their elemental specialisation's element, else force. */
export function spellTypes(p: Profile): DamageType[] {
  for (const s of p.specs) if (ELEMENT_SPECS[s]) return [ELEMENT_SPECS[s]];
  return ['force'];
}

function spellHit(state: GameState, c: Combat, f: Fighter, target: Fighter, raw: number, ability: string, extra: Partial<Hit> = {}): HitResult {
  const p = prof(state, f);
  const casting = [p.main, p.offItem].find((h) => h && h.spell > 0);
  return strike(state, c, f, target, {
    raw, types: spellTypes(p), mode: 'split', kind: 'spell', trains: casting?.weights ?? p.classWeights, units: 2, ability, ...extra,
  });
}

/** Spellblade upgrade: every 5th melee hit releases the hero's basic spell for free. */
function freeSpell(state: GameState, c: Combat, f: Fighter, target: Fighter) {
  const m = memberOf(state, f);
  if (!m || target.dead) return;
  const id = m.classId === 'initiate' ? 'force_lance' : m.classId === 'acolyte' ? 'smite' : m.classId === 'songweaver' ? 'discord' : null;
  const v = id ? ABILITIES[id].v : { base: 10, coef: 1 };
  spellHit(state, c, f, target, spellDamage(m, prof(state, f), v), id ?? 'force_lance', { verb: 'releases a spell through the blade at', units: 0 });
}

/** Ability effects. */
function resolveAbility(state: GameState, c: Combat, f: Fighter, m: Member, id: string, target: Fighter | undefined, free = false) {
  const ab = ABILITIES[id];
  const up = abilityUpgrade(m, id);
  const p = prof(state, f);
  if (!free && !f.cds[id]) f.cds[id] = cooldownOf(state, c, f, m, id);
  const enemies = () => living(c, 'enemy').filter(targetable);
  const t = target && !target.dead ? target : undefined;
  const magical = ab.kind === 'spell' || ab.kind === 'heal';
  if (magical) {
    if (p.specs.includes('spellblade')) f.n.sbCharge = 1;
    f.n.spells = (f.n.spells ?? 0) + 1;
    if (p.traits.includes('zeal')) f.n.zeal = 1;
  }
  const arcanistAll = ab.kind === 'spell' && p.specsUp.includes('arcanist') && f.n.spells % 4 === 0;
  switch (id) {
    // ----- Squire -----
    case 'power_strike':
      if (!t) return;
      weaponHit(state, c, f, t, { pct: ab.v.pct, kind: 'martial', ability: id });
      if (up === 'crushing' && !t.dead) addStatus(state, c, f, t, 'armour_break', 8, B.status.armourBreak);
      break;
    case 'cleave': {
      if (!t) return;
      const hit = up === 'wide_arc' ? enemies() : enemies().filter((e) => e === t || (e.target === f.uid && reachOf(state, e) === 'melee'));
      for (const e of hit) {
        const r = weaponHit(state, c, f, e, { pct: ab.v.pct, kind: 'martial', ability: id, silent: e !== t });
        if (up === 'rending' && r.dmg > 0) bleed(state, c, f, e, r.dmg);
      }
      break;
    }
    case 'second_wind':
      heal(state, c, f, f, f.maxHp * ab.v.heal);
      feed(c, `${f.name} catches a second wind.`);
      if (up === 'rally') for (const h of living(c, 'hero')) if (h !== f) heal(state, c, f, h, h.maxHp * 0.1);
      if (up === 'fury') f.n.fury = 3;
      break;
    case 'arsenal_strike': {
      if (!t) return;
      const pool = enemies();
      let i = 0;
      for (let s = 0; s < setCount(m); s++) {
        if (!m.equipment[setSlots(s)[0]]) continue;
        const sp = heroProfile(m, s);
        const tgt = up === 'spread' ? pool[i % pool.length] ?? t : t;
        if (!tgt.dead) weaponHit(state, c, f, tgt, { pct: ab.v.pct, kind: 'martial', held: sp.main, scale: sp.scale, ability: id, silent: i > 0 });
        i++;
      }
      if (up === 'toppling' && !t.dead) addStatus(state, c, f, t, 'knockdown', 1.5, 1);
      break;
    }
    // ----- Scout -----
    case 'aimed_strike': {
      if (!t) return;
      const q = (c.quarry[f.uid] ?? []).includes(t.uid);
      weaponHit(state, c, f, t, { pct: ab.v.pct, kind: 'martial', ability: id, forceCrit: q, noDodge: true });
      if (up === 'hamstring_shot' && !t.dead) addStatus(state, c, f, t, 'slow', 5, 0.3);
      if (up === 'double_tap' && !t.dead) weaponHit(state, c, f, t, { pct: ab.v.pct / 2, kind: 'martial', noDodge: true, silent: true });
      break;
    }
    case 'flurry': {
      const q = (c.quarry[f.uid] ?? []).map((u) => byUid(c, u)).find((x) => x && targetable(x));
      for (let i = 0; i < ab.v.hits; i++) {
        const pool = enemies();
        if (!pool.length) break;
        const tgt = up === 'focused' && q && !q.dead ? q : pool[i % pool.length];
        const r = weaponHit(state, c, f, tgt, { pct: ab.v.pct, kind: 'martial', ability: id, silent: i > 0 });
        if (up === 'envenomed' && r.dmg > 0) addStatus(state, c, f, tgt, 'poison', 6, (r.dmg * 0.2) / 6, { maxStacks: 5 });
      }
      break;
    }
    case 'vanish':
      for (const e of living(c, 'enemy')) {
        e.ev[f.uid] = 0;
        if (e.target === f.uid) e.target = null;
      }
      f.n.g = 0;
      f.dmgDone *= 0.3;
      f.statuses.push({ id: 'hidden', t: ab.v.dur, v: 1, src: f.uid });
      feed(c, `${f.name} vanishes.`);
      if (up === 'blinding_smoke') for (const e of living(c, 'enemy')) addStatus(state, c, f, e, 'blind', 6, 25);
      if (up === 'reposition') f.n.critNext = 1;
      break;
    case 'deadeye': {
      if (!t) return;
      const r = weaponHit(state, c, f, t, { pct: ab.v.pct + ab.v.bonus * (1 - hpFrac(t)), kind: 'martial', ability: id, noDodge: true });
      if (up === 'pinning' && !t.dead) addStatus(state, c, f, t, 'stun', 2, 1);
      if (up === 'mark_spreads' && r.killed) f.n.critNext = 1;
      break;
    }
    // ----- Guard -----
    case 'challenge': {
      const ts = up === 'bellow' ? living(c, 'enemy') : t ? [t] : [];
      const mult = p.specs.includes('taunting') ? 1.5 : 1;
      for (const e of ts) {
        addStatus(state, c, f, e, 'taunt', ab.v.dur, 1);
        e.ev[f.uid] = (e.ev[f.uid] ?? 0) + B.threat.taunt * mult;
        if (up === 'hook_challenge' && prof(state, e).reach === 'ranged') addStatus(state, c, f, e, 'hooked', 6, 1);
      }
      trainAttr(state, c, f, 'cha', 1.5);
      feed(c, `${f.name} challenges ${ts.length > 1 ? 'every enemy' : ts[0]?.name ?? 'the foe'}!`);
      break;
    }
    case 'shield_bash': {
      if (!t) return;
      const shield = !!p.offItem?.base.block;
      let pct = shield ? ab.v.pct : 0.6;
      if (up === 'resolve_bash') {
        pct *= 1 + 0.02 * (f.n.resolve ?? 0);
        f.n.resolve = 0;
      }
      const r = weaponHit(state, c, f, t, { pct, kind: 'martial', ability: id, verb: shield ? 'shield-bashes' : 'shoulder-charges', held: shield ? p.offItem : undefined });
      if (!r.dodged && !t.dead) {
        interrupt(state, c, t, true);
        addStatus(state, c, f, t, 'stun', up === 'concussion' ? 3 : ab.v.stun, 1);
      }
      break;
    }
    case 'fortify': {
      const spent = Math.min(50, f.n.resolve ?? 0);
      f.n.resolve = (f.n.resolve ?? 0) - spent;
      const dur = ab.v.dur + spent * 0.1;
      addStatus(state, c, f, f, 'fortify', dur, ab.v.reduce, up === 'unbreakable' ? { x: 'unbreakable' } : undefined);
      if (up === 'share_the_load') for (const h of living(c, 'hero')) if (h !== f) addStatus(state, c, f, h, 'fortify', dur, 0.2);
      feed(c, `${f.name} fortifies.`);
      break;
    }
    case 'guardians_oath':
      if (up === 'oath_of_all') {
        for (const h of living(c, 'hero')) if (h !== f) addStatus(state, c, f, h, 'oath', ab.v.dur, 0.3);
      } else if (t) addStatus(state, c, f, t, 'oath', ab.v.dur, 1);
      feed(c, `${f.name} swears to guard ${up === 'oath_of_all' ? 'the party' : t?.name ?? 'an ally'}.`);
      break;
    // ----- Initiate -----
    case 'force_lance': {
      if (!t) return;
      const dmg = spellDamage(m, p, ab.v);
      for (const e of arcanistAll ? enemies() : [t]) spellHit(state, c, f, e, dmg, id, { silent: e !== t });
      if (up === 'piercing_lance') {
        const second = enemies().find((e) => e !== t);
        if (second) spellHit(state, c, f, second, dmg * 0.6, id, { silent: true, units: 0 });
      }
      break;
    }
    case 'force_wave': {
      const dmg = spellDamage(m, p, ab.v);
      for (const e of enemies()) {
        spellHit(state, c, f, e, dmg, id, { silent: true, units: 1 });
        if (e.dead) continue;
        interrupt(state, c, e, true);
        if (up === 'shockwave') addStatus(state, c, f, e, 'knockdown', 1.5, 1);
        if (up === 'lingering_field') addStatus(state, c, f, e, 'slow', 6, 0.25);
      }
      feed(c, `${f.name}'s Force Wave hits every enemy.`);
      break;
    }
    case 'barrier': {
      const amount = healAmount(m, p, ab.v);
      const x = up === 'reflective' ? 'reflect' : undefined;
      if (up === 'widened') for (const h of living(c, 'hero')) shieldAlly(state, c, f, h, amount * 0.5, ab.v.dur, x);
      else if (t) shieldAlly(state, c, f, t, amount, ab.v.dur, x);
      feed(c, `${f.name} raises a barrier${up === 'widened' ? ' around the party' : t ? ` on ${t.name}` : ''}.`);
      break;
    }
    case 'disintegrate': {
      if (!t) return;
      const dmg = spellDamage(m, p, ab.v);
      spellHit(state, c, f, t, dmg, id, { annihilate: up === 'annihilate' });
      if (up === 'chain') for (const e of enemies().filter((x) => x !== t).slice(0, 2)) spellHit(state, c, f, e, dmg * 0.6, id, { silent: true, units: 0 });
      break;
    }
    // ----- Acolyte -----
    case 'mend': {
      if (!t) return;
      const amount = healAmount(m, p, ab.v);
      const healed = heal(state, c, f, t, amount, { isSpell: true });
      feed(c, `${f.name} mends ${t.name} for ${Math.round(healed)}.`);
      afterHeal(state, c, f, t, amount, up === 'renew' ? 0.4 : 0);
      break;
    }
    case 'ward': {
      if (!t) return;
      shieldAlly(state, c, f, t, healAmount(m, p, ab.v), up === 'lasting_ward' ? 16 : ab.v.dur);
      if (up === 'cleansing_ward') removeDebuff(t);
      feed(c, `${f.name} wards ${t.name}.`);
      break;
    }
    case 'smite': {
      if (!t) return;
      const r = spellHit(state, c, f, t, spellDamage(m, p, ab.v), id);
      const ally = mostHurt(c, 'hero');
      if (ally && r.dmg > 0) heal(state, c, f, ally, r.dmg * (up === 'absolution' ? 1 : ab.v.heal), { isSpell: true });
      if (up === 'judgement' && !t.dead) addStatus(state, c, f, t, 'stun', 1.5, 1);
      break;
    }
    case 'prayer_of_healing': {
      const amount = healAmount(m, p, ab.v);
      for (const h of living(c, 'hero')) {
        heal(state, c, f, h, amount, { isSpell: true });
        if (up === 'sheltering') shieldAlly(state, c, f, h, amount * 0.5, 8);
        afterHeal(state, c, f, h, amount, 0);
      }
      if (up === 'resurgence') {
        const down = heroFighters(c).find((x) => x.dead && memberOf(state, x)?.activity.type === 'explore');
        if (down) revive(state, c, down, 0.3, f);
      }
      feed(c, `${f.name}'s prayer heals the party.`);
      break;
    }
    // ----- Songweaver -----
    case 'discord': {
      const dmg = spellDamage(m, p, ab.v);
      const ts = up === 'resonance' || arcanistAll ? enemies() : t ? [t] : [];
      for (const e of ts) {
        spellHit(state, c, f, e, up === 'resonance' ? dmg * 0.7 : dmg, id, { silent: e !== ts[0] });
        if (e.dead) continue;
        interrupt(state, c, e, true);
        if (up === 'dissonance') addStatus(state, c, f, e, 'silence', 3, 1);
      }
      break;
    }
    case 'rousing_chorus':
      for (const h of living(c, 'hero')) {
        addStatus(state, c, f, h, 'haste', ab.v.dur, ab.v.haste);
        if (up === 'heroic') heal(state, c, f, h, grow(m, 8) + 0.6 * p.healPower);
        if (up === 'rallying') removeDebuff(h);
      }
      feed(c, `${f.name} leads a rousing chorus!`);
      break;
    case 'lullaby': {
      const ts = up === 'mass_lullaby' ? enemies().filter((e) => !has(e, 'sleep')).slice(0, 3) : t ? [t] : [];
      const slept = ts.filter((e) => addStatus(state, c, f, e, 'sleep', ab.v.dur, 1, up === 'nightmare' ? { x: 'nightmare' } : undefined));
      if (slept.length) feed(c, `${f.name} sings ${slept.map((e) => e.name).join(', ')} to sleep.`);
      break;
    }
    case 'grand_finale': {
      const song = SONG_IDS[f.n.song ?? 0];
      if (song === 'valour') for (const h of living(c, 'hero')) addStatus(state, c, f, h, 'empower', 5, ab.v.valour);
      if (song === 'rest') for (const h of living(c, 'hero')) heal(state, c, f, h, h.maxHp * ab.v.rest);
      if (song === 'dread') for (const e of living(c, 'enemy')) addStatus(state, c, f, e, 'weaken', 6, ab.v.dread);
      f.n.cresc = up === 'encore' ? 30 : 0;
      if (up === 'standing_ovation') for (const h of living(c, 'hero')) for (const k of Object.keys(h.cds)) h.cds[k] *= 0.7;
      feed(c, `${f.name}'s Grand Finale rings out!`);
      break;
    }
  }
  if (ab.kind !== 'martial') trainAttr(state, c, f, CLASSES[m.classId].main, 0.5);
  // Lute (Encore): every 4th spell repeats at half strength.
  if (ab.kind === 'spell' && p.traits.includes('encore') && f.n.spells % 4 === 0 && t && !t.dead) {
    spellHit(state, c, f, t, spellDamage(m, p, ab.v) * 0.5, id, { silent: true, units: 0 });
  }
  // Grounded: every 3rd spell shields the most-threatened ally.
  if (magical && p.specs.includes('grounded') && f.n.spells % 3 === 0) {
    const a = mostThreatened(c, 'hero');
    if (a) shieldAlly(state, c, f, a, grow(m, 8) + p.healPower, 8);
  }
}

/** Heal riders: regeneration (Renew, Mending, Growth), cleansing (Benediction, Torrent, Radiant, Mending+), Blessed, Psalm. */
function afterHeal(state: GameState, c: Combat, f: Fighter, t: Fighter, amount: number, renew: number) {
  const p = prof(state, f);
  let regen = renew;
  if (p.specs.includes('mending')) regen += 0.3;
  if (p.traits.includes('growth')) regen += 0.3;
  if (regen > 0 && amount > 0) addStatus(state, c, f, t, 'regen', 5, (amount * regen) / 5);
  if (p.traits.includes('benediction') || p.specs.includes('torrent') || p.specsUp.includes('mending') || (p.specs.includes('radiant') && rand(state) < 0.25)) removeDebuff(t);
  if (p.armourTrait === 'blessed' && !f.n.blessed && amount > 0) {
    f.n.blessed = 1;
    shieldAlly(state, c, f, t, amount * 0.5, 8);
  }
  if (p.traits.includes('psalm') && amount > 0) {
    f.n.psalm = (f.n.psalm ?? 0) + 1;
    if (f.n.psalm % 3 === 0) for (const h of living(c, 'hero')) if (h !== t) heal(state, c, f, h, amount * 0.5, { isSpell: true });
  }
}

// ---------- Basic attacks ----------

let partyAura = { drum: false, gale: false };

function basicInterval(state: GameState, f: Fighter, hand: 'main' | 'off'): number {
  const p = prof(state, f);
  const held = hand === 'off' ? p.off : p.main;
  let interval = held?.interval ?? 1.7;
  if (hand === 'off' && !p.specs.includes('dual_wielder') && held?.base.trait !== 'light') interval *= B.offHand.interval;
  if (held?.base.trait === 'magazine') interval = (f.n.mag ?? 0) % 3 === 0 ? interval * 2 : interval * 0.5;
  const caster = !!held && held.base.style === 'magic' && held.base.reach === 'ranged';
  let speed = (caster ? p.castSpeed : p.attackSpeed) * (1 + sumStatus(f, 'haste'));
  if (f.side === 'hero') {
    if (partyAura.drum) speed *= 1.08;
    if (partyAura.gale) speed *= 1.1;
  }
  if (p.traits.includes('momentum')) speed *= 1 + 0.05 * (f.n.momentum ?? 0);
  if (p.traits.includes('frenzy') && hpFrac(f) < 0.5) speed *= 1.3;
  if ((f.n.fury ?? 0) > 0) speed *= 2;
  return interval / (speed / (1 + sumStatus(f, 'slow')));
}

function basicAttack(state: GameState, c: Combat, f: Fighter, hand: 'main' | 'off') {
  const lock = status(f, 'lockout');
  if (lock) {
    f.statuses = f.statuses.filter((s) => s !== lock);
    return;
  }
  const t = chooseTarget(state, c, f);
  if (!t) return;
  const p = prof(state, f);
  const held = hand === 'off' ? p.off : p.main;
  const trait = held?.base.trait;
  if ((f.n.fury ?? 0) > 0) f.n.fury--;
  // Lullabies: enemies sometimes drowse through an attack while a song plays.
  if (f.side === 'enemy' && songPlaying(state, c) && partyHasSpec(state, c, 'lullabies') && rand(state) < 0.08) return;
  if (trait === 'magazine') f.n.mag = (f.n.mag ?? 0) + 1;
  f.n.swings = (f.n.swings ?? 0) + 1;
  const n = f.n.swings;
  // Special ammo loaded by a tactic.
  const ammoId = f.n.ammo ? ammoIds.get(f.n.ammo) : undefined;
  if (ammoId && hand === 'main') {
    f.n.ammo = 0;
    if (removeItem(state, ammoId, 1)) {
      ammoShot(state, c, f, t, ammoId);
      return;
    }
  }
  let pct = 1;
  let combo = false;
  if (p.specs.includes('unarmed')) {
    f.n.combo = (f.n.combo ?? 0) + 1;
    if (f.n.combo >= 6) {
      f.n.combo = 0;
      pct = 2.5;
      combo = true;
    }
  }
  let times = 1;
  let targets = [t];
  const opp = other(f.side);
  if (trait === 'sweep' && n % 3 === 0) targets = living(c, opp).filter((e) => e === t || (e.target === f.uid && reachOf(state, e) === 'melee'));
  if (trait === 'fan_of_knives' && n % 5 === 0) targets = living(c, opp).filter(targetable);
  if (trait === 'earthshaker' && n % 4 === 0) for (const e of living(c, opp).filter((x) => x.target === f.uid)) addStatus(state, c, f, e, 'knockdown', 1.5, 1);
  if ((trait === 'rapid_shot' || trait === 'twin_missile' || trait === 'flow') && n % 4 === 0) times = 2;
  if (trait === 'zeal' && f.n.zeal) {
    f.n.zeal = 0;
    times = 2;
  }
  if (trait === 'gathering_power' && n % 3 === 0) pct *= 2.5;
  if (trait === 'twin_blades') {
    times = 2;
    pct *= 0.65;
  }
  let crit = false;
  for (const tgt of targets) {
    for (let i = 0; i < times && !tgt.dead; i++) {
      const r = weaponHit(state, c, f, tgt, { pct, kind: 'basic', hand, silent: i > 0 || tgt !== t });
      crit ||= r.crit;
      if (r.crit && trait === 'split_blade' && !tgt.dead) weaponHit(state, c, f, tgt, { pct, kind: 'proc', hand, silent: true });
      if (combo && p.specsUp.includes('unarmed') && !tgt.dead && !r.dodged) addStatus(state, c, f, tgt, 'stun', 1.5, 1);
    }
  }
  if (trait === 'long_sweep') {
    const e = living(c, opp).find((x) => x !== t && byUid(c, x.target)?.side === f.side && x.target !== f.uid);
    if (e) weaponHit(state, c, f, e, { pct: 0.5, kind: 'proc', silent: true });
  }
  if (held && held.base.style === 'magic' && held.base.reach === 'ranged') {
    if (trait === 'arcane_surge' && n % 4 === 0) f.n.surge = 1;
    if (trait === 'clarity' && n % 4 === 0) for (const k of Object.keys(f.cds)) f.cds[k] = Math.max(0, f.cds[k] - 1);
    if (trait === 'wild_call' && n % 5 === 0 && !t.dead) {
      strike(state, c, f, t, { raw: (held.dmg + p.scale) * 1.5, types: ['slashing'], mode: 'split', kind: 'proc', verb: 'calls a spirit beast on' });
    }
  }
  // Battle Hymns: crits give a burst of speed while a song plays.
  if (crit && f.side === 'hero' && songPlaying(state, c) && partyHasSpec(state, c, 'battle_hymns')) addStatus(state, c, f, f, 'haste', 2, 0.2);
}

function ammoShot(state: GameState, c: Combat, f: Fighter, t: Fighter, ammoId: string) {
  const item = ITEMS[ammoId];
  const ammo = item.ammo!;
  const r = weaponHit(state, c, f, t, { pct: 1, kind: 'basic', silent: true });
  if (r.dodged || t.dead) {
    feed(c, `${f.name} looses ${item.name.toLowerCase()} at ${t.name}${r.dodged ? ', but misses' : ''}.`);
    return;
  }
  const p = prof(state, f);
  const raw = ((p.main?.dmg ?? 0) + p.scale) * 0.4;
  if (ammo.effect === 'pierce') strike(state, c, f, t, { raw: raw * 1.5, types: ['piercing'], mode: 'split', kind: 'proc', pierce: 0.5, silent: true });
  else if (ammo.effect === 'splash') for (const e of living(c, other(f.side))) strike(state, c, f, e, { raw, types: [ammo.type], mode: 'split', kind: 'proc', noCrit: true, silent: true });
  else strike(state, c, f, t, { raw, types: [ammo.type], mode: 'split', kind: 'proc', noCrit: true, silent: true });
  if (!t.dead) {
    if (ammo.effect === 'burn') addStatus(state, c, f, t, 'burn', 4, raw * 0.3, { maxStacks: 3 });
    if (ammo.effect === 'slow') addStatus(state, c, f, t, 'slow', 4, 0.25);
    if (ammo.effect === 'poison') addStatus(state, c, f, t, 'poison', 6, raw * 0.25, { maxStacks: 5 });
    if (ammo.effect === 'venom') {
      addStatus(state, c, f, t, 'poison', 6, raw * 0.2, { maxStacks: 5 });
      addStatus(state, c, f, t, 'venom', 6, 1);
    }
  }
  feed(c, `${f.name} looses ${item.name.toLowerCase()} at ${t.name} for ${Math.round(r.dmg)}.`);
}

// ---------- Enemies ----------

function enemyThink(state: GameState, c: Combat, e: Fighter) {
  const ab = ENEMIES[e.defId!].ability;
  if (!ab || has(e, 'silence') || (e.cds[ab.id] ?? 0) > 0) return;
  const t = chooseTarget(state, c, e);
  if (!t) return;
  e.cds[ab.id] = ab.cooldown;
  // Counterspell.
  if (ab.spell) {
    for (const [i, im] of classHeroes(state, c, 'initiate')) {
      if (!hasPassive(im, 'counterspell')) continue;
      const ready = passiveUpgraded(im, 'counterspell') ? (i.n.counterCd ?? 0) <= 0 : !c.once[`cs_${i.uid}`];
      if (!ready) continue;
      c.once[`cs_${i.uid}`] = 1;
      i.n.counterCd = 15;
      feed(c, `${i.name} counters ${e.name}'s ${ab.name}!`);
      return;
    }
  }
  e.cast = { ability: ab.id, t: ab.windup, total: ab.windup, target: t.uid };
  feed(c, `${e.name} begins ${ab.name}!`);
  // Omens: the Acolyte may see it coming and shield the target.
  for (const [a, am] of classHeroes(state, c, 'acolyte')) {
    if (disabled(a)) continue;
    if (rand(state) >= (hasCapstone(am) ? 1 : 0.2 + 0.006 * am.level)) continue;
    const amount = grow(am, 10) + 1.5 * prof(state, a).healPower;
    const x = hasCapstoneUpgrade(am) ? 'foresight' : undefined;
    for (const h of ab.aoe ? living(c, 'hero') : [t]) shieldAlly(state, c, a, h, ab.aoe ? amount * 0.5 : amount, 4, x);
    feed(c, `${a.name} reads the omens and shields ${ab.aoe ? 'the party' : t.name}.`);
    break;
  }
}

function resolveEnemyAbility(state: GameState, c: Combat, e: Fighter) {
  const ab = ENEMIES[e.defId!].ability!;
  const p = prof(state, e);
  const single = byUid(c, e.cast!.target);
  e.cast = null;
  const targets = ab.aoe ? living(c, 'hero').filter(targetable) : single && !single.dead ? [single] : [];
  const types = ab.type ? [ab.type] : p.main?.types ?? (['bludgeoning'] as DamageType[]);
  const raw = ((p.main?.dmg ?? 4) + (ab.spell ? p.spellPower : p.scale)) * ab.mult;
  for (const t of targets) {
    const r = strike(state, c, e, t, { raw, types, mode: 'split', kind: ab.spell ? 'spell' : 'martial', canDodge: !ab.spell, silent: true });
    if (!r.dodged && ab.status && !t.dead) {
      const v = ab.status.id === 'bleed' ? (r.dmg * (ab.status.val ?? 0.3)) / ab.status.dur : ab.status.val ?? 1;
      addStatus(state, c, e, t, ab.status.id, ab.status.dur, v);
    }
    if (!ab.aoe) feed(c, `${e.name}'s ${ab.name} ${r.dodged ? `misses ${t.name}` : `hits ${t.name} for ${Math.round(r.dmg)}`}.`);
  }
  if (ab.aoe) feed(c, `${e.name}'s ${ab.name} strikes the whole party!`);
}

// ---------- The tick ----------

function tickStatuses(state: GameState, c: Combat, f: Fighter, dt: number) {
  for (const s of [...f.statuses]) {
    if (s.id === 'bleed' || s.id === 'poison' || s.id === 'burn' || s.id === 'dot') {
      applyDamage(state, c, byUid(c, s.src) ?? f, f, s.v * (s.stacks ?? 1) * dt, { kind: 'dot', silent: true });
      if (f.dead) return;
    }
    if (s.id === 'regen') heal(state, c, byUid(c, s.src) ?? f, f, s.v * dt);
    s.t -= dt;
  }
  f.statuses = f.statuses.filter((s) => s.t > 0);
}

function useSalve(state: GameState, c: Combat) {
  if (c.salveCooldown > 0) return;
  const worst = living(c, 'hero').reduce<Fighter | undefined>((a, b) => (!a || hpFrac(b) < hpFrac(a) ? b : a), undefined);
  if (!worst || hpFrac(worst) >= SALVE_THRESHOLD) return;
  const salves = Object.keys(state.inventory)
    .map((id) => ITEMS[id])
    .filter((it) => it?.consumable?.type === 'salve')
    .sort((a, b) => a.consumable!.heal - b.consumable!.heal);
  const need = 1 - hpFrac(worst);
  const s = salves.find((x) => x.consumable!.heal >= need) ?? salves[salves.length - 1];
  if (!s || !removeItem(state, s.id, 1)) return;
  worst.hp = Math.min(worst.maxHp, worst.hp + worst.maxHp * s.consumable!.heal);
  c.salveCooldown = 3;
  feed(c, `${worst.name} uses a ${s.name}.`);
}

export function tickCombat(state: GameState, dt: number): void {
  const c = state.expedition.combat;
  if (!c) return;
  cache = new Map();
  c.time += dt;
  // Heroes who left the expedition drop out; level-ups mid-fight update max HP.
  for (const f of heroFighters(c)) {
    const m = memberOf(state, f);
    if (f.dead) continue;
    if (!m || m.activity.type !== 'explore' || m.downed) {
      f.dead = true;
      continue;
    }
    const p = prof(state, f);
    if (p.maxHp !== f.maxHp) {
      f.hp = Math.max(1, f.hp + p.maxHp - f.maxHp);
      f.maxHp = p.maxHp;
    }
    f.attrs = p.attrs;
    f.level = combatLevel(m);
  }
  const heroes = living(c, 'hero');
  if (heroes.length === 0) return endCombat(state, c.participants.some((id) => memberById(state, id)?.downed) ? 'wipe' : 'retreat');
  partyAura = {
    drum: heroes.some((h) => prof(state, h).traits.includes('battle_rhythm')),
    gale: heroes.some((h) => prof(state, h).specsUp.includes('galed')),
  };

  c.salveCooldown -= dt;
  useSalve(state, c);

  // Party orders: retreat.
  if (state.orders.retreat === 'avg_low' && heroes.reduce((s, h) => s + hpFrac(h), 0) / heroes.length < 0.25) return endCombat(state, 'retreat');
  if (state.orders.retreat === 'tank_down' && heroFighters(c).some((f) => f.dead && memberOf(state, f)?.classId === 'guard')) return endCombat(state, 'retreat');

  for (const f of c.fighters) {
    if (f.dead) continue;
    tickStatuses(state, c, f, dt);
    if (f.dead) continue;
    for (const k of Object.keys(f.ev)) f.ev[+k] *= 1 - B.threat.decay * dt;
    if (f.n.g) f.n.g *= 1 - B.threat.decay * dt;
    if (f.n.counterCd) f.n.counterCd -= dt;
    if (f.n.swapCd) f.n.swapCd -= dt;
    for (const k of Object.keys(f.cds)) f.cds[k] = Math.max(0, f.cds[k] - dt);
    const p = prof(state, f);
    if (f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + p.regen * dt);
    if (f.side === 'hero') heroTick(state, c, f, dt);
    else enemyTick(state, c, f, dt);
  }
  partyEffects(state, c, dt);

  for (const f of heroFighters(c)) {
    const m = memberOf(state, f);
    if (m && !f.dead && m.activity.type === 'explore') m.hp = Math.max(0, f.hp);
  }
  if (living(c, 'enemy').length === 0) return endCombat(state, 'victory');
  if (living(c, 'hero').length === 0) return endCombat(state, 'wipe');
}

/** Auras that tick: Blessed Presence, Song of Rest, Ballads, Dirges, Grounded tremors, Dread's slow. */
function partyEffects(state: GameState, c: Combat, dt: number) {
  const allies = living(c, 'hero');
  const presence = classHeroes(state, c, 'acolyte').find(([, m]) => hasPassive(m, 'blessed_presence'));
  const rest = songStrength(state, c, 'rest');
  const balladeer = songPlaying(state, c) ? partyHasSpec(state, c, 'ballads') : undefined;
  for (const h of allies) {
    if (h.hp >= h.maxHp) continue;
    if (presence) heal(state, c, presence[0], h, h.maxHp * 0.005 * dt);
    if (rest > 0) heal(state, c, h, h, h.maxHp * 0.006 * rest * dt);
    if (balladeer) heal(state, c, balladeer, h, h.maxHp * 0.003 * dt);
  }
  if (presence && passiveUpgraded(presence[1], 'blessed_presence')) {
    const pf = presence[0];
    pf.n.cleanse = (pf.n.cleanse ?? 0) + dt;
    if (pf.n.cleanse >= 8) {
      pf.n.cleanse = 0;
      for (const h of allies) removeDebuff(h);
    }
  }
  const dirge = songPlaying(state, c) ? partyHasSpec(state, c, 'dirges') : undefined;
  if (dirge) {
    const sp = prof(state, dirge).spellPower;
    for (const e of living(c, 'enemy')) applyDamage(state, c, dirge, e, (1 + 0.15 * sp) * dt, { kind: 'dot', silent: true });
  }
  for (const h of allies) {
    if (!prof(state, h).specsUp.includes('grounded')) continue;
    h.n.tremor = (h.n.tremor ?? 0) + dt;
    if (h.n.tremor >= 10) {
      h.n.tremor = 0;
      for (const e of living(c, 'enemy')) stagger(state, c, e);
    }
  }
  const dread = classHeroes(state, c, 'songweaver').find(([f, m]) => passiveUpgraded(m, 'third_song') && songStrength(state, c, 'dread') > 0 && playingSongs(f, m).includes('dread'));
  if (dread) for (const e of living(c, 'enemy')) if (!has(e, 'slow')) e.statuses.push({ id: 'slow', t: 0.5, v: 0.15, src: dread[0].uid });
}

function heroTick(state: GameState, c: Combat, f: Fighter, dt: number) {
  const m = memberOf(state, f)!;
  // Guard: Resolve drains 2/s into a shield worth 0.4% max HP per point, up to 25% (Aegis: half to the party).
  if (m.classId === 'guard' && (f.n.resolve ?? 0) > 0) {
    const drain = Math.min(f.n.resolve, 2 * dt);
    f.n.resolve -= drain;
    const amount = drain * 0.004 * f.maxHp;
    const cur = f.statuses.find((s) => s.id === 'shield' && s.x === 'resolve');
    if (cur) {
      cur.v = Math.min(f.maxHp * 0.25, cur.v + amount);
      cur.t = 6;
    } else f.statuses.push({ id: 'shield', t: 6, v: amount, src: f.uid, x: 'resolve' });
    if (hasCapstoneUpgrade(m)) for (const h of living(c, 'hero')) if (h !== f) addStatus(state, c, f, h, 'shield', 6, amount * 0.5);
  }
  // Initiate: Analysis every 4s.
  if (m.classId === 'initiate' && !disabled(f)) {
    f.n.analysis = (f.n.analysis ?? 0) + dt;
    if (f.n.analysis >= 4) {
      const t = byUid(c, f.target);
      const next = t && !t.dead && t.side === 'enemy' && !c.analysed.includes(t.uid) ? t : living(c, 'enemy').find((e) => !c.analysed.includes(e.uid));
      if (next) {
        f.n.analysis = 0;
        analyse(state, c, next);
        feed(c, `${f.name} analyses ${next.name}.`);
      }
    }
  }
  if (m.classId === 'songweaver') {
    if ((f.n.switching ?? 0) > 0) {
      f.n.switching -= dt;
      return;
    }
    if (!disabled(f)) f.n.cresc = (f.n.cresc ?? 0) + dt;
    if (crescendo(f, m) >= 0.5 && !f.n.peaked && prof(state, f).specsUp.includes('battle_hymns')) {
      f.n.peaked = 1;
      for (const h of living(c, 'hero')) h.swing = Math.min(h.swing, 0.05);
    }
  }
  if (disabled(f)) return;
  if (f.cast) {
    f.cast.t -= dt;
    if (f.cast.t <= 0) {
      const { ability, target } = f.cast;
      f.cast = null;
      resolveAbility(state, c, f, m, ability, byUid(c, target));
    }
    return;
  }
  if (heroThink(state, c, f, m) && f.cast) return;
  swingTimers(state, c, f, dt);
}

function swingTimers(state: GameState, c: Combat, f: Fighter, dt: number) {
  f.swing -= dt;
  if (f.swing <= 0) {
    basicAttack(state, c, f, 'main');
    f.swing = Math.max(0.05, f.swing + basicInterval(state, f, 'main'));
    f.swingMax = f.swing;
    f.n.mainSwings = (f.n.mainSwings ?? 0) + 1;
  }
  if (prof(state, f).off && !f.dead) {
    f.offSwing -= dt;
    if (f.offSwing <= 0) {
      basicAttack(state, c, f, 'off');
      f.offSwing = Math.max(0.05, f.offSwing + basicInterval(state, f, 'off'));
      f.offSwingMax = f.offSwing;
      f.n.offSwings = (f.n.offSwings ?? 0) + 1;
    }
  }
}

/** What a fighter's basic attack is called on its timer bar: casting weapons cast, everything else attacks. */
export function basicKind(state: GameState, f: Fighter, hand: 'main' | 'off'): { label: string; magic: boolean; active: boolean; interval: number } {
  const p = prof(state, f);
  const held = hand === 'off' ? p.off : p.main;
  const magic = !!held && held.base.style === 'magic' && held.base.reach === 'ranged';
  return { label: hand === 'off' ? 'Off hand' : magic ? 'Cast' : 'Attack', magic, active: hand === 'main' || !!held, interval: basicInterval(state, f, hand) };
}

function enemyTick(state: GameState, c: Combat, e: Fighter, dt: number) {
  if (disabled(e)) return;
  if (e.cast) {
    e.cast.t -= dt / (1 + sumStatus(e, 'slow'));
    if (e.cast.t <= 0) resolveEnemyAbility(state, c, e);
    return;
  }
  enemyThink(state, c, e);
  if (e.cast) return;
  swingTimers(state, c, e, dt);
}

export type CombatResult = 'victory' | 'wipe' | 'retreat';

export function endCombat(state: GameState, result: CombatResult): void {
  const exp = state.expedition;
  const c = exp.combat!;
  const region = REGION_MAP[exp.regionId];
  exp.combat = null;
  exp.status = 'exploring';
  for (const f of heroFighters(c)) {
    const m = memberOf(state, f);
    if (m && !m.downed && m.activity.type === 'explore') m.hp = Math.max(1, f.hp);
  }

  if (result === 'victory') {
    // Class XP for winning, for everyone still in the fight.
    const enemies = c.fighters.filter((f) => f.side === 'enemy');
    const xp = enemies.reduce((s, e) => s + (B.winXp.base + B.winXp.perLevel * e.level) * (ENEMIES[e.defId!].boss ? B.winXp.bossMult : 1), 0);
    for (const f of heroFighters(c)) {
      const m = memberOf(state, f);
      if (m && m.activity.type === 'explore' && !m.downed) gainClassXp(state, m, xp * levelFactor(f.level, avgEnemyLevel(c)));
    }
  }

  if (result === 'victory' && !c.boss) {
    const loot = Object.entries(c.loot).map(([id, q]) => `${q} ${ITEMS[id].name}`);
    addLog(state, `Defeated ${summarize(c.slain)} (+${c.gold}g${loot.length ? ', ' + loot.join(', ') : ''}).`, 'loot');
  } else if (result === 'victory') {
    state.regions[region.id].bossDefeated = true;
    exp.challengeBoss = false;
    state.stats.bosses++;
    addLog(state, `${ENEMIES[region.boss].name} has been defeated!`, 'discover', 'trophy');
    const next = REGIONS[REGIONS.indexOf(region) + 1];
    if (next) addLog(state, `A path opens to ${next.name}.`, 'discover', next.icon);
    else if (!state.won) {
      state.won = true;
      addLog(state, 'The Hollow King falls. The crypts are hallowed once more. (You can keep playing!)', 'discover', 'crown');
    }
  } else if (result === 'wipe') {
    state.stats.wipes++;
    exp.status = 'idle';
    exp.challengeBoss = false;
    addLog(state, `The expedition into ${region.name} was routed. The party will regroup once recovered.`, 'danger', 'skull-crossed-bones');
  } else {
    exp.status = 'resting';
    exp.challengeBoss = false;
    addLog(state, 'The expedition pulled back from a fight.', 'info');
  }
}
