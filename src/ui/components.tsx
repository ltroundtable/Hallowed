import type { ComponentChildren } from 'preact';
import { ARMOUR_BASES } from '../data/armour';
import { ATTRIBUTES } from '../data/attributes';
import { B } from '../data/balance';
import { ITEMS } from '../data/items';
import { FAMILY_NAMES, gripOf, WEAPON_BASES } from '../data/weapons';
import type { AttributeId, ItemDef, Weights } from '../engine/types';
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

export function Bar(props: { value: number; max: number; kind?: 'hp' | 'xp' | 'progress' | 'enemy' | 'craft' | 'swing' | 'cast'; label?: string }) {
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

/** "STR 60% · DEX 40%". */
export function weightsText(w: Weights): string {
  return (Object.entries(w) as [AttributeId, number][])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([a, v]) => `${ATTRIBUTES[a].short} ${Math.round(v * 100)}%`)
    .join(' · ');
}

const HANDS: Record<string, string> = { one: 'one-handed', two: 'two-handed', versatile: 'versatile', off: 'off hand', pair: 'pair' };

/** Weapon line: family, grip, damage types, base damage, speed and attribute weights. */
export function weaponText(it?: ItemDef, twoHand = false): string {
  if (!it?.weapon) return '';
  const base = WEAPON_BASES[it.weapon.base];
  const g = gripOf(base, twoHand);
  const tier = it.weapon.tier;
  const bonus = it.weapon.bonus ?? 1;
  const types = (it.weapon.element ? base.types.map((t) => (t === 'force' ? it.weapon!.element! : t)) : base.types).join('/');
  const parts = [`${FAMILY_NAMES[base.family]} (${HANDS[base.hands]}, ${base.style})`];
  if (base.block) parts.push(`blocks ${Math.round(base.block.chance * 100)}% for ${Math.round(base.block.strength * 100)}%`);
  if (!base.noAttack && !base.block) parts.push(`${(B.tierDamage[tier] * g.dmg * bonus).toFixed(1)} ${types} every ${g.interval.toFixed(1)}s`);
  if (base.spell) parts.push(`spell ${(base.spell * B.tierPower[tier] * bonus).toFixed(1)}`);
  if (base.heal) parts.push(`heal ${(base.heal * B.tierPower[tier] * bonus).toFixed(1)}`);
  parts.push(weightsText(g.weights));
  return parts.join(' · ');
}

export function armourText(it?: ItemDef): string {
  if (!it?.armour) return '';
  const base = ARMOUR_BASES[it.armour.base];
  const t = B.tierArmour[it.armour.tier] * (it.armour.bonus ?? 1);
  return `${base.weight} armour · ${Math.round(base.armour * t)} armour · ${Math.round(base.mr * t)} magic resist`;
}

export function traitText(it?: ItemDef): string {
  const base = it?.weapon ? WEAPON_BASES[it.weapon.base] : it?.armour ? ARMOUR_BASES[it.armour.base] : null;
  return base && base.trait !== 'none' && base.traitName ? `${base.traitName}: ${base.traitDesc}` : '';
}

export function reqText(it?: ItemDef): string {
  return it?.req ? `Needs ${it.req.attrs.map((a) => ATTRIBUTES[a].short).join(' or ')} ${it.req.value}` : '';
}

/** Everything worth knowing about an item in one line. */
export function itemStatText(it?: ItemDef): string {
  if (!it) return '';
  const tool = it.tool ? `${it.tool.skill} ×${it.tool.mult}` : '';
  return [weaponText(it), armourText(it), tool, reqText(it)].filter(Boolean).join(' · ');
}

/** Item tooltip: stats, trait and description. */
export function itemTitle(it?: ItemDef): string {
  if (!it) return '';
  return [it.name, itemStatText(it), traitText(it), it.desc].filter(Boolean).join('\n');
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
