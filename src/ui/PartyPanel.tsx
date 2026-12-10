import { useState } from 'preact/hooks';
import { CLASSES } from '../data/classes';
import { ITEMS } from '../data/items';
import { equip, setActivity, unequip } from '../engine/actions';
import { nodeFor } from '../engine/camp';
import { discoveredNodes } from '../engine/selectors';
import { ATTRIBUTE_LIST, ATTRIBUTES } from '../data/attributes';
import { attackProfile, attrXpToNext, memberStats, SKILLS, skillSpeed, skillXpToNext, xpToNext } from '../engine/state';
import type { Activity, EquipSlot, GameState, Member } from '../engine/types';
import { Bar, Icon, Panel, itemStatText } from './components';
import { UI } from './uiIcons';
import type { Act } from './useGame';

const SLOTS: EquipSlot[] = ['weapon', 'armor', 'tool'];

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

function AttackLine(props: { m: Member }) {
  const p = attackProfile(props.m);
  const attr = p.attribute ? ATTRIBUTES[p.attribute] : null;
  const how = p.weaponType ? p.weaponType.name : 'Unarmed';
  return (
    <div class="attack-line small">
      <Icon name={UI.atk} /> Attack <b>{p.power.toFixed(1)}</b> power, {p.speed.toFixed(2)}/turn
      <span class="muted"> · {how}{attr ? ` · ${attr.name}` : ' · ATK'}</span>
    </div>
  );
}

function MemberDetail(props: { state: GameState; m: Member; act: Act }) {
  const { state, m, act } = props;
  const st = memberStats(m);
  return (
    <div class="member-detail" onClick={(e) => e.stopPropagation()}>
      <div class="stat-row">
        <span><Icon name={UI.def} /> DEF {Math.round(st.def)}</span>
        <span><Icon name={UI.spd} /> SPD {st.spd.toFixed(2)}</span>
        <span><Icon name={UI.crit} /> CRIT {Math.round(st.crit * 100)}%</span>
      </div>
      <p class="muted small">{CLASSES[m.classId].desc}</p>
      <AttackLine m={m} />
      <h4>Attributes</h4>
      {ATTRIBUTE_LIST.map((a) => {
        const s = m.attributes[a.id];
        return (
          <div class="skill-row attr-row" title={`${a.desc}\nTrained by: ${a.trainedBy}`}>
            <span class="skill-name"><Icon name={a.icon} color={a.color} /> {a.name}</span>
            <span class="skill-lvl">{s.level}</span>
            <Bar kind="xp" value={s.xp} max={attrXpToNext(s.level)} />
            <span class="muted small">{Math.floor(s.xp)}/{attrXpToNext(s.level)}</span>
          </div>
        );
      })}
      {ATTRIBUTE_LIST.map((a) => (
        <p class="muted small attr-hint">{a.name}: {a.trainedBy}</p>
      ))}
      <h4>Equipment</h4>
      {SLOTS.map((slot) => {
        const cur = m.equipment[slot];
        const options = Object.keys(state.inventory).filter((id) => ITEMS[id]?.slot === slot);
        return (
          <div class="equip-row">
            <span class="slot-name">{slot}</span>
            {cur ? (
              <span class="equip-cur" title={itemStatText(ITEMS[cur])}>
                <Icon name={ITEMS[cur].icon} color={ITEMS[cur].color} /> {ITEMS[cur].name}
                <button class="tiny" onClick={() => act((s) => unequip(s, m.id, slot))}>✕</button>
              </span>
            ) : (
              <span class="muted">—</span>
            )}
            {options.length > 0 && (
              <select
                class="tiny-select"
                value=""
                onChange={(e) => act((s) => equip(s, m.id, (e.currentTarget as HTMLSelectElement).value))}
              >
                <option value="">Equip…</option>
                {options.map((id) => (
                  <option value={id}>
                    {ITEMS[id].name} ({itemStatText(ITEMS[id])})
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      })}
      <h4>Skills</h4>
      {SKILLS.map((sk) => {
        const s = m.skills[sk];
        return (
          <div class="skill-row">
            <span class="skill-name">{sk}</span>
            <span class="skill-lvl">{s.level}</span>
            <Bar kind="xp" value={s.xp} max={skillXpToNext(s.level)} />
            <span class="muted small">×{skillSpeed(state, m, sk).toFixed(2)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function PartyPanel(props: { state: GameState; act: Act }) {
  const { state, act } = props;
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Panel title={`Party (${state.members.length})`} class="party">
      {state.members.map((m) => {
        const st = memberStats(m);
        const cls = CLASSES[m.classId];
        return (
          <div class={`member ${m.downed ? 'downed' : ''} ${open === m.id ? 'open' : ''}`} onClick={() => setOpen(open === m.id ? null : m.id)}>
            <div class="member-top">
              <Icon name={cls.icon} color={cls.color} class="member-icon" title={cls.name} />
              <div class="member-name">
                <b>{m.name}</b>
                <span class="muted small">
                  Lv {m.level} {cls.name}
                </span>
              </div>
              <ActivitySelect state={state} m={m} act={act} />
            </div>
            <Bar kind="hp" value={m.hp} max={st.maxHp} label={`${Math.ceil(m.hp)} / ${st.maxHp}`} />
            <Bar kind="xp" value={m.xp} max={xpToNext(m.level)} />
            <div class="member-status small">
              <Icon name={activityIcon(m)} /> {activityLabel(state, m)}
            </div>
            {open === m.id && <MemberDetail state={state} m={m} act={act} />}
          </div>
        );
      })}
      <p class="muted small hint">Click a member for gear and skills. Explore with some, gather and craft with the rest.</p>
    </Panel>
  );
}
