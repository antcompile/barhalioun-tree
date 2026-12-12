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

export type Step = 'parent' | 'child' | 'spouse';

function neighbours(index: ModelIndex, id: string): [string, Step][] {
  const p = index.byId.get(id);
  if (!p) return [];
  const out: [string, Step][] = [];
  if (p.parentId) out.push([p.parentId, 'parent']);
  for (const c of p.childIds) out.push([c, 'child']);
  for (const u of index.unionsOf(id)) {
    const other = u.personId === id ? u.partnerId : u.personId;
    if (other && other !== id && index.byId.has(other)) out.push([other, 'spouse']);
  }
  return out;
}

const MARRIAGE_COST = 1000;

export function pathBetween(index: ModelIndex, a: string, b: string): string[] | null {
  if (!index.byId.has(a) || !index.byId.has(b)) return null;
  if (a === b) return [a];
  const cost = new Map<string, number>([[a, 0]]);
  const prev = new Map<string, string>();
  const queue: [number, string][] = [[0, a]];
  while (queue.length) {
    let best = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i][0] < queue[best][0]) best = i;
    const [c, id] = queue[best];
    queue[best] = queue[queue.length - 1];
    queue.pop();
    if (c > (cost.get(id) ?? Infinity)) continue;
    if (id === b) break;
    for (const [n, step] of neighbours(index, id)) {
      const nc = c + (step === 'spouse' ? MARRIAGE_COST : 1);
      if (nc < (cost.get(n) ?? Infinity)) {
        cost.set(n, nc);
        prev.set(n, id);
        queue.push([nc, n]);
      }
    }
  }
  if (!cost.has(b)) return null;
  const chain = [b];
  while (chain[chain.length - 1] !== a) chain.push(prev.get(chain[chain.length - 1])!);
  return chain.reverse();
}

export function stepBetween(index: ModelIndex, from: string, to: string): Step | null {
  const p = index.byId.get(from);
  const q = index.byId.get(to);
  if (!p || !q) return null;
  if (p.parentId === to) return 'parent';
  if (q.parentId === from) return 'child';
  return 'spouse';
}
