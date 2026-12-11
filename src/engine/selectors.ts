import { REGIONS } from '../data/regions';
import { canInfuse, ELEMENT_INFO, ELEMENTS, ITEMS } from '../data/items';
import { infusionRecipe, RECIPE_LIST } from '../data/recipes';
import type { GameState, NodeDef, PoiDef, RecipeDef, RegionDef } from './types';

export interface DiscoveredNode {
  id: string;
  poi: PoiDef & { type: 'node' };
  node: NodeDef;
  region: RegionDef;
}

/** Every gathering spot the party has found, in region order. */
export function discoveredNodes(state: GameState): DiscoveredNode[] {
  const out: DiscoveredNode[] = [];
  for (const region of REGIONS) {
    const found = state.regions[region.id].discovered;
    for (const poi of region.pois) {
      if (poi.type === 'node' && found.includes(poi.id)) out.push({ id: poi.id, poi, node: poi.node, region });
    }
  }
  return out;
}

/** Recipes appear once the party has obtained at least one of their inputs. */
export function visibleRecipes(state: GameState): RecipeDef[] {
  return [...RECIPE_LIST.filter((r) => Object.keys(r.inputs).some((id) => state.seen.includes(id))), ...infusions(state)];
}

/** Infusions: every casting weapon in the inventory, with each element whose essence has been found. */
export function infusions(state: GameState): RecipeDef[] {
  const out: RecipeDef[] = [];
  for (const id of Object.keys(state.inventory)) {
    if (!canInfuse(ITEMS[id])) continue;
    for (const el of ELEMENTS) {
      if (!state.seen.includes(ELEMENT_INFO[el].essence)) continue;
      const r = infusionRecipe(id, el);
      if (r) out.push(r);
    }
  }
  return out;
}
