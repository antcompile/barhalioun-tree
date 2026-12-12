import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { applyFilters, facets } from '../search/filter';
import { minLength, runQuery } from '../search/session';
import { actions, type State, type Store } from '../state/store';
import { lineageLine } from '../state/people';
import { SearchResults } from './SearchResults';
import { useMedia, WIDE } from './useMedia';

const PAGE = 50;
const ANNOUNCE_DELAY_MS = 700;

export interface SearchOutcome {
  ids: string[];
  allIds: string[];
  close: boolean;
}

export function useSearch(state: State): SearchOutcome | null {
  return useMemo(() => {
    if (!state.index || !state.searchReady) return null;
    const hit = runQuery(state.query);
    if (!hit) return null;
    const allIds = hit.res.results.map((r) => r.key);
    return { allIds, ids: applyFilters(allIds, state.index, state.filters), close: hit.res.close };
  }, [state.index, state.searchReady, state.searchVersion, state.query, state.filters]);
}

export function focusSearch() {
  const el = document.getElementById('search-field') as HTMLInputElement | null;
  el?.focus();
  el?.select();
}

export function SearchBox({ store, state, onFocusTree }: { store: Store; state: State; onFocusTree: () => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [shown, setShown] = useState(PAGE);
  const [announce, setAnnounce] = useState('');
  const wide = useMedia(WIDE);
  const input = useRef<HTMLInputElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const outcome = useSearch(state);
  const ids = outcome?.ids ?? [];
  const typed = minLength(state.query);

  useEffect(() => {
    setActive(-1);
    setShown(PAGE);
  }, [state.query, state.filters]);

  useEffect(() => {
    if (!typed || !outcome) {
      setAnnounce('');
      return;
    }
    const timer = setTimeout(() => setAnnounce(ids.length ? t.foundCount(ids.length) : t.noneFound), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [outcome, typed, state.lang]);

  useEffect(() => {
    if (!state.matches || state.matchIndex < 0 || !state.index) return;
    const p = state.index.byId.get(state.matches[state.matchIndex]);
    if (p) setAnnounce(`${t.matchPosition(state.matchIndex + 1, state.matches.length)}, ${lineageLine(state.index, p, state.nameMode)}`);
  }, [state.matchIndex, state.matches]);

  useEffect(() => {
    if (!open || !wide) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, wide]);

  const choose = (id: string) => {
    setOpen(false);
    setActive(-1);
    actions.reveal(store, id);
    input.current?.blur();
  };

  const showAll = () => {
    if (!ids.length) return;
    setOpen(false);
    actions.showMatches(store, ids, 0);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const visible = Math.min(ids.length, shown);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(visible - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && active >= 0 && ids[active]) choose(ids[active]);
      else if (state.matches && state.matches.length) actions.stepMatch(store, e.shiftKey ? -1 : 1);
      else showAll();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      actions.clearSearch(store);
      setOpen(false);
      onFocusTree();
    }
  };

  const listId = 'search-results';
  const expanded = open && (typed || !state.query);
  return (
    <div class="search" ref={wrap}>
      <label class="visually-hidden" for="search-field">
        {t.searchLabel}
      </label>
      <div class="search-field">
        <svg class="icon search-icon" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5" />
          <path d="M12.5 12.5L17 17" />
        </svg>
        <input
          id="search-field"
          ref={input}
          type="search"
          dir="auto"
          role="combobox"
          list={undefined}
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 && ids[active] ? `opt-${ids[active]}` : undefined}
          inputMode="search"
          enterKeyHint="search"
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellcheck={false}
          placeholder={t.searchPlaceholder}
          value={state.query}
          onFocus={() => {
            setOpen(true);
            setActive(-1);
          }}
          onInput={(e) => {
            const q = (e.currentTarget as HTMLInputElement).value;
            store.set({ query: q, matches: null, matchIndex: -1 });
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
        {state.query && (
          <button
            type="button"
            class="icon-button clear"
            aria-label={t.clearSearch}
            onClick={() => {
              actions.clearSearch(store);
              input.current?.focus();
            }}
          >
            <svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        )}
      </div>
      <div class="visually-hidden" role="status" aria-live="polite">
        {announce}
      </div>
      {expanded && (
        <SearchResults
          store={store}
          state={state}
          listId={listId}
          outcome={outcome}
          facets={outcome && state.index ? facets(outcome.allIds, state.index, state.filters) : null}
          active={active}
          shown={shown}
          onMore={() => setShown((n) => n + PAGE)}
          onChoose={choose}
          onShowAll={showAll}
          onBrowse={() => {
            setOpen(false);
            store.set({ view: 'browse' });
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
