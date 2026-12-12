import { hierarchy, type HierarchyNode } from 'd3-hierarchy';
import type { Person } from '../../shared/model';
import type { ModelIndex } from '../state/modelIndex';

export interface VNode {
  id: string;
  person?: Person;
  hasChildren: boolean;
  hidden: number;
}

export function buildVisible(index: ModelIndex, rootIds: string[], expanded: Set<string>): HierarchyNode<VNode> {
  const virtual: VNode = { id: '__root__', hasChildren: true, hidden: 0 };
  const make = (id: string): VNode | undefined => {
    const person = index.byId.get(id);
    if (!person) return undefined;
    const open = expanded.has(id);
    return {
      id,
      person,
      hasChildren: person.childIds.length > 0,
      hidden: open ? 0 : index.descendants.get(id) ?? 0,
    };
  };
  return hierarchy<VNode>(virtual, (n) => {
    if (!n.person) return rootIds.map(make).filter((v): v is VNode => !!v);
    if (!n.hasChildren || !expanded.has(n.id)) return undefined;
    return n.person.childIds.map(make).filter((v): v is VNode => !!v);
  });
}
