export interface KeyValueStore {
  get(key: string): string | null;
  getAll(keys: string[]): Record<string, string>;
  putAll(values: Record<string, string>, ttlSeconds?: number): void;
  removeAll(keys: string[]): void;
}

export function splitString(s: string, size: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length; i += size) out.push(s.slice(i, i + size));
  return out.length ? out : [''];
}

export function putChunked(store: KeyValueStore, key: string, value: string, size: number, ttlSeconds?: number): void {
  const parts = splitString(value, size);
  const values: Record<string, string> = {};
  parts.forEach((p, i) => (values[`${key}:${i}`] = p));
  values[key] = JSON.stringify({ n: parts.length });
  store.putAll(values, ttlSeconds);
}

export function getChunked(store: KeyValueStore, key: string): string | null {
  const head = store.get(key);
  if (!head) return null;
  let n: number;
  try {
    n = JSON.parse(head).n;
  } catch {
    return null;
  }
  const keys = Array.from({ length: n }, (_, i) => `${key}:${i}`);
  const got = store.getAll(keys);
  const parts: string[] = [];
  for (const k of keys) {
    if (got[k] === undefined || got[k] === null) return null;
    parts.push(got[k]);
  }
  return parts.join('');
}
