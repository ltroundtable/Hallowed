// Every game-icons.net name the game references. Used by build-icons.ts and the icon test.
import { ABILITY_LIST, SONGS } from '../src/data/abilities';
import { ARMOUR_BASE_LIST } from '../src/data/armour';
import { ATTRIBUTE_LIST } from '../src/data/attributes';
import { CLASSES } from '../src/data/classes';
import { ENEMIES } from '../src/data/enemies';
import { ITEM_LIST } from '../src/data/items';
import { REGIONS } from '../src/data/regions';
import { SPEC_LIST } from '../src/data/specs';
import { UPGRADE_LIST } from '../src/data/upgrades';
import { WEAPON_BASES } from '../src/data/weapons';
import { UI } from '../src/ui/uiIcons';

export function usedIconNames(): string[] {
  const names = new Set<string>([
    ...Object.values(UI),
    ...ATTRIBUTE_LIST.map((a) => a.icon),
    ...Object.values(CLASSES).map((c) => c.icon),
    ...Object.values(ENEMIES).map((e) => e.icon),
    ...ITEM_LIST.map((i) => i.icon),
    ...UPGRADE_LIST.map((u) => u.icon),
    ...REGIONS.flatMap((r) => [r.icon, ...r.pois.map((p) => p.icon)]),
    ...ABILITY_LIST.map((a) => a.icon),
    ...SPEC_LIST.map((s) => s.icon),
    ...Object.values(SONGS).map((s) => s.icon),
    ...Object.values(WEAPON_BASES).map((w) => w.icon),
    ...ARMOUR_BASE_LIST.map((a) => a.icon),
    'fist',
  ]);
  return [...names].sort();
}
