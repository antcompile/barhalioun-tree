import { useMemo } from 'preact/hooks';
import type { Person } from '../../shared/model';
import { t } from '../i18n';
import { diaspora } from '../state/stats';
import { actions, type State, type Store } from '../state/store';
import { PersonRow } from './PersonRow';
import { countryLabel } from './SearchResults';

function Group({ store, state, title, people }: { store: Store; state: State; title: string; people: Person[] }) {
  return (
    <details class="country">
      <summary>
        <bdi dir="auto">{title}</bdi> <span class="count">{t.peopleCount(people.length)}</span>
      </summary>
      <ul class="result-list">
        {people.map((p) => (
          <PersonRow state={state} person={p} onChoose={(pid) => actions.reveal(store, pid)} />
        ))}
      </ul>
    </details>
  );
}

export function Diaspora({ store, state }: { store: Store; state: State }) {
  const d = useMemo(() => diaspora(state.index!.model), [state.index]);
  return (
    <div class="diaspora">
      <p class="lead">{t.diasporaIntro(d.total)}</p>
      {d.countries.map((c) => (
        <Group store={store} state={state} title={countryLabel(c.country, state.lang)} people={c.people} />
      ))}
      {d.unmapped.length > 0 && (
        <section class="browse-group">
          <h3>{t.unmappedPlaces}</h3>
          {d.unmapped.map((u) => (
            <Group store={store} state={state} title={u.text} people={u.people} />
          ))}
        </section>
      )}
    </div>
  );
}
