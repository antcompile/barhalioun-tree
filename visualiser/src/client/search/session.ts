import type { Model } from '../../shared/model';
import type { SearchIndex } from '../../shared/search/index';
import type { SearchResponse, SearchResult } from '../../shared/search/types';
import { buildInSlices, searchAll, type Indexer } from './engine';

let indexer: Indexer | null = null;
let current: SearchIndex | null = null;
let cache: { index: SearchIndex; query: string; res: SearchResponse; byId: Map<string, SearchResult> } | null = null;

export function startIndexing(model: Model, onReady: (ms: number) => void) {
  indexer?.cancel();
  current = null;
  cache = null;
  indexer = buildInSlices(model, (index, ms) => {
    current = index;
    onReady(ms);
  });
}

export function ready(): boolean {
  return !!current;
}

export function minLength(q: string): boolean {
  const s = q.trim();
  if (!s) return false;
  if (/[0-9؀-ۿ]/.test(s[0])) return true;
  return s.length >= 2;
}

export function runQuery(query: string): { res: SearchResponse; byId: Map<string, SearchResult> } | null {
  if (!current || !minLength(query)) return null;
  if (cache && cache.index === current && cache.query === query) return cache;
  const res = searchAll(current, query);
  cache = { index: current, query, res, byId: new Map(res.results.map((r) => [r.key, r])) };
  return cache;
}
