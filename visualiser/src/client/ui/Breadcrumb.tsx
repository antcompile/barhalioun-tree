import { actions, type State, type Store } from '../state/store';
import { t } from '../i18n';
import { lineage } from '../tree/focus';
import { shownName } from '../tree/metrics';

export function Breadcrumb({ store, state }: { store: Store; state: State }) {
  const index = state.index;
  const chain = index && state.selection ? lineage(index, state.selection) : [];
  return (
    <ol class="breadcrumb" aria-label={t.lineage}>
      {chain.map((id) => (
        <li>
          <button type="button" dir="auto" onClick={() => actions.reveal(store, id)}>
            {shownName(index!.byId.get(id)!, state.nameMode)}
          </button>
        </li>
      ))}
    </ol>
  );
}
