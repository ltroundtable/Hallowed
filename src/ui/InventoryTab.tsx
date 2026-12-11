import { ITEMS } from '../data/items';
import { defaultSlot, equip, sell } from '../engine/actions';
import { equipBlocker } from '../engine/stats';
import type { GameState } from '../engine/types';
import { Icon, Panel, fmtNum, itemStatText, itemTitle } from './components';
import type { Act } from './useGame';

export function InventoryTab(props: { state: GameState; act: Act }) {
  const { state, act } = props;
  // Iterate the inventory itself so elemental variants (id@element) show up too.
  const owned = Object.keys(state.inventory)
    .filter((id) => ITEMS[id] && state.inventory[id] > 0)
    .map((id) => ITEMS[id])
    .sort((a, b) => a.name.localeCompare(b.name));
  const kinds: [string, typeof owned][] = [
    ['Equipment', owned.filter((i) => i.kind === 'equipment')],
    ['Consumables', owned.filter((i) => i.kind === 'consumable')],
    ['Materials', owned.filter((i) => i.kind === 'resource')],
  ];
  if (owned.length === 0) {
    return (
      <Panel title="Inventory">
        <p class="muted">Empty. Gather, fight and explore to fill it.</p>
      </Panel>
    );
  }
  return (
    <div>
      {kinds
        .filter(([, l]) => l.length)
        .map(([title, list]) => (
          <Panel title={title}>
            <table class="inv">
              <tbody>
                {list.map((it) => {
                  const q = state.inventory[it.id];
                  return (
                    <tr>
                      <td class="inv-icon">
                        <Icon name={it.icon} color={it.color} />
                      </td>
                      <td title={itemTitle(it)}>
                        <b>{it.name}</b>
                        <div class="muted small">{itemStatText(it) || it.desc}</div>
                      </td>
                      <td class="num">×{fmtNum(q)}</td>
                      <td class="num muted small">{it.value}g</td>
                      <td class="actions">
                        {it.slot && (
                          <select
                            class="tiny-select"
                            value=""
                            onChange={(e) => act((s) => equip(s, Number((e.currentTarget as HTMLSelectElement).value), it.id))}
                          >
                            <option value="">Equip on…</option>
                            {state.members.map((m) => {
                              const slot = defaultSlot(m, it.id);
                              const why = slot ? equipBlocker(m, it, slot) : 'Can’t equip that.';
                              const cur = slot ? m.equipment[slot] : undefined;
                              return (
                                <option value={m.id} disabled={!!why}>
                                  {m.name}
                                  {why ? ` — ${why}` : cur ? ` (has ${ITEMS[cur].name})` : ''}
                                </option>
                              );
                            })}
                          </select>
                        )}
                        <button class="tiny" onClick={() => act((s) => sell(s, it.id, 1))}>Sell 1</button>
                        <button class="tiny" onClick={() => act((s) => sell(s, it.id, q))}>Sell all</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Panel>
        ))}
    </div>
  );
}
