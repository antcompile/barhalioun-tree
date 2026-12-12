import type { GridSnapshot } from '../shared/grid';
import type { KeyValueStore } from './chunks';

export interface PropertyStore {
  getProperty(key: string): string | null;
  getProperties(): Record<string, string>;
  setProperties(values: Record<string, string>): void;
  deleteProperty(key: string): void;
}

export interface GzipCodec {
  gzipToBase64(text: string): string;
  base64ToText(gzBase64: string): string;
}

export interface ScriptLock {
  tryLock(timeoutMs: number): boolean;
  releaseLock(): void;
}

export interface ServerEnv {
  cache: KeyValueStore;
  props: PropertyStore;
  codec: GzipCodec;
  lock(): ScriptLock;
  readModifiedTime(): string;
  fetchSnapshot(sourceStamp: string): GridSnapshot;
  now(): Date;
}

export class EditorContextRequired extends Error {
  constructor() {
    super('This action runs only from the workbook menu or sidebar.');
    this.name = 'EditorContextRequired';
  }
}

export class TriggerContextRequired extends Error {
  constructor() {
    super('This handler runs only from an installed trigger.');
    this.name = 'TriggerContextRequired';
  }
}
