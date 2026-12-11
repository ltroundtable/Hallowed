import type { AttributeDef, AttributeId, SkillId } from '../engine/types';

export const ATTRIBUTES: Record<AttributeId, AttributeDef> = {
  str: {
    id: 'str', name: 'Strength', short: 'STR', icon: 'biceps', color: '#e8766c',
    desc: 'How strong the hero is. Physical damage (by weights), critical damage, most armour pen.',
    trainedBy: 'Hits with Strength-weighted weapons, kills, woodcutting, mining, smithing.',
  },
  dex: {
    id: 'dex', name: 'Dexterity', short: 'DEX', icon: 'sprint', color: '#7cc47f',
    desc: 'How quick the hero is. Physical damage (by weights), attack speed, most evasion, half of haste, some crit chance, armour pen and accuracy.',
    trainedBy: 'Hits with Dexterity-weighted weapons, dodging, woodworking, leatherworking and tailoring.',
  },
  end: {
    id: 'end', name: 'Endurance', short: 'END', icon: 'muscular-torso', color: '#e0a24a',
    desc: 'How hardy the hero is. HP, HP regen, half of tenacity, most magic resistance.',
    trainedBy: 'Taking hits, resisting debuffs, blocking with Endurance shields, fishing.',
  },
  int: {
    id: 'int', name: 'Intellect', short: 'INT', icon: 'brain', color: '#a98be0',
    desc: 'How smart the hero is. Magical attack power, half of haste, some magic resistance and magic pen.',
    trainedBy: 'Spells and bolts from Intellect weapons, and a little from every ability used. Alchemy.',
  },
  awa: {
    id: 'awa', name: 'Awareness', short: 'AWA', icon: 'eye-target', color: '#6fd6e8',
    desc: 'How aware the hero is. Healing and shield power, most crit chance, accuracy and magic pen, some evasion.',
    trainedBy: 'Heals and shields, crits, dodging, Awareness weapons, foraging.',
  },
  cha: {
    id: 'cha', name: 'Charisma', short: 'CHA', icon: 'public-speaker', color: '#f2d479',
    desc: 'How social the hero is. Half of tenacity and baseline threat (the class decides which way). Songweavers cast with it.',
    trainedBy: 'Taunts, resisting debuffs, Charisma weapons, cooking.',
  },
};

export const ATTRIBUTE_LIST = Object.values(ATTRIBUTES);
export const ATTRIBUTE_IDS = Object.keys(ATTRIBUTES) as AttributeId[];

/** Which attribute each gathering skill trains. Crafting trains by recipe (see RecipeDef.attr). */
export const SKILL_ATTRIBUTE: Partial<Record<SkillId, AttributeId>> = {
  woodcutting: 'str',
  mining: 'str',
  foraging: 'awa',
  fishing: 'end',
};
