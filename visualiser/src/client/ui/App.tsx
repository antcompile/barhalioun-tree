import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { DataAdapter } from '../data/adapter';
import { t } from '../i18n';
import { startIndexing } from '../search/session';
import { familyTitle } from '../state/people';
import { actions, VILLAGE, type State, type Store } from '../state/store';
import { classifyLoadError } from '../data/errors';
import { cacheFamilies, cachedFamilies, FamilyList } from './FamilyPicker';
import { OverviewMap } from './OverviewMap';
import { TreeFilterPanel, TreeFilterNote } from './TreeFilterPanel';
import { ActionMenu } from './ActionMenu';
import { Breadcrumb } from './Breadcrumb';
import { Browse } from './Browse';
import { AboutPage } from './About';
import { CheckPage } from './CheckPage';
import { Timeline } from './Timeline';
import { ControlCluster } from './ControlCluster';
import { DisplayMenu } from './DisplayMenu';
import { FamilyPicker } from './FamilyPicker';
import { Legend } from './Legend';
import { MatchBar } from './MatchBar';
import { OutlineList } from './OutlineList';
import { PersonPanel } from './PersonPanel';
import { focusSearch, SearchBox } from './SearchBox';
import { TreeView, type TreeHandle } from './TreeView';
import { useStore } from './useStore';

export async function loadInto(store: Store, adapter: DataAdapter) {
  const known = store.get().model?.sourceStamp;
  if (!known) store.set({ status: 'loading' });
  try {
    const model = await adapter.load(known);
    if (model === 'unchanged') store.set({ status: 'ready', stale: false });
    else if (!model.families?.length) store.set({ status: 'error', error: 'empty' });
    else {
      cacheFamilies(model.families);
      actions.loaded(store, model);
    }
  } catch (e) {
    store.set({ status: 'error', error: classifyLoadError(e) });
  }
}

function errorText(e: State['error']): string {
  if (e === 'quota') return t.errorQuota;
  if (e === 'empty') return t.errorEmpty;
  return t.loadError;
}

const TEXT_SIZES = ['100%', '112.5%', '125%'];

function isTyping(el: EventTarget | null): boolean {
  const e = el as HTMLElement | null;
  if (!e) return false;
  return e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT' || e.isContentEditable;
}

