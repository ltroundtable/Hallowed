import type { UpgradeDef } from '../engine/types';

const list: UpgradeDef[] = [
  { id: 'scout', name: "Scout's Table", icon: 'treasure-map', color: '#d9b45a', desc: '+12% exploration speed per level.', max: 8, baseCost: 40, costMult: 2.1 },
  { id: 'workshop', name: 'Workshop', icon: 'anvil', color: '#aab3bd', desc: '+20% crafting speed per level.', max: 8, baseCost: 50, costMult: 2.1 },
  { id: 'infirmary', name: 'Infirmary', icon: 'camping-tent', color: '#e8766c', desc: '+50% HP recovery at camp per level.', max: 8, baseCost: 35, costMult: 2.0 },
  { id: 'training', name: 'Training Yard', icon: 'target-dummy', color: '#d9824a', desc: '+10% combat XP per level.', max: 8, baseCost: 60, costMult: 2.2 },
  { id: 'tools', name: 'Whetstone & Oil', icon: 'sharp-axe', color: '#7cc47f', desc: '+8% gathering speed per level.', max: 8, baseCost: 50, costMult: 2.2 },
];

export const UPGRADES: Record<string, UpgradeDef> = Object.fromEntries(list.map((u) => [u.id, u]));
export const UPGRADE_LIST = list;

export function upgradeCost(def: UpgradeDef, level: number): number {
  return Math.round(def.baseCost * Math.pow(def.costMult, level));
}
