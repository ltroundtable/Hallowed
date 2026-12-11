import type { ArmourBase } from '../engine/types';

// Armour and magic resistance at tier 1; tiers multiply both (see B.tierArmour).
const a = (id: string, name: string, weight: ArmourBase['weight'], armour: number, mr: number, icon: string, trait: [string, string, string]): ArmourBase => ({
  id, name, weight, armour, mr, icon, trait: trait[0], traitName: trait[1], traitDesc: trait[2],
});

const list: ArmourBase[] = [
  a('robes', 'Robes', 'light', 4, 14, 'robe', ['arcane_lining', 'Arcane lining', 'The wearer’s first spell each fight casts instantly.']),
  a('vestments', 'Vestments', 'light', 4, 14, 'robe', ['blessed', 'Blessed', 'The wearer’s first heal each fight also shields for half its amount.']),
  a('performers_garb', 'Performer’s Garb', 'light', 7, 10, 'cape-armor', ['captivating_garb', 'Captivating', 'The first enemy to target the wearer each fight skips its attack.']),
  a('silk_garb', 'Silk Garb', 'light', 7, 10, 'cloak-dagger', ['arrow_catcher', 'Arrow-catcher', 'Piercing hits sometimes (15%) glance off for half damage.']),
  a('padded_cloth', 'Padded Cloth', 'light', 10, 5, 'armor-vest', ['padded', 'Padded', 'Bludgeoning hits sometimes (15%) glance off for half damage.']),
  a('leather_armour', 'Leather Armour', 'medium', 14, 10, 'leather-armor', ['quiet', 'Quiet', 'Lowers the wearer’s threat by 20%.']),
  a('studded_leather', 'Studded Leather', 'medium', 15, 9, 'leather-vest', ['studs', 'Studs', 'Slashing hits sometimes (15%) glance off for half damage.']),
  a('hide_armour', 'Hide Armour', 'medium', 13, 13, 'animal-hide', ['weatherproof', 'Weatherproof', 'Water hits sometimes (15%) glance off for half damage.']),
  a('brigandine', 'Brigandine', 'medium', 18, 5, 'layered-armor', ['riveted', 'Riveted', 'Piercing hits sometimes (15%) glance off for half damage.']),
  a('chain_mail', 'Chain Mail', 'heavy', 24, 4, 'chain-mail', ['mail', 'Mail', 'Slashing hits often (30%) glance off for half damage; piercing hits sometimes (15%) slip through for 25% extra.']),
  a('scale_mail', 'Scale Mail', 'heavy', 25, 4, 'scale-mail', ['scales', 'Scales', 'Piercing hits often (30%) glance off for half damage.']),
  a('plate_armour', 'Plate Armour', 'heavy', 30, 2, 'breastplate', ['plate', 'Plate', 'Slashing and piercing hits often (30%) glance off for half damage.']),
];

export const ARMOUR_BASES: Record<string, ArmourBase> = Object.fromEntries(list.map((x) => [x.id, x]));
export const ARMOUR_BASE_LIST = list;
