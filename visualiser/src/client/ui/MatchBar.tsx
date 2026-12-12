import { t } from '../i18n';
import { familyTitle } from '../state/people';
import { actions, type State, type Store } from '../state/store';

export function matchCounts(state: State): Map<string, number> {
  const m = new Map<string, number>();
  if (!state.matches || !state.index) return m;
  for (const id of state.matches) {
    const f = state.index.byId.get(id)?.familyId;
    if (f) m.set(f, (m.get(f) ?? 0) + 1);
  }
  return m;
}

export function MatchBar({ store, state }: { store: Store; state: State }) {
  if (!state.matches?.length || !state.index) return null;
  const counts = matchCounts(state);
  const index = state.index;
  return (
    <div class="match-bar" role="group" aria-label={t.showAllOnTree}>
      <button type="button" class="icon-button" aria-label={t.previous} title={t.previous} onClick={() => actions.stepMatch(store, -1)}>
        <svg class="icon flip" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M12 5l-5 5 5 5" />
        </svg>
      </button>
      <span class="match-pos">{t.matchPosition(state.matchIndex + 1, state.matches.length)}</span>
      <button type="button" class="icon-button" aria-label={t.next} title={t.next} onClick={() => actions.stepMatch(store, 1)}>
        <svg class="icon flip" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M8 5l5 5-5 5" />
        </svg>
      </button>
      {counts.size > 1 && (
        <span class="match-families">
          {[...counts.entries()].map(([fid, n]) => (
            <button
              type="button"
              class="chip"
              aria-pressed={fid === state.familyId}
              onClick={() => {
                const i = state.matches!.findIndex((id) => index.byId.get(id)?.familyId === fid);
                if (i >= 0) actions.showMatches(store, state.matches!, i);
              }}
            >
              <span dir="auto">{familyTitle(index, fid, state.lang)}</span> {n}
            </button>
          ))}
        </span>
      )}
      <button type="button" class="icon-button" aria-label={t.clearSearch} title={t.clearSearch} onClick={() => store.set({ matches: null, matchIndex: -1 })}>
        <svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5 5l10 10M15 5L5 15" />
        </svg>
      </button>
    </div>
  );
}
