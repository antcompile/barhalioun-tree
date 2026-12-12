import { actions, rootsFor, type State, type Store } from '../state/store';
import { t } from '../i18n';
import { shownName, yearsText } from '../tree/metrics';
import { Icon } from './Icon';
import { MiniSymbol } from './MiniSymbol';

export function OutlineList({ store, state }: { store: Store; state: State }) {
  const index = state.index!;
  if (!state.familyId) return null;
  const roots = rootsFor(index, state.familyId);
  if (!roots.length) return null;

  const row = (id: string) => {
    const p = index.byId.get(id);
    if (!p) return null;
    const open = state.expanded.has(id);
    const years = yearsText(p);
    return (
      <li key={id}>
        <div class="outline-row">
          <button
            type="button"
            class="person-link"
            aria-current={state.selection === id ? 'true' : undefined}
            onClick={() => actions.select(store, id)}
          >
            <MiniSymbol person={p} />
            <span dir="auto">{shownName(p, state.nameMode)}</span>
            {years && <span class="years-inline">{years}</span>}
          </button>
          {p.childIds.length > 0 && (
            <button
              type="button"
              class="icon-button"
              aria-expanded={open}
              aria-label={open ? t.collapse : `${t.expand}, ${t.hiddenCount(index.descendants.get(id) ?? 0)}`}
              onClick={() => actions.toggle(store, id)}
            >
              <Icon name={open ? 'minus' : 'plus'} />
            </button>
          )}
        </div>
        {open && p.childIds.length > 0 && <ul>{p.childIds.map(row)}</ul>}
      </li>
    );
  };

  return (
    <div class="outline">
      <ul>{roots.map(row)}</ul>
    </div>
  );
}
