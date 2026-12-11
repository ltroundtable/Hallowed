import { ITEMS } from '../data/items';
import { POI_MAP } from '../data/regions';
import { RECIPES } from '../data/recipes';
import { SKILL_ATTRIBUTE } from '../data/attributes';
import { B } from '../data/balance';
import { maxHp } from './stats';
import { addItem, addLog, bestPassive, gainAttrXp, gainClassXp, gainSkillXp, removeItem, skillSpeed } from './state';
import type { CraftJob, GameState, Member, NodeDef } from './types';

const CAMP_REGEN = 0.015;

export function nodeFor(nodeId: string): NodeDef | undefined {
  const entry = POI_MAP[nodeId];
  return entry?.poi.type === 'node' ? entry.poi.node : undefined;
}

export function tickGathering(state: GameState, dt: number): void {
  for (const m of state.members) {
    if (m.activity.type !== 'gather' || m.downed) continue;
    const node = nodeFor(m.activity.nodeId);
    if (!node || m.skills[node.skill].level < node.level) continue;
    m.gatherTimer += dt * skillSpeed(state, m, node.skill);
    while (m.gatherTimer >= node.time) {
      m.gatherTimer -= node.time;
      addItem(state, node.item, 1);
      state.stats.gathered++;
      gainSkillXp(state, m, node.skill, node.xp);
      const attr = SKILL_ATTRIBUTE[node.skill];
      if (attr) gainAttrXp(state, m, attr, node.xp * B.gatherAttrShare);
    }
  }
}

export function crafters(state: GameState): Member[] {
  return state.members.filter((m) => m.activity.type === 'craft' && !m.downed);
}

export function craftingLevel(state: GameState): number {
  return crafters(state).reduce((a, m) => Math.max(a, m.skills.crafting.level), 0);
}

export function canAfford(state: GameState, inputs: Record<string, number>, times = 1): boolean {
  return Object.entries(inputs).every(([id, q]) => (state.inventory[id] ?? 0) >= q * times);
}

/** Why a queued job can't progress right now, or null if it can. */
export function jobBlocker(state: GameState, job: CraftJob): string | null {
  if (crafters(state).length === 0) return 'Assign a party member to Craft.';
  const recipe = RECIPES[job.recipeId];
  if (craftingLevel(state) < recipe.level) return `Needs crafting level ${recipe.level}.`;
  if (!job.paid && !canAfford(state, recipe.inputs)) return 'Waiting for materials.';
  return null;
}

/** Index of the job the workbench is working on: the first one that isn't blocked. */
export function activeJobIndex(state: GameState): number {
  return state.craftQueue.findIndex((job) => !jobBlocker(state, job));
}

export function tickCrafting(state: GameState, dt: number): void {
  let left = dt;
  while (left > 1e-9) {
    const idx = activeJobIndex(state);
    if (idx < 0) return;
    const job = state.craftQueue[idx];
    const recipe = RECIPES[job.recipeId];
    const speed = crafters(state).reduce((a, m) => a + skillSpeed(state, m, 'crafting', recipe), 0);
    let budget = left * speed;
    if (!job.paid) {
      for (const [id, q] of Object.entries(recipe.inputs)) removeItem(state, id, q);
      job.paid = true;
    }
    const need = recipe.time - job.progress;
    if (budget < need) {
      job.progress += budget;
      return;
    }
    budget -= need;
    left = budget / speed;
    addItem(state, recipe.output, recipe.qty);
    state.stats.crafted++;
    for (const m of crafters(state)) {
      gainSkillXp(state, m, 'crafting', recipe.xp);
      if (recipe.attr) gainAttrXp(state, m, recipe.attr, recipe.xp * B.craftAttrShare);
    }
    addLog(state, `Crafted ${recipe.qty > 1 ? recipe.qty + ' ' : ''}${ITEMS[recipe.output].name}.`, 'craft');
    job.progress = 0;
    job.paid = false;
    job.remaining--;
    if (job.remaining <= 0) state.craftQueue.splice(idx, 1);
  }
}

/** Everyone not out exploring recovers HP at camp. Knocked-out members get back up at full HP. */
export function tickRecovery(state: GameState, dt: number): void {
  const rate = CAMP_REGEN * (1 + 0.5 * (state.upgrades.infirmary ?? 0));
  // Campfire Tales: a Songweaver at camp gives class XP to everyone resting there.
  const atCamp = state.members.filter((m) => m.activity.type !== 'explore' && !m.downed);
  const tales = bestPassive(atCamp, 'campfire_tales');
  for (const m of state.members) {
    if (tales > 0 && m.activity.type === 'rest' && !m.downed) gainClassXp(state, m, tales * dt);
    if (m.activity.type === 'explore' && !m.downed) continue;
    const max = maxHp(m);
    m.hp = Math.min(max, m.hp + max * rate * dt);
    if (m.downed && m.hp >= max) {
      m.downed = false;
      addLog(state, `${m.name} has recovered.`, 'info');
    }
  }
}
