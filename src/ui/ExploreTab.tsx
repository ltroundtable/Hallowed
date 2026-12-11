import { CLASSES } from '../data/classes';
import { ENEMIES } from '../data/enemies';
import { ITEMS } from '../data/items';
import { REGIONS, REGION_MAP } from '../data/regions';
import { ABILITIES } from '../data/abilities';
import { FOCUS_RULES, RETREAT_RULES } from '../data/tactics';
import { setChallengeBoss, setExpeditionRegion, setOrders } from '../engine/actions';
import { basicKind } from '../engine/combat';
import { encounterRate, exploreRate, explorers } from '../engine/explore';
import { isRegionUnlocked } from '../engine/state';
import type { Fighter, FocusRule, GameState, PoiDef, RetreatRule } from '../engine/types';
import { Bar, Icon, Panel, fmtTime } from './components';
import { UI } from './uiIcons';
import type { ComponentChildren } from 'preact';
import type { Act } from './useGame';

function poiSummary(poi: PoiDef): ComponentChildren {
  switch (poi.type) {
    case 'node': {
      const it = ITEMS[poi.node.item];
      return (
        <>
          <Icon name={it.icon} color={it.color} /> {it.name} · {poi.node.skill} {poi.node.level}
        </>
      );
    }
    case 'recruit':
      return `Recruited ${poi.recruit.name} the ${CLASSES[poi.recruit.classId].name}`;
    case 'cache':
      return 'Treasure claimed';
  }
}

function poiColor(poi: PoiDef): string {
  if (poi.type === 'node') return ITEMS[poi.node.item].color ?? '#e8e2d6';
  if (poi.type === 'recruit') return CLASSES[poi.recruit.classId].color;
  return '#f2d479';
}

const STATUS_LABEL: Partial<Record<string, string>> = {
  stun: 'Stunned', knockdown: 'Down', sleep: 'Asleep', fear: 'Afraid', charm: 'Charmed', silence: 'Silenced', slow: 'Slowed',
  bleed: 'Bleeding', poison: 'Poisoned', burn: 'Burning', regen: 'Regen', shield: 'Shield', armour_break: 'Armour broken',
  mr_strip: 'Unravelled', weaken: 'Weakened', blind: 'Blinded', daze: 'Dazed', curse: 'Cursed', venom: 'Venom', taunt: 'Taunted',
  pin: 'Pinned', hidden: 'Hidden', fortify: 'Fortified', oath: 'Oath', haste: 'Haste', empower: 'Empowered', last_stand: 'Last stand',
  hooked: 'Hooked', mark: 'Marked', freeze: 'Frozen', catch: 'Caught', lockout: 'Skips next attack',
};
const GOOD = new Set(['regen', 'shield', 'fortify', 'oath', 'haste', 'empower', 'last_stand', 'hidden']);

/** The basic-attack timer: fills up until the next weapon swing, shot or staff cast. */
function SwingBar(props: { state: GameState; f: Fighter; hand: 'main' | 'off' }) {
  const { f, hand } = props;
  const kind = basicKind(props.state, f, hand);
  if (!kind.active) return null;
  const left = Math.max(0, hand === 'main' ? f.swing : f.offSwing);
  const max = Math.max(left, (hand === 'main' ? f.swingMax : f.offSwingMax) ?? kind.interval, 0.05);
  // Keyed by attack count so the bar restarts empty instead of sliding back.
  return (
    <div key={`${hand}${f.n[hand === 'main' ? 'mainSwings' : 'offSwings'] ?? 0}`}>
      <Bar kind={kind.magic ? 'cast' : 'swing'} value={max - left} max={max} label={`${kind.label} ${left.toFixed(1)}s`} />
    </div>
  );
}

