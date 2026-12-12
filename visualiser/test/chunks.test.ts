import { putChunked, getChunked, type KeyValueStore } from '../src/server/chunks';

function memStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get: (k) => data.get(k) ?? null,
    getAll: (ks) => Object.fromEntries(ks.filter((k) => data.has(k)).map((k) => [k, data.get(k)!])),
    putAll: (vals) => Object.entries(vals).forEach(([k, v]) => data.set(k, v)),
    removeAll: (ks) => ks.forEach((k) => data.delete(k)),
  };
}

describe('chunked store', () => {
  it('round-trips a long value in pieces under the size limit', () => {
    const s = memStore();
    const value = 'x'.repeat(250_001);
    putChunked(s, 'K', value, 90_000);
    expect([...s.data.values()].every((v) => v.length <= 90_000)).toBe(true);
    expect(getChunked(s, 'K')).toBe(value);
  });
  it('returns null when a chunk expired', () => {
    const s = memStore();
    putChunked(s, 'K', 'abcdef', 2);
    s.data.delete('K:1');
    expect(getChunked(s, 'K')).toBeNull();
  });
  it('returns null when absent', () => {
    expect(getChunked(memStore(), 'nope')).toBeNull();
  });
});
