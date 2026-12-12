import { useEffect, useRef } from 'preact/hooks';
import { t } from '../i18n';
import { passesTree, treeFilterCount } from '../search/filter';
import { familyTitle } from '../state/people';
import { VILLAGE, type State, type Store, type TreeFilters } from '../state/store';
import { countryLabel } from './SearchResults';
import { Icon } from './Icon';

function yearValue(v: string): number | undefined {
  const n = Number(v);
  return v.trim() && Number.isFinite(n) ? Math.trunc(n) : undefined;
}

export function TreeFilterNote({ store, state }: { store: Store; state: State }) {
  const n = treeFilterCount(state.treeFilters);
  if (!n || state.filtersOpen) return null;
  return (
    <div class="filter-note" role="status">
      <button type="button" class="text-button" onClick={() => store.set({ filtersOpen: true })}>
        {t.treeFiltersOn(n)}
      </button>
      <button type="button" class="text-button" onClick={() => store.set({ treeFilters: {} })}>
        {t.clearTreeFilters}
      </button>
    </div>
  );
}

export function TreeFilterPanel({ store, state }: { store: Store; state: State }) {
  const index = state.index!;
  const f = state.treeFilters;
  const first = useRef<HTMLSelectElement>(null);
  useEffect(() => first.current?.focus(), []);
  const set = (patch: Partial<TreeFilters>) => store.set({ treeFilters: { ...f, ...patch } });
  const scope = state.familyId === VILLAGE || !state.familyId ? index.model.people : index.model.people.filter((p) => p.familyId === state.familyId);
  const matching = scope.filter((p) => passesTree(p, f)).length;
  const gens = [...new Set(scope.map((p) => p.generation))].sort((a, b) => a - b);
  const countries = [...new Set(scope.map((p) => p.emigration?.country).filter((c): c is string => !!c))].sort();
  const close = () => store.set({ filtersOpen: false });
  return (
    <section class="tree-filters" role="dialog" aria-label={t.filterTree} onKeyDown={(e) => e.key === 'Escape' && close()}>
      <div class="sheet-head">
        <h2>{t.filterTree}</h2>
        <button type="button" class="icon-button" aria-label={t.close} onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div class="filters">
        {state.familyId === VILLAGE && (
          <label>
            <span>{t.filterFamily}</span>
            <select ref={first} value={f.family ?? ''} onChange={(e) => set({ family: (e.currentTarget as HTMLSelectElement).value || undefined })}>
              <option value="">{t.any}</option>
              {index.model.families.map((x) => (
                <option value={x.id}>{familyTitle(index, x.id, state.lang)}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          <span>{t.filterGeneration}</span>
          <select
            ref={state.familyId === VILLAGE ? undefined : first}
            value={f.generation === undefined ? '' : String(f.generation)}
            onChange={(e) => {
              const v = (e.currentTarget as HTMLSelectElement).value;
              set({ generation: v === '' ? undefined : Number(v) });
            }}
          >
            <option value="">{t.any}</option>
            {gens.map((g) => (
              <option value={String(g)}>{t.generation(g + 1)}</option>
            ))}
          </select>
        </label>
        <label>
          <span>{t.filterSex}</span>
          <select value={f.sex ?? ''} onChange={(e) => set({ sex: ((e.currentTarget as HTMLSelectElement).value || undefined) as TreeFilters['sex'] })}>
            <option value="">{t.any}</option>
            <option value="M">{t.man}</option>
            <option value="F">{t.woman}</option>
            <option value="U">{t.sexUnknown}</option>
          </select>
        </label>
        <label>
          <span>{t.filterRole}</span>
          <select value={f.role ?? ''} onChange={(e) => set({ role: ((e.currentTarget as HTMLSelectElement).value || undefined) as TreeFilters['role'] })}>
            <option value="">{t.any}</option>
            <option value="priest">{t.priest}</option>
            <option value="nun">{t.nun}</option>
            <option value="none">{t.roleNone}</option>
          </select>
        </label>
        {countries.length > 0 && (
          <label>
            <span>{t.filterCountry}</span>
            <select value={f.country ?? ''} onChange={(e) => set({ country: (e.currentTarget as HTMLSelectElement).value || undefined })}>
              <option value="">{t.any}</option>
              {countries.map((c) => (
                <option value={c}>{countryLabel(c, state.lang)}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          <span>{t.bornFrom}</span>
          <input type="number" inputMode="numeric" min={1700} max={2100} value={f.from ?? ''} onChange={(e) => set({ from: yearValue((e.currentTarget as HTMLInputElement).value) })} />
        </label>
        <label>
          <span>{t.bornTo}</span>
          <input type="number" inputMode="numeric" min={1700} max={2100} value={f.to ?? ''} onChange={(e) => set({ to: yearValue((e.currentTarget as HTMLInputElement).value) })} />
        </label>
        <label>
          <span>{t.filterDeceased}</span>
          <select value={f.deceased ?? ''} onChange={(e) => set({ deceased: ((e.currentTarget as HTMLSelectElement).value || undefined) as TreeFilters['deceased'] })}>
            <option value="">{t.any}</option>
            <option value="yes">{t.deceasedYes}</option>
            <option value="no">{t.deceasedNo}</option>
          </select>
        </label>
      </div>
      <p class="note" role="status">
        {t.treeFilterCount(matching, scope.length)}
      </p>
      <div class="sheet-actions">
        <button type="button" class="text-button" onClick={() => store.set({ treeFilters: {} })}>
          {t.clearTreeFilters}
        </button>
        <button type="button" class="primary-button" onClick={close}>
          {t.close}
        </button>
      </div>
    </section>
  );
}
