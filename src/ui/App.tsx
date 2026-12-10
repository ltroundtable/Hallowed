import { useState } from 'preact/hooks';
import { ITEMS } from '../data/items';
import { POI_MAP } from '../data/regions';
import { CampTab } from './CampTab';
import { CraftTab } from './CraftTab';
import { ExploreTab } from './ExploreTab';
import { GatherTab } from './GatherTab';
import { InventoryTab } from './InventoryTab';
import { PartyPanel } from './PartyPanel';
import { Icon, fmtNum, fmtTime } from './components';
import { UI } from './uiIcons';
import type { LogKind } from '../engine/types';
import { useGame } from './useGame';

const TABS = [
  ['explore', 'Explore'],
  ['gather', 'Gather'],
  ['craft', 'Craft'],
  ['inventory', 'Inventory'],
  ['camp', 'Camp'],
] as const;
type Tab = (typeof TABS)[number][0];

const LOG_ICONS: Record<LogKind, string> = {
  info: UI.info,
  discover: UI.discover,
  combat: UI.combat,
  loot: UI.loot,
  level: UI.level,
  danger: UI.danger,
  craft: UI.crafted,
};

export function App() {
  const game = useGame();
  const { state, act, report } = game;
  const [tab, setTab] = useState<Tab>('explore');

  return (
    <div class="app">
      <header class="top">
        <h1>
          Hallowed <span class="muted small">an idle expedition</span>
        </h1>
        <div class="top-stats">
          <span title="Gold">
            <Icon name={UI.gold} color="#f2d479" /> {fmtNum(state.gold)}
          </span>
          <span title="Party size">
            <Icon name={UI.party} color="#9fb8ef" /> {state.members.length}
          </span>
          {state.won && (
            <span title="You beat the Hollow King">
              <Icon name={UI.crown} color="#f2d479" />
            </span>
          )}
        </div>
      </header>

      <div class="layout">
        <aside class="left">
          <PartyPanel state={state} act={act} />
        </aside>

        <main class="center">
          <nav class="tabs">
            {TABS.map(([id, label]) => (
              <button class={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
                <Icon name={UI[id]} /> {label}
              </button>
            ))}
          </nav>
          {tab === 'explore' && <ExploreTab state={state} act={act} />}
          {tab === 'gather' && <GatherTab state={state} act={act} />}
          {tab === 'craft' && <CraftTab state={state} act={act} />}
          {tab === 'inventory' && <InventoryTab state={state} act={act} />}
          {tab === 'camp' && <CampTab state={state} act={act} reset={game.reset} load={game.load} save={game.save} />}
        </main>

        <aside class="right">
          <section class="panel log">
            <header class="panel-head">
              <h2>Chronicle</h2>
            </header>
            <ul>
              {[...state.log].reverse().map((e) => (
                <li class={`log-${e.kind}`}>
                  <span class="log-time">{fmtTime(e.t)}</span>
                  <Icon name={e.icon ?? LOG_ICONS[e.kind]} class="log-icon" /> {e.text}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {game.toast && <div class="toast">{game.toast}</div>}

      {report && (
        <div class="modal-bg" onClick={game.dismissReport}>
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <h2>While you were away…</h2>
            <p class="muted">Your party kept working for {fmtTime(report.seconds)}.</p>
            {report.gold !== 0 && (
              <p>
                <Icon name={UI.gold} color="#f2d479" /> {report.gold > 0 ? '+' : ''}
                {fmtNum(report.gold)} gold
              </p>
            )}
            {report.discoveries.length > 0 && (
              <p>
                <Icon name={UI.map} color="#d9b45a" /> Discovered: {report.discoveries.map((id) => POI_MAP[id]?.poi.name ?? id).join(', ')}
              </p>
            )}
            {report.levels.map((l) => (
              <p>
                <Icon name={UI.level} color="#9fb8ef" /> {l.name}: level {l.from} → {l.to}
              </p>
            ))}
            <div class="report-items">
              {Object.entries(report.items)
                .filter(([id]) => ITEMS[id])
                .sort((a, b) => b[1] - a[1])
                .map(([id, d]) => (
                  <span class={`item-chip ${d < 0 ? 'short' : ''}`}>
                    <Icon name={ITEMS[id].icon} color={ITEMS[id].color} /> {ITEMS[id].name} <b>{d > 0 ? '+' : ''}{fmtNum(d)}</b>
                  </span>
                ))}
            </div>
            <button class="primary" onClick={game.dismissReport}>
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
