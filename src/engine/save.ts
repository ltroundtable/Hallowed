import { ITEMS } from '../data/items';
import { RECIPES } from '../data/recipes';
import { createMember, newGame, SAVE_VERSION } from './state';
import { equipBlocker } from './stats';
import type { ClassId, EquipSlot, GameState, Member } from './types';

export const SAVE_KEY = 'hallowed-save';

/** Item ids renamed between save versions. */
const RENAMED_ITEMS: Record<string, string> = {
  // v1 → v2
  copper_blade: 'copper_longsword',
  tusk_spear: 'tusk_battleaxe',
  iron_sword: 'iron_longsword',
  silver_saber: 'silver_longsword',
  moonsteel_blade: 'moonsteel_longsword',
  // v2 → v3 (weapon families and armour types)
  oak_cudgel: 'copper_club',
  hunting_bow: 'oak_shortbow',
  feather_bow: 'pine_recurve_bow',
  apprentice_staff: 'oak_scholars_staff',
  wisp_staff: 'willow_scholars_staff',
  hide_vest: 'hide_leather_armour',
  copper_mail: 'copper_chain_mail',
  iron_mail: 'iron_chain_mail',
  silver_mail: 'silver_chain_mail',
};

const OLD_CLASSES: Record<string, ClassId> = { warrior: 'squire', ranger: 'scout', mage: 'initiate', cleric: 'acolyte' };

const rename = (id: string) => RENAMED_ITEMS[id] ?? id;

/** v3 rebuilt classes, attributes and equipment slots: remake each hero at about the same power. */
function migrateMember(state: GameState, old: Member & { equipment: Record<string, string | undefined> }): Member {
  const classId = OLD_CLASSES[old.classId] ?? old.classId;
  const regionLevel = 1 + Math.max(0, (old.level ?? 1) - 1) / 1.3;
  const m = createMember(state, old.name, classId, regionLevel);
  m.id = old.id;
  m.skills = { ...m.skills, ...old.skills };
  m.activity = old.activity ?? { type: 'rest' };
  m.gatherTimer = old.gatherTimer ?? 0;
  m.downed = !!old.downed;
  const moves: [string, EquipSlot][] = [['weapon', 'main'], ['armor', 'armor'], ['tool', 'tool']];
  for (const [from, to] of moves) {
    const id = old.equipment[from] ? rename(old.equipment[from]!) : undefined;
    if (!id || !ITEMS[id]) continue;
    if (equipBlocker(m, ITEMS[id], to)) {
      state.inventory[id] = (state.inventory[id] ?? 0) + 1;
    } else {
      m.equipment[to] = id;
    }
  }
  m.hp = m.downed ? 1 : Math.max(1, old.hp ?? 1);
  return m;
}

/** Bring an older save up to the current version, in place. */
function migrate(state: GameState, fromVersion: number): void {
  if (fromVersion < 3) {
    state.inventory = Object.fromEntries(
      Object.entries(state.inventory).map(([id, q]) => [rename(id), q] as const).filter(([id]) => !!ITEMS[id]),
    );
    state.seen = [...new Set(state.seen.map(rename))].filter((id) => !!ITEMS[id]);
    // Recipes were rebuilt: keep jobs whose recipe still exists (under its new name), drop the rest.
    state.craftQueue = state.craftQueue
      .map((job) => ({ ...job, recipeId: rename(job.recipeId) }))
      .filter((job) => !!RECIPES[job.recipeId]);
    state.members = state.members.map((m) => migrateMember(state, m as Member & { equipment: Record<string, string | undefined> }));
    state.expedition.combat = null;
    if (state.expedition.status === 'combat') state.expedition.status = 'exploring';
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
      orders: { ...base.orders, ...data.orders },
      known: data.known ?? [],
      bestiary: data.bestiary ?? {},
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