function Unit(props: { state: GameState; f: Fighter }) {
  const { f } = props;
  const color = f.side === 'hero' ? CLASSES[props.state.members.find((m) => m.id === f.memberId)?.classId ?? 'squire'].color : ENEMIES[f.defId!]?.color;
  const shield = f.statuses.filter((x) => x.id === 'shield').reduce((a, x) => a + x.v, 0);
  const castName = f.cast ? (f.side === 'hero' ? ABILITIES[f.cast.ability]?.name : ENEMIES[f.defId!].ability?.name) ?? f.cast.ability : '';
  return (
    <div class={`unit ${f.dead ? 'dead' : ''}`}>
      <span>
        <Icon name={f.icon} color={color} /> {f.name} <span class="muted small">Lv{f.level}</span>
      </span>
      <Bar kind={f.side === 'hero' ? 'hp' : 'enemy'} value={Math.max(0, f.hp)} max={f.maxHp} label={`${Math.max(0, Math.ceil(f.hp))}${shield >= 1 ? ` +${Math.round(shield)}` : ''}`} />
      {!f.dead && <SwingBar state={props.state} f={f} hand="main" />}
      {!f.dead && <SwingBar state={props.state} f={f} hand="off" />}
      {f.cast && <Bar kind="craft" value={f.cast.total - f.cast.t} max={f.cast.total} label={`${castName} ${Math.max(0, f.cast.t).toFixed(1)}s`} />}
      {f.statuses.length > 0 && (
        <div class="statuses">
          {[...new Set(f.statuses.map((x) => x.id))].filter((id) => STATUS_LABEL[id] && id !== 'shield').map((id) => (
            <span class={`status ${GOOD.has(id) ? 'good' : 'bad'}`}>{STATUS_LABEL[id]}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function CombatView(props: { state: GameState }) {
  const { state } = props;
  const c = state.expedition.combat;
  if (!c) return null;
  return (
    <div class={`combat ${c.boss ? 'boss' : ''}`}>
      <div class="combat-sides">
        <div class="side">
          {c.fighters.filter((f) => f.side === 'hero').map((f) => <Unit state={state} f={f} />)}
        </div>
        <div class="vs">VS</div>
        <div class="side">
          {c.fighters.filter((f) => f.side === 'enemy').map((f) => <Unit state={state} f={f} />)}
        </div>
      </div>
      <ul class="feed">
        {c.feed.map((line) => (
          <li>{line}</li>
        ))}
      </ul>
    </div>
  );
}

function OrdersPanel(props: { state: GameState; act: Act }) {
  const { state, act } = props;
  const o = state.orders;
  const party = explorers(state);
  return (
    <Panel title="Party orders">
      <div class="orders small">
        <label title="Heroes pull more toward these enemies (+12 threat).">
          Focus{' '}
          <select class="tiny-select" value={o.focus} onChange={(e) => act((s) => setOrders(s, { focus: (e.currentTarget as HTMLSelectElement).value as FocusRule }))}>
            {(Object.keys(FOCUS_RULES) as FocusRule[]).map((r) => (
              <option value={r}>{FOCUS_RULES[r]}</option>
            ))}
          </select>
        </label>
        <label title="Heroes pull toward enemies attacking this hero (+15 threat).">
          Protect{' '}
          <select class="tiny-select" value={o.protect ?? ''} onChange={(e) => act((s) => setOrders(s, { protect: (e.currentTarget as HTMLSelectElement).value ? Number((e.currentTarget as HTMLSelectElement).value) : null }))}>
            <option value="">Nobody</option>
            {party.map((m) => (
              <option value={m.id}>{m.name}</option>
            ))}
          </select>
        </label>
        <label title="Pull out of a fight when this happens.">
          Retreat{' '}
          <select class="tiny-select" value={o.retreat} onChange={(e) => act((s) => setOrders(s, { retreat: (e.currentTarget as HTMLSelectElement).value as RetreatRule }))}>
            {(Object.keys(RETREAT_RULES) as RetreatRule[]).map((r) => (
              <option value={r}>{RETREAT_RULES[r]}</option>
            ))}
          </select>
        </label>
        <label title="Save long-cooldown abilities for guardians.">
          <input type="checkbox" checked={o.holdBack} onChange={(e) => act((s) => setOrders(s, { holdBack: (e.currentTarget as HTMLInputElement).checked }))} /> Hold back big abilities for bosses
        </label>
      </div>
    </Panel>
  );
}

export function ExploreTab(props: { state: GameState; act: Act }) {
  const { state, act } = props;
  const exp = state.expedition;
  const region = REGION_MAP[exp.regionId];
  const rs = state.regions[region.id];
  const party = explorers(state);
  const rate = exploreRate(state, party, region);
  const boss = ENEMIES[region.boss];
  const statusText = {
    idle: party.length ? 'Regrouping…' : 'No one is assigned to explore.',
    exploring: rs.progress >= 100 ? 'Patrolling the region (fights continue for XP and loot).' : 'Exploring…',
    combat: exp.combat?.boss ? `Battling ${boss.name}!` : 'In combat!',
    resting: 'Catching their breath before pressing on.',
  }[exp.status];

  return (
    <div class="explore">
      <div class="region-list">
        {REGIONS.map((r) => {
          const unlocked = isRegionUnlocked(state, r.id);
          const st = state.regions[r.id];
          return (
            <button
              class={`region-card ${r.id === region.id ? 'active' : ''} ${unlocked ? '' : 'locked'}`}
              disabled={!unlocked}
              onClick={() => act((s) => setExpeditionRegion(s, r.id))}
            >
              <Icon name={unlocked ? r.icon : UI.lock} color={unlocked ? r.color : undefined} class="region-icon" />
              <span class="region-name">{unlocked ? r.name : '???'}</span>
              <span class="muted small">Lv {r.level}+</span>
              {unlocked && <Bar value={st.progress} max={100} label={`${Math.floor(st.progress)}%${st.bossDefeated ? ' ✓' : ''}`} />}
            </button>
          );
        })}
      </div>

      <Panel
        title={
          <>
            <Icon name={region.icon} color={region.color} /> {region.name}
          </>
        }
      >
        <p class="muted">{region.desc}</p>
        <div class="map-progress">
          <Bar value={rs.progress} max={100} label={`${rs.progress.toFixed(1)}% explored`} />
          <div class="markers">
            {region.pois.map((p) => (
              <span
                class={`marker ${rs.discovered.includes(p.id) ? 'found' : ''}`}
                style={{ left: `${p.at}%` }}
                title={rs.discovered.includes(p.id) ? p.name : '???'}
              >
                <Icon name={rs.discovered.includes(p.id) ? p.icon : UI.unknown} color={rs.discovered.includes(p.id) ? poiColor(p) : undefined} />
              </span>
            ))}
            <span class={`marker boss ${rs.progress >= 100 ? 'found' : ''}`} style={{ left: '100%' }} title={rs.progress >= 100 ? boss.name : '???'}>
              <Icon name={rs.progress >= 100 ? boss.icon : UI.boss} color={rs.progress >= 100 ? boss.color : undefined} />
            </span>
          </div>
        </div>
        <div class="exp-status">
          <div>
            <b>Expedition:</b> {statusText}
          </div>
          <div class="muted small">
            {party.length} explorer{party.length === 1 ? '' : 's'}
            {party.length > 0 && rs.progress < 100 && ` · ${(rate * 60).toFixed(1)}% per minute · ~${fmtTime((100 - rs.progress) / rate)} to fully explore (not counting fights)`}
            {party.length > 0 && ` · an ambush every ~${fmtTime(1 / encounterRate(party))}`}
          </div>
          {party.length === 0 && <div class="warn small">Set a party member's activity to Explore to send them out.</div>}
        </div>

        {rs.progress >= 100 && !rs.bossDefeated && (
          <div class="boss-box">
            <Icon name={boss.icon} color={boss.color} class="boss-icon" />
            <div>
              <b>{boss.name}</b> <span class="muted small">Lv {region.level + 4}</span>
              <div class="muted small">The region's guardian. Defeat it to open the way onward.</div>
            </div>
            <button
              class={exp.challengeBoss ? 'danger' : 'primary'}
              disabled={exp.status === 'combat' && !!exp.combat?.boss}
              onClick={() => act((s) => setChallengeBoss(s, !s.expedition.challengeBoss))}
            >
              {exp.challengeBoss ? 'Cancel challenge' : 'Challenge!'}
            </button>
          </div>
        )}
        {rs.bossDefeated && (
          <div class="boss-box done">
            <Icon name={UI.trophy} color="#f2d479" class="boss-icon" /> {boss.name} defeated.
          </div>
        )}

        <CombatView state={state} />
      </Panel>

      <OrdersPanel state={state} act={act} />

      <Panel title="Points of interest">
        <ul class="poi-list">
          {region.pois.map((p) => {
            const found = rs.discovered.includes(p.id);
            return found ? (
              <li class={`poi poi-${p.type}`}>
                <Icon name={p.icon} color={poiColor(p)} class="poi-icon" />
                <div>
                  <b>{p.name}</b> <span class="muted small">{p.desc}</span>
                  <div class="small">{poiSummary(p)}</div>
                </div>
              </li>
            ) : (
              <li class="poi unknown">
                <Icon name={UI.unknown} class="poi-icon" />
                <div>
                  <b>Unexplored</b> <span class="muted small">Something lies around {p.at}% explored.</span>
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
