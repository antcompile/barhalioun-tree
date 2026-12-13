import { actions, type State, type Store } from '../state/store';
import { t } from '../i18n';
import { Icon } from './Icon';
import type { TreeHandle } from './TreeView';

export function ControlCluster({ store, state, tree }: { store: Store; state: State; tree: TreeHandle }) {
  const list = state.view === 'list';
  const buttons: { label: string; icon: string; run: () => void; disabled?: boolean }[] = list
    ? [
        {
          label: t.tree,
          icon: 'tree',
          run: () => {
            store.set({ view: 'tree' });
            if (state.selection) actions.camera(store, 'centre', state.selection);
          },
        },
      ]
    : [
        { label: t.fit, icon: 'fit', run: () => actions.camera(store, 'fit') },
        { label: t.backToSelected, icon: 'selected', run: () => state.selection && actions.camera(store, 'centre', state.selection), disabled: !state.selection },
        { label: t.backToRoot, icon: 'root', run: () => actions.camera(store, 'root') },
        { label: t.list, icon: 'list', run: () => store.set({ view: 'list' }) },
        { label: t.zoomIn, icon: 'plus', run: () => tree.renderer?.zoomBy(1.5) },
        { label: t.zoomOut, icon: 'minus', run: () => tree.renderer?.zoomBy(1 / 1.5) },
      ];
  return (
    <div class="cluster" role="toolbar" aria-label={t.tree}>
      {buttons.map((b) => (
        <button type="button" class="icon-button" aria-label={b.label} data-tip={b.label} onClick={b.run} disabled={b.disabled}>
          <Icon name={b.icon} />
        </button>
      ))}
    </div>
  );
}
