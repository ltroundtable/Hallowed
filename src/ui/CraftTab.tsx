import { ITEMS } from '../data/items';
import { RECIPES } from '../data/recipes';
import { cancelCraft, queueCraft } from '../engine/actions';
import { activeJobIndex, crafters, craftingLevel, jobBlocker } from '../engine/camp';
import { visibleRecipes } from '../engine/selectors';
import { skillSpeed } from '../engine/state';
import type { GameState, RecipeDef } from '../engine/types';
import { useState } from 'preact/hooks';
import { Bar, Icon, Item, Panel, fmtTime, itemStatText, itemTitle } from './components';
import { UI } from './uiIcons';
import type { Act } from './useGame';

function maxCraftable(state: GameState, r: RecipeDef): number {
  return Math.min(...Object.entries(r.inputs).map(([id, q]) => Math.floor((state.inventory[id] ?? 0) / q)));
}

export function CraftTab(props: { state: GameState; act: Act }) {
  const { state, act } = props;
  const crew = crafters(state);
  const speed = crew.reduce((a, m) => a + skillSpeed(state, m, 'crafting'), 0);
  const lvl = craftingLevel(state);
  const active = activeJobIndex(state);
  const [filter, setFilter] = useState('');
  const [onlyCan, setOnlyCan] = useState(false);
  const recipes = visibleRecipes(state).filter((r) => !onlyCan || maxCraftable(state, r) > 0);
  const names = [...new Set(recipes.map((r) => r.group))];
  const groups: [string, RecipeDef[]][] = names
    .filter((g) => !filter || g === filter)
    .map((g) => [g, recipes.filter((r) => r.group === g)]);

  return (
    <div class="craft">
      <Panel title="Workbench queue">
        <div class="muted small">
          Crafters: {crew.length ? crew.map((m) => m.name).join(', ') : 'none'} · best crafting level {lvl || '—'} · speed ×{speed.toFixed(2)}
        </div>
        {crew.length === 0 && state.craftQueue.length > 0 && <div class="warn small">Assign a party member to Craft to work the queue.</div>}
        {state.craftQueue.length === 0 ? (
          <p class="muted">Queue is empty. Pick recipes below.</p>
        ) : (
          <ul class="queue">
            {state.craftQueue.map((job, i) => {
              const r = RECIPES[job.recipeId];
              const why = crew.length ? jobBlocker(state, job) : null;
              return (
                <li class={i === active ? 'active' : ''}>
                  <span>
                    <Icon name={ITEMS[r.output].icon} color={ITEMS[r.output].color} /> {ITEMS[r.output].name} ×{job.remaining}
                    {why && <span class="warn small"> · {why}</span>}
                  </span>
                  {i === active ? <Bar kind="craft" value={job.progress} max={r.time} /> : <span />}
                  <button class="tiny" onClick={() => act((s) => cancelCraft(s, i))}>
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <div class="craft-filter small">
        <select class="tiny-select" value={filter} onChange={(e) => setFilter((e.currentTarget as HTMLSelectElement).value)}>
          <option value="">All recipe groups ({recipes.length})</option>
          {[...new Set(visibleRecipes(state).map((r) => r.group))].map((g) => (
            <option value={g}>{g}</option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={onlyCan} onChange={(e) => setOnlyCan((e.currentTarget as HTMLInputElement).checked)} /> Only what I can make now
        </label>
        <span class="muted">Smithing trains Strength, woodworking Dexterity, cooking Charisma, salves and infusions Intellect.</span>
      </div>
      {recipes.length === 0 && (
        <Panel title="Recipes">
          <p class="muted">You don't know any recipes yet. Gather or loot materials and recipes that use them will appear.</p>
        </Panel>
      )}
      {groups
        .filter(([, list]) => list.length)
        .map(([title, list]) => (
          <Panel title={title}>
            <div class="recipe-grid">
              {list.map((r) => {
                const out = ITEMS[r.output];
                const can = maxCraftable(state, r);
                const tooHard = lvl > 0 && r.level > lvl;
                return (
                  <div class={`recipe ${can > 0 ? 'can' : ''}`}>
                    <div class="recipe-head" title={itemTitle(out)}>
                      <Icon name={out.icon} color={out.color} class="recipe-icon" />
                      <div>
                        <b>
                          {out.name}
                          {r.qty > 1 && ` ×${r.qty}`}
                        </b>
                        <div class="muted small">
                          {itemStatText(out) || out.desc}
                        </div>
                      </div>
                    </div>
                    <div class="inputs">
                      {Object.entries(r.inputs).map(([id, q]) =>
                        state.seen.includes(id) ? <Item id={id} need={q} have={state.inventory[id] ?? 0} /> : (
                          <span class="item-chip short">
                            <Icon name={UI.unknown} /> Unknown material ×{q}
                          </span>
                        ),
                      )}
                    </div>
                    <div class="recipe-foot small">
                      <span class={tooHard ? 'warn' : 'muted'}>
                        Crafting {r.level} · {fmtTime(r.time / Math.max(speed, 1))}
                      </span>
                      <span class="btns">
                        <button class="tiny" onClick={() => act((s) => queueCraft(s, r.id, 1))}>+1</button>
                        <button class="tiny" onClick={() => act((s) => queueCraft(s, r.id, 5))}>+5</button>
                        <button class="tiny" disabled={can < 1} onClick={() => act((s) => queueCraft(s, r.id, Math.max(1, can)))}>
                          +Max
                        </button>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        ))}
    </div>
  );
}
