import type { Model } from '../../shared/model';
import type { DataAdapter } from './adapter';

export function fileAdapter(url = 'model.json', stampUrl = 'stamp.json'): DataAdapter {
  return {
    async load(knownStamp) {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const model = (await res.json()) as Model;
      if (knownStamp && model.sourceStamp === knownStamp) return 'unchanged';
      return model;
    },
    async poll() {
      const res = await fetch(stampUrl, { cache: 'no-store' });
      if (!res.ok) return undefined;
      const body = (await res.json()) as { sourceStamp?: unknown };
      return typeof body.sourceStamp === 'string' ? body.sourceStamp : undefined;
    },
  };
}

export function memoryAdapter(model: Model): DataAdapter {
  return {
    async load(knownStamp) {
      return knownStamp && knownStamp === model.sourceStamp ? 'unchanged' : model;
    },
  };
}
