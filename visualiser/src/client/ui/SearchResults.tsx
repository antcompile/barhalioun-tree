import { useState } from 'preact/hooks';
import { COUNTRIES } from '../../shared/search/countries';
import { t } from '../i18n';
import { activeFilterCount, applyFilters, facets as computeFacets, type Facets } from '../search/filter';
import { minLength, runQuery } from '../search/session';
import { nearbyNames } from '../search/nearby';
import { familyTitle, snippet } from '../state/people';
import type { Filters, State, Store } from '../state/store';
import { PersonRow } from './PersonRow';
import type { SearchOutcome } from './SearchBox';
import { useMedia, WIDE } from './useMedia';

interface Props {
  store: Store;
  state: State;
  listId: string;
  outcome: SearchOutcome | null;
  facets: Facets | null;
  active: number;
  shown: number;
  onMore: () => void;
  onChoose: (id: string) => void;
  onShowAll: () => void;
  onBrowse: () => void;
  onClose: () => void;
}

export function countryLabel(name: string, lang: 'en' | 'ar'): string {
  if (lang !== 'ar') return name;
  return COUNTRIES.find((c) => c.en === name)?.ar ?? name;
}

function FilterSelects({ state, facets, filters, onChange }: { state: State; facets: Facets; filters: Filters; onChange: (f: Filters) => void }) {
  const index = state.index!;
  const lang = state.lang;
  const opt = (label: string, n: number) => `${label} (${n})`;
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const families = [...facets.family.entries()].sort((a, b) => (index.familyOrder.get(a[0]) ?? 0) - (index.familyOrder.get(b[0]) ?? 0));
  const gens = [...facets.generation.entries()].sort((a, b) => a[0] - b[0]);
  const countries = [...facets.country.entries()].sort((a, b) => a[0].localeCompare(b[0], 'en'));
  return (
    <div class="filters">
      <label>
        <span>{t.filterFamily}</span>
        <select value={filters.family ?? ''} onChange={(e) => set({ family: (e.currentTarget as HTMLSelectElement).value || undefined })}>
          <option value="">{t.any}</option>
          {families.map(([id, n]) => (
            <option value={id}>{opt(familyTitle(index, id, lang), n)}</option>
          ))}
        </select>
      </label>
      <label>
        <span>{t.filterGeneration}</span>
        <select
          value={filters.generation === undefined ? '' : String(filters.generation)}
          onChange={(e) => {
            const v = (e.currentTarget as HTMLSelectElement).value;
            set({ generation: v === '' ? undefined : Number(v) });
          }}
        >
          <option value="">{t.any}</option>
          {gens.map(([g, n]) => (
            <option value={String(g)}>{opt(t.generation(g + 1), n)}</option>
          ))}
        </select>
      </label>
      <label>
        <span>{t.filterSex}</span>
        <select value={filters.sex ?? ''} onChange={(e) => set({ sex: ((e.currentTarget as HTMLSelectElement).value || undefined) as Filters['sex'] })}>
          <option value="">{t.any}</option>
          {(['M', 'F', 'U'] as const)
            .filter((k) => facets.sex.get(k))
            .map((k) => (
              <option value={k}>{opt(k === 'M' ? t.man : k === 'F' ? t.woman : t.sexUnknown, facets.sex.get(k)!)}</option>
            ))}
        </select>
      </label>
      <label>
        <span>{t.filterDeceased}</span>
        <select
          value={filters.deceased ?? ''}
          onChange={(e) => set({ deceased: ((e.currentTarget as HTMLSelectElement).value || undefined) as Filters['deceased'] })}
        >
          <option value="">{t.any}</option>
          <option value="yes">{opt(t.deceasedYes, facets.deceased.get('yes') ?? 0)}</option>
          <option value="no">{opt(t.deceasedNo, facets.deceased.get('no') ?? 0)}</option>
        </select>
      </label>
      {countries.length > 0 && (
        <label>
          <span>{t.filterCountry}</span>
          <select value={filters.country ?? ''} onChange={(e) => set({ country: (e.currentTarget as HTMLSelectElement).value || undefined })}>
            <option value="">{t.any}</option>
            {countries.map(([c, n]) => (
              <option value={c}>{opt(countryLabel(c, lang), n)}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

function BrowseLinks({ store, onBrowse }: { store: Store; onBrowse: () => void }) {
  return (
    <div class="browse-links">
      <p class="note">{t.browseIntro}</p>
      <button type="button" class="text-button" onClick={onBrowse}>
        {t.browse}
      </button>
    </div>
  );
}

function NearbyNames({ store, state }: { store: Store; state: State }) {
  const names = nearbyNames(state.index!.model, state.query);
  if (!names.length) return null;
  return (
    <div class="nearby">
      <p class="note">{t.nearbyNames}</p>
      <div class="chips">
        {names.map((n) => (
          <button type="button" class="chip" onClick={() => store.set({ query: n, matches: null, matchIndex: -1 })}>
            <bdi dir="auto">{n}</bdi>
          </button>
        ))}
      </div>
    </div>
  );
}

export function SearchResults(p: Props) {
  const { store, state, outcome, facets } = p;
  const wide = useMedia(WIDE);
  const [sheet, setSheet] = useState<Filters | null>(null);
  const typed = minLength(state.query);

  let body;
  if (!state.query.trim()) {
    body = <BrowseLinks store={store} onBrowse={p.onBrowse} />;
  } else if (!state.searchReady) {
    body = (
      <p class="note" role="status">
        {t.readingNames}
      </p>
    );
  } else if (!typed || !outcome) {
    body = null;
  } else if (!outcome.allIds.length) {
    body = (
      <>
        <p class="no-result">{t.noResult(state.query.trim())}</p>
        <NearbyNames store={store} state={state} />
        <BrowseLinks store={store} onBrowse={p.onBrowse} />
      </>
    );
  } else {
    const ids = outcome.ids;
    const hits = runQuery(state.query)?.byId;
    const index = state.index!;
    const nFilters = activeFilterCount(state.filters);
    const sheetCount = sheet ? applyFilters(outcome.allIds, index, sheet).length : 0;
    body = (
      <>
        {wide && facets && <FilterSelects state={state} facets={facets} filters={state.filters} onChange={(f) => store.set({ filters: f })} />}
        <div class="results-head">
          <p class="count-line">{t.resultsCount(ids.length)}</p>
          {!wide && (
            <button type="button" class="text-button" aria-haspopup="dialog" onClick={() => setSheet({ ...state.filters })}>
              {nFilters ? `${t.filters} (${nFilters})` : t.filters}
            </button>
          )}
          {ids.length > 0 && (
            <button type="button" class="text-button" onClick={p.onShowAll}>
              {t.showAllOnTree}
            </button>
          )}
        </div>
        {outcome.close && <p class="note">{t.closeResults}</p>}
        <ul id={p.listId} role="listbox" aria-label={t.searchLabel} class="result-list">
          {ids.slice(0, p.shown).map((id, i) => {
            const person = index.byId.get(id);
            if (!person) return null;
            return (
              <PersonRow
                key={id}
                id={`opt-${id}`}
                role="option"
                active={i === p.active}
                state={state}
                person={person}
                snippet={snippet(hits?.get(id)?.matched ?? [])}
                onChoose={p.onChoose}
              />
            );
          })}
        </ul>
        {ids.length > p.shown && (
          <button type="button" class="text-button more" onClick={p.onMore}>
            {t.showMore}
          </button>
        )}
        {nFilters > 0 && (
          <button type="button" class="text-button" onClick={() => store.set({ filters: {} })}>
            {t.clearFilters}
          </button>
        )}
        {sheet && facets && (
          <div class="sheet-backdrop" onClick={() => setSheet(null)}>
            <div
              class="filter-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={t.filters}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.key === 'Escape' && setSheet(null)}
            >
              <div class="sheet-head">
                <h2>{t.filters}</h2>
                <button type="button" class="icon-button" aria-label={t.close} onClick={() => setSheet(null)}>
                  <svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M5 5l10 10M15 5L5 15" />
                  </svg>
                </button>
              </div>
              <FilterSelects state={state} facets={facetsFor(outcome.allIds, state, sheet)} filters={sheet} onChange={setSheet} />
              <div class="sheet-actions">
                <button type="button" class="text-button" onClick={() => setSheet({})}>
                  {t.clearFilters}
                </button>
                <button
                  type="button"
                  class="primary-button"
                  onClick={() => {
                    store.set({ filters: sheet });
                    setSheet(null);
                  }}
                >
                  {t.showResults(sheetCount)}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
  if (body === null) return null;
  return <div class="results">{body}</div>;
}

function facetsFor(ids: string[], state: State, f: Filters): Facets {
  return computeFacets(ids, state.index!, f);
}
