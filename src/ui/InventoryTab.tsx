import { ITEMS, ITEM_LIST } from '../data/items';
import { equip, sell } from '../engine/actions';
import type { GameState } from '../engine/types';
import { Icon, Panel, fmtNum, statText } from './components';
import type { Act } from './useGame';

export function InventoryTab(props: { state: GameState; act: Act }) {
  const { state, act } = props;
  const owned = ITEM_LIST.filter((it) => (state.inventory[it.id] ?? 0) > 0);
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
                      <td>
                        <b>{it.name}</b>
                        <div class="muted small">{statText(it.stats, it.tool) || it.desc}</div>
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
                            {state.members.map((m) => (
                              <option value={m.id}>
                                {m.name}
                                {m.equipment[it.slot!] ? ` (has ${ITEMS[m.equipment[it.slot!]!].name})` : ''}
                              </option>
                            ))}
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
