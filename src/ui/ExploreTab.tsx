import { CLASSES } from '../data/classes';
import { ENEMIES } from '../data/enemies';
import { ITEMS } from '../data/items';
import { REGIONS, REGION_MAP } from '../data/regions';
import { setChallengeBoss, setExpeditionRegion } from '../engine/actions';
import { combatParty } from '../engine/combat';
import { exploreRate, explorers } from '../engine/explore';
import { isRegionUnlocked, memberStats } from '../engine/state';
import type { GameState, PoiDef } from '../engine/types';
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

function CombatView(props: { state: GameState }) {
  const { state } = props;
  const c = state.expedition.combat;
  if (!c) return null;
  const party = combatParty(state, c);
  return (
    <div class={`combat ${c.boss ? 'boss' : ''}`}>
      <div class="combat-sides">
        <div class="side">
          {party.map((m) => {
            const st = memberStats(m);
            return (
              <div class="unit">
                <span>
                  <Icon name={CLASSES[m.classId].icon} color={CLASSES[m.classId].color} /> {m.name}
                </span>
                <Bar kind="hp" value={m.hp} max={st.maxHp} label={`${Math.ceil(m.hp)}`} />
              </div>
            );
          })}
        </div>
        <div class="vs">VS</div>
        <div class="side">
          {c.enemies.map((e) => (
            <div class="unit">
              <span>
                <Icon name={e.icon} color={ENEMIES[e.defId]?.color} /> {e.name} <span class="muted small">Lv{e.level}</span>
              </span>
              <Bar kind="enemy" value={e.hp} max={e.maxHp} label={`${Math.max(0, Math.ceil(e.hp))}`} />
            </div>
          ))}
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

export function ExploreTab(props: { state: GameState; act: Act }) {
  const { state, act } = props;
  const exp = state.expedition;
  const region = REGION_MAP[exp.regionId];
  const rs = state.regions[region.id];
  const party = explorers(state);
  const rate = exploreRate(state, party.length, region);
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
