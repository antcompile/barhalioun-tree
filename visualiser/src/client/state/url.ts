import type { BrowseTab, Filters, State, View } from './store';

export interface UrlState {
  p?: string;
  v?: View;
  f?: string;
  lang?: 'en' | 'ar';
  o?: 'h' | 'v';
  q?: string;
  qf?: Filters;
  qi?: number;
  b?: BrowseTab;
}

const TABS: BrowseTab[] = ['family', 'generation', 'country', 'decade', 'branches', 'stats'];

const VIEWS: View[] = ['tree', 'list', 'browse', 'about', 'check'];

export function encodeFilters(f: Filters): string {
  const parts: string[] = [];
  if (f.family) parts.push(`fam:${f.family}`);
  if (f.generation !== undefined) parts.push(`gen:${f.generation}`);
  if (f.sex) parts.push(`sex:${f.sex}`);
  if (f.deceased) parts.push(`dec:${f.deceased}`);
  if (f.country) parts.push(`cty:${f.country}`);
  return parts.join(';');
}

export function decodeFilters(s: string): Filters {
  const f: Filters = {};
  for (const part of s.split(';')) {
    const i = part.indexOf(':');
    if (i < 0) continue;
    const k = part.slice(0, i);
    const v = part.slice(i + 1);
    if (!v) continue;
    if (k === 'fam') f.family = v;
    else if (k === 'gen' && /^\d+$/.test(v)) f.generation = Number(v);
    else if (k === 'sex' && (v === 'M' || v === 'F' || v === 'U')) f.sex = v;
    else if (k === 'dec' && (v === 'yes' || v === 'no')) f.deceased = v;
    else if (k === 'cty') f.country = v;
  }
  return f;
}

export function toFragment(u: UrlState): string {
  const params = new URLSearchParams();
  if (u.p) params.set('p', u.p);
  if (u.v && u.v !== 'tree') params.set('v', u.v);
  if (u.v === 'browse' && u.b && u.b !== 'family') params.set('b', u.b);
  if (u.f) params.set('f', u.f);
  if (u.lang && u.lang !== 'en') params.set('lang', u.lang);
  if (u.o && u.o !== 'h') params.set('o', u.o);
  if (u.q) params.set('q', u.q);
  const qf = u.qf ? encodeFilters(u.qf) : '';
  if (qf) params.set('qf', qf);
  if (u.q && u.qi !== undefined && u.qi >= 0) params.set('qi', String(u.qi + 1));
  return params.toString();
}

