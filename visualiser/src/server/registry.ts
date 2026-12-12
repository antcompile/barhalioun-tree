import { emptyRegistry, type Registry } from '../shared/parse/ids';
import { PROP, REGISTRY_CHUNK } from './config';
import { splitString } from './chunks';
import type { GzipCodec, PropertyStore } from './env';

const countKey = `${PROP.registryPrefix}COUNT`;
const partKey = (i: number) => `${PROP.registryPrefix}${i}`;

export function loadRegistry(props: PropertyStore, codec: GzipCodec): Registry {
  const n = Number(props.getProperty(countKey) ?? '0');
  if (!Number.isInteger(n) || n <= 0) return emptyRegistry();
  const parts: string[] = [];
  for (let i = 0; i < n; i++) {
    const part = props.getProperty(partKey(i));
    if (part === null) return emptyRegistry();
    parts.push(part);
  }
  try {
    const registry = JSON.parse(codec.base64ToText(parts.join(''))) as Registry;
    return registry && registry.version === 1 && registry.entries ? registry : emptyRegistry();
  } catch {
    return emptyRegistry();
  }
}

export function saveRegistry(props: PropertyStore, codec: GzipCodec, registry: Registry): number {
  const parts = splitString(codec.gzipToBase64(JSON.stringify(registry)), REGISTRY_CHUNK);
  const previous = Number(props.getProperty(countKey) ?? '0');
  const values: Record<string, string> = { [countKey]: String(parts.length) };
  parts.forEach((p, i) => (values[partKey(i)] = p));
  props.setProperties(values);
  for (let i = parts.length; i < previous; i++) props.deleteProperty(partKey(i));
  return parts.reduce((sum, p) => sum + p.length, 0);
}
