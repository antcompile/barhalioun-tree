import { locationBridge, personFragment } from '../state/url';
import type { Store } from '../state/store';

export type CopyResult = 'copied' | 'manual';

export function linkFor(store: Store, id: string): string {
  return locationBridge().linkTo(personFragment(store.get(), id));
}

function execCopy(text: string): boolean {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

export async function copyText(text: string): Promise<CopyResult> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return 'copied';
    }
  } catch {
  }
  return execCopy(text) ? 'copied' : 'manual';
}

export let lastCopy: { id: string; result: CopyResult; link: string } | null = null;
const listeners = new Set<() => void>();
export function onCopy(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function copyPersonLink(store: Store, id: string) {
  const link = linkFor(store, id);
  const result = await copyText(link);
  lastCopy = { id, result, link };
  for (const fn of listeners) fn();
}
