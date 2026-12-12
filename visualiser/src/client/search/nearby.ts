import type { Model } from '../../shared/model';
import { editDistanceWithin, isArabic, k1Words } from '../../shared/search/keys';

interface Entry {
  key: string;
  label: string;
  count: number;
}

const cache = new WeakMap<Model, { latin: Entry[]; arabic: Entry[] }>();

function vocabulary(model: Model) {
  const hit = cache.get(model);
  if (hit) return hit;
  const collect = (pick: (s: string) => boolean, texts: (string | undefined)[]) => {
    const m = new Map<string, Entry>();
    for (const text of texts) {
      if (!text || !pick(text)) continue;
      for (const w of text.split(/[\s/(),]+/)) {
        const key = k1Words(w).join('');
        if (key.length < 2 || /^\?+$/.test(w) || /\d/.test(w)) continue;
        const e = m.get(key);
        if (e) e.count++;
        else m.set(key, { key, label: w, count: 1 });
      }
    }
    return [...m.values()];
  };
  const v = {
    latin: collect((s) => !isArabic(s), model.people.flatMap((p) => (p.unnamed ? [] : [p.name.primary, ...(p.name.alternates ?? [])]))),
    arabic: collect(isArabic, model.people.map((p) => (p.unnamed ? undefined : p.name.ar))),
  };
  cache.set(model, v);
  return v;
}

function distance(a: string, b: string, max: number): number {
  for (let d = 0; d <= max; d++) if (editDistanceWithin(a, b, d)) return d;
  return Infinity;
}

export function nearbyNames(model: Model, query: string, limit = 3): string[] {
  const words = k1Words(query, { query: true }).filter((w) => w.length >= 2 && !/^\d+$/.test(w));
  if (!words.length) return [];
  const v = vocabulary(model);
  const scored = new Map<string, { label: string; d: number; count: number }>();
  for (const w of words) {
    const pool = isArabic(w) ? v.arabic : v.latin;
    const max = Math.max(2, Math.floor(w.length / 3));
    for (const e of pool) {
      if (e.key === w) continue;
      const d = distance(w, e.key, max);
      if (d === Infinity) continue;
      const prev = scored.get(e.key);
      if (!prev || d < prev.d) scored.set(e.key, { label: e.label, d, count: e.count });
    }
  }
  return [...scored.values()]
    .sort((a, b) => a.d - b.d || b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit)
    .map((x) => x.label);
}
