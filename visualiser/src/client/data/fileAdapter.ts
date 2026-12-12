import type { Model } from '../../shared/model';
import type { DataAdapter } from './adapter';

export function fileAdapter(url = 'model.json'): DataAdapter {
  return {
    async load(knownStamp) {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const model = (await res.json()) as Model;
      if (knownStamp && model.sourceStamp === knownStamp) return 'unchanged';
      return model;
    },
  };
}
