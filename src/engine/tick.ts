import { tickCrafting, tickGathering, tickRecovery } from './camp';
import { tickExpedition } from './explore';
import type { GameState } from './types';

/** Advance the whole game by dt seconds. Keep dt small (≤ 1s) for faithful combat. */
export function tick(state: GameState, dt: number): void {
  state.time += dt;
  tickExpedition(state, dt);
  tickGathering(state, dt);
  tickCrafting(state, dt);
  tickRecovery(state, dt);
}

export function simulate(state: GameState, seconds: number, step = 1): void {
  let left = seconds;
  while (left > 0) {
    const dt = Math.min(step, left);
    tick(state, dt);
    left -= dt;
  }
}

export const MAX_OFFLINE_SECONDS = 8 * 3600;

export interface OfflineReport {
  seconds: number;
  gold: number;
  items: Record<string, number>;
  levels: { name: string; from: number; to: number }[];
  discoveries: string[];
}

/** Simulate time spent away and summarize what changed. */
export function catchUp(state: GameState, seconds: number): OfflineReport {
  const secs = Math.min(MAX_OFFLINE_SECONDS, Math.max(0, seconds));
  const goldBefore = state.gold;
  const invBefore = { ...state.inventory };
  const levelsBefore = new Map(state.members.map((m) => [m.id, m.level]));
  const discoveredBefore = new Set(Object.values(state.regions).flatMap((r) => r.discovered));

  simulate(state, secs, 1);

  const items: Record<string, number> = {};
  for (const id of new Set([...Object.keys(invBefore), ...Object.keys(state.inventory)])) {
    const d = (state.inventory[id] ?? 0) - (invBefore[id] ?? 0);
    if (d !== 0) items[id] = d;
  }
  const levels = state.members
    .filter((m) => m.level !== (levelsBefore.get(m.id) ?? 1))
    .map((m) => ({ name: m.name, from: levelsBefore.get(m.id) ?? 1, to: m.level }));
  const newDisc = Object.values(state.regions)
    .flatMap((r) => r.discovered)
    .filter((id) => !discoveredBefore.has(id));
  return { seconds: secs, gold: state.gold - goldBefore, items, levels, discoveries: newDisc };
}
