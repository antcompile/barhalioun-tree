import { actions, type State, type Store } from '../state/store';
import { t } from '../i18n';
import { matchCounts } from './MatchBar';

export function FamilyPicker({ store, state }: { store: Store; state: State }) {
  const families = state.model?.families ?? [];
  const counts = matchCounts(state);
  return (
    <main class="families">
      <h2>{t.familiesHeading}</h2>
      <ul>
        {families.map((f) => {
          const n = counts.get(f.id);
          return (
            <li>
              <button
                type="button"
                class="family-entry"
                onClick={() => {
                  if (n && state.matches) {
                    const i = state.matches.findIndex((id) => state.index?.byId.get(id)?.familyId === f.id);
                    actions.showMatches(store, state.matches, i);
                  } else actions.openFamily(store, f.id);
                }}
              >
                <span class="title" dir="auto">
                  {state.lang === 'ar' && f.titleAr ? f.titleAr : f.title}
                </span>
                <span class="count">{t.peopleCount(f.personCount)}</span>
                {n ? <span class="match-count">{t.foundCount(n)}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <p>
        <button type="button" class="text-button" onClick={() => store.set({ view: 'browse' })}>
          {t.browse}
        </button>
      </p>
    </main>
  );
}
