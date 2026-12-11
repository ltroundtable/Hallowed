import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { loadFromStorage, saveToStorage, SAVE_KEY } from '../engine/save';
import { newGame } from '../engine/state';
import { catchUp, simulate, tick, type OfflineReport } from '../engine/tick';
import type { GameState } from '../engine/types';

const TICK = 0.25;
const SAVE_EVERY_MS = 10_000;
/** Gaps longer than this (e.g. a background tab) are simulated in coarse steps. */
const COARSE_GAP = 30;

function safeStorage(): Storage | null {
  try {
    const s = window.localStorage;
    s.getItem(SAVE_KEY);
    return s;
  } catch {
    return null;
  }
}

function boot(): { state: GameState; report: OfflineReport | null } {
  const storage = safeStorage();
  const loaded = storage ? loadFromStorage(storage) : null;
  if (!loaded) return { state: newGame(), report: null };
  const away = (Date.now() - loaded.lastSaved) / 1000;
  const report = away > 60 ? catchUp(loaded, away) : null;
  return { state: loaded, report };
}

export type Act = (fn: (s: GameState) => string | null | void) => void;

export function useGame() {
  const [{ state: initial, report: initialReport }] = useState(boot);
  const stateRef = useRef<GameState>(initial);
  const [, setVersion] = useState(0);
  const [report, setReport] = useState<OfflineReport | null>(initialReport);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const rerender = useCallback(() => setVersion((v) => v + 1), []);

  const save = useCallback(() => {
    const storage = safeStorage();
    if (storage) saveToStorage(stateRef.current, storage);
  }, []);

  useEffect(() => {
    let last = performance.now();
    let acc = 0;
    const loop = window.setInterval(() => {
      const now = performance.now();
      acc += (now - last) / 1000;
      last = now;
      if (acc > COARSE_GAP) {
        simulate(stateRef.current, acc, 1);
        acc = 0;
      }
      while (acc >= TICK) {
        tick(stateRef.current, TICK);
        acc -= TICK;
      }
      rerender();
    }, 250);
    const saver = window.setInterval(save, SAVE_EVERY_MS);
    const onHide = () => save();
    window.addEventListener('beforeunload', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(loop);
      window.clearInterval(saver);
      window.removeEventListener('beforeunload', onHide);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [rerender, save]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2500);
  }, []);

  const act: Act = useCallback(
    (fn) => {
      const err = fn(stateRef.current);
      if (typeof err === 'string') showToast(err);
      rerender();
    },
    [rerender, showToast],
  );

  const reset = useCallback(() => {
    stateRef.current = newGame();
    save();
    setReport(null);
    rerender();
  }, [rerender, save]);

  const load = useCallback(
    (s: GameState) => {
      stateRef.current = s;
      save();
      rerender();
    },
    [rerender, save],
  );

  return {
    state: stateRef.current,
    act,
    save,
    reset,
    load,
    report,
    dismissReport: () => setReport(null),
    toast,
  };
}
