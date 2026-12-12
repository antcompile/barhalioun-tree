import { actions, VILLAGE, type State, type Store } from '../state/store';
import { t } from '../i18n';
import { matchCounts } from './MatchBar';
import { DataDate } from './DataDate';

export interface FamilySummary {
  id: string;
  title: string;
  titleAr?: string;
  personCount: number;
}

const CACHE_KEY = 'viz.families';

export function cacheFamilies(list: FamilySummary[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(list.map(({ id, title, titleAr, personCount }) => ({ id, title, titleAr, personCount }))));
  } catch {
    return;
  }
}

export function cachedFamilies(): FamilySummary[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const list = raw ? (JSON.parse(raw) as FamilySummary[]) : [];
    return Array.isArray(list) ? list.filter((f) => f && typeof f.id === 'string' && typeof f.title === 'string') : [];
  } catch {
    return [];
  }
}

export function FamilyList({
  families,
  lang,
  counts,
  pending,
  onChoose,
}: {
  families: FamilySummary[];
  lang: 'en' | 'ar';
  counts?: Map<string, number>;
  pending?: string | null;
  onChoose: (id: string) => void;
}) {
  const total = families.reduce((n, f) => n + f.personCount, 0);
  const entry = (id: string, title: string, count: number, n?: number) => (
    <li>
      <button type="button" class="family-entry" aria-pressed={pending === id ? true : undefined} onClick={() => onChoose(id)}>
        <span class="title" dir="auto">
          {title}
        </span>
        <span class="count">{t.peopleCount(count)}</span>
        {n ? <span class="match-count">{t.foundCount(n)}</span> : null}
      </button>
    </li>
  );
  return (
    <ul>
      {families.map((f) => entry(f.id, lang === 'ar' && f.titleAr ? f.titleAr : f.title, f.personCount, counts?.get(f.id)))}
      {families.length > 1 && entry(VILLAGE, t.wholeVillage, total)}
    </ul>
  );
}

export function FamilyPicker({ store, state }: { store: Store; state: State }) {
  const families = state.model?.families ?? [];
  const counts = matchCounts(state);
  return (
    <main class="families">
      <h2>{t.familiesHeading}</h2>
      <FamilyList
        families={families}
        lang={state.lang}
        counts={counts}
        onChoose={(id) => {
          const n = counts.get(id);
          if (n && state.matches) {
            const i = state.matches.findIndex((m) => state.index?.byId.get(m)?.familyId === id);
            actions.showMatches(store, state.matches, i);
          } else actions.openFamily(store, id);
        }}
      />
      <p>
        <button type="button" class="text-button" onClick={() => store.set({ view: 'browse' })}>
          {t.browse}
        </button>
        {state.model?.about && (
          <button type="button" class="text-button" onClick={() => store.set({ view: 'about' })}>
            {t.about}
          </button>
        )}
      </p>
      <DataDate state={state} />
    </main>
  );
}
