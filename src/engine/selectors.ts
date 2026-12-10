import { REGIONS } from '../data/regions';
import { RECIPE_LIST } from '../data/recipes';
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
  return RECIPE_LIST.filter((r) => Object.keys(r.inputs).some((id) => state.seen.includes(id)));
}
