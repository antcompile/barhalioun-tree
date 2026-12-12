import { useEffect, useState } from 'preact/hooks';
import type { State, Store } from '../state/store';

export function useStore(store: Store): State {
  const [state, setState] = useState(store.get());
  useEffect(() => store.subscribe((s) => setState(s)), [store]);
  return state;
}
