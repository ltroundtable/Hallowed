import { CLASSES } from '../data/classes';
import { newGame, SAVE_VERSION, startingAttributes } from './state';
import type { GameState } from './types';

export const SAVE_KEY = 'hallowed-save';

/** Item ids renamed between save versions. */
const RENAMED_ITEMS: Record<string, string> = {
  copper_blade: 'copper_longsword',
  tusk_spear: 'tusk_battleaxe',
  iron_sword: 'iron_longsword',
  silver_saber: 'silver_longsword',
  moonsteel_blade: 'moonsteel_longsword',
};

/** Bring an older save up to the current version, in place. */
function migrate(state: GameState, fromVersion: number): void {
  if (fromVersion < 2) {
    const rename = (id: string) => RENAMED_ITEMS[id] ?? id;
    state.inventory = Object.fromEntries(Object.entries(state.inventory).map(([id, q]) => [rename(id), q]));
    state.seen = [...new Set(state.seen.map(rename))];
    for (const job of state.craftQueue) job.recipeId = rename(job.recipeId);
    for (const m of state.members) {
      for (const slot of Object.keys(m.equipment) as (keyof typeof m.equipment)[]) {
        const id = m.equipment[slot];
        if (id) m.equipment[slot] = rename(id);
      }
      // Attributes arrived in v2: build them from class and level, and hand out a starter weapon.
      m.attributes = { ...startingAttributes(m.classId, m.level), ...m.attributes };
      if (!m.equipment.weapon) m.equipment.weapon = CLASSES[m.classId].starterWeapon;
    }
  }
}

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
    migrate(state, data.version ?? 1);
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
