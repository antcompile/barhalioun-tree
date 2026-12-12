import { render, h } from 'preact';
import type { Lang } from '../shared/i18n';
import { setLang } from './i18n';
import { actions, createStore, initialState, isFamilyId, type State, type Store } from './state/store';
import { fromFragment, fromState, locationBridge, toFragment, type UrlState } from './state/url';
import type { DataAdapter } from './data/adapter';
import { fileAdapter } from './data/fileAdapter';
import { gasAdapter, gasAvailable } from './data/gasAdapter';
import { App, loadInto } from './ui/App';
import { applyFilters } from './search/filter';
import { runQuery } from './search/session';

const STAMP_POLL_MS = 5 * 60 * 1000;

const saved = (k: string): string | null => {
  try {
    return localStorage.getItem(`viz.${k}`);
  } catch {
    return null;
  }
};
const save = (k: string, v: string) => {
  try {
    localStorage.setItem(`viz.${k}`, v);
  } catch {
    return;
  }
};

function applyUrl(store: Store, u: UrlState) {
  const s = store.get();
  if (!s.index) return;
  if (u.lang && u.lang !== s.lang) actions.setLang(store, u.lang);
  if (u.o && u.o !== s.orientation) store.set({ orientation: u.o });
  const f = u.f ?? null;
  if (f !== s.familyId && (!f || isFamilyId(s.index, f))) actions.openFamily(store, f);
  if (u.p && u.p !== store.get().selection && s.index.byId.has(u.p)) actions.reveal(store, u.p);
  if (!u.p && store.get().selection) actions.select(store, null);
  const view = u.v ?? 'tree';
  if (view !== store.get().view) store.set({ view });
  if (u.b && u.b !== store.get().browseTab) store.set({ browseTab: u.b });
}

function pollStamp(store: Store, adapter: DataAdapter) {
  const poll = adapter.poll;
  if (!poll) return;
  const check = async () => {
    if (document.visibilityState !== 'visible' || store.get().stale) return;
    try {
      const stamp = await poll();
      const known = adapter.stamp?.() ?? store.get().model?.sourceStamp;
      if (stamp && known && stamp !== known) store.set({ stale: true });
    } catch {
      return;
    }
  };
  setInterval(check, STAMP_POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
}

export async function startApp(opts: { adapter?: DataAdapter; mount?: HTMLElement } = {}) {
  const bridge = locationBridge();
  const frag = fromFragment(await bridge.read());
  const lang: Lang = frag.lang ?? (saved('lang') === 'ar' ? 'ar' : 'en');
  setLang(lang);

  const init: State = initialState(lang);
  const nameMode = saved('names');
  if (nameMode === 'latin' || nameMode === 'arabic' || nameMode === 'both') init.nameMode = nameMode;
  const size = Number(saved('size'));
  if (size === 1 || size === 2) init.textSize = size;
  if ((frag.o ?? saved('o')) === 'v') init.orientation = 'v';
  if (frag.b) init.browseTab = frag.b;
  if (frag.q) {
    init.query = frag.q;
    init.filters = frag.qf ?? {};
  }

  const store = createStore(init);
  const gas = gasAvailable() ? gasAdapter() : null;
  const adapter: DataAdapter = opts.adapter ?? gas ?? fileAdapter('model.json');
  render(h(App, { store, adapter }), opts.mount ?? document.getElementById('app')!);

  let ready = false;
  let pendingMatch = frag.q && frag.qi !== undefined ? frag.qi : undefined;
  store.subscribe((s, prev) => {
    if (s.lang !== prev.lang) save('lang', s.lang);
    if (s.nameMode !== prev.nameMode) save('names', s.nameMode);
    if (s.textSize !== prev.textSize) save('size', String(s.textSize));
    if (s.orientation !== prev.orientation) save('o', s.orientation);
    if (s.familyId && s.familyId !== prev.familyId) save('family', s.familyId);
    if (pendingMatch !== undefined && s.searchReady && s.index) {
      const at = pendingMatch;
      pendingMatch = undefined;
      const hit = runQuery(s.query);
      if (hit) {
        const ids = applyFilters(hit.res.results.map((r) => r.key), s.index, s.filters);
        if (ids.length) queueMicrotask(() => actions.showMatches(store, ids, at));
      }
    }
    if (!ready) return;
    bridge.write(toFragment(fromState(s)), s.view !== prev.view || s.familyId !== prev.familyId || s.browseTab !== prev.browseTab);
  });

  await loadInto(store, adapter);
  const familyId = frag.f ?? store.get().pendingFamily ?? saved('family');
  const index = store.get().index;
  if (index && isFamilyId(index, familyId)) actions.openFamily(store, familyId);
  store.set({ pendingFamily: null });
  if (frag.p && store.get().index?.byId.has(frag.p)) actions.reveal(store, frag.p);
  if (frag.v === 'list' || frag.v === 'browse' || frag.v === 'about' || frag.v === 'check') store.set({ view: frag.v });
  ready = true;
  bridge.onChange((next) => applyUrl(store, fromFragment(next)));
  pollStamp(store, adapter);
}
