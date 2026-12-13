import type { GridSnapshot } from './grid';
import { allowedEmails } from './vault';

const ACCESS_TAB_ACESS_OR_ACCESS = /^ac+es+$/i;
const EMAIL_HEADER = /^e-?mails?$/i;

export function accessEmails(snapshot: GridSnapshot): string[] | null {
  const tab = snapshot.sheets.find((s) => ACCESS_TAB_ACESS_OR_ACCESS.test(s.title.trim()));
  if (!tab) return null;
  const header = tab.cells.find((c) => c.r <= 5 && EMAIL_HEADER.test((c.v ?? '').trim()));
  const cells = header ? tab.cells.filter((c) => c.c === header.c && c.r > header.r) : tab.cells;
  return allowedEmails(cells.flatMap((c) => (c.v ?? '').split(/[\s,;]+/)));
}
