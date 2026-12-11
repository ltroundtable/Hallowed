import { useState } from 'preact/hooks';
import { CLASSES } from '../data/classes';
import { ITEMS } from '../data/items';
import { setActivity } from '../engine/actions';
import { nodeFor } from '../engine/camp';
import { discoveredNodes } from '../engine/selectors';
import { classXpToNext } from '../engine/state';
import { combatLevel, maxHp } from '../engine/stats';
import type { Activity, GameState, Member } from '../engine/types';
import { Bar, Icon, Panel } from './components';
import { choiceWaiting, HeroDetail } from './HeroDetail';
import { UI } from './uiIcons';
import type { Act } from './useGame';

function encode(a: Activity): string {
  return a.type === 'gather' ? `gather:${a.nodeId}` : a.type;
}

function decode(v: string): Activity {
  if (v.startsWith('gather:')) return { type: 'gather', nodeId: v.slice(7) };
  return { type: v as 'rest' | 'explore' | 'craft' };
}

export function activityIcon(m: Member): string {
  if (m.downed) return UI.rest;
  const a = m.activity;
  if (a.type === 'gather') {
    const node = nodeFor(a.nodeId);
    return node ? ITEMS[node.item].icon : UI.gather;
  }
  return { rest: UI.rest, explore: UI.explore, craft: UI.craft }[a.type];
}

export function activityLabel(state: GameState, m: Member): string {
  if (m.downed) return 'Recovering at camp';
  const a = m.activity;
  switch (a.type) {
    case 'rest':
      return 'Resting at camp';
    case 'explore':
      return state.expedition.status === 'combat' ? 'Fighting!' : state.expedition.status === 'resting' ? 'Catching breath' : 'Exploring';
    case 'craft':
      return state.craftQueue.length ? 'Crafting' : 'Crafting (queue empty)';
    case 'gather': {
      const node = nodeFor(a.nodeId);
      return node ? `Gathering ${ITEMS[node.item].name}` : 'Gathering';
    }
  }
}

export function ActivitySelect(props: { state: GameState; m: Member; act: Act }) {
  const { state, m, act } = props;
  const nodes = discoveredNodes(state);
  return (
    <select
      class="activity"
      value={encode(m.activity)}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => act((s) => setActivity(s, m.id, decode((e.currentTarget as HTMLSelectElement).value)))}
    >
      <option value="explore">Explore</option>
      <option value="craft">Craft</option>
      <option value="rest">Rest</option>
      {nodes.length > 0 && (
        <optgroup label="Gather">
          {nodes.map((n) => {
            const lvl = m.skills[n.node.skill].level;
            const ok = lvl >= n.node.level;
            return (
              <option value={`gather:${n.id}`} disabled={!ok}>
                {n.poi.name} ({ITEMS[n.node.item].name}){ok ? '' : ` — needs ${n.node.skill} ${n.node.level}`}
              </option>
            );
          })}
        </optgroup>
      )}
    </select>
  );
}

export function PartyPanel(props: { state: GameState; act: Act }) {
  const { state, act } = props;
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Panel title={`Party (${state.members.length})`} class="party">
      {state.members.map((m) => {
        const max = maxHp(m);
        const cls = CLASSES[m.classId];
        return (
          <div class={`member ${m.downed ? 'downed' : ''} ${open === m.id ? 'open' : ''}`} onClick={() => setOpen(open === m.id ? null : m.id)}>
            <div class="member-top">
              <Icon name={cls.icon} color={cls.color} class="member-icon" title={cls.name} />
              <div class="member-name">
                <b>{m.name}</b>
                <span class="muted small">
                  {cls.name} {m.level} · combat {combatLevel(m)}
                  {choiceWaiting(m) && <span class="warn" title="A ladder choice is waiting"> • choice</span>}
                </span>
              </div>
              <ActivitySelect state={state} m={m} act={act} />
            </div>
            <Bar kind="hp" value={m.hp} max={max} label={`${Math.ceil(m.hp)} / ${max}`} />
            <Bar kind="xp" value={m.xp} max={classXpToNext(m.level)} />
            <div class="member-status small">
              <Icon name={activityIcon(m)} /> {activityLabel(state, m)}
            </div>
            {open === m.id && <HeroDetail state={state} m={m} act={act} />}
          </div>
        );
      })}
      <p class="muted small hint">Click a member for stats, gear, class ladder and tactics. Explore with some, gather and craft with the rest.</p>
    </Panel>
  );
}
