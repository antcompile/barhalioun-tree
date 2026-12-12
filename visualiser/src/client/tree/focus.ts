import type { ModelIndex } from '../state/modelIndex';

export function ancestorSet(index: ModelIndex, id: string): Set<string> {
  return new Set(index.ancestors(id));
}

export function descendantSet(index: ModelIndex, id: string): Set<string> {
  const out = new Set<string>();
  const stack = [...(index.byId.get(id)?.childIds ?? [])];
  while (stack.length) {
    const cur = stack.pop()!;
    if (out.has(cur)) continue;
    out.add(cur);
    stack.push(...(index.byId.get(cur)?.childIds ?? []));
  }
  return out;
}

export function focusSet(index: ModelIndex, id: string): Set<string> {
  const s = descendantSet(index, id);
  for (const a of index.ancestors(id)) s.add(a);
  s.add(id);
  return s;
}

export function lineage(index: ModelIndex, id: string): string[] {
  return [...index.ancestors(id).reverse(), id];
}

export function pathBetween(index: ModelIndex, a: string, b: string): string[] | null {
  const la = lineage(index, a);
  const lb = lineage(index, b);
  let i = 0;
  while (i < la.length && i < lb.length && la[i] === lb[i]) i++;
  if (i === 0) return null;
  return [...la.slice(i - 1).reverse(), ...lb.slice(i)];
}
