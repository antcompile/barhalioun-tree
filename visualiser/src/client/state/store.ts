import type { Model } from '../../shared/model';
import type { Lang } from '../../shared/i18n';
import { setLang } from '../i18n';
import type { NameMode } from '../tree/metrics';
import { ModelIndex, indexModel } from './modelIndex';
import { bornAround, scopePeople } from './timeline';

export type PanelState = 'closed' | 'peek' | 'half' | 'full';
export type Highlight = 'both' | 'ancestors' | 'descendants';
export type View = 'tree' | 'list' | 'browse' | 'about' | 'check';
export type BrowseTab = 'family' | 'generation' | 'country' | 'decade' | 'branches' | 'stats';
export type LoadError = 'unreachable' | 'quota' | 'empty';
export const VILLAGE = '__village__';

export interface Filters {
  family?: string;
  generation?: number;
  sex?: 'M' | 'F' | 'U';
  deceased?: 'yes' | 'no';
  country?: string;
}

export interface TreeFilters extends Filters {
  role?: 'priest' | 'nun' | 'none';
  from?: number;
  to?: number;
}

export interface State {
  status: 'loading' | 'ready' | 'error';
  error: LoadError | null;
  model: Model | null;
  index: ModelIndex | null;
  familyId: string | null;
  selection: string | null;
  expanded: Set<string>;
  lang: Lang;
  orientation: 'h' | 'v';
  view: View;
  panel: PanelState;
  showCurves: boolean;
  legendOpen: boolean;
  camera: { kind: 'centre' | 'fit' | 'root' | 'initial'; id?: string; nonce: number } | null;
  anchorId: string | null;
  nameMode: NameMode;
  textSize: 0 | 1 | 2;
  highlight: Highlight;
  path: { from: string; to: string | null } | null;
  query: string;
  filters: Filters;
  searchReady: boolean;
  searchVersion: number;
  matches: string[] | null;
  matchIndex: number;
  menu: { id: string; x: number; y: number } | null;
  focusId: string | null;
  stale: boolean;
  browseTab: BrowseTab;
  treeFilters: TreeFilters;
  timeYear: number | null;
  filtersOpen: boolean;
  overview: boolean;
  pendingFamily: string | null;
}

type Listener = (s: State, prev: State) => void;

export interface Store {
  get(): State;
  set(patch: Partial<State>): void;
  subscribe(fn: Listener): () => void;
}

