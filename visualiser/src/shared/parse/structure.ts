import type { PersonCell } from './cells';
import type { IssueSink } from './issues';

export interface StructureResult {
  parentOf: Map<PersonCell, PersonCell | undefined>;
  roots: PersonCell[];
}

export class ColumnIndex {
  private readonly byCol = new Map<number, PersonCell[]>();

  constructor(people: PersonCell[]) {
    for (const p of people) {
      const list = this.byCol.get(p.c) ?? [];
      list.push(p);
      this.byCol.set(p.c, list);
    }
    for (const list of this.byCol.values()) list.sort((a, b) => a.r - b.r);
  }

  column(c: number): PersonCell[] {
    return this.byCol.get(c) ?? [];
  }

  blockContaining(c: number, r: number): PersonCell | undefined {
    let found: PersonCell | undefined;
    for (const p of this.column(c)) {
      if (p.r > r) break;
      if (r <= p.rowEnd) found = p;
    }
    return found;
  }

  lastAtOrAbove(c: number, r: number): PersonCell | undefined {
    let found: PersonCell | undefined;
    for (const p of this.column(c)) {
      if (p.r > r) break;
      found = p;
    }
    return found;
  }
}

export function resolveStructure(gid: number, people: PersonCell[], issues: IssueSink): StructureResult {
  const columns = new ColumnIndex(people);
  const parentOf = new Map<PersonCell, PersonCell | undefined>();
  const roots: PersonCell[] = [];

  for (const p of people) {
    if (p.colEnd !== p.c) issues.add('MERGE_HORIZONTAL', gid, p.a1, 'A merged cell spans several columns.');
    let parent: PersonCell | undefined;
    for (let k = p.c - 1; k >= 1 && !parent; k--) {
      parent = columns.blockContaining(k, p.r);
      if (parent && k < p.c - 1)
        issues.add('STRUCT_SKIP', gid, p.a1, 'The parent column is empty on this row; the parent was found further left.', {
          detail: { parent: parent.a1 },
        });
    }
    if (!parent && p.c > 1) issues.add('STRUCT_ORPHAN', gid, p.a1, 'This person has no ancestor and is not in column A.');
    if (parent && parent.c === p.c - 1) {
      const byPosition = columns.lastAtOrAbove(p.c - 1, p.r);
      if (byPosition && byPosition !== parent)
        issues.add('STRUCT_MERGE_MISMATCH', gid, p.a1, 'The merged block and the position above point to different parents.', {
          detail: { byMerge: parent.a1, byPosition: byPosition.a1 },
        });
    }
    if (parent && p.rowEnd > parent.rowEnd)
      issues.add('STRUCT_OVERFLOW', gid, p.a1, 'This block extends below the block of its parent.', { detail: { parent: parent.a1 } });
    parentOf.set(p, parent);
    if (!parent) roots.push(p);
  }

  for (let c = 1; c <= Math.max(0, ...people.map((p) => p.c)); c++) {
    const col = columns.column(c);
    for (let i = 1; i < col.length; i++)
      if (col[i].r <= col[i - 1].rowEnd)
        issues.add('STRUCT_OVERLAP', gid, col[i].a1, 'Two blocks in one column overlap.', { detail: { other: col[i - 1].a1 } });
  }
  roots.sort((a, b) => a.r - b.r || a.c - b.c);
  return { parentOf, roots };
}
