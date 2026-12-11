// Everything about one hero: combat stats, attributes, gear, the class ladder, tactics and skills.
import { useState } from 'preact/hooks';
import { ABILITIES, SONGS } from '../data/abilities';
import { ATTRIBUTE_LIST } from '../data/attributes';
import { CLASSES, LADDER, PASSIVE_LEVELS, SKILL_PASSIVE_LEVELS, SPEC_LEVELS, UPGRADE_LEVELS, ACTIVE_LEVELS, tacticSlots } from '../data/classes';
import { ITEMS } from '../data/items';
import { REGIONS } from '../data/regions';
import { SPECS } from '../data/specs';
import { CONDITIONS, FOCUS_RULES } from '../data/tactics';
import { WEAPON_BASES } from '../data/weapons';
import {
  equip, pickPassiveUpgrade, pickSpec, pickUpgrade, resetTactics, setGrip, setQuarryRule, setSongs, setTactics, unequip,
} from '../engine/actions';
import { activeTactics, attrXpToNext, actionKnown, SKILLS, skillPassive, skillSpeed, skillXpToNext } from '../engine/state';
import { combatLevel, equipBlocker, heroProfile, setCount, setSlots, specActive, specChoiceDue } from '../engine/stats';
import type { ConditionId, EquipSlot, FocusRule, GameState, Member, Tactic } from '../engine/types';
import { Bar, Icon, itemStatText, itemTitle, weightsText } from './components';
import type { Act } from './useGame';

type Section = 'stats' | 'gear' | 'ladder' | 'tactics' | 'skills';
const SECTIONS: [Section, string][] = [
  ['stats', 'Stats'],
  ['gear', 'Gear'],
  ['ladder', 'Ladder'],
  ['tactics', 'Tactics'],
  ['skills', 'Skills'],
];

