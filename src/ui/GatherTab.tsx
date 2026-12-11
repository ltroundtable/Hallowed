import { CLASSES } from '../data/classes';
import { ITEMS } from '../data/items';
import { setActivity } from '../engine/actions';
import { discoveredNodes } from '../engine/selectors';
import { skillSpeed } from '../engine/state';
import type { GameState } from '../engine/types';
import { Icon, Panel, fmtNum } from './components';
import type { Act } from './useGame';

export function GatherTab(props: { state: GameState; act: Act }) {
  const { state, act } = props;
  const nodes = discoveredNodes(state);
  if (nodes.length === 0) {
    return (
      <Panel title="Gathering spots">
        <p class="muted">No gathering spots found yet. Send your party exploring to discover them.</p>
      </Panel>
    );
  }
  return (
    <Panel title="Gathering spots">
      <p class="muted small">Spots are found by exploring. Assign party members to gather here while others explore.</p>
      <div class="node-grid">
        {nodes.map((n) => {
          const item = ITEMS[n.node.item];
          const workers = state.members.filter((m) => m.activity.type === 'gather' && m.activity.nodeId === n.id);
          const perMin = workers.filter((m) => !m.downed).reduce((a, m) => a + (60 * skillSpeed(state, m, n.node.skill)) / n.node.time, 0);
          const eligible = state.members.filter(
            (m) => m.skills[n.node.skill].level >= n.node.level && !(m.activity.type === 'gather' && m.activity.nodeId === n.id),
          );
          return (
            <div class="node-card">
              <div class="node-head">
                <Icon name={n.poi.icon} color={item.color} class="node-icon" />
                <div>
                  <b>{n.poi.name}</b>
                  <div class="muted small">
                    {n.region.name} · {n.node.skill} {n.node.level}+
                  </div>
                </div>
              </div>
              <div class="small">
                <Icon name={item.icon} color={item.color} /> {item.name} · have {fmtNum(state.inventory[item.id] ?? 0)}
                {perMin > 0 && <span class="good"> · +{perMin.toFixed(1)}/min</span>}
              </div>
              <div class="workers">
                {workers.map((m) => (
                  <span class="worker-chip" title="Click to send back to camp" onClick={() => act((s) => setActivity(s, m.id, { type: 'rest' }))}>
                    <Icon name={CLASSES[m.classId].icon} color={CLASSES[m.classId].color} /> {m.name} ✕
                  </span>
                ))}
                {eligible.length > 0 && (
                  <select
                    class="tiny-select"
                    value=""
                    onChange={(e) => {
                      const id = Number((e.currentTarget as HTMLSelectElement).value);
                      act((s) => setActivity(s, id, { type: 'gather', nodeId: n.id }));
                    }}
                  >
                    <option value="">+ Assign…</option>
                    {eligible.map((m) => (
                      <option value={m.id}>
                        {m.name} ({n.node.skill} {m.skills[n.node.skill].level})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
