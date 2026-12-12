import { useEffect, useRef } from 'preact/hooks';
import { t } from '../i18n';
import type { State, Store } from '../state/store';
import { Icon } from './Icon';
import type { TreeHandle } from './TreeView';
import { useMedia } from './useMedia';

export const OVERVIEW_MIN = '(min-width: 600px)';

export function OverviewMap({ store, state, tree }: { store: Store; state: State; tree: TreeHandle }) {
  const roomy = useMedia(OVERVIEW_MIN);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = roomy && state.overview;
  useEffect(() => {
    if (!shown) return;
    tree.renderer?.attachOverview(canvas.current);
    return () => tree.renderer?.attachOverview(null);
  }, [shown, tree.renderer]);
  if (!roomy) return null;
  if (!state.overview) {
    return (
      <button type="button" class="icon-button overview-open" aria-label={t.showOverview} title={t.showOverview} onClick={() => store.set({ overview: true })}>
        <Icon name="map" />
      </button>
    );
  }
  return (
    <section class="overview" aria-label={t.overviewMap}>
      <canvas ref={canvas} aria-hidden="true" />
      <button type="button" class="icon-button overview-close" aria-label={t.closeOverview} title={t.closeOverview} onClick={() => store.set({ overview: false })}>
        <Icon name="close" />
      </button>
    </section>
  );
}
