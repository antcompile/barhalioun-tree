import { base32Lower, sha256, utf8 } from '../search/personKey';

export interface RegistryEntry {
  id: string;
  pathKey: string;
  aliases: string[];
  segment: string;
  parentId?: string;
  sex: string;
  birth: string;
  folded: string;
  siblingIndex: number;
  childNames: string[];
  anchors: string[];
  lastSeen: string;
  tombstone?: boolean;
}

export interface Registry {
  version: 1;
  entries: Record<string, RegistryEntry>;
}

export interface IdCandidate {
  pathKey: string;
  segment: string;
  parentIndex?: number;
  sex: string;
  birth: string;
  folded: string;
  siblingIndex: number;
  childNames: string[];
  anchors: string[];
}

export type MatchRule = 'path' | 'parentSegment' | 'anchor' | 'birth' | 'children' | 'nameBirth' | 'new';

export const TOMBSTONE_DAYS = 400;

export function emptyRegistry(): Registry {
  return { version: 1, entries: {} };
}

function mintId(pathKey: string, taken: (id: string) => boolean): string {
  for (let salt = 0; ; salt++) {
    const id = 'p' + base32Lower(sha256(utf8(salt ? `${pathKey}#${salt}` : pathKey))).slice(0, 7);
    if (!taken(id)) return id;
  }
}

function uniqueOf<T>(list: T[]): T | undefined {
  return list.length === 1 ? list[0] : undefined;
}

export interface AssignResult {
  ids: string[];
  rules: MatchRule[];
  registry: Registry;
}

export function assignIds(candidates: IdCandidate[], previous: Registry | undefined, now: Date): AssignResult {
  const prior = previous ?? emptyRegistry();
  const live = Object.values(prior.entries);
  const used = new Set<string>();
  const ids: string[] = new Array(candidates.length);
  const rules: MatchRule[] = new Array(candidates.length);
  const stamp = now.toISOString();

  const byPath = new Map<string, RegistryEntry[]>();
  const byAnchor = new Map<string, RegistryEntry[]>();
  const byParent = new Map<string, RegistryEntry[]>();
  const byNameBirth = new Map<string, RegistryEntry[]>();
  const add = <K>(m: Map<K, RegistryEntry[]>, k: K, e: RegistryEntry) => (m.get(k) ?? m.set(k, []).get(k)!).push(e);
  for (const e of live) {
    for (const k of [e.pathKey, ...e.aliases]) add(byPath, k, e);
    for (const a of e.anchors) add(byAnchor, a, e);
    if (e.parentId) add(byParent, e.parentId, e);
    if (e.birth) add(byNameBirth, `${e.folded}|${e.birth}`, e);
  }
  const free = (list: RegistryEntry[] | undefined) => (list ?? []).filter((e) => !used.has(e.id));

  const nameBirthCount = new Map<string, number>();
  for (const c of candidates) if (c.birth) nameBirthCount.set(`${c.folded}|${c.birth}`, (nameBirthCount.get(`${c.folded}|${c.birth}`) ?? 0) + 1);

  const order = candidates.map((_, i) => i).sort((a, b) => depth(candidates, a) - depth(candidates, b) || a - b);
  const next: Record<string, RegistryEntry> = {};

  for (const i of order) {
    const c = candidates[i];
    const parentId = c.parentIndex !== undefined ? ids[c.parentIndex] : undefined;
    const siblingsOfParent = () => free(parentId ? byParent.get(parentId) : undefined);
    let hit: RegistryEntry | undefined;
    let rule: MatchRule = 'new';
    const attempt = (r: MatchRule, list: RegistryEntry[]) => {
      if (hit) return;
      const one = uniqueOf(list);
      if (one) {
        hit = one;
        rule = r;
      }
    };
    attempt('path', free(byPath.get(c.pathKey)));
    if (parentId) attempt('parentSegment', siblingsOfParent().filter((e) => e.segment === c.segment));
    for (const a of c.anchors) attempt('anchor', free(byAnchor.get(a)));
    if (parentId && c.birth) attempt('birth', siblingsOfParent().filter((e) => e.sex === c.sex && e.birth === c.birth));
    if (parentId && c.childNames.length)
      attempt(
        'children',
        siblingsOfParent().filter((e) => e.siblingIndex === c.siblingIndex && sharesHalf(c.childNames, e.childNames)),
      );
    if (c.birth && nameBirthCount.get(`${c.folded}|${c.birth}`) === 1)
      attempt('nameBirth', free(byNameBirth.get(`${c.folded}|${c.birth}`)));

    const id = hit ? hit.id : mintId(c.pathKey, (x) => used.has(x) || x in prior.entries || x in next);
    used.add(id);
    ids[i] = id;
    rules[i] = rule;
    const aliases = hit ? [...hit.aliases] : [];
    if (hit && hit.pathKey !== c.pathKey && !aliases.includes(hit.pathKey)) aliases.push(hit.pathKey);
    next[id] = {
      id,
      pathKey: c.pathKey,
      aliases: aliases.filter((a) => a !== c.pathKey),
      segment: c.segment,
      parentId,
      sex: c.sex,
      birth: c.birth,
      folded: c.folded,
      siblingIndex: c.siblingIndex,
      childNames: c.childNames,
      anchors: c.anchors,
      lastSeen: stamp,
    };
  }

  const cutoff = now.getTime() - TOMBSTONE_DAYS * 86_400_000;
  for (const e of live) {
    if (used.has(e.id)) continue;
    if (Date.parse(e.lastSeen) < cutoff) continue;
    next[e.id] = { ...e, tombstone: true };
  }
  return { ids, rules, registry: { version: 1, entries: next } };
}

function depth(candidates: IdCandidate[], i: number): number {
  let d = 0;
  for (let p = candidates[i].parentIndex; p !== undefined; p = candidates[p].parentIndex) d++;
  return d;
}

function sharesHalf(a: string[], b: string[]): boolean {
  if (!a.length || !b.length) return false;
  const pool = new Set(b);
  const common = a.filter((x) => pool.has(x)).length;
  return common * 2 >= Math.max(a.length, b.length);
}

export function resolveTombstone(registry: Registry, id: string): { id: string; redirected: boolean } | undefined {
  let entry = registry.entries[id];
  let redirected = false;
  while (entry?.tombstone) {
    redirected = true;
    if (!entry.parentId) return undefined;
    entry = registry.entries[entry.parentId];
  }
  return entry ? { id: entry.id, redirected } : undefined;
}
