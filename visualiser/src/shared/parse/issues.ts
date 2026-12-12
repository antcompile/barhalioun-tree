import type { Issue, Severity } from '../model';

export const ISSUE_SEVERITY = {
  STRUCT_OVERFLOW: 'error',
  STRUCT_OVERLAP: 'error',
  STRUCT_ORPHAN: 'error',
  STRUCT_SKIP: 'warning',
  STRUCT_MERGE_MISMATCH: 'warning',
  MERGE_HORIZONTAL: 'warning',
  COLOUR_UNKNOWN: 'warning',
  COLOUR_MISSING: 'warning',
  NAME_EMPTY: 'info',
  NAME_MULTI: 'info',
  NOTE_MISSING: 'info',
  NOTE_UNKNOWN_LINE: 'info',
  NOTE_FIELD_SUSPECT: 'info',
  DATE_UNPARSED: 'info',
  LINK_STALE: 'warning',
  LINK_UNVALIDATED: 'warning',
  LINK_AS_URL: 'info',
  LINK_RESCUED: 'info',
  RANGE_SPAN: 'info',
  DUP_SIBLING_NAME: 'info',
  BRANCH_UNLINKED: 'info',
  LEGEND_MISSING: 'warning',
  COLOUR_NOT_IN_LEGEND: 'info',
  CELL_SIDE_NOTE: 'info',
  MOTHER_INFERRED: 'info',
  TEXT_CHAR_REMOVED: 'info',
  NAMES_AR_DUPLICATE: 'warning',
  NAMES_AR_STATUS: 'info',
  EMIGRATION_UNMAPPED: 'info',
} as const satisfies Record<string, Severity>;

export type IssueCode = keyof typeof ISSUE_SEVERITY;

export class IssueSink {
  readonly list: Issue[] = [];

  add(code: IssueCode, gid: number, a1: string, message: string, extra: { personId?: string; detail?: Record<string, string> } = {}): void {
    const issue: Issue = { code, severity: ISSUE_SEVERITY[code], gid, a1, message };
    if (extra.personId) issue.personId = extra.personId;
    if (extra.detail) issue.detail = extra.detail;
    this.list.push(issue);
  }

  countByCode(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const i of this.list) out[i.code] = (out[i.code] ?? 0) + 1;
    return out;
  }
}
