import { useState } from 'preact/hooks';
import { UPGRADE_LIST, upgradeCost } from '../data/upgrades';
import { buyUpgrade } from '../engine/actions';
import { deserialize, serialize } from '../engine/save';
import type { GameState } from '../engine/types';
import { Icon, Panel, fmtNum, fmtTime } from './components';
import type { Act } from './useGame';

export function CampTab(props: { state: GameState; act: Act; reset: () => void; load: (s: GameState) => void; save: () => void }) {
  const { state, act } = props;
  const [io, setIo] = useState('');
  const [msg, setMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <div>
      <Panel title="Camp upgrades">
        <div class="upgrade-grid">
          {UPGRADE_LIST.map((u) => {
            const lvl = state.upgrades[u.id] ?? 0;
            const maxed = lvl >= u.max;
            const cost = upgradeCost(u, lvl);
            return (
              <div class="upgrade">
                <Icon name={u.icon} color={u.color} class="upgrade-icon" />
                <div class="grow">
                  <b>{u.name}</b> <span class="muted small">Lv {lvl}/{u.max}</span>
                  <div class="muted small">{u.desc}</div>
                </div>
                <button class="primary" disabled={maxed || state.gold < cost} onClick={() => act((s) => buyUpgrade(s, u.id))}>
                  {maxed ? 'Max' : `${fmtNum(cost)}g`}
                </button>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="Chronicle">
        <ul class="stats">
          <li>Time played: {fmtTime(state.time)}</li>
          <li>Foes slain: {fmtNum(state.stats.kills)}</li>
          <li>Guardians defeated: {state.stats.bosses}</li>
          <li>Items gathered: {fmtNum(state.stats.gathered)}</li>
          <li>Items crafted: {fmtNum(state.stats.crafted)}</li>
          <li>Expeditions routed: {state.stats.wipes}</li>
        </ul>
      </Panel>

      <Panel title="Credits">
        <p class="small">
          Icons from{' '}
          <a href="https://game-icons.net" target="_blank" rel="noopener noreferrer">
            game-icons.net
          </a>{' '}
          by Lorc, Delapouite and contributors, licensed under{' '}
          <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">
            CC BY 3.0
          </a>
          .
        </p>
      </Panel>

      <Panel title="Save data">
        <p class="muted small">The game saves to this browser every 10 seconds. Progress continues while you're away (up to 8 hours).</p>
        <div class="btn-row">
          <button onClick={() => { props.save(); setMsg('Saved.'); }}>Save now</button>
          <button onClick={() => { setIo(btoa(unescape(encodeURIComponent(serialize(state))))); setMsg('Copy the text below to back up your save.'); }}>Export</button>
          <button
            onClick={() => {
              try {
                const s = deserialize(decodeURIComponent(escape(atob(io.trim()))));
                if (!s) throw new Error();
                props.load(s);
                setMsg('Save imported.');
              } catch {
                setMsg('That save could not be read.');
              }
            }}
          >
            Import
          </button>
          {confirmReset ? (
            <>
              <button class="danger" onClick={() => { props.reset(); setConfirmReset(false); setMsg('Started a new game.'); }}>
                Yes, erase my save
              </button>
              <button onClick={() => setConfirmReset(false)}>Keep playing</button>
            </>
          ) : (
            <button class="danger" onClick={() => setConfirmReset(true)}>
              Reset game
            </button>
          )}
        </div>
        {msg && <div class="small">{msg}</div>}
        <textarea class="save-io" value={io} onInput={(e) => setIo((e.currentTarget as HTMLTextAreaElement).value)} placeholder="Paste a save here to import it." />
      </Panel>
    </div>
  );
}