export function createStore(initial: State): Store {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => state,
    set(patch) {
      const prev = state;
      state = { ...state, ...patch };
      for (const fn of listeners) fn(state, prev);
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export function initialState(lang: Lang = 'en'): State {
  return {
    status: 'loading',
    error: null,
    model: null,
    index: null,
    familyId: null,
    selection: null,
    expanded: new Set(),
    lang,
    orientation: 'h',
    view: 'tree',
    panel: 'closed',
    showCurves: true,
    legendOpen: false,
    camera: null,
    anchorId: null,
    nameMode: lang === 'ar' ? 'arabic' : 'latin',
    textSize: 0,
    highlight: 'both',
    path: null,
    query: '',
    filters: {},
    searchReady: false,
    searchVersion: 0,
    matches: null,
    matchIndex: -1,
    menu: null,
    focusId: null,
    stale: false,
    browseTab: 'family',
    treeFilters: {},
    timeYear: null,
    filtersOpen: false,
    overview: true,
    pendingFamily: null,
  };
}

export function isFamilyId(index: ModelIndex, id: string | null | undefined): boolean {
  return !!id && (id === VILLAGE || index.model.families.some((f) => f.id === id));
}

export function rootsFor(index: ModelIndex, familyId: string): string[] {
  if (familyId === VILLAGE) return index.model.families.flatMap((f) => f.rootIds);
  return index.model.families.find((f) => f.id === familyId)?.rootIds ?? [];
}

let nonce = 0;
const nextNonce = () => ++nonce;

export function defaultExpanded(index: ModelIndex, familyId: string): Set<string> {
  const set = new Set<string>();
  const all = familyId === VILLAGE;
  for (const p of index.model.people) {
    if ((all || p.familyId === familyId) && p.generation <= 2 && p.childIds.length) set.add(p.id);
  }
  return set;
}

export const actions = {
  loaded(store: Store, model: Model) {
    const index = indexModel(model);
    const s = store.get();
    const familyId = isFamilyId(index, s.familyId) ? s.familyId : null;
    const selection = s.selection && index.byId.has(s.selection) ? s.selection : null;
    const expanded = new Set([...s.expanded].filter((id) => index.byId.has(id)));
    store.set({
      model,
      index,
      status: 'ready',
      error: null,
      stale: false,
      searchReady: false,
      familyId,
      selection,
      expanded,
      matches: null,
      matchIndex: -1,
      path: null,
      panel: selection ? s.panel : 'closed',
    });
  },
  setLang(store: Store, lang: Lang) {
    setLang(lang);
    const s = store.get();
    const nameMode = s.nameMode === 'latin' && lang === 'ar' ? 'arabic' : s.nameMode === 'arabic' && lang === 'en' ? 'latin' : s.nameMode;
    store.set({ lang, nameMode });
  },
  openFamily(store: Store, familyId: string | null) {
    const { index } = store.get();
    if (!index || !familyId) {
      store.set({ familyId: null, selection: null, panel: 'closed', path: null, view: 'tree' });
      return;
    }
    const village = familyId === VILLAGE;
    const n = village ? index.model.people.length : index.model.people.filter((p) => p.familyId === familyId).length;
    store.set({
      familyId,
      selection: null,
      panel: 'closed',
      view: 'tree',
      expanded: defaultExpanded(index, familyId),
      showCurves: n <= 300,
      camera: { kind: village ? 'fit' : 'initial', nonce: nextNonce() },
      anchorId: null,
      path: null,
      timeYear: null,
    });
  },
  select(store: Store, id: string | null) {
    const s = store.get();
    if (id && s.path && !s.path.to && id !== s.path.from) {
      store.set({ path: { from: s.path.from, to: id } });
      return;
    }
    store.set({
      selection: id,
      panel: id ? (s.panel === 'closed' ? 'peek' : s.panel) : 'closed',
      path: id && s.path && s.path.from === id ? s.path : null,
      menu: null,
    });
  },
  toggle(store: Store, id: string) {
    const expanded = new Set(store.get().expanded);
    if (expanded.has(id)) expanded.delete(id);
    else expanded.add(id);
    store.set({ expanded, anchorId: id });
  },
  setBranch(store: Store, id: string, open: boolean) {
    const { index } = store.get();
    if (!index) return;
    const expanded = new Set(store.get().expanded);
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      const p = index.byId.get(cur);
      if (!p || !p.childIds.length) continue;
      if (open) expanded.add(cur);
      else expanded.delete(cur);
      stack.push(...p.childIds);
    }
    store.set({ expanded, anchorId: id, menu: null });
  },
  expandEverything(store: Store, open: boolean) {
    const { index, familyId } = store.get();
    if (!index || !familyId) return;
    const expanded = open ? new Set<string>() : defaultExpanded(index, familyId);
    if (open) {
      const village = familyId === VILLAGE;
      for (const p of index.model.people) if ((village || p.familyId === familyId) && p.childIds.length) expanded.add(p.id);
    }
    store.set({ expanded, anchorId: null, menu: null, camera: { kind: 'fit', nonce: nextNonce() } });
  },
  timeJump(store: Store, year: number | null) {
    const { index, familyId } = store.get();
    if (!index || !familyId) return;
    if (year === null) {
      store.set({ timeYear: null });
      return;
    }
    const village = familyId === VILLAGE;
    const { ids, target } = bornAround(scopePeople(index, familyId, village), year);
    const expanded = defaultExpanded(index, familyId);
    for (const id of ids) for (const a of index.ancestors(id)) if (a !== id) expanded.add(a);
    store.set({
      timeYear: year,
      expanded,
      anchorId: null,
      menu: null,
      ...(target ? { camera: { kind: 'centre' as const, id: target, nonce: nextNonce() } } : {}),
    });
  },
  lineageOnly(store: Store, id: string) {
    const { index } = store.get();
    if (!index) return;
    const expanded = new Set(index.ancestors(id));
    store.set({ expanded, selection: id, camera: { kind: 'centre', id, nonce: nextNonce() }, anchorId: null, menu: null });
  },
  reveal(store: Store, id: string, opts: { keepMatches?: boolean } = {}) {
    const s = store.get();
    const index = s.index;
    if (!index) return;
    const p = index.byId.get(id);
    if (!p) return;
    const village = s.familyId === VILLAGE && s.view !== 'browse';
    const sameFamily = village || s.familyId === p.familyId;
    const expanded = sameFamily ? new Set(s.expanded) : defaultExpanded(index, p.familyId);
    for (const a of index.ancestors(id)) expanded.add(a);
    store.set({
      familyId: village ? VILLAGE : p.familyId,
      expanded,
      selection: id,
      view: 'tree',
      panel: s.panel === 'closed' ? 'peek' : s.panel,
      camera: { kind: 'centre', id, nonce: nextNonce() },
      anchorId: null,
      path: null,
      menu: null,
      matches: opts.keepMatches ? s.matches : null,
      matchIndex: opts.keepMatches ? s.matchIndex : -1,
    });
  },
  camera(store: Store, kind: 'centre' | 'fit' | 'root', id?: string) {
    store.set({ camera: { kind, id, nonce: nextNonce() }, anchorId: null, menu: null });
  },
  showMatches(store: Store, ids: string[], at = 0) {
    if (!ids.length) return;
    const i = Math.max(0, Math.min(ids.length - 1, at));
    store.set({ matches: ids, matchIndex: i });
    actions.reveal(store, ids[i], { keepMatches: true });
  },
  stepMatch(store: Store, dir: 1 | -1) {
    const { matches, matchIndex } = store.get();
    if (!matches?.length) return;
    const i = (matchIndex + dir + matches.length) % matches.length;
    store.set({ matchIndex: i });
    actions.reveal(store, matches[i], { keepMatches: true });
  },
  clearSearch(store: Store) {
    store.set({ query: '', matches: null, matchIndex: -1, filters: {} });
  },
};
