import type { AbilityDef } from '../engine/types';

// v: the numbers the engine reads. pct = % of weapon damage (martial). base + coef × power = spells, heals, shields
// (bases grow 5% per class level). dur = seconds.
const list: AbilityDef[] = [
  // ---------------- Squire ----------------
  {
    id: 'power_strike', name: 'Power Strike', classId: 'squire', icon: 'hammer-drop', kind: 'martial', target: 'enemy', cast: 0.8, cooldown: 8,
    desc: 'A heavy blow for 150% weapon damage.', v: { pct: 1.5 },
    upgrades: [
      { id: 'crushing', name: 'Crushing', desc: 'Also breaks 30% of the target’s armour for 8s.' },
      { id: 'swift', name: 'Swift', desc: 'Wind-up 0.3s, cooldown 5.5s.' },
    ],
  },
  {
    id: 'cleave', name: 'Cleave', classId: 'squire', icon: 'axe-swing', kind: 'martial', target: 'enemy', cast: 0.8, cooldown: 10,
    desc: 'Hits the target and every enemy fighting the Squire up close for 80% weapon damage.', v: { pct: 0.8 },
    upgrades: [
      { id: 'wide_arc', name: 'Wide Arc', desc: 'Hits every enemy.' },
      { id: 'rending', name: 'Rending', desc: 'Leaves a bleed worth 30% of each hit over 6s.' },
    ],
  },
  {
    id: 'second_wind', name: 'Second Wind', classId: 'squire', icon: 'heart-plus', kind: 'utility', target: 'self', cast: 0, cooldown: 45, big: true,
    desc: 'Recovers 30% of max HP.', v: { heal: 0.3 },
    upgrades: [
      { id: 'rally', name: 'Rally', desc: 'Also heals the rest of the party for 10% of their max HP.' },
      { id: 'fury', name: 'Fury', desc: 'The next three attacks come twice as fast.' },
    ],
  },
  {
    id: 'arsenal_strike', name: 'Arsenal Strike', classId: 'squire', icon: 'crossed-swords', kind: 'martial', target: 'enemy', cast: 1.0, cooldown: 14,
    desc: 'Strikes once with each weapon set (100% each), each with its own damage type.', v: { pct: 1 },
    upgrades: [
      { id: 'toppling', name: 'Toppling', desc: 'Ends with a 1.5s knockdown.' },
      { id: 'spread', name: 'Spread', desc: 'Each strike hits a different enemy.' },
    ],
  },
  // ---------------- Scout ----------------
  {
    id: 'aimed_strike', name: 'Aimed Strike', classId: 'scout', icon: 'on-target', kind: 'martial', target: 'enemy', cast: 0.6, cooldown: 9,
    desc: 'A precise attack for 140% weapon damage that can’t miss and always crits the quarry.', v: { pct: 1.4 },
    upgrades: [
      { id: 'hamstring_shot', name: 'Hamstring', desc: 'Also slows the target by 30% for 5s.' },
      { id: 'double_tap', name: 'Double Tap', desc: 'Hits a second time for half damage.' },
    ],
  },
  {
    id: 'flurry', name: 'Flurry', classId: 'scout', icon: 'striking-arrows', kind: 'martial', target: 'enemy', cast: 0.4, cooldown: 12,
    desc: 'Three quick hits at 60% weapon damage, each on a different enemy if possible.', v: { pct: 0.6, hits: 3 },
    upgrades: [
      { id: 'envenomed', name: 'Envenomed', desc: 'Each hit poisons for 20% of its damage over 6s.' },
      { id: 'focused', name: 'Focused', desc: 'All three hits land on the quarry.' },
    ],
  },
  {
    id: 'vanish', name: 'Vanish', classId: 'scout', icon: 'invisible', kind: 'utility', target: 'self', cast: 0, cooldown: 30, big: true,
    desc: 'Drops all threat and can’t be targeted for 3s.', v: { dur: 3 },
    upgrades: [
      { id: 'blinding_smoke', name: 'Blinding Smoke', desc: 'Enemies’ accuracy drops by 25 for 6s.' },
      { id: 'reposition', name: 'Reposition', desc: 'The next attack after Vanish crits.' },
    ],
  },
  {
    id: 'deadeye', name: 'Deadeye', classId: 'scout', icon: 'arrow-scope', kind: 'martial', target: 'enemy', cast: 1.0, cooldown: 20, big: true,
    desc: 'A single strike on the quarry for 200% weapon damage, up to 400% as its HP drops.', v: { pct: 2, bonus: 2 },
    upgrades: [
      { id: 'mark_spreads', name: 'Mark Spreads', desc: 'If Deadeye kills, the next quarry is picked at once and takes the next hit as a crit.' },
      { id: 'pinning', name: 'Pinning', desc: 'Deadeye stuns for 2s.' },
    ],
  },
  // ---------------- Guard ----------------
  {
    id: 'challenge', name: 'Challenge', classId: 'guard', icon: 'shouting', kind: 'utility', target: 'enemy', cast: 0, cooldown: 12,
    desc: 'Forces one enemy to attack the Guard for 4s.', v: { dur: 4 },
    upgrades: [
      { id: 'bellow', name: 'Bellow', desc: 'Challenges every enemy.' },
      { id: 'hook_challenge', name: 'Hook', desc: 'Picks a ranged enemy first and drags it into melee for 6s.' },
    ],
  },
  {
    id: 'shield_bash', name: 'Shield Bash', classId: 'guard', icon: 'shield-bash', kind: 'martial', target: 'enemy', cast: 0.5, cooldown: 14,
    desc: '80% weapon damage, stuns 1.5s and interrupts. Without a shield: a shoulder charge for 60%.', v: { pct: 0.8, stun: 1.5 },
    upgrades: [
      { id: 'concussion', name: 'Concussion', desc: 'Stun lasts 3s.' },
      { id: 'resolve_bash', name: 'Resolve Bash', desc: 'Spends all Resolve: +2% damage per point.' },
    ],
  },
  {
    id: 'fortify', name: 'Fortify', classId: 'guard', icon: 'shield-reflect', kind: 'utility', target: 'self', cast: 0, cooldown: 40, big: true,
    desc: 'Takes 50% less damage for 6s, plus 0.1s per point of Resolve spent (up to 50).', v: { dur: 6, reduce: 0.5 },
    upgrades: [
      { id: 'share_the_load', name: 'Share the Load', desc: 'The party takes 20% less damage during Fortify.' },
      { id: 'unbreakable', name: 'Unbreakable', desc: 'Can’t drop below 1 HP during Fortify.' },
    ],
  },
  {
    id: 'guardians_oath', name: 'Guardian’s Oath', classId: 'guard', icon: 'templar-shield', kind: 'utility', target: 'hurt_ally', cast: 0, cooldown: 45, big: true,
    desc: 'For 8s the Guard takes every hit aimed at the most-hurt ally.', v: { dur: 8 },
    upgrades: [
      { id: 'retaliate', name: 'Retaliate', desc: 'Hits taken for the ally strike back for 30% of the damage.' },
      { id: 'oath_of_all', name: 'Oath of All', desc: 'Covers the whole party, taking 30% of each hit.' },
    ],
  },
  // ---------------- Initiate ----------------
  {
    id: 'force_lance', name: 'Force Lance', classId: 'initiate', icon: 'laser-blast', kind: 'spell', target: 'enemy', cast: 1.2, cooldown: 6,
    desc: 'A strong single-target force spell: 12 + 160% spell power.', v: { base: 12, coef: 1.6 },
    upgrades: [
      { id: 'piercing_lance', name: 'Piercing', desc: 'Passes through to a second enemy for 60%.' },
      { id: 'quickened', name: 'Quickened', desc: 'Cast time 0.5s.' },
    ],
  },
  {
    id: 'force_wave', name: 'Force Wave', classId: 'initiate', icon: 'wave-strike', kind: 'spell', target: 'all_enemies', cast: 1.0, cooldown: 14,
    desc: 'Hits every enemy for 6 + 80% spell power and interrupts casts.', v: { base: 6, coef: 0.8 },
    upgrades: [
      { id: 'shockwave', name: 'Shockwave', desc: 'Also knocks enemies down for 1.5s.' },
      { id: 'lingering_field', name: 'Lingering Field', desc: 'Leaves a field that slows enemies by 25% for 6s.' },
    ],
  },
  {
    id: 'barrier', name: 'Barrier', classId: 'initiate', icon: 'magic-shield', kind: 'heal', target: 'threatened_ally', cast: 0.8, cooldown: 18,
    desc: 'Shields the ally under the most threat for 20 + 150% healing power, for 10s.', v: { base: 20, coef: 1.5, dur: 10 },
    upgrades: [
      { id: 'reflective', name: 'Reflective', desc: 'The barrier sends 30% of the magic damage it absorbs back.' },
      { id: 'widened', name: 'Widened', desc: 'A barrier at half strength on every ally.' },
    ],
  },
  {
    id: 'disintegrate', name: 'Disintegrate', classId: 'initiate', icon: 'beam-wake', kind: 'spell', target: 'enemy', cast: 2.5, cooldown: 30, big: true,
    desc: 'A slow, huge force beam: 40 + 400% spell power.', v: { base: 40, coef: 4 },
    upgrades: [
      { id: 'chain', name: 'Chain', desc: 'The beam jumps to two more enemies for 60%.' },
      { id: 'annihilate', name: 'Annihilate', desc: 'Ignores resistances, tags and shields.' },
    ],
  },
  // ---------------- Acolyte ----------------
  {
    id: 'mend', name: 'Mend', classId: 'acolyte', icon: 'healing', kind: 'heal', target: 'hurt_ally', cast: 1.0, cooldown: 4,
    desc: 'Heals the most-hurt ally for 15 + 150% healing power.', v: { base: 15, coef: 1.5 },
    upgrades: [
      { id: 'renew', name: 'Renew', desc: 'Also leaves regeneration worth 40% of the heal over 6s.' },
      { id: 'swift_mend', name: 'Swift Mend', desc: 'Cast time 0.3s.' },
    ],
  },
  {
    id: 'ward', name: 'Ward', classId: 'acolyte', icon: 'shield-echoes', kind: 'heal', target: 'threatened_ally', cast: 0.6, cooldown: 10,
    desc: 'Shields the ally under the most threat for 12 + 140% healing power, for 8s.', v: { base: 12, coef: 1.4, dur: 8 },
    upgrades: [
      { id: 'lasting_ward', name: 'Lasting Ward', desc: 'Lasts 16s.' },
      { id: 'cleansing_ward', name: 'Cleansing Ward', desc: 'Also removes a debuff.' },
    ],
  },
  {
    id: 'smite', name: 'Smite', classId: 'acolyte', icon: 'sun-priest', kind: 'spell', target: 'enemy', cast: 1.2, cooldown: 8,
    desc: 'Force damage of 10 + 120% spell power; heals the most-hurt ally for half the damage.', v: { base: 10, coef: 1.2, heal: 0.5 },
    upgrades: [
      { id: 'judgement', name: 'Judgement', desc: 'Also stuns for 1.5s.' },
      { id: 'absolution', name: 'Absolution', desc: 'Heals for all of the damage dealt.' },
    ],
  },
  {
    id: 'prayer_of_healing', name: 'Prayer of Healing', classId: 'acolyte', icon: 'prayer', kind: 'heal', target: 'party', cast: 2.0, cooldown: 25, big: true,
    desc: 'Heals the whole party for 12 + 100% healing power.', v: { base: 12, coef: 1 },
    upgrades: [
      { id: 'sheltering', name: 'Sheltering Prayer', desc: 'Also shields each ally for half the heal.' },
      { id: 'resurgence', name: 'Resurgence', desc: 'Also revives one downed ally at 30% HP.' },
    ],
  },
  // ---------------- Songweaver ----------------
  {
    id: 'discord', name: 'Discord', classId: 'songweaver', icon: 'sound-waves', kind: 'spell', target: 'enemy', cast: 0.6, cooldown: 7,
    desc: 'A blast of sound: force damage of 10 + 120% spell power that interrupts.', v: { base: 10, coef: 1.2 },
    upgrades: [
      { id: 'resonance', name: 'Resonance', desc: 'Hits every enemy for 70%.' },
      { id: 'dissonance', name: 'Dissonance', desc: 'Also silences for 3s.' },
    ],
  },
  {
    id: 'rousing_chorus', name: 'Rousing Chorus', classId: 'songweaver', icon: 'music-spell', kind: 'utility', target: 'party', cast: 0.8, cooldown: 25,
    desc: 'The party attacks 30% faster for 6s.', v: { haste: 0.3, dur: 6 },
    upgrades: [
      { id: 'heroic', name: 'Heroic', desc: 'Also heals the party for 8 + 60% healing power.' },
      { id: 'rallying', name: 'Rallying', desc: 'Also removes a debuff from each ally.' },
    ],
  },
  {
    id: 'lullaby', name: 'Lullaby', classId: 'songweaver', icon: 'night-sleep', kind: 'utility', target: 'enemy', cast: 1.2, cooldown: 20,
    desc: 'Puts an enemy to sleep for 8s, until something hits it.', v: { dur: 8 },
    upgrades: [
      { id: 'mass_lullaby', name: 'Mass Lullaby', desc: 'Up to three enemies.' },
      { id: 'nightmare', name: 'Nightmare', desc: 'Enemies wake up afraid for 3s.' },
    ],
  },
  {
    id: 'grand_finale', name: 'Grand Finale', classId: 'songweaver', icon: 'musical-notes', kind: 'utility', target: 'party', cast: 1.0, cooldown: 40, big: true,
    desc: 'Ends the song with a burst: Valour +40% party damage for 5s; Rest heals 20% max HP; Dread weakens enemies by 25% for 6s.', v: { valour: 0.4, rest: 0.2, dread: 0.25 },
    upgrades: [
      { id: 'encore', name: 'Encore', desc: 'The song restarts at full Crescendo.' },
      { id: 'standing_ovation', name: 'Standing Ovation', desc: 'Every ally’s cooldowns drop by 30%.' },
    ],
  },
];

export const ABILITIES: Record<string, AbilityDef> = Object.fromEntries(list.map((a) => [a.id, a]));
export const ABILITY_LIST = list;

/** Songweaver songs: party auras. Strength grows with Charisma and Crescendo. */
export const SONGS: Record<string, { id: string; name: string; desc: string; icon: string; unlock: number }> = {
  valour: { id: 'valour', name: 'Song of Valour', desc: 'The party deals 8% more damage.', icon: 'sword-brandish', unlock: 1 },
  rest: { id: 'rest', name: 'Song of Rest', desc: 'The party regains 0.6% of max HP per second.', icon: 'night-sleep', unlock: 1 },
  dread: { id: 'dread', name: 'Song of Dread', desc: 'Enemies deal 10% less damage.', icon: 'dread-skull', unlock: 35 },
};
