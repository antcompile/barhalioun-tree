import { t } from '../i18n';
import { familyTitle } from '../state/people';
import { actions, type State, type Store } from '../state/store';

export interface ActionItem {
  label: string;
  run: () => void;
}

export function personActions(store: Store, state: State, id: string): ActionItem[] {
  const index = state.index!;
  const p = index.byId.get(id);
  if (!p) return [];
  const items: ActionItem[] = [
    { label: t.centreHere, run: () => actions.reveal(store, id) },
    { label: t.showLineageOnly, run: () => actions.lineageOnly(store, id) },
  ];
  if (p.childIds.length) {
    items.push({ label: t.expandAllBelow, run: () => actions.setBranch(store, id, true) });
    items.push({ label: t.collapseAllBelow, run: () => actions.setBranch(store, id, false) });
  }
  const seen = new Set<string>();
  for (const s of index.spousesOf(id)) {
    const target = s.targetId ? index.byId.get(s.targetId) : undefined;
    if (!target || target.familyId === p.familyId || seen.has(target.familyId)) continue;
    seen.add(target.familyId);
    items.push({ label: t.showInOtherFamily(familyTitle(index, target.familyId, state.lang)), run: () => actions.reveal(store, target.id) });
  }
  return items;
}
