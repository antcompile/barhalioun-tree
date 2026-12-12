import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { actions, type State, type Store } from '../state/store';
import { TreeRenderer } from '../tree/render';

export interface TreeHandle {
  renderer: TreeRenderer | null;
}

export function TreeView({ store, state, handle }: { store: Store; state: State; handle: TreeHandle }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = new TreeRenderer(host.current!, {
      onSelect: (id) => actions.select(store, id),
      onToggle: (id) => actions.toggle(store, id),
      onJump: (id) => actions.reveal(store, id),
      onNavigate: (id) => {
        actions.select(store, id);
        r.focusEntry(id);
        if (!r.isInView(id)) actions.camera(store, 'centre', id);
      },
      onMenu: (id, x, y) => store.set({ menu: { id, x, y } }),
    });
    handle.renderer = r;
    r.update(store.get());
    return () => {
      r.destroy();
      handle.renderer = null;
    };
  }, [store]);
  useLayoutEffect(() => {
    handle.renderer?.update(state);
    if (state.focusId) queueMicrotask(() => store.set({ focusId: null }));
  });
  return <div class="tree-host" ref={host} style={{ position: 'absolute', inset: 0 }} />;
}
