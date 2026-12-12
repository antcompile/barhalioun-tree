import type { FieldSet } from '../shared/model';
import { CACHE, SCHEMA_VERSION } from './config';
import { getChunked, putChunked, type KeyValueStore } from './chunks';

export const modelCacheKey = (stamp: string, fieldSet: FieldSet) => `${CACHE.modelPrefix}:${SCHEMA_VERSION}:${stamp}:${fieldSet}`;
export const checkCacheKey = (stamp: string) => `${CACHE.checkPrefix}:${SCHEMA_VERSION}:${stamp}`;
export const familiesCacheKey = (stamp: string) => `VIZ:families:${SCHEMA_VERSION}:${stamp}`;

export function readCached(cache: KeyValueStore, key: string): string | null {
  return getChunked(cache, key);
}

export function writeCached(cache: KeyValueStore, key: string, value: string): void {
  putChunked(cache, key, value, CACHE.chunkSize, CACHE.lifetimeSeconds);
}
