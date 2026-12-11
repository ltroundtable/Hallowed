import type { ClassDef, ClassId } from '../engine/types';

export const CLASSES: Record<ClassId, ClassDef> = {
  squire: {
    id: 'squire', name: 'Squire', icon: 'visored-helm', color: '#e0a24a',
    desc: 'The weapon master. Fights with more weapon families than anyone and swaps weapon sets mid-fight to hit what the enemy is weak to.',
    main: 'str', weights: { str: 1 }, bonusXp: { str: 0.25, end: 0.1 },
    weapons: ['swords', 'axes', 'bludgeons', 'polearms', 'knives', 'shields', 'bows'], armour: ['medium', 'heavy'],
    threat: 1, chaThreat: 1, hold: 1,
    signature: { name: 'Arsenal', desc: 'Carries a second weapon set and swaps mid-fight through tactics (a swap takes 1s).' },
    actives: ['power_strike', 'cleave', 'second_wind', 'arsenal_strike'],
    passives: [
      { id: 'shoulder_to_shoulder', name: 'Shoulder to Shoulder (aura)', desc: 'Allies attacking the Squire’s target deal 10% more damage to it.',
        upgrade: { id: 'shoulder_up', name: 'Shoulder to Shoulder', desc: 'Allies also take 10% less damage from that enemy.' } },
      { id: 'battle_hardened', name: 'Battle-hardened', desc: 'The first hit each fight that would drop the Squire below half HP is halved.',
        upgrade: { id: 'hardened_up', name: 'Battle-hardened', desc: 'Triggers twice per fight.' } },
      { id: 'weapon_master', name: 'Weapon Master', desc: 'The first hit after swapping weapon sets always crits.',
        upgrade: { id: 'master_up', name: 'Weapon Master', desc: 'The swap crit also staggers for 1s.' } },
    ],
    skillPassives: [
      { id: 'strong_back', name: 'Strong Back', desc: 'Woodcutting and mining speed', base: 0.1, perLevel: 0.005, live: true },
      { id: 'weapon_care', name: 'Weapon Care', desc: 'Smithing speed (metal weapons and armour)', base: 0.1, perLevel: 0.005, live: true },
      { id: 'trailbreaker', name: 'Trailbreaker', desc: 'Exploring speed while in the expedition', base: 0.05, perLevel: 0.0025, live: true },
    ],
    capstone: { name: 'Master-at-Arms', desc: 'Swaps are instant, and every swap unleashes a free Power Strike.', upgradeName: 'Third Set', upgradeDesc: 'Carries a third weapon set.' },
    specs: ['heavy_weapons', 'duelist', 'dual_wielder', 'lancer', 'sharpshooter', 'thrower', 'warleader', 'shielded', 'defensive', 'protection'],
    starter: { main: 'worn_longsword', armor: 'worn_leather_armour' },
    tactics: [
      { cond: 'target_weak_other', action: 'swap:next' },
      { cond: 'target_resists_mine', action: 'swap:next' },
      { cond: 'self_hurt', action: 'second_wind' },
      { cond: 'always', action: 'arsenal_strike' },
      { cond: 'enemies_2', action: 'cleave' },
      { cond: 'always', action: 'power_strike' },
    ],
  },
  scout: {
    id: 'scout', name: 'Scout', icon: 'hood', color: '#7cc47f',
    desc: 'The hunter. Elusive and precise, up close or from the back. Picks out one enemy and takes it apart.',
    main: 'dex', weights: { dex: 1 }, bonusXp: { dex: 0.25, awa: 0.1 },
    weapons: ['knives', 'swords', 'bows', 'crossbows', 'launchers'], armour: ['light', 'medium'],
    threat: 0.7, chaThreat: -1, hold: 1,
    signature: { name: 'Quarry', desc: 'Picks a quarry each fight (by its quarry rule): +15% crit chance on it, and reveals its weaknesses. When it dies a new one is picked and the next attack comes at once.' },
    actives: ['aimed_strike', 'flurry', 'vanish', 'deadeye'],
    passives: [
      { id: 'slippery', name: 'Slippery', desc: 'The first attack from each enemy that reaches the Scout misses.',
        upgrade: { id: 'slippery_up', name: 'Slippery', desc: 'Works twice per enemy.' } },
      { id: 'quick_recovery', name: 'Quick Recovery', desc: 'After dodging, the next attack comes at once.',
        upgrade: { id: 'recovery_up', name: 'Quick Recovery', desc: 'The dodge also restores 3% of max HP.' } },
      { id: 'hunters_focus', name: 'Hunter’s Focus', desc: 'The first hit on each new quarry always crits.',
        upgrade: { id: 'focus_up', name: 'Hunter’s Focus', desc: 'That crit also leaves a bleed.' } },
    ],
    skillPassives: [
      { id: 'tracker', name: 'Tracker', desc: 'Hunting yields (hunting isn’t in the game yet)', base: 0.1, perLevel: 0.005, live: false },
      { id: 'light_fingers', name: 'Light Fingers', desc: 'Thieving (not in the game yet)', base: 0.1, perLevel: 0.005, live: false },
      { id: 'keen_eye', name: 'Keen Eye', desc: 'More gold and items from caches', base: 0.2, perLevel: 0.01, live: true },
    ],
    capstone: { name: 'Apex Predator', desc: 'Keeps two quarries at once.', upgradeName: 'Kill Chain', upgradeDesc: 'Killing a quarry refreshes all of the Scout’s cooldowns.' },
    specs: ['duelist', 'dual_wielder', 'sharpshooter', 'thrower', 'ambusher', 'unarmed', 'evasive'],
    starter: { main: 'worn_shortbow', armor: 'worn_leather_armour' },
    tactics: [
      { cond: 'target_low', action: 'deadeye' },
      { cond: 'being_attacked', action: 'vanish' },
      { cond: 'enemies_2', action: 'flurry' },
      { cond: 'always', action: 'aimed_strike' },
      { cond: 'always', action: 'flurry' },
    ],
  },
  guard: {
    id: 'guard', name: 'Guard', icon: 'closed-barbute', color: '#9fb8ef',
    desc: 'The wall. Heavy armour and shields, soaking up threat and damage so nobody else has to. Gets stronger the more it is hit.',
    main: 'end', weights: { end: 0.6, str: 0.4 }, bonusXp: { end: 0.25, str: 0.1 },
    weapons: ['swords', 'axes', 'bludgeons', 'polearms', 'shields'], armour: ['medium', 'heavy'],
    threat: 1.6, chaThreat: 1, hold: 2,
    signature: { name: 'Resolve', desc: 'Hits taken (+4, more for big hits) and blocks (+6) build Resolve (max 100). It drains 2 per second into a shield worth 0.4% of max HP per point; abilities can spend it.' },
    actives: ['challenge', 'shield_bash', 'fortify', 'guardians_oath'],
    passives: [
      { id: 'heavy_footing', name: 'Heavy Footing', desc: 'Can’t be knocked down or knocked back.',
        upgrade: { id: 'footing_up', name: 'Heavy Footing', desc: 'Also immune to stuns.' } },
      { id: 'shield_wall', name: 'Shield Wall (aura)', desc: 'Allies take 10% less physical damage while the Guard holds at least one enemy.',
        upgrade: { id: 'wall_up', name: 'Shield Wall', desc: 'Also cuts magic damage.' } },
      { id: 'vengeful', name: 'Vengeful', desc: 'When an ally drops, the Guard gains full Resolve and challenges every enemy for 3s.',
        upgrade: { id: 'vengeful_up', name: 'Vengeful', desc: 'Also restores 20% of the Guard’s HP.' } },
    ],
    skillPassives: [
      { id: 'builder', name: 'Builder', desc: 'Construction (not in the game yet)', base: 0.1, perLevel: 0.005, live: false },
      { id: 'homestead', name: 'Homestead', desc: 'Farming (not in the game yet)', base: 0.1, perLevel: 0.005, live: false },
      { id: 'night_watch', name: 'Night Watch', desc: 'Fewer ambushes while exploring (max 40%)', base: 0.1, perLevel: 0.003, live: true },
    ],
    capstone: { name: 'Unbroken Line', desc: 'While the Guard stands, no melee enemy slips past to the back line.', upgradeName: 'Aegis', upgradeDesc: 'The Resolve shield also covers the whole party at half strength.' },
    specs: ['shielded', 'taunting', 'protection', 'defensive', 'heavy_weapons', 'lancer', 'warleader'],
    starter: { main: 'worn_longsword', off: 'worn_round_shield', armor: 'worn_chain_mail' },
    tactics: [
      { cond: 'ally_attacked', action: 'challenge' },
      { cond: 'enemy_casting', action: 'shield_bash' },
      { cond: 'ally_critical', action: 'guardians_oath' },
      { cond: 'self_hurt', action: 'fortify' },
      { cond: 'always', action: 'shield_bash' },
    ],
  },
  initiate: {
    id: 'initiate', name: 'Initiate', icon: 'wizard-face', color: '#a98be0',
    desc: 'The student of magic. Learns how enemies work and turns force into whatever an enemy is weakest to.',
    main: 'int', weights: { int: 1 }, bonusXp: { int: 0.25, awa: 0.1 },
    weapons: ['staffs', 'implements', 'knives'], armour: ['light'],
    threat: 0.7, chaThreat: 1, hold: 1,
    signature: { name: 'Analysis', desc: 'Analyses one enemy every 4s, starting with its target. Force spells against analysed enemies count as the element they’re weakest to, and their weaknesses become known.' },
    actives: ['force_lance', 'force_wave', 'barrier', 'disintegrate'],
    passives: [
      { id: 'composure', name: 'Composure', desc: 'Spells can’t be interrupted while no enemy is attacking the Initiate.',
        upgrade: { id: 'composure_up', name: 'Composure', desc: 'Spells can never be interrupted.' } },
      { id: 'shared_insight', name: 'Shared Insight (aura)', desc: 'The party’s magic against analysed enemies also uses their weakness.',
        upgrade: { id: 'insight_up', name: 'Shared Insight', desc: 'Also applies to the party’s physical hits.' } },
      { id: 'counterspell', name: 'Counterspell', desc: 'The first enemy spell each fight is cancelled.',
        upgrade: { id: 'counter_up', name: 'Counterspell', desc: 'Cancels an enemy spell every 15s.' } },
    ],
    skillPassives: [
      { id: 'ley_lines', name: 'Ley Lines', desc: 'Siphoning (not in the game yet)', base: 0.1, perLevel: 0.005, live: false },
      { id: 'enchanter', name: 'Enchanter', desc: 'Infusion speed', base: 0.1, perLevel: 0.005, live: true },
      { id: 'antiquarian', name: 'Antiquarian', desc: 'Archeology (not in the game yet)', base: 0.1, perLevel: 0.005, live: false },
    ],
    capstone: { name: 'Grand Analysis', desc: 'Every enemy is analysed the moment a fight starts.', upgradeName: 'Perfect Understanding', upgradeDesc: 'Weaknesses the Initiate exploits take triple damage instead of double.' },
    specs: ['fiery', 'torrent', 'grounded', 'galed', 'shadowed', 'arcanist', 'telekinesis', 'spellblade'],
    starter: { main: 'worn_scholars_staff', armor: 'worn_robes' },
    tactics: [
      { cond: 'enemy_casting', action: 'force_wave' },
      { cond: 'ally_attacked', action: 'barrier' },
      { cond: 'always', action: 'disintegrate' },
      { cond: 'enemies_3', action: 'force_wave' },
      { cond: 'always', action: 'force_lance' },
    ],
  },
  acolyte: {
    id: 'acolyte', name: 'Acolyte', icon: 'holy-symbol', color: '#f2d479',
    desc: 'The reader of signs. A healer who keeps the party alive by seeing harm coming before it lands.',
    main: 'awa', weights: { awa: 1 }, bonusXp: { awa: 0.25, cha: 0.1 },
    weapons: ['staffs', 'implements', 'bludgeons'], armour: ['light', 'medium'],
    threat: 0.7, chaThreat: -1, hold: 1,
    signature: { name: 'Omens', desc: 'When an enemy winds up a big attack, the Acolyte may see it coming and shield its target (10 + 150% healing power). Chance 20% + 0.6% per class level.' },
    actives: ['mend', 'ward', 'smite', 'prayer_of_healing'],
    passives: [
      { id: 'triage', name: 'Triage', desc: 'Heals on allies below 25% HP are instant.',
        upgrade: { id: 'triage_up', name: 'Triage', desc: 'Works below 50% HP.' } },
      { id: 'blessed_presence', name: 'Blessed Presence (aura)', desc: 'The party regains 0.5% of max HP per second during fights.',
        upgrade: { id: 'presence_up', name: 'Blessed Presence', desc: 'Also clears a debuff from each ally every 8s.' } },
      { id: 'guardian_spirit', name: 'Guardian Spirit', desc: 'Once per fight, an ally who would drop is kept at 1 HP.',
        upgrade: { id: 'spirit_up', name: 'Guardian Spirit', desc: 'Works twice per fight.' } },
    ],
    skillPassives: [
      { id: 'herbalist', name: 'Herbalist', desc: 'Foraging speed', base: 0.1, perLevel: 0.005, live: true },
      { id: 'stargazer', name: 'Stargazer', desc: 'Astrology (not in the game yet)', base: 0.1, perLevel: 0.005, live: false },
      { id: 'field_medic', name: 'Field Medic', desc: 'Expedition recovery while resting', base: 0.2, perLevel: 0.01, live: true },
    ],
    capstone: { name: 'Prophet', desc: 'Omens always trigger.', upgradeName: 'Divine Foresight', upgradeDesc: 'Omen shields also turn the blocked damage back on the attacker.' },
    specs: ['mending', 'radiant', 'torrent', 'grounded', 'protection', 'spellblade'],
    starter: { main: 'worn_pilgrims_staff', armor: 'worn_vestments' },
    tactics: [
      { cond: 'ally_critical', action: 'mend' },
      { cond: 'party_hurt', action: 'prayer_of_healing' },
      { cond: 'ally_hurt', action: 'mend' },
      { cond: 'ally_attacked', action: 'ward' },
      { cond: 'always', action: 'smite' },
    ],
  },
  songweaver: {
    id: 'songweaver', name: 'Songweaver', icon: 'harp', color: '#e07ad6',
    desc: 'The performer. Casts through instruments and song, changing the tune to whatever the moment calls for.',
    main: 'cha', weights: { cha: 1 }, bonusXp: { cha: 0.25, dex: 0.1 },
    weapons: ['implements', 'knives', 'swords'], armour: ['light', 'medium'],
    threat: 1, chaThreat: 1, hold: 1,
    signature: { name: 'Repertoire', desc: 'Always plays one song, a party aura (+1% strength per point of Charisma). Tactics pick the song; switching takes a 1.5s pause.' },
    actives: ['discord', 'rousing_chorus', 'lullaby', 'grand_finale'],
    passives: [
      { id: 'crescendo', name: 'Crescendo', desc: 'Songs grow 5% stronger every 3s they play, up to +50%; switching resets it.',
        upgrade: { id: 'crescendo_up', name: 'Crescendo', desc: 'Builds twice as fast.' } },
      { id: 'third_song', name: 'Third Song', desc: 'Learns the Song of Dread: enemies deal 10% less damage.',
        upgrade: { id: 'dread_up', name: 'Third Song', desc: 'Dread also slows enemies by 15%.' } },
      { id: 'captivating', name: 'Captivating', desc: 'The first enemy to target the Songweaver each fight is charmed for 3s and attacks another enemy.',
        upgrade: { id: 'captivating_up', name: 'Captivating', desc: 'Works on the first two enemies.' } },
    ],
    skillPassives: [
      { id: 'hearth_songs', name: 'Hearth Songs', desc: 'Cooking speed', base: 0.1, perLevel: 0.005, live: true },
      { id: 'animal_calls', name: 'Animal Calls', desc: 'Husbandry (not in the game yet)', base: 0.1, perLevel: 0.005, live: false },
      { id: 'campfire_tales', name: 'Campfire Tales', desc: 'Class XP per second for everyone resting at camp', base: 0.3, perLevel: 0.02, live: true },
    ],
    capstone: { name: 'Duet', desc: 'Plays two songs at once.', upgradeName: 'Symphony', upgradeDesc: 'Plays all of its songs at once.' },
    specs: ['battle_hymns', 'lullabies', 'dirges', 'ballads', 'warleader', 'spellblade'],
    starter: { main: 'worn_lute', armor: 'worn_performers_garb' },
    tactics: [
      { cond: 'party_hurt', action: 'song:rest' },
      { cond: 'always', action: 'song:valour' },
      { cond: 'enemy_casting', action: 'discord' },
      { cond: 'boss', action: 'grand_finale' },
      { cond: 'fight_start', action: 'rousing_chorus' },
      { cond: 'enemies_2', action: 'lullaby' },
      { cond: 'always', action: 'discord' },
    ],
  },
};

