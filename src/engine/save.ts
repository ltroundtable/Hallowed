import { newGame, SAVE_VERSION } from './state';
import type { GameState } from './types';

export const SAVE_KEY = 'hallowed-save';

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

/** Parse a save, filling in anything newer versions of the game added. Returns null if unusable. */
export function deserialize(json: string): GameState | null {
  try {
    const data = JSON.parse(json) as Partial<GameState>;
    if (!data || typeof data !== 'object' || !Array.isArray(data.members)) return null;
    if ((data.version ?? 0) > SAVE_VERSION) return null;
    const base = newGame(data.rng ?? 1);
    const state: GameState = {
      ...base,
      ...data,
      regions: { ...base.regions, ...data.regions },
      upgrades: { ...base.upgrades, ...data.upgrades },
      stats: { ...base.stats, ...data.stats },
      expedition: { ...base.expedition, ...data.expedition },
      version: SAVE_VERSION,
    } as GameState;
    return state;
  } catch {
    return null;
  }
}

export function saveToStorage(state: GameState, storage: Storage = localStorage): void {
  state.lastSaved = Date.now();
  storage.setItem(SAVE_KEY, serialize(state));
}

export function loadFromStorage(storage: Storage = localStorage): GameState | null {
  const raw = storage.getItem(SAVE_KEY);
  return raw ? deserialize(raw) : null;
}