export function App({ store, adapter }: { store: Store; adapter: DataAdapter }) {
  const state = useStore(store);
  const tree = useRef<TreeHandle>({ renderer: null }).current;
  const header = useRef<HTMLElement>(null);
  const app = useRef<HTMLDivElement>(null);
  const village = state.familyId === VILLAGE;
  const family = village ? { id: VILLAGE, rootIds: state.model?.families.flatMap((f) => f.rootIds) ?? [] } : state.model?.families.find((f) => f.id === state.familyId);

  useEffect(() => {
    if (!state.model) return;
    const model = state.model;
    const id = requestAnimationFrame(() =>
      setTimeout(() => startIndexing(model, () => store.set({ searchReady: true, searchVersion: store.get().searchVersion + 1 })), 0),
    );
    return () => cancelAnimationFrame(id);
  }, [state.model]);

  useEffect(() => {
    document.documentElement.style.fontSize = TEXT_SIZES[state.textSize];
  }, [state.textSize]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        focusSearch();
        return;
      }
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        focusSearch();
      } else if ((e.key === '+' || e.key === '=') && tree.renderer) {
        tree.renderer.zoomBy(1.5);
      } else if (e.key === '-' && tree.renderer) {
        tree.renderer.zoomBy(1 / 1.5);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useLayoutEffect(() => {
    const h = header.current;
    if (!h || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => app.current?.style.setProperty('--top-h', `${h.getBoundingClientRect().bottom}px`));
    ro.observe(h);
    return () => ro.disconnect();
  }, [state.status, !!state.model]);

  if (state.status === 'error' && !state.model) {
    return (
      <div class="app">
        <div class="message" role="alert">
          <p>{errorText(state.error)}</p>
          <button type="button" class="text-button" onClick={() => loadInto(store, adapter)}>
            {t.tryAgain}
          </button>
        </div>
      </div>
    );
  }

  if (!state.model) {
    const cached = cachedFamilies();
    return (
      <div class="app app-page">
        <div class="loading" role="status">
          <div class="loading-line" />
          <p>{t.loading}</p>
        </div>
        {cached.length > 0 && (
          <div class="page-scroll">
            <main class="families">
              <h2>{t.familiesHeading}</h2>
              <FamilyList families={cached} lang={state.lang} pending={state.pendingFamily} onChoose={(id) => store.set({ pendingFamily: id })} />
            </main>
          </div>
        )}
      </div>
    );
  }

  const focusTree = () => {
    const s = store.get();
    const target = s.selection ?? family?.rootIds[0];
    if (target) tree.renderer?.focusEntry(target);
  };
  const page = state.view === 'browse' || state.view === 'about' || state.view === 'check';
  const inTree = !!family && !page;

  const topbar = (
    <header class="topbar" ref={header}>
      {(family || page) && (
        <button
          type="button"
          class="text-button"
          onClick={() => {
            actions.openFamily(store, null);
          }}
        >
          {t.families}
        </button>
      )}
      <h1 dir="auto">{family && !page ? (village ? t.wholeVillage : familyTitle(state.index!, family.id, state.lang)) : t.appTitle}</h1>
      <SearchBox store={store} state={state} onFocusTree={focusTree} />
      <button
        type="button"
        class="text-button lang-toggle"
        lang={state.lang === 'ar' ? 'en' : 'ar'}
        aria-label={t.otherLanguageLabel}
        onClick={() => actions.setLang(store, state.lang === 'ar' ? 'en' : 'ar')}
      >
        {t.otherLanguage}
      </button>
      <DisplayMenu store={store} state={state} inTree={inTree} tree={tree} onReload={() => loadInto(store, adapter)} />
      {state.status === 'error' && state.model && (
        <div class="stale" role="alert">
          <span>{errorText(state.error)}</span>
          <button type="button" class="text-button" onClick={() => loadInto(store, adapter)}>
            {t.tryAgain}
          </button>
        </div>
      )}
      {state.stale && (
        <div class="stale" role="status">
          <span>{t.sheetChanged}</span>
          <button type="button" class="text-button" onClick={() => loadInto(store, adapter)}>
            {t.reload}
          </button>
        </div>
      )}
    </header>
  );

  if (page) {
    return (
      <div class="app app-page" ref={app}>
        {topbar}
        <main class="page-scroll">
          {state.view === 'about' ? <AboutPage store={store} state={state} /> : state.view === 'check' ? <CheckPage store={store} state={state} /> : <Browse store={store} state={state} />}
        </main>
      </div>
    );
  }

  if (!family) {
    return (
      <div class="app app-page" ref={app}>
        {topbar}
        <div class="page-scroll">
          <FamilyPicker store={store} state={state} />
        </div>
      </div>
    );
  }

  return (
    <div class="app" data-panel={state.panel} data-timeline={state.view === 'tree' ? '' : undefined} ref={app}>
      {topbar}
      <Breadcrumb store={store} state={state} />
      {state.view === 'tree' && <Timeline store={store} state={state} />}
      <div class="stage">
        {state.view === 'tree' ? <TreeView store={store} state={state} handle={tree} /> : <OutlineList store={store} state={state} />}
        <MatchBar store={store} state={state} />
        <TreeFilterNote store={store} state={state} />
        {state.legendOpen && <Legend store={store} />}
        {state.view === 'tree' && <OverviewMap store={store} state={state} tree={tree} />}
        {state.filtersOpen && <TreeFilterPanel store={store} state={state} />}
        <ControlCluster store={store} state={state} tree={tree} />
        <PersonPanel store={store} state={state} />
        <ActionMenu store={store} state={state} />
      </div>
    </div>
  );
}
