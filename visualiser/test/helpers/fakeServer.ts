import { gzipSync, gunzipSync } from 'node:zlib';
import type { GridSnapshot } from '../../src/shared/grid';
import type { KeyValueStore } from '../../src/server/chunks';
import type { PropertyStore, ServerEnv } from '../../src/server/env';

export interface FakeEnv extends ServerEnv {
  cacheData: Map<string, string>;
  propData: Map<string, string>;
  fetches: number;
  locked: boolean;
  lockAvailable: boolean;
  modifiedTime: string;
}

export function fakeCache(data = new Map<string, string>()): KeyValueStore {
  return {
    get: (k) => data.get(k) ?? null,
    getAll: (ks) => Object.fromEntries(ks.filter((k) => data.has(k)).map((k) => [k, data.get(k)!])),
    putAll: (values) => {
      for (const [k, v] of Object.entries(values)) {
        if (k.length > 250) throw new Error('cache key too long');
        if (v.length > 100_000) throw new Error('cache value too large');
        data.set(k, v);
      }
    },
    removeAll: (ks) => ks.forEach((k) => data.delete(k)),
  };
}

export function fakeProps(data = new Map<string, string>()): PropertyStore {
  return {
    getProperty: (k) => data.get(k) ?? null,
    getProperties: () => Object.fromEntries(data),
    setProperties: (values) => {
      for (const [k, v] of Object.entries(values)) {
        if (v.length > 9 * 1024) throw new Error(`property ${k} too large`);
        data.set(k, v);
      }
    },
    deleteProperty: (k) => void data.delete(k),
  };
}

export const nodeCodec = {
  gzipToBase64: (text: string) => gzipSync(Buffer.from(text, 'utf8')).toString('base64'),
  base64ToText: (b64: string) => gunzipSync(Buffer.from(b64, 'base64')).toString('utf8'),
};

export function fakeEnv(snapshot: () => GridSnapshot): FakeEnv {
  const cacheData = new Map<string, string>();
  const propData = new Map<string, string>();
  const env: FakeEnv = {
    cacheData,
    propData,
    fetches: 0,
    locked: false,
    lockAvailable: true,
    modifiedTime: '2026-12-12T10:00:00.000Z',
    cache: fakeCache(cacheData),
    props: fakeProps(propData),
    codec: nodeCodec,
    now: () => new Date('2026-12-12T12:00:00Z'),
    readModifiedTime: () => env.modifiedTime,
    fetchSnapshot: (stamp) => {
      env.fetches++;
      return { ...snapshot(), sourceStamp: stamp };
    },
    lock: () => ({
      tryLock: () => {
        if (!env.lockAvailable || env.locked) return false;
        env.locked = true;
        return true;
      },
      releaseLock: () => {
        env.locked = false;
      },
    }),
  };
  return env;
}
