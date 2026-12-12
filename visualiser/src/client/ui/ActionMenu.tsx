import { useEffect, useRef } from 'preact/hooks';
import { t } from '../i18n';
import { copyPersonLink } from './copyLink';
import { personActions } from './PersonActions';
import type { State, Store } from '../state/store';

export function ActionMenu({ store, state }: { store: Store; state: State }) {
  const ref = useRef<HTMLDivElement>(null);
  const menu = state.menu;
  useEffect(() => {
    if (!menu) return;
    ref.current?.querySelector('button')?.focus();
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) store.set({ menu: null });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        store.set({ menu: null, focusId: menu.id });
      }
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [menu?.id, menu?.x, menu?.y]);
  if (!menu || !state.index) return null;
  const items = personActions(store, state, menu.id);
  const vw = typeof window !== 'undefined' ? window.innerWidth : 360;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 640;
  const left = Math.max(8, Math.min(menu.x, vw - 248));
  const top = Math.max(8, Math.min(menu.y, vh - (items.length + 1) * 48 - 8));
  const close = (fn: () => void) => () => {
    store.set({ menu: null });
    fn();
  };
  return (
    <div class="action-menu" role="menu" aria-label={t.actions} ref={ref} style={{ left: `${left}px`, top: `${top}px` }}>
      {items.map((a) => (
        <button type="button" role="menuitem" class="menu-item" onClick={close(a.run)}>
          {a.label}
        </button>
      ))}
      <button type="button" role="menuitem" class="menu-item" onClick={close(() => copyPersonLink(store, menu.id))}>
        {t.copyLink}
      </button>
    </div>
  );
}
