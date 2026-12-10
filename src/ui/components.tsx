import type { ComponentChildren } from 'preact';
import { ITEMS } from '../data/items';
import { ATTRIBUTES, WEAPON_TYPES } from '../data/attributes';
import type { ItemDef, Stats } from '../engine/types';
import { ICONS } from './icons.generated';

/** A game-icons.net icon, tinted with `color` (defaults to the text colour). Unknown names render as text. */
export function Icon(props: { name: string; color?: string; class?: string; title?: string }) {
  const body = ICONS[props.name];
  if (!body) return <span class={`gi-text ${props.class ?? ''}`}>{props.name}</span>;
  return (
    <svg
      class={`gi ${props.class ?? ''}`}
      viewBox="0 0 512 512"
      style={props.color ? { color: props.color } : undefined}
      role={props.title ? 'img' : undefined}
      aria-hidden={props.title ? undefined : 'true'}
      aria-label={props.title}
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}

export function ItemIcon(props: { id: string; class?: string }) {
  const it = ITEMS[props.id];
  return it ? <Icon name={it.icon} color={it.color} class={props.class} /> : null;
}

export function fmtTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

export function fmtNum(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
  return Math.floor(n).toLocaleString();
}

export function Bar(props: { value: number; max: number; kind?: 'hp' | 'xp' | 'progress' | 'enemy' | 'craft'; label?: string }) {
  const pct = props.max > 0 ? Math.max(0, Math.min(100, (props.value / props.max) * 100)) : 0;
  return (
    <div class={`bar bar-${props.kind ?? 'progress'}`}>
      <div class="bar-fill" style={{ width: `${pct}%` }} />
      {props.label !== undefined && <span class="bar-label">{props.label}</span>}
    </div>
  );
}

export function Item(props: { id: string; qty?: number; need?: number; have?: number }) {
  const it = ITEMS[props.id];
  if (!it) return null;
  const short = props.need !== undefined && (props.have ?? 0) < props.need;
  return (
    <span class={`item-chip ${short ? 'short' : ''}`} title={it.desc ?? it.name}>
      <Icon name={it.icon} color={it.color} />
      {props.need !== undefined ? (
        <span>
          {it.name} <b>{fmtNum(props.have ?? 0)}/{props.need}</b>
        </span>
      ) : (
        <span>
          {it.name}
          {props.qty !== undefined && <b> ×{fmtNum(props.qty)}</b>}
        </span>
      )}
    </span>
  );
}

export function statText(st?: Stats, tool?: { skill: string; mult: number }): string {
  const parts: string[] = [];
  if (st?.atk) parts.push(`+${st.atk} ATK`);
  if (st?.def) parts.push(`+${st.def} DEF`);
  if (st?.hp) parts.push(`+${st.hp} HP`);
  if (st?.spd) parts.push(`+${Math.round(st.spd * 100)}% SPD`);
  if (st?.crit) parts.push(`+${Math.round(st.crit * 100)}% CRIT`);
  if (tool) parts.push(`${tool.skill} ×${tool.mult}`);
  return parts.join(', ');
}

/** Weapon line: type, the attribute it attacks with, and its base damage. */
export function weaponText(it?: ItemDef): string {
  if (!it?.weapon) return '';
  const type = WEAPON_TYPES[it.weapon.type];
  const attr = type.attribute ? ATTRIBUTES[type.attribute] : null;
  const parts = [type.name];
  if (attr) parts.push(attr.name, `${it.weapon.damage} dmg`);
  if (type.speed !== 1) parts.push(`${type.speed < 1 ? 'slow' : 'fast'} ×${type.speed}`);
  return parts.join(' · ');
}

/** Everything worth knowing about an equippable item in one line. */
export function itemStatText(it?: ItemDef): string {
  if (!it) return '';
  return [weaponText(it), statText(it.stats, it.tool)].filter(Boolean).join(', ');
}

export function Panel(props: { title?: ComponentChildren; children: ComponentChildren; class?: string; actions?: ComponentChildren }) {
  return (
    <section class={`panel ${props.class ?? ''}`}>
      {(props.title || props.actions) && (
        <header class="panel-head">
          <h2>{props.title}</h2>
          {props.actions}
        </header>
      )}
      {props.children}
    </section>
  );
}