export const CLASS_LIST = Object.values(CLASSES);

/** The ladder: what each class level grants. */
export type LadderStep =
  | { level: number; kind: 'active'; index: number }
  | { level: number; kind: 'upgrade'; index: number }
  | { level: number; kind: 'spec'; index: 1 | 2 | 3 }
  | { level: number; kind: 'passive'; index: number }
  | { level: number; kind: 'skill'; index: number }
  | { level: number; kind: 'capstone' }
  | { level: number; kind: 'passive_upgrade' }
  | { level: number; kind: 'capstone_upgrade' };

export const LADDER: LadderStep[] = [
  { level: 5, kind: 'active', index: 0 },
  { level: 10, kind: 'spec', index: 1 },
  { level: 15, kind: 'upgrade', index: 0 },
  { level: 20, kind: 'passive', index: 0 },
  { level: 25, kind: 'skill', index: 0 },
  { level: 30, kind: 'active', index: 1 },
  { level: 35, kind: 'passive', index: 1 },
  { level: 40, kind: 'upgrade', index: 1 },
  { level: 45, kind: 'spec', index: 2 },
  { level: 50, kind: 'active', index: 2 },
  { level: 55, kind: 'skill', index: 1 },
  { level: 60, kind: 'upgrade', index: 2 },
  { level: 65, kind: 'spec', index: 3 },
  { level: 70, kind: 'passive', index: 2 },
  { level: 75, kind: 'capstone' },
  { level: 80, kind: 'active', index: 3 },
  { level: 85, kind: 'skill', index: 2 },
  { level: 90, kind: 'upgrade', index: 3 },
  { level: 95, kind: 'passive_upgrade' },
  { level: 100, kind: 'capstone_upgrade' },
];

export const ACTIVE_LEVELS = [5, 30, 50, 80];
export const UPGRADE_LEVELS = [15, 40, 60, 90];
export const PASSIVE_LEVELS = [20, 35, 70];
export const SKILL_PASSIVE_LEVELS = [25, 55, 85];
export const SPEC_LEVELS = [10, 45, 65];

/** Tactic slots: 2 at level 1, one more every 10 levels from 20 to 90. */
export function tacticSlots(level: number): number {
  return 2 + Math.max(0, Math.min(8, Math.floor(level / 10) - 1));
}
