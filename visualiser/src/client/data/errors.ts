import type { LoadError } from '../state/store';

const QUOTA = /quota|too many times|rate limit|exceeded maximum|limit exceeded|bandwidth/i;

export function classifyLoadError(e: unknown): LoadError {
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  return QUOTA.test(msg) ? 'quota' : 'unreachable';
}
