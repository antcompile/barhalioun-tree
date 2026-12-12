import type { Model } from '../../shared/model';
import { addRecords, createIndex, search, type SearchIndex } from '../../shared/search/index';
import type { SearchResponse } from '../../shared/search/types';
import { toRecords } from './records';

export const SLICE = 150;

export interface Indexer {
  index: SearchIndex | null;
  cancel(): void;
}

const later = (fn: () => void) => {
  const ric = (globalThis as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (ric) ric(fn, { timeout: 100 });
  else setTimeout(fn, 0);
};

export function buildInSlices(model: Model, onDone: (index: SearchIndex, ms: number) => void, slice = SLICE): Indexer {
  const started = performance.now();
  const records = toRecords(model);
  const index = createIndex();
  let i = 0;
  let cancelled = false;
  const state: Indexer = {
    index: null,
    cancel: () => {
      cancelled = true;
    },
  };
  const step = () => {
    if (cancelled) return;
    addRecords(index, records.slice(i, i + slice));
    i += slice;
    if (i < records.length) later(step);
    else {
      state.index = index;
      onDone(index, performance.now() - started);
    }
  };
  later(step);
  return state;
}

export function searchAll(index: SearchIndex, query: string): SearchResponse {
  return search(index, query, { limit: index.records.length });
}