/** True when the hero has a ladder choice waiting. */
export function choiceWaiting(m: Member): boolean {
  if (specChoiceDue(m)) return true;
  if (UPGRADE_LEVELS.some((lvl, i) => m.level >= lvl && !m.picks.upgrades[i])) return true;
  return m.level >= 95 && !m.picks.passiveUpgrade;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

function StatsSection(props: { m: Member }) {
  const { m } = props;
  const p = heroProfile(m);
  const held = p.main;
  const hit = (held ? held.dmg : 2) + p.scale;
  const interval = (held?.interval ?? 1.7) / (held && held.base.style === 'magic' && held.base.reach === 'ranged' ? p.castSpeed : p.attackSpeed);
  const cls = CLASSES[m.classId];
  const rows: [string, string, string][] = [
    ['Basic attack', `${hit.toFixed(1)} every ${interval.toFixed(2)}s`, `${held ? held.base.name : 'Fists'}: tier damage + scaling from ${weightsText(cls.weights)} (class) and ${weightsText(held?.weights ?? { str: 0.5, dex: 0.5 })} (weapon)`],
    ['Style', `${p.style} · ${p.reach}`, 'The weapon sets the triangle: melee beats ranged, ranged beats magic, magic beats melee (±15%).'],
    ['Spell power', p.spellPower.toFixed(1), 'Casting weapon power + weighted attributes + 0.2 per Intellect.'],
    ['Healing power', p.healPower.toFixed(1), 'Casting weapon healing + 0.8 per Awareness.'],
    ['Crit', `${pct(p.crit)} for ×${p.critDmg.toFixed(2)}`, 'Chance from Awareness ⅔ / Dexterity ⅓; damage from Strength.'],
    ['Accuracy / evasion', `${p.accuracy.toFixed(0)} / ${p.evasion.toFixed(0)}`, 'Hit chance = 92% + 0.4% per point of accuracy over the target’s evasion (60–99%). Magic can’t be dodged.'],
    ['Armour / magic resist', `${p.armour.toFixed(0)} / ${p.mr.toFixed(0)}`, 'Damage × 100 ÷ (100 + armour − attacker’s pen).'],
    ['Armour / magic pen', `${p.armourPen.toFixed(1)} / ${p.magicPen.toFixed(1)}`, 'Armour pen: STR ⅔ / DEX ⅓. Magic pen: AWA ⅔ / INT ⅓.'],
    ['Haste', `cast ×${p.castSpeed.toFixed(2)} · cooldowns ×${p.cdMult.toFixed(2)}`, 'Dexterity ½ / Intellect ½.'],
    ['Tenacity', p.tenacity.toFixed(0), 'Endurance ½ / Charisma ½: resists and shortens control effects.'],
    ['Threat', `×${p.threat.toFixed(2)} · holds ${p.hold}`, 'How much enemies want to attack this hero, and how many melee attackers it can hold.'],
    ['Regeneration', `${p.regen.toFixed(2)} HP/s in fights`, 'Endurance.'],
  ];
  if (p.shield) rows.splice(7, 0, ['Block', `${pct(p.shield.chance)} for ${pct(p.shield.strength)}`, 'Shield block chance and how much of the hit it stops.']);
  return (
    <div>
      <table class="stat-table small">
        <tbody>
          {rows.map(([k, v, t]) => (
            <tr title={t}>
              <td class="muted">{k}</td>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {m.picks.specs.length > 0 && (
        <>
          <h4>Specialisations</h4>
          {m.picks.specs.map((id) => {
            const sp = SPECS[id];
            const on = specActive(id, p.main, p.offItem, p.armourWeight);
            return (
              <div class={`small ${on ? '' : 'muted'}`} title={sp.desc}>
                <Icon name={sp.icon} /> <b>{sp.name}</b>
                {m.picks.specUpgraded && m.picks.specs[0] === id && ' (upgraded)'}
                {!on && ` — inactive: needs ${sp.needs}`}
              </div>
            );
          })}
        </>
      )}
      <h4>Attributes</h4>
      {ATTRIBUTE_LIST.map((a) => {
        const s = m.attributes[a.id];
        const bonus = cls.bonusXp[a.id];
        return (
          <div class="skill-row attr-row" title={`${a.desc}\nTrained by: ${a.trainedBy}`}>
            <span class="skill-name">
              <Icon name={a.icon} color={a.color} /> {a.name}
              {cls.main === a.id ? ' ★' : bonus ? ' +' : ''}
            </span>
            <span class="skill-lvl">{s.level}</span>
            <Bar kind="xp" value={s.xp} max={attrXpToNext(s.level)} />
            <span class="muted small">{Math.floor(s.xp)}/{attrXpToNext(s.level)}</span>
          </div>
        );
      })}
      <p class="muted small">★ main attribute (its XP also counts 1.5× toward class XP) · + bonus XP from the class.</p>
    </div>
  );
}

function SlotRow(props: { state: GameState; m: Member; slot: EquipSlot; label: string; act: Act; set?: number }) {
  const { state, m, slot, label, act, set } = props;
  const cur = m.equipment[slot];
  const options = Object.keys(state.inventory).filter((id) => ITEMS[id]?.slot && !equipBlocker(m, ITEMS[id], slot));
  const blocked = Object.keys(state.inventory).filter((id) => ITEMS[id]?.slot && ITEMS[id].slot !== 'tool' && equipBlocker(m, ITEMS[id], slot) && (slot === 'armor') === (ITEMS[id].slot === 'armor')).length;
  const base = cur && ITEMS[cur].weapon ? WEAPON_BASES[ITEMS[cur].weapon!.base] : null;
  const two = set !== undefined && m.twoHand[set];
  return (
    <div class="equip-row">
      <span class="slot-name">{label}</span>
      {cur ? (
        <span class="equip-cur" title={itemTitle(ITEMS[cur])}>
          <Icon name={ITEMS[cur].icon} color={ITEMS[cur].color} /> {ITEMS[cur].name}
          <button class="tiny" title="Unequip" onClick={() => act((s) => unequip(s, m.id, slot))}>✕</button>
        </span>
      ) : (
        <span class="muted">—</span>
      )}
      {base?.hands === 'versatile' && set !== undefined && (
        <button class="tiny" title={base.twoHand ? `Two hands: ${weightsText(base.twoHand.weights)}, ×${base.twoHand.dmg} damage, ${base.twoHand.interval}s` : ''} onClick={() => act((s) => setGrip(s, m.id, set, !two))}>
          {two ? 'Two hands' : 'One hand'}
        </button>
      )}
      {options.length > 0 && (
        <select class="tiny-select" value="" onChange={(e) => act((s) => equip(s, m.id, (e.currentTarget as HTMLSelectElement).value, slot))}>
          <option value="">Equip…</option>
          {options.map((id) => (
            <option value={id} title={itemTitle(ITEMS[id])}>
              {ITEMS[id].name} — {itemStatText(ITEMS[id])}
            </option>
          ))}
        </select>
      )}
      {options.length === 0 && blocked > 0 && <span class="muted small">({blocked} in the pack can’t go here)</span>}
    </div>
  );
}

function GearSection(props: { state: GameState; m: Member; act: Act }) {
  const { state, m, act } = props;
  const cls = CLASSES[m.classId];
  const sets = setCount(m);
  return (
    <div>
      <p class="muted small">
        {cls.name}s use {cls.weapons.join(', ')} and {cls.armour.join('/')} armour.
        {sets > 1 && ' Arsenal: tactics swap between weapon sets mid-fight.'}
      </p>
      {Array.from({ length: sets }, (_, i) => {
        const [ms, os] = setSlots(i);
        return (
          <div class={`weapon-set ${m.activeSet === i ? 'active' : ''}`}>
            {sets > 1 && <div class="muted small">Set {i + 1}{m.activeSet === i ? ' (in hand)' : ''}</div>}
            <SlotRow state={state} m={m} slot={ms} label="Main" set={i} act={act} />
            <SlotRow state={state} m={m} slot={os} label="Off" act={act} />
          </div>
        );
      })}
      <SlotRow state={state} m={m} slot="armor" label="Armour" act={act} />
      <SlotRow state={state} m={m} slot="tool" label="Tool" act={act} />
      {m.equipment.main && <p class="muted small">{ITEMS[m.equipment.main] && itemTitle(ITEMS[m.equipment.main]).split('\n').slice(2).join(' ')}</p>}
    </div>
  );
}

function LadderSection(props: { m: Member; act: Act }) {
  const { m, act } = props;
  const cls = CLASSES[m.classId];
  const due = specChoiceDue(m);
  return (
    <div class="ladder">
      <div class="small" title={cls.signature.desc}>
        <b>Signature — {cls.signature.name}:</b> <span class="muted">{cls.signature.desc}</span>
      </div>
      {LADDER.map((step) => {
        const reached = m.level >= step.level;
        let title = '';
        let body: preact.ComponentChildren = null;
        switch (step.kind) {
          case 'active': {
            const ab = ABILITIES[cls.actives[step.index]];
            title = `Active: ${ab.name}`;
            body = <span class="muted">{ab.desc} ({ab.cast ? `${ab.cast}s cast, ` : ''}{ab.cooldown}s cooldown)</span>;
            break;
          }
          case 'upgrade': {
            const ab = ABILITIES[cls.actives[step.index]];
            const picked = m.picks.upgrades[step.index];
            title = `Upgrade: ${ab.name}`;
            body = picked ? (
              <span>{ab.upgrades.find((u) => u.id === picked)?.name}: <span class="muted">{ab.upgrades.find((u) => u.id === picked)?.desc}</span></span>
            ) : reached ? (
              <span class="choice">
                {ab.upgrades.map((u) => (
                  <button class="tiny primary" title={u.desc} onClick={() => act((s) => pickUpgrade(s, m.id, step.index, u.id))}>
                    {u.name}
                  </button>
                ))}
                <span class="muted"> {ab.upgrades.map((u) => `${u.name}: ${u.desc}`).join(' / ')}</span>
              </span>
            ) : (
              <span class="muted">{ab.upgrades.map((u) => u.name).join(' or ')}</span>
            );
            break;
          }
          case 'spec': {
            const n = SPEC_LEVELS.indexOf(step.level);
            title = `Specialisation ${n + 1}`;
            const mine = n === 0 ? m.picks.specs[0] : null;
            const isDue = reached && ((n === 0 && due === 'first') || (n === 1 && due === 'second') || (n === 2 && due === 'third'));
            if (isDue) {
              const free = cls.specs.filter((id) => !m.picks.specs.includes(id));
              body = (
                <span class="choice">
                  {n > 0 && !m.picks.specUpgraded && (
                    <button class="tiny primary" title={SPECS[m.picks.specs[0]]?.upgradeDesc} onClick={() => act((s) => pickSpec(s, m.id, 'upgrade'))}>
                      Upgrade {SPECS[m.picks.specs[0]]?.name}
                    </button>
                  )}
                  {(n === 0 || m.picks.specs.length < 2) && (
                    <select class="tiny-select" value="" onChange={(e) => act((s) => pickSpec(s, m.id, (e.currentTarget as HTMLSelectElement).value))}>
                      <option value="">Pick a specialisation…</option>
                      {free.map((id) => (
                        <option value={id} title={`${SPECS[id].desc}\nUpgrade: ${SPECS[id].upgradeDesc}`}>
                          {SPECS[id].name} — {SPECS[id].desc}
                        </option>
                      ))}
                    </select>
                  )}
                </span>
              );
            } else if (mine) {
              body = <span>{SPECS[mine].name}: <span class="muted">{SPECS[mine].desc}</span></span>;
            } else if (reached) {
              // The ladder doesn't record which of 45/65 did which, so both show what was chosen.
              const parts = [
                m.picks.specUpgraded ? `${SPECS[m.picks.specs[0]]?.name} upgraded: ${SPECS[m.picks.specs[0]]?.upgradeDesc}` : '',
                m.picks.specs[1] ? `${SPECS[m.picks.specs[1]].name}: ${SPECS[m.picks.specs[1]].desc}` : '',
              ].filter(Boolean);
              body = <span class="muted">{parts.join(' · ')}</span>;
            } else {
              body = <span class="muted">{n === 0 ? 'Choose one of ' + cls.specs.length : 'Upgrade the first, or pick a second'}</span>;
            }
            break;
          }
          case 'passive': {
            const p = cls.passives[step.index];
            title = `Passive: ${p.name}`;
            body = <span class="muted">{p.desc}</span>;
            break;
          }
          case 'skill': {
            const p = cls.skillPassives[step.index];
            title = `Skill passive: ${p.name}`;
            const v = skillPassive(m, p.id);
            body = (
              <span class="muted">
                {p.desc}: +{Math.round((reached ? v : p.base) * 100)}%{p.id === 'campfire_tales' ? ' (XP/s ×100)' : ''}, growing each level
                {!p.live && ' — that skill isn’t in the game yet'}
              </span>
            );
            break;
          }
          case 'capstone':
            title = `Capstone: ${cls.capstone.name}`;
            body = <span class="muted">{cls.capstone.desc}</span>;
            break;
          case 'passive_upgrade': {
            title = 'Passive upgrade';
            const picked = m.picks.passiveUpgrade;
            body = picked ? (
              <span>{cls.passives.find((p) => p.id === picked)?.upgrade?.desc}</span>
            ) : reached ? (
              <span class="choice">
                {cls.passives.map((p, i) => (
                  <button class="tiny primary" disabled={m.level < PASSIVE_LEVELS[i]} title={p.upgrade?.desc} onClick={() => act((s) => pickPassiveUpgrade(s, m.id, p.id))}>
                    {p.name}
                  </button>
                ))}
              </span>
            ) : (
              <span class="muted">Upgrade one combat passive.</span>
            );
            break;
          }
          case 'capstone_upgrade':
            title = `Capstone upgrade: ${cls.capstone.upgradeName}`;
            body = <span class="muted">{cls.capstone.upgradeDesc}</span>;
            break;
        }
        return (
          <div class={`ladder-step small ${reached ? 'reached' : 'locked'}`}>
            <span class="ladder-lvl">{step.level}</span>
            <div>
              <b>{title}</b> {body}
            </div>
          </div>
        );
      })}
      <p class="muted small">Actives at {ACTIVE_LEVELS.join(', ')} · upgrades at {UPGRADE_LEVELS.join(', ')} · passives at {PASSIVE_LEVELS.join(', ')} · skill passives at {SKILL_PASSIVE_LEVELS.join(', ')}.</p>
    </div>
  );
}

function actionLabel(a: string): string {
  if (a === 'swap:next') return 'Swap weapon set';
  if (a.startsWith('swap:')) return `Swap to set ${Number(a.slice(5)) + 1}`;
  if (a.startsWith('song:')) return `Play ${SONGS[a.slice(5)]?.name ?? a}`;
  if (a.startsWith('ammo:')) return `Load ${ITEMS[a.slice(5)]?.name ?? a}`;
  return ABILITIES[a]?.name ?? a;
}

function TacticsSection(props: { state: GameState; m: Member; act: Act }) {
  const { state, m, act } = props;
  const cls = CLASSES[m.classId];
  const slots = tacticSlots(m.level);
  const list = activeTactics(m);
  const actions = [
    ...cls.actives.filter((a) => actionKnown(m, a)),
    ...(setCount(m) > 1 ? ['swap:next'] : []),
    ...(m.classId === 'songweaver' ? Object.keys(SONGS).filter((s) => actionKnown(m, `song:${s}`)).map((s) => `song:${s}`) : []),
    ...Object.keys(state.inventory).filter((id) => ITEMS[id]?.ammo).map((id) => `ammo:${id}`),
  ];
  const save = (next: Tactic[]) => act((s) => setTactics(s, m.id, next));
  const unlocked = (c: ConditionId) => !CONDITIONS[c].unlock || bossBeaten(state, CONDITIONS[c].unlock!);
  return (
    <div class="tactics">
      <p class="muted small">
        Checked top to bottom whenever the hero is free; the first rule whose condition holds and whose action is ready is used. {list.length}/{slots} slots
        {m.tacticsAuto ? ' · following class defaults' : ''}.
      </p>
      {list.map((t, i) => (
        <div class="tactic-row">
          <span class="muted small">{i + 1}.</span>
          <select class="tiny-select" value={t.cond} onChange={(e) => save(list.map((x, j) => (j === i ? { ...x, cond: (e.currentTarget as HTMLSelectElement).value as ConditionId } : x)))}>
            {(Object.keys(CONDITIONS) as ConditionId[]).map((c) => (
              <option value={c} disabled={!unlocked(c)} title={CONDITIONS[c].desc}>
                {CONDITIONS[c].name}{unlocked(c) ? '' : ' (locked)'}
              </option>
            ))}
          </select>
          <span class="muted small">→</span>
          <select class="tiny-select" value={t.action} onChange={(e) => save(list.map((x, j) => (j === i ? { ...x, action: (e.currentTarget as HTMLSelectElement).value } : x)))}>
            {[...new Set([t.action, ...actions])].map((a) => (
              <option value={a}>{actionLabel(a)}</option>
            ))}
          </select>
          <button class="tiny" disabled={i === 0} onClick={() => save(list.map((x, j) => (j === i - 1 ? list[i] : j === i ? list[i - 1] : x)))}>↑</button>
          <button class="tiny" disabled={i === list.length - 1} onClick={() => save(list.map((x, j) => (j === i + 1 ? list[i] : j === i ? list[i + 1] : x)))}>↓</button>
          <button class="tiny" onClick={() => save(list.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <div class="btn-row">
        <button class="tiny" disabled={list.length >= slots || actions.length === 0} onClick={() => save([...list, { cond: 'always', action: actions[0] }])}>
          + Add rule
        </button>
        <button class="tiny" disabled={m.tacticsAuto} onClick={() => act((s) => resetTactics(s, m.id))}>
          Reset to class defaults
        </button>
      </div>
      {m.classId === 'scout' && (
        <div class="equip-row">
          <span class="muted small">Quarry:</span>
          <select class="tiny-select" value={m.quarryRule} onChange={(e) => act((s) => setQuarryRule(s, m.id, (e.currentTarget as HTMLSelectElement).value as FocusRule))}>
            {(Object.keys(FOCUS_RULES) as FocusRule[]).filter((r) => r !== 'none').map((r) => (
              <option value={r}>{FOCUS_RULES[r]}</option>
            ))}
          </select>
        </div>
      )}
      {m.classId === 'songweaver' && (
        <div class="equip-row">
          <span class="muted small">Opening song:</span>
          <select class="tiny-select" value={m.song} onChange={(e) => act((s) => setSongs(s, m.id, (e.currentTarget as HTMLSelectElement).value, m.song2))}>
            {Object.values(SONGS).filter((s) => m.level >= s.unlock).map((s) => (
              <option value={s.id}>{s.name}</option>
            ))}
          </select>
          <span class="muted small">Second song (Duet, 75):</span>
          <select class="tiny-select" value={m.song2} onChange={(e) => act((s) => setSongs(s, m.id, m.song, (e.currentTarget as HTMLSelectElement).value))}>
            {Object.values(SONGS).filter((s) => m.level >= s.unlock).map((s) => (
              <option value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}

/** Some conditions unlock when a region's guardian falls. */
function bossBeaten(state: GameState, bossId: string): boolean {
  return REGIONS.some((r) => r.boss === bossId && state.regions[r.id].bossDefeated);
}

function SkillsSection(props: { state: GameState; m: Member }) {
  const { state, m } = props;
  return (
    <div>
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

export function HeroDetail(props: { state: GameState; m: Member; act: Act }) {
  const { state, m, act } = props;
  const [section, setSection] = useState<Section>('stats');
  return (
    <div class="member-detail" onClick={(e) => e.stopPropagation()}>
      <p class="muted small">
        {CLASSES[m.classId].desc} Combat level {combatLevel(m)} = 60% class level + 40% average attribute.
      </p>
      <nav class="subtabs">
        {SECTIONS.map(([id, label]) => (
          <button class={`tiny ${section === id ? 'active' : ''}`} onClick={() => setSection(id)}>
            {label}
            {id === 'ladder' && choiceWaiting(m) && ' •'}
          </button>
        ))}
      </nav>
      {section === 'stats' && <StatsSection m={m} />}
      {section === 'gear' && <GearSection state={state} m={m} act={act} />}
      {section === 'ladder' && <LadderSection m={m} act={act} />}
      {section === 'tactics' && <TacticsSection state={state} m={m} act={act} />}
      {section === 'skills' && <SkillsSection state={state} m={m} />}
    </div>
  );
}
