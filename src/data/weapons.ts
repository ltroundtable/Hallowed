import type { AttributeId, DamageType, Family, Hands, Reach, Style, WeaponBase, Weights } from '../engine/types';
import { REL as R, SPEED as S } from './balance';

type Opt = Partial<WeaponBase>;

function w(
  id: string,
  name: string,
  family: Family,
  hands: Hands,
  types: DamageType[],
  dmg: number,
  interval: number,
  weights: Weights,
  icon: string,
  trait: [string, string, string],
  opt: Opt = {},
): WeaponBase {
  const ranged = ['bows', 'crossbows', 'launchers'].includes(family) || opt.thrown;
  const caster = family === 'staffs' || family === 'implements';
  const reach: Reach = opt.reach ?? (ranged || caster ? 'ranged' : 'melee');
  const style: Style = opt.style ?? (caster || (types.length > 1 && types.includes('force')) ? 'magic' : ranged ? 'ranged' : 'melee');
  return {
    id,
    name,
    family,
    hands,
    reach,
    style,
    types,
    typeMode: 'split',
    dmg,
    interval,
    weights,
    trait: trait[0],
    traitName: trait[1],
    traitDesc: trait[2],
    icon,
    material: ['bows', 'staffs', 'implements', 'launchers'].includes(family) ? 'wood' : 'metal',
    ...opt,
  };
}

const P: DamageType[] = ['piercing'];
const SL: DamageType[] = ['slashing'];
const BL: DamageType[] = ['bludgeoning'];
const F: DamageType[] = ['force'];