export function fromFragment(hash: string): UrlState {
  const params = new URLSearchParams(hash.replace(/^[#?]/, ''));
  const u: UrlState = {};
  const p = params.get('p');
  if (p) u.p = p;
  const v = params.get('v') as View | null;
  if (v && VIEWS.includes(v)) u.v = v;
  const b = params.get('b') as BrowseTab | null;
  if (b && TABS.includes(b)) u.b = b;
  const f = params.get('f');
  if (f) u.f = f;
  const lang = params.get('lang');
  if (lang === 'en' || lang === 'ar') u.lang = lang;
  const o = params.get('o');
  if (o === 'h' || o === 'v') u.o = o;
  const q = params.get('q');
  if (q) u.q = q;
  const qf = params.get('qf');
  if (qf) u.qf = decodeFilters(qf);
  const qi = params.get('qi');
  if (qi && /^\d+$/.test(qi) && Number(qi) > 0) u.qi = Number(qi) - 1;
  return u;
}

export function fromState(s: State): UrlState {
  return {
    p: s.selection ?? undefined,
    v: s.view,
    f: s.familyId ?? undefined,
    lang: s.lang,
    o: s.orientation,
    q: s.query || undefined,
    qf: s.query ? s.filters : undefined,
    qi: s.matches ? s.matchIndex : undefined,
    b: s.browseTab,
  };
}

export function personFragment(s: State, personId: string): string {
  return toFragment({ p: personId, f: s.index?.byId.get(personId)?.familyId, lang: s.lang });
}

export function siteLink(siteBase: string | undefined, key: string, lang: 'en' | 'ar'): string | null {
  if (!siteBase) return null;
  const base = siteBase.replace(/\/+$/, '');
  return `${base}/go/#k=${encodeURIComponent(key)}${lang === 'ar' ? '&lang=ar' : ''}`;
}

interface GasLocation {
  hash?: string;
  parameter?: Record<string, string>;
}

interface GasScript {
  url?: { getLocation(cb: (loc: GasLocation) => void): void };
  history?: {
    replace(state: object | null, params: Record<string, string>, hash: string): void;
    push(state: object | null, params: Record<string, string>, hash: string): void;
    setChangeHandler(cb: (e: { location: GasLocation }) => void): void;
  };
}

export interface Boot {
  families?: { id: string; title: string; personCount: number }[] | null;
  siteBaseUrl?: string | null;
  execUrl?: string | null;
}

export function boot(): Boot {
  if (typeof window === 'undefined') return {};
  const w = window as unknown as { __VIZ_BOOT__?: Boot; VIZ_CONFIG?: { siteBaseUrl?: string } };
  return { ...(w.__VIZ_BOOT__ ?? {}), siteBaseUrl: w.__VIZ_BOOT__?.siteBaseUrl ?? w.VIZ_CONFIG?.siteBaseUrl ?? null };
}

function gasScript(): GasScript | null {
  const g = (globalThis as { google?: { script?: GasScript } }).google;
  return g?.script?.url && g.script.history ? g.script : null;
}

export function paramsOf(frag: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(frag));
}

export function stringFromGasLocation(loc: GasLocation): string {
  const params = new URLSearchParams(loc.parameter ?? {});
  const fromHash = new URLSearchParams((loc.hash ?? '').replace(/^#/, ''));
  for (const [k, v] of fromHash) if (!params.has(k)) params.set(k, v);
  return params.toString();
}

export interface LocationBridge {
  kind: 'webapp' | 'fragment';
  read(): Promise<string>;
  write(frag: string, push: boolean): void;
  onChange(fn: (frag: string) => void): void;
  linkTo(frag: string): string;
}

export function locationBridge(): LocationBridge {
  const gas = gasScript();
  if (gas) {
    let current = '';
    return {
      kind: 'webapp',
      read: () =>
        new Promise((resolve) =>
          gas.url!.getLocation((loc) => {
            current = stringFromGasLocation(loc);
            resolve(current);
          }),
        ),
      write(frag, push) {
        if (frag === current) return;
        current = frag;
        if (push) gas.history!.push(null, paramsOf(frag), '');
        else gas.history!.replace(null, paramsOf(frag), '');
      },
      onChange(fn) {
        gas.history!.setChangeHandler((e) => {
          current = stringFromGasLocation(e.location);
          fn(current);
        });
      },
      linkTo(frag) {
        const base = boot().execUrl ?? '';
        return frag ? `${base}?${frag}` : base;
      },
    };
  }
  return {
    kind: 'fragment',
    read: async () => {
      const params = new URLSearchParams(location.search);
      const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
      for (const [k, v] of params) if (!hash.has(k)) hash.set(k, v);
      return hash.toString();
    },
    write(frag, push) {
      if (frag === location.hash.replace(/^#/, '')) return;
      const url = `${location.pathname}${frag ? `#${frag}` : ''}`;
      if (push) history.pushState(null, '', url);
      else history.replaceState(null, '', url);
    },
    onChange(fn) {
      const on = () => fn(location.hash.replace(/^#/, ''));
      window.addEventListener('popstate', on);
      window.addEventListener('hashchange', on);
    },
    linkTo(frag) {
      return `${location.origin}${location.pathname}${frag ? `#${frag}` : ''}`;
    },
  };
}
