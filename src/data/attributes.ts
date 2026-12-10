import type { AttributeDef, AttributeId, SkillId, WeaponTypeDef, WeaponTypeId } from '../engine/types';

export const ATTRIBUTES: Record<AttributeId, AttributeDef> = {
  str: {
    id: 'str',
    name: 'Strength',
    short: 'STR',
    icon: 'biceps',
    color: '#e8766c',
    desc: 'Power. Sets the damage of attacks with Strength weapons (longswords, maces, battleaxes) and unarmed blows.',
    trainedBy: 'Melee attacks with Strength weapons, woodcutting and mining.',
  },
};

export const ATTRIBUTE_LIST = Object.values(ATTRIBUTES);

/** Which attribute each gathering/crafting skill trains when used. */
export const SKILL_ATTRIBUTE: Partial<Record<SkillId, AttributeId>> = {
  woodcutting: 'str',
  mining: 'str',
};

export const WEAPON_TYPES: Record<WeaponTypeId, WeaponTypeDef> = {
  longsword: { id: 'longsword', name: 'Longsword', attribute: 'str', speed: 1 },
  mace: { id: 'mace', name: 'Mace', attribute: 'str', speed: 0.9 },
  battleaxe: { id: 'battleaxe', name: 'Battleaxe', attribute: 'str', speed: 0.75 },
  bow: { id: 'bow', name: 'Bow', attribute: null, speed: 1 },
  staff: { id: 'staff', name: 'Staff', attribute: null, speed: 1 },
};

/** Fists: a weak Strength attack for anyone without a weapon. */
export const UNARMED_DAMAGE = 2;