const list: WeaponBase[] = [
  // ---------- Swords ----------
  w('shortsword', 'Shortsword', 'swords', 'one', P, R.low, S.fast, { str: 0.4, dex: 0.6 }, 'gladius', ['light', 'Light', 'Strikes at full speed in the off hand.']),
  w('longsword', 'Longsword', 'swords', 'versatile', SL, R.med, S.normal, { str: 0.6, dex: 0.4 }, 'broadsword', ['measured', 'Measured', 'Every 4th swing can’t be dodged.'], {
    twoHand: { weights: { str: 0.8, dex: 0.4 }, dmg: 1.15, interval: 2.2 },
  }),
  w('broadsword', 'Broadsword', 'swords', 'one', SL, 1.2, S.slow, { str: 0.9, dex: 0.2 }, 'piercing-sword', ['wide_blade', 'Wide blade', 'Its hits can’t be parried.']),
  w('greatsword', 'Greatsword', 'swords', 'two', SL, R.high, S.slow, { str: 1.0, dex: 0.3 }, 'sword-brandish', ['sweep', 'Sweep', 'Every 3rd swing hits every enemy engaging the wielder.']),
  w('rapier', 'Rapier', 'swords', 'one', P, 0.8, S.fast, { str: 0.2, dex: 0.8 }, 'stiletto', ['precise', 'Precise', 'Its crits ignore armour.']),
  w('sabre', 'Sabre', 'swords', 'one', SL, 0.8, S.fast, { str: 0.3, dex: 0.7 }, 'curvy-knife', ['bleeding_cuts', 'Bleeding cuts', 'Hits have a 25% chance to leave a bleed.']),
  w('estoc', 'Estoc', 'swords', 'two', P, R.medHigh, S.slow, { str: 0.7, dex: 0.5 }, 'energy-sword', ['armour_breaker', 'Armour-breaker', 'Ignores the armour of heavy-armoured targets.']),
  w('runeblade', 'Runeblade', 'swords', 'one', ['slashing', 'force'], R.med, S.normal, { str: 0.4, int: 0.6 }, 'rune-sword', ['spell_channel', 'Spell-channel', 'Each hit shortens the wielder’s spell cooldowns by 0.5s.'], { spell: 0.8, heal: 0.5 }),

  // ---------- Knives ----------
  w('dagger', 'Dagger', 'knives', 'one', P, R.low, S.fast, { str: 0.2, dex: 0.8 }, 'plain-dagger', ['opportunist', 'Opportunist', '+20% crit chance against enemies fighting someone else.'], { common: true }),
  w('throwing_knife', 'Throwing Knives', 'knives', 'one', P, R.low, S.veryFast, { str: 0.1, dex: 0.9 }, 'thrown-daggers', ['fan_of_knives', 'Fan of knives', 'Every 5th throw hits every enemy.'], { thrown: true }),
  w('stiletto', 'Stiletto', 'knives', 'one', P, R.low, S.fast, { str: 0.1, dex: 0.9 }, 'broad-dagger', ['coup_de_grace', 'Coup de grâce', 'Always crits enemies below 25% HP.']),
  w('sword_breaker', 'Sword Breaker', 'knives', 'off', P, R.low, S.normal, { str: 0.3, dex: 0.7 }, 'trench-knife', ['catch_blade', 'Catch blade', '20% chance to catch the enemy’s weapon: it deals 30% less damage for 4s.']),
  w('kris', 'Kris', 'knives', 'one', ['piercing', 'force'], R.low, S.normal, { dex: 0.3, cha: 0.7 }, 'sacrificial-dagger', ['ritual_mark', 'Ritual mark', 'Hits mark the enemy; the wielder’s spells always crit marked enemies.'], { spell: 0.7, heal: 0.5 }),
  w('kukri', 'Kukri', 'knives', 'one', SL, 0.8, S.normal, { str: 0.5, dex: 0.5 }, 'bowie-knife', ['hamstring', 'Hamstring', 'Hits slow the enemy’s attacks by 20% for 3s.']),
  w('karambit', 'Karambit', 'knives', 'one', SL, R.low, S.fast, { str: 0.2, dex: 0.8 }, 'curvy-knife', ['rending_crits', 'Rending crits', 'Crits leave a bleed.']),
  w('darts', 'Darts', 'knives', 'one', P, R.veryLow, S.veryFast, { str: 0.1, dex: 0.9 }, 'dart', ['poisoned_tips', 'Poisoned tips', 'Hits poison the target (stacks up to 5).'], { thrown: true }),
  w('sickle', 'Sickle', 'knives', 'one', ['slashing', 'force'], R.low, S.normal, { dex: 0.3, awa: 0.7 }, 'sickle', ['reaping_arc', 'Reaping arc', 'Hits heal the wielder’s most-hurt ally for 25% of the damage.'], { spell: 0.6, heal: 0.8 }),
  w('ritual_blade', 'Ritual Blade', 'knives', 'one', ['piercing', 'force'], R.low, S.normal, { dex: 0.3, int: 0.7 }, 'diving-dagger', ['unravel', 'Unravel', 'Hits strip 30% of the enemy’s magic resistance for 3s.'], { spell: 0.7, heal: 0.5 }),

  // ---------- Axes ----------
  w('handaxe', 'Handaxe', 'axes', 'one', SL, 0.85, S.normal, { str: 0.6, dex: 0.4 }, 'stone-axe', ['notch', 'Notch', 'Each hit in a row on the same target wears 5% of its armour away (up to 25%).']),
  w('throwing_axe', 'Throwing Axe', 'axes', 'one', SL, R.med, S.slow, { str: 0.7, dex: 0.5 }, 'thrown-spear', ['tomahawk', 'Tomahawk', 'Thrown hits stagger, interrupting casts.'], { thrown: true }),
  w('bearded_axe', 'Bearded Axe', 'axes', 'one', SL, R.med, S.normal, { str: 0.7, dex: 0.3 }, 'war-axe', ['hook', 'Hook', 'Drags a shield aside: every other hit can’t be blocked.']),
  w('battleaxe', 'Battleaxe', 'axes', 'versatile', SL, R.medHigh, S.slow, { str: 0.8, dex: 0.2 }, 'battle-axe', ['cleave_through', 'Cleave-through', 'A kill carries the leftover damage into the next enemy.'], {
    twoHand: { weights: { str: 1.0, dex: 0.2 }, dmg: 1.3, interval: 2.75 },
  }),
  w('greataxe', 'Greataxe', 'axes', 'two', SL, R.veryHigh, S.verySlow, { str: 1.2, dex: 0.2 }, 'sharp-axe', ['rampage', 'Rampage', 'Killing an enemy makes the next swing come at once.']),
  w('double_axe', 'Double Axe', 'axes', 'two', SL, R.med, S.slow, { str: 1.0, dex: 0.3 }, 'crossed-axes', ['twin_blades', 'Twin blades', 'Every swing strikes twice at 65% damage.']),
  w('war_pick', 'War Pick', 'axes', 'one', P, R.med, S.normal, { str: 0.8, dex: 0.2 }, 'war-pick', ['puncture', 'Puncture', 'Hits on armoured enemies leave a bleed that ignores armour.']),
  w('totem_axe', 'Totem Axe', 'axes', 'one', ['slashing', 'force'], 0.85, S.normal, { str: 0.3, awa: 0.7 }, 'magic-axe', ['ancestral_call', 'Ancestral call', 'Every 5th hit gives the party +15% attack speed for 4s.'], { spell: 0.6, heal: 0.6 }),

  // ---------- Bludgeons ----------
  w('club', 'Club', 'bludgeons', 'one', BL, R.low, S.normal, { str: 0.6, dex: 0.4 }, 'wood-club', ['clobber', 'Clobber', 'Double damage against stunned or knocked-down enemies.'], { common: true }),
  w('light_hammer', 'Light Hammer', 'bludgeons', 'one', BL, R.low, S.fast, { str: 0.5, dex: 0.5 }, 'flat-hammer', ['hurl', 'Hurl', 'Thrown when no enemy is in reach: can’t be screened from a ranged target.']),
  w('mace', 'Mace', 'bludgeons', 'one', BL, R.med, S.normal, { str: 0.7, dex: 0.3 }, 'flanged-mace', ['concussive', 'Concussive', 'Crits stun for 1s.']),
  w('ceremonial_mace', 'Ceremonial Mace', 'bludgeons', 'one', ['bludgeoning', 'force'], 0.85, S.normal, { str: 0.3, awa: 0.7 }, 'bone-mace', ['blessing', 'Blessing', 'Hits shield the wielder’s most-hurt ally for 20% of the damage.'], { spell: 0.6, heal: 0.8 }),
  w('sceptre', 'Sceptre', 'bludgeons', 'one', ['bludgeoning', 'force'], 0.85, S.normal, { str: 0.3, cha: 0.7 }, 'winged-scepter', ['edict', 'Edict', 'Every 4th hit silences the enemy for 3s.'], { spell: 0.8, heal: 0.6 }),
  w('nunchaku', 'Nunchaku', 'bludgeons', 'one', BL, R.low, S.veryFast, { str: 0.3, dex: 0.7 }, 'nunchaku', ['momentum', 'Momentum', 'Each hit in a row comes 5% faster (up to 25%); resets when the wielder is hit.']),
  w('flail', 'Flail', 'bludgeons', 'one', BL, R.med, S.normal, { str: 0.7, dex: 0.3 }, 'flail', ['over_the_guard', 'Over the guard', 'Can’t be blocked by shields.']),
  w('morningstar', 'Morningstar', 'bludgeons', 'one', ['bludgeoning', 'piercing'], R.med, S.normal, { str: 0.7, dex: 0.3 }, 'spiked-mace', ['spiked_head', 'Spiked head', 'Each hit uses whichever type the target is weaker to.'], { typeMode: 'best' }),
  w('warhammer', 'Warhammer', 'bludgeons', 'one', BL, R.medHigh, S.slow, { str: 0.9, dex: 0.2 }, 'warhammer', ['ringing_blow', 'Ringing blow', 'Hits daze: −20 accuracy for 3s.']),
  w('bo_staff', 'Bo Staff', 'bludgeons', 'two', BL, R.low, S.fast, { str: 0.4, dex: 0.7 }, 'bo', ['deflect', 'Deflect', 'Knocks aside 20% of ranged attacks.']),
  w('meteor_hammer', 'Meteor Hammer', 'bludgeons', 'two', BL, R.med, S.normal, { str: 0.5, dex: 0.6 }, 'hammer-drop', ['whirling_reach', 'Whirling reach', 'Can strike any enemy: never held or screened.']),
  w('great_club', 'Great Club', 'bludgeons', 'two', BL, R.high, S.slow, { str: 1.1, dex: 0.1 }, 'spiked-bat', ['shove', 'Shove', 'Hits knock the enemy back, breaking its hold on an ally.']),
  w('maul', 'Maul', 'bludgeons', 'two', BL, R.veryHigh, S.verySlow, { str: 1.2, dex: 0.1 }, 'thor-hammer', ['earthshaker', 'Earthshaker', 'Every 4th swing knocks down every enemy engaging the wielder.']),

  // ---------- Polearms ----------
  w('spear', 'Spear', 'polearms', 'versatile', P, R.med, S.normal, { str: 0.5, dex: 0.5 }, 'spear-feather', ['reach', 'Reach', 'Can attack enemies engaging any ally, even while held.'], {
    twoHand: { weights: { str: 0.6, dex: 0.6 }, dmg: 1.1, interval: 2.2 },
  }),
  w('javelin', 'Javelins', 'polearms', 'one', P, R.med, S.slow, { str: 0.6, dex: 0.6 }, 'stone-spear', ['pin', 'Pin', 'Hits pin the enemy: it can’t switch targets for 3s.'], { thrown: true }),
  w('trident', 'Trident', 'polearms', 'one', P, R.med, S.normal, { str: 0.5, dex: 0.5 }, 'trident', ['skewer', 'Skewer', 'Double damage against slowed enemies.']),
  w('glaive', 'Glaive', 'polearms', 'two', SL, R.medHigh, S.normal, { str: 0.7, dex: 0.5 }, 'glaive', ['long_sweep', 'Long sweep', 'Each hit also strikes an enemy engaging an ally for 50%.']),
  w('scythe', 'Scythe', 'polearms', 'two', SL, R.high, S.slow, { str: 0.7, dex: 0.5 }, 'scythe', ['reap', 'Reap', 'Kills restore 10% of the wielder’s HP.']),
  w('pike', 'Pike', 'polearms', 'two', P, R.high, S.slow, { str: 0.8, dex: 0.4 }, 'barbed-spear', ['wall_of_points', 'Wall of points', 'Holds one extra melee attacker.'], { hold: 1 }),
  w('halberd', 'Halberd', 'polearms', 'two', ['slashing', 'piercing'], R.high, S.slow, { str: 1.0, dex: 0.3 }, 'sharp-halberd', ['hook_and_pull', 'Hook and pull', 'Every 4th hit drags a ranged enemy into melee with the wielder.'], { typeMode: 'best' }),
  w('gonfalon', 'Gonfalon', 'polearms', 'two', P, 0.85, S.slow, { str: 0.3, cha: 0.8 }, 'knight-banner', ['rallying_standard', 'Rallying standard (aura)', 'Debuffs on allies wear off 30% faster.'], { style: 'melee' }),

  // ---------- Fist weapons (pairs) ----------
  w('hand_wraps', 'Hand Wraps', 'fist', 'pair', BL, R.veryLow, S.veryFast, { str: 0.4, dex: 0.6 }, 'fist', ['flow', 'Flow', 'Every 4th hit strikes twice.'], { common: true }),
  w('brass_knuckles', 'Brass Knuckles', 'fist', 'pair', BL, R.low, S.fast, { str: 0.7, dex: 0.3 }, 'mailed-fist', ['haymaker', 'Haymaker', 'Crits knock the enemy down.']),
  w('cestus', 'Cestus', 'fist', 'pair', BL, 0.85, S.normal, { str: 0.6, dex: 0.4 }, 'boxing-glove', ['guarded_fists', 'Guarded fists', 'Blocks 15% of melee hits, stopping 40% of the damage.']),
  w('claws', 'Claws', 'fist', 'pair', SL, R.low, S.veryFast, { str: 0.2, dex: 0.8 }, 'claws', ['frenzy', 'Frenzy', 'Attacks come 30% faster while below half HP.']),
  w('katar', 'Katar', 'fist', 'pair', P, 0.85, S.fast, { str: 0.4, dex: 0.6 }, 'steel-claws', ['split_blade', 'Split blade', 'Crits strike twice.']),
  w('spiked_gauntlets', 'Spiked Gauntlets', 'fist', 'pair', ['bludgeoning', 'piercing'], 0.85, S.normal, { str: 0.6, dex: 0.4 }, 'spiked-armor', ['spiked_guard', 'Spiked guard', 'Melee attackers take 15% of their damage back.'], { typeMode: 'best' }),

  // ---------- Shields (off hand, don't attack) ----------
  w('buckler', 'Buckler', 'shields', 'off', BL, 0, 0, { dex: 0.6, end: 0.4 }, 'round-shield', ['counter_guard', 'Counter-guard', 'After a block, the next attack comes at once.'], { noAttack: true, block: { chance: 0.25, strength: 0.35 } }),
  w('round_shield', 'Round Shield', 'shields', 'off', BL, 0, 0, { str: 0.4, end: 0.6 }, 'checked-shield', ['bash_back', 'Bash back', 'Blocks have a 25% chance to stagger the attacker.'], { noAttack: true, block: { chance: 0.25, strength: 0.5 } }),
  w('kite_shield', 'Kite Shield', 'shields', 'off', BL, 0, 0, { str: 0.3, end: 0.7 }, 'bordered-shield', ['spellward', 'Spellward', 'Can also block magical attacks.'], { noAttack: true, block: { chance: 0.3, strength: 0.6, evasion: -4 } }),
  w('tower_shield', 'Tower Shield', 'shields', 'off', BL, 0, 0, { str: 0.4, end: 0.8 }, 'tower-flag', ['bulwark', 'Bulwark', 'Holds one extra melee attacker.'], { noAttack: true, hold: 1, block: { chance: 0.4, strength: 0.7, evasion: -10, slow: 0.08 } }),
  w('spiked_shield', 'Spiked Shield', 'shields', 'off', BL, 0, 0, { str: 0.6, end: 0.4 }, 'spiked-shield', ['barbed_block', 'Barbed block', 'Blocks deal half the blocked damage back as piercing.'], { noAttack: true, block: { chance: 0.25, strength: 0.4 } }),

  // ---------- Bows ----------
  w('shortbow', 'Shortbow', 'bows', 'two', P, R.low, S.fast, { str: 0.2, dex: 0.8 }, 'pocket-bow', ['rapid_shot', 'Rapid shot', 'Every 4th shot fires two arrows.']),
  w('recurve_bow', 'Recurve Bow', 'bows', 'two', P, R.med, S.fast, { str: 0.3, dex: 0.7 }, 'bow-string', ['steady_aim', 'Steady aim', 'Can’t miss enemies that are attacking someone else.']),
  w('composite_bow', 'Composite Bow', 'bows', 'two', P, R.medHigh, S.normal, { str: 0.4, dex: 0.7 }, 'high-shot', ['penetrating', 'Penetrating', 'Shots pass through and hit a second enemy for 50%.']),
  w('longbow', 'Longbow', 'bows', 'two', P, R.high, S.slow, { str: 0.5, dex: 0.7 }, 'bow-arrow', ['opening_volley', 'Opening volley', 'The first shot of each fight always crits.']),
  w('greatbow', 'Greatbow', 'bows', 'two', P, R.veryHigh, S.verySlow, { str: 0.8, dex: 0.5 }, 'arrow-flights', ['knockdown', 'Knockdown', 'Hits knock the enemy down for 0.8s.']),

  // ---------- Crossbows: high base, low scaling ----------
  w('hand_crossbow', 'Hand Crossbow', 'crossbows', 'one', P, 0.85 * 1.3, S.normal, { str: 0.1, dex: 0.6 }, 'crossbow', ['off_hand_shot', 'Off-hand shot', 'Can be held in the off hand beside a melee weapon, firing between swings.']),
  w('light_crossbow', 'Light Crossbow', 'crossbows', 'two', P, R.medHigh * 1.3, S.slow, { str: 0.2, dex: 0.6 }, 'crossbow', ['loaded', 'Loaded', 'The first shot of each fight fires at once.']),
  w('repeating_crossbow', 'Repeating Crossbow', 'crossbows', 'two', P, R.low * 1.3, 1.65, { str: 0.1, dex: 0.6 }, 'crossbow', ['magazine', 'Magazine', 'Fires a burst of three, then reloads.']),
  w('heavy_crossbow', 'Heavy Crossbow', 'crossbows', 'two', P, R.veryHigh * 1.3, S.verySlow, { str: 0.4, dex: 0.5 }, 'crossbow', ['impact', 'Impact', 'Hits stagger, interrupting casts.']),

  // ---------- Launchers ----------
  w('sling', 'Sling', 'launchers', 'one', BL, 0.85, S.normal, { str: 0.4, dex: 0.6 }, 'sling', ['cracking_shot', 'Cracking shot', 'Crits interrupt casts.'], { common: true }),
  w('staff_sling', 'Staff Sling', 'launchers', 'two', BL, R.medHigh, S.slow, { str: 0.7, dex: 0.5 }, 'slingshot', ['splash', 'Splash', 'Each hit also strikes a second enemy for half damage.']),
  w('blowgun', 'Blowgun', 'launchers', 'two', P, R.veryLow, S.fast, { dex: 1.0 }, 'straight-pipe', ['sleep_dart', 'Sleep dart', 'Every 5th shot puts the enemy to sleep for 4s (until hit).']),

  // ---------- Staffs (force, two hands) ----------
  w('scholars_staff', 'Scholar’s Staff', 'staffs', 'two', F, 0.9, S.normal, { int: 1.0 }, 'wizard-staff', ['arcane_surge', 'Arcane surge', 'Every 4th bolt makes the next spell cast instantly.'], { spell: 1.0, heal: 0.7 }),
  w('pilgrims_staff', 'Pilgrim’s Staff', 'staffs', 'two', F, 0.9, S.normal, { awa: 1.0 }, 'crescent-staff', ['benediction', 'Benediction', 'Heals cast with it also remove a debuff.'], { spell: 0.85, heal: 1.15 }),
  w('orators_staff', 'Orator’s Staff', 'staffs', 'two', F, 0.9, S.normal, { cha: 1.0 }, 'skull-staff', ['zeal', 'Zeal', 'After each spell, the next bolt hits twice.'], { spell: 1.0, heal: 1.0 }),
  w('sages_staff', 'Sage’s Staff', 'staffs', 'two', F, 0.9, S.normal, { int: 0.5, awa: 0.5 }, 'wizard-staff', ['clarity', 'Clarity', 'Every 4th bolt shortens the wielder’s spell cooldowns by 1s.'], { spell: 1.0, heal: 1.0 }),
  w('mystics_staff', 'Mystic’s Staff', 'staffs', 'two', F, 0.9, S.normal, { awa: 0.5, cha: 0.5 }, 'crescent-staff', ['wild_call', 'Wild call', 'Every 5th bolt, a spirit beast appears and attacks once.'], { spell: 1.0, heal: 1.0 }),
  w('sorcerers_staff', 'Sorcerer’s Staff', 'staffs', 'two', F, 0.9, S.normal, { int: 0.5, cha: 0.5 }, 'skull-staff', ['overflow', 'Overflow', 'Crits splash half their damage to a second enemy.'], { spell: 1.15, heal: 0.7 }),
  w('elder_staff', 'Elder Staff', 'staffs', 'two', F, 1.2, S.slow, { int: 0.6, awa: 0.4, cha: 0.3 }, 'wizard-staff', ['gathering_power', 'Gathering power', 'Every 3rd bolt is a big blast (×2.5).'], { spell: 1.3, heal: 1.0 }),

  // ---------- Implements ----------
  w('apprentice_wand', 'Apprentice Wand', 'implements', 'one', F, R.low, S.fast, { int: 1.0 }, 'crystal-wand', ['twin_missile', 'Twin missile', 'Every 4th bolt fires two.'], { spell: 0.7, heal: 0.7 }),
  w('willow_wand', 'Willow Wand', 'implements', 'one', F, R.low, S.fast, { awa: 1.0 }, 'fairy-wand', ['growth', 'Growth', 'Heals cast with it leave regeneration worth 30% more over 5s.'], { spell: 0.7, heal: 1.0 }),
  w('charmed_wand', 'Charmed Wand', 'implements', 'one', F, R.low, S.fast, { cha: 1.0 }, 'lunar-wand', ['beguile', 'Beguile', 'Every 5th bolt charms the target for 3s: it attacks another enemy.'], { spell: 0.85, heal: 0.7 }),
  w('crystal_orb', 'Crystal Orb', 'implements', 'off', F, 0, 0, { int: 0.7, awa: 0.3 }, 'crystal-ball', ['focus', 'Focus', 'Spells cast with it can’t be interrupted.'], { noAttack: true, spell: 1.0, heal: 0.7 }),
  w('seers_orb', 'Seer’s Orb', 'implements', 'off', F, 0, 0, { awa: 1.0 }, 'orb-direction', ['foresight', 'Foresight', 'The first enemy attack on the wielder each fight misses.'], { noAttack: true, spell: 0.7, heal: 1.0 }),
  w('tome_of_study', 'Tome of Study', 'implements', 'off', F, 0, 0, { int: 1.0 }, 'spell-book', ['studied', 'Studied', 'Casting a different spell than the last one cuts its cast time by 30%.'], { noAttack: true, spell: 1.15, heal: 0.7 }),
  w('prayer_book', 'Prayer Book', 'implements', 'off', F, 0, 0, { awa: 0.5, cha: 0.5 }, 'book-cover', ['psalm', 'Psalm', 'Every 3rd heal also heals the whole party at half strength.'], { noAttack: true, spell: 0.7, heal: 1.15 }),
  w('holy_symbol', 'Holy Symbol', 'implements', 'off', F, 0, 0, { cha: 0.7, awa: 0.3 }, 'holy-symbol', ['sanctify', 'Sanctify', 'Shields cast with it also block one debuff.'], { noAttack: true, spell: 0.7, heal: 1.0 }),
  w('lute', 'Lute', 'implements', 'two', F, 0.9, S.normal, { cha: 1.0 }, 'guitar', ['encore', 'Encore', 'Every 4th spell repeats at half strength.'], { spell: 1.0, heal: 1.0 }),
  w('war_drum', 'War Drum', 'implements', 'two', F, 0.8, S.slow, { cha: 0.6, end: 0.4 }, 'drum', ['battle_rhythm', 'Battle rhythm (aura)', 'Allies’ basic attacks come 8% faster.'], { spell: 0.85, heal: 0.7 }),
  w('flute', 'Flute', 'implements', 'one', F, 0.8, S.fast, { cha: 0.6, dex: 0.4 }, 'flute', ['lull', 'Lull', 'Every 4th bolt makes the target skip its next attack.'], { spell: 0.85, heal: 0.7 }),
  w('horn', 'Horn', 'implements', 'one', F, R.low, S.normal, { cha: 0.7, str: 0.3 }, 'hunting-horn', ['rallying_call', 'Rallying call', 'Once per fight, when an ally drops below 25% HP, the party gets +20% haste for 6s.'], { spell: 0.7, heal: 0.7 }),

  // ---------- Natural weapons (enemies only) ----------
  w('bite', 'Bite', 'natural', 'one', P, R.med, S.normal, { str: 0.6, dex: 0.4 }, 'wolf-head', ['none', '', ''], { natural: true }),
  w('gore', 'Gore', 'natural', 'two', P, R.high, S.slow, { str: 1.0, dex: 0.2 }, 'boar-tusks', ['none', '', ''], { natural: true }),
  w('talons', 'Talons', 'natural', 'one', SL, R.low, S.fast, { str: 0.3, dex: 0.7 }, 'claws', ['none', '', ''], { natural: true }),
  w('pincers', 'Pincers', 'natural', 'one', SL, R.med, S.slow, { str: 0.8, dex: 0.2 }, 'crab-claw', ['none', '', ''], { natural: true }),
  w('claws_n', 'Claws', 'natural', 'one', SL, R.med, S.normal, { str: 0.6, dex: 0.4 }, 'claws', ['none', '', ''], { natural: true }),
  w('slam', 'Slam', 'natural', 'two', BL, R.high, S.slow, { str: 1.1, end: 0.2 }, 'fist', ['none', '', ''], { natural: true }),
  w('thorn_spit', 'Thorn Spit', 'natural', 'one', ['earth'], R.low, S.normal, { awa: 1.0 }, 'fairy', ['none', '', ''], { natural: true, family: 'natural', reach: 'ranged', style: 'magic' }),
  w('wisp_flame', 'Wisp Flame', 'natural', 'one', ['fire'], R.low, S.normal, { int: 1.0 }, 'lantern-flame', ['none', '', ''], { natural: true, reach: 'ranged', style: 'magic' }),
  w('grave_touch', 'Grave Touch', 'natural', 'one', ['dark'], R.med, S.normal, { int: 0.6, awa: 0.4 }, 'floating-ghost', ['none', '', ''], { natural: true, reach: 'melee', style: 'magic' }),
  w('hex', 'Hex', 'natural', 'two', ['dark'], R.med, S.normal, { int: 1.0 }, 'witch-face', ['none', '', ''], { natural: true, reach: 'ranged', style: 'magic' }),
  w('drowned_grasp', 'Drowned Grasp', 'natural', 'one', ['bludgeoning', 'water'], R.med, S.normal, { str: 0.7, dex: 0.3 }, 'shambling-zombie', ['none', '', ''], { natural: true, style: 'melee' }),
];

export const WEAPON_BASES: Record<string, WeaponBase> = Object.fromEntries(list.map((b) => [b.id, b]));
export const WEAPON_BASE_LIST = list.filter((b) => !b.natural);

export const FAMILY_NAMES: Record<Family, string> = {
  swords: 'Swords',
  knives: 'Knives',
  axes: 'Axes',
  bludgeons: 'Bludgeons',
  polearms: 'Polearms',
  fist: 'Fist weapons',
  shields: 'Shields',
  bows: 'Bows',
  crossbows: 'Crossbows',
  launchers: 'Launchers',
  staffs: 'Staffs',
  implements: 'Implements',
  natural: 'Natural',
};

/** The attribute(s) a weapon's tier threshold checks: its highest weight. */
export function mainAttrs(weights: Weights): AttributeId[] {
  const entries = Object.entries(weights) as [AttributeId, number][];
  const top = Math.max(...entries.map(([, v]) => v));
  return entries.filter(([, v]) => v === top).map(([k]) => k);
}

/** Weights in effect for the grip. */
export function gripOf(base: WeaponBase, twoHand: boolean) {
  if (base.hands === 'versatile' && twoHand && base.twoHand) return { weights: base.twoHand.weights, dmg: base.twoHand.dmg, interval: base.twoHand.interval };
  return { weights: base.weights, dmg: base.dmg, interval: base.interval };
}
