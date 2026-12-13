import { unzipSync, strFromU8 } from 'fflate';
import type { CellRec, GridSnapshot, MergeRec, NamedRangeRec, SheetGrid } from '../shared/grid';
import { parseRange, rangeToA1 } from '../shared/a1';
import { applyExcelTint, normaliseHex } from '../shared/colour';
import defaultGids from '../shared/gids.json';

export interface GidEntry {
  title: string;
  gid: number;
  index: number;
}

export interface ExtractXlsxOptions {
  parseXml: (xml: string) => Document;
  gids?: GidEntry[];
  spreadsheetId?: string;
  sourceStamp?: string;
  fetchedAt?: string;
}

const NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_PKG_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const NS_DOC_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const NS_DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const REL_COMMENTS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments';
const WHITE = '#ffffff';

type Files = Record<string, Uint8Array>;

function els(parent: Document | Element, ns: string, local: string): Element[] {
  return Array.from(parent.getElementsByTagNameNS(ns, local) as ArrayLike<Element>);
}

function childEls(parent: Element, local: string): Element[] {
  const out: Element[] = [];
  for (let n = parent.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === 1 && (n as Element).localName === local) out.push(n as Element);
  }
  return out;
}

function firstChild(parent: Element, local: string): Element | undefined {
  return childEls(parent, local)[0];
}

function relId(el: Element): string | null {
  return el.getAttributeNS(NS_DOC_REL, 'id') || el.getAttribute('r:id');
}

function joinPath(baseFile: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const parts = baseFile.split('/');
  parts.pop();
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

function relsPathFor(partPath: string): string {
  const parts = partPath.split('/');
  const name = parts.pop()!;
  return [...parts, '_rels', `${name}.rels`].join('/');
}

interface Rel {
  type: string;
  target: string;
  external: boolean;
}

function readRels(files: Files, partPath: string, parseXml: (s: string) => Document): Map<string, Rel> {
  const out = new Map<string, Rel>();
  const relsPath = relsPathFor(partPath);
  const bytes = files[relsPath];
  if (!bytes) return out;
  const doc = parseXml(strFromU8(bytes));
  for (const r of els(doc, NS_PKG_REL, 'Relationship')) {
    const external = r.getAttribute('TargetMode') === 'External';
    const target = r.getAttribute('Target') ?? '';
    out.set(r.getAttribute('Id') ?? '', {
      type: r.getAttribute('Type') ?? '',
      target: external ? target : joinPath(partPath, target),
      external,
    });
  }
  return out;
}

function textOf(el: Element): string {
  let s = '';
  for (const t of els(el, NS_MAIN, 't')) {
    const insidePhonetic = t.parentNode && (t.parentNode as Element).localName === 'rPh';
    if (!insidePhonetic) s += t.textContent ?? '';
  }
  return s;
}

function normaliseNewlines(s: string): string {
  return s.replace(/\r\n?/g, '\n');
}

const THEME_ORDER = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];

function readThemeColours(files: Files, parseXml: (s: string) => Document): string[] {
  const bytes = files['xl/theme/theme1.xml'];
  if (!bytes) return [];
  const doc = parseXml(strFromU8(bytes));
  const scheme = els(doc, NS_DRAWING, 'clrScheme')[0];
  if (!scheme) return [];
  return THEME_ORDER.map((name) => {
    const slot = firstChild(scheme, name);
    if (!slot) return '';
    const srgb = firstChild(slot, 'srgbClr');
    if (srgb) return normaliseHex(srgb.getAttribute('val')) ?? '';
    const sys = firstChild(slot, 'sysClr');
    return normaliseHex(sys?.getAttribute('lastClr')) ?? '';
  });
}

const INDEXED_COLOURS: Record<number, string> = { 8: '#000000', 9: '#ffffff', 10: '#ff0000', 11: '#00ff00', 12: '#0000ff', 13: '#ffff00', 14: '#ff00ff', 15: '#00ffff', 64: '#000000' };

function resolveColour(el: Element | undefined, theme: string[]): string | undefined {
  if (!el) return undefined;
  let hex: string | undefined;
  const rgb = el.getAttribute('rgb');
  const themeIdx = el.getAttribute('theme');
  const indexed = el.getAttribute('indexed');
  if (rgb) hex = normaliseHex(rgb);
  else if (themeIdx !== null && themeIdx !== '') hex = theme[Number(themeIdx)] || undefined;
  else if (indexed !== null && indexed !== '') hex = INDEXED_COLOURS[Number(indexed)];
  if (!hex) return undefined;
  const tint = Number(el.getAttribute('tint') ?? 0);
  return tint ? applyExcelTint(hex, tint) : hex;
}

interface Styles {
  fillOfXf: (string | undefined)[];
  numFmtOfXf: (string | undefined)[];
}

const BUILTIN_DATE_FORMATS: Record<number, string> = {
  14: 'm/d/yyyy',
  15: 'd-mmm-yy',
  16: 'd-mmm',
  17: 'mmm-yy',
  22: 'm/d/yyyy h:mm',
};

function readStyles(files: Files, parseXml: (s: string) => Document, theme: string[]): Styles {
  const bytes = files['xl/styles.xml'];
  if (!bytes) return { fillOfXf: [], numFmtOfXf: [] };
  const doc = parseXml(strFromU8(bytes));
  const customFormats = new Map<number, string>();
  for (const nf of els(doc, NS_MAIN, 'numFmt')) customFormats.set(Number(nf.getAttribute('numFmtId')), nf.getAttribute('formatCode') ?? '');
  const fillsEl = els(doc, NS_MAIN, 'fills')[0];
  const fills: (string | undefined)[] = fillsEl
    ? childEls(fillsEl, 'fill').map((f) => {
        const pf = firstChild(f, 'patternFill');
        if (!pf) return undefined;
        const type = pf.getAttribute('patternType');
        if (type !== 'solid') return undefined;
        const colour = resolveColour(firstChild(pf, 'fgColor'), theme) ?? resolveColour(firstChild(pf, 'bgColor'), theme);
        return colour === WHITE ? undefined : colour;
      })
    : [];
  const xfsEl = els(doc, NS_MAIN, 'cellXfs')[0];
  const xfs = xfsEl ? childEls(xfsEl, 'xf') : [];
  return {
    fillOfXf: xfs.map((xf) => fills[Number(xf.getAttribute('fillId') ?? 0)]),
    numFmtOfXf: xfs.map((xf) => {
      const id = Number(xf.getAttribute('numFmtId') ?? 0);
      return customFormats.get(id) ?? BUILTIN_DATE_FORMATS[id];
    }),
  };
}

function isDateFormat(code: string | undefined): code is string {
  if (!code) return false;
  const unquoted = code.replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '');
  return /[dy]/i.test(unquoted) || /m{3,}/i.test(unquoted);
}

function serialToDateParts(serial: number): { y: number; m: number; d: number } {
  const ms = Math.round((serial - 25569) * 86400000);
  const dt = new Date(ms);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

function formatDate(serial: number, code: string): string {
  const { y, m, d } = serialToDateParts(serial);
  const pad = (n: number) => String(n).padStart(2, '0');
  return code
    .replace(/\\(.)/g, '$1')
    .replace(/"([^"]*)"/g, '$1')
    .replace(/yyyy|yy|mm|m|dd|d/gi, (tok) => {
      switch (tok.toLowerCase()) {
        case 'yyyy':
          return String(y);
        case 'yy':
          return pad(y % 100);
        case 'mm':
          return pad(m);
        case 'm':
          return String(m);
        case 'dd':
          return pad(d);
        default:
          return String(d);
      }
    });
}

function formatNumber(raw: string, fmt: string | undefined): string {
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw;
  if (isDateFormat(fmt)) return formatDate(n, fmt);
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toPrecision(15)));
}

function readSharedStrings(files: Files, parseXml: (s: string) => Document): string[] {
  const bytes = files['xl/sharedStrings.xml'];
  if (!bytes) return [];
  const doc = parseXml(strFromU8(bytes));
  return els(doc, NS_MAIN, 'si').map((si) => normaliseNewlines(textOf(si)));
}

function readComments(files: Files, path: string, parseXml: (s: string) => Document): Map<string, string> {
  const out = new Map<string, string>();
  const bytes = files[path];
  if (!bytes) return out;
  const doc = parseXml(strFromU8(bytes));
  for (const c of els(doc, NS_MAIN, 'comment')) {
    const ref = c.getAttribute('ref');
    const textEl = firstChild(c, 'text');
    if (!ref || !textEl) continue;
    const note = withoutCommentNoise(normaliseNewlines(textOf(textEl)));
    if (note) out.set(ref.replace(/\$/g, ''), note);
  }
  return out;
}

const EMAIL_OR_MENTION = /@?[^\s@<>()[\]]+@[^\s@<>()[\]]+\.[^\s@<>()[\],;]+/g;
const THREADED_COMMENT_BOILERPLATE = [
  /^\[Threaded comment\]$/i,
  /^Your version of Excel allows you to read this threaded comment/i,
  /^(Comment|Reply|Replies):$/i,
  /^Assigned to\b/i,
];

export function withoutCommentNoise(note: string): string {
  const lines: string[] = [];
  for (const line of note.split('\n')) {
    if (THREADED_COMMENT_BOILERPLATE.some((re) => re.test(line.trim()))) continue;
    const kept = line.replace(EMAIL_OR_MENTION, '').replace(/[ \t]+$/, '');
    if (kept.trim() || !line.trim()) lines.push(kept.trim() ? kept : '');
  }
  const kept = lines.join('\n');
  return kept.trim() ? kept : '';
}

function sheetTitleKey(title: string): string {
  return title.replace(/[\\/?*[\]:]/g, '').trim().toLowerCase();
}

function decodeRef(ref: string): { r: number; c: number } | undefined {
  const rr = parseRange(ref);
  return rr ? { r: rr.r1, c: rr.c1 } : undefined;
}

function cellValue(c: Element, shared: string[], styles: Styles): string | undefined {
  const t = c.getAttribute('t') ?? 'n';
  const vEl = firstChild(c, 'v');
  const raw = vEl?.textContent ?? undefined;
  switch (t) {
    case 's':
      return raw === undefined ? undefined : shared[Number(raw)];
    case 'inlineStr': {
      const is = firstChild(c, 'is');
      return is ? normaliseNewlines(textOf(is)) : undefined;
    }
    case 'str':
    case 'e':
      return raw === undefined ? undefined : normaliseNewlines(raw);
    case 'b':
      return raw === undefined ? undefined : raw === '1' ? 'TRUE' : 'FALSE';
    default: {
      if (raw === undefined || raw === '') return undefined;
      const s = Number(c.getAttribute('s') ?? 0);
      return formatNumber(raw, styles.numFmtOfXf[s]);
    }
  }
}

export function extractXlsx(bytes: Uint8Array, opts: ExtractXlsxOptions): GridSnapshot {
  const files = unzipSync(bytes) as Files;
  const { parseXml } = opts;
  const gids = opts.gids ?? (defaultGids as GidEntry[]);
  const theme = readThemeColours(files, parseXml);
  const styles = readStyles(files, parseXml, theme);
  const shared = readSharedStrings(files, parseXml);
  const wbPath = 'xl/workbook.xml';
  const wb = parseXml(strFromU8(files[wbPath]));
  const wbRels = readRels(files, wbPath, parseXml);

  const sheetEls = els(wb, NS_MAIN, 'sheet');
  const usedGids = new Set<number>();
  const sheetsMeta = sheetEls.map((el, index) => {
    const xlsxTitle = el.getAttribute('name') ?? `Sheet${index + 1}`;
    const key = sheetTitleKey(xlsxTitle);
    const candidates = gids.filter((g) => sheetTitleKey(g.title) === key && !usedGids.has(g.gid));
    const match = candidates.find((g) => g.index === index) ?? candidates[0];
    let gid: number;
    let title: string;
    if (match) {
      gid = match.gid;
      title = match.title;
      usedGids.add(gid);
    } else {
      gid = -(index + 1);
      title = xlsxTitle;
    }
    const rel = wbRels.get(relId(el) ?? '');
    return { xlsxTitle, title, gid, index, path: rel?.target ?? '' };
  });

  const gidByXlsxTitle = new Map<string, number>();
  for (const s of sheetsMeta) {
    gidByXlsxTitle.set(sheetTitleKey(s.xlsxTitle), s.gid);
    gidByXlsxTitle.set(sheetTitleKey(s.title), s.gid);
  }
  const gidOfSheetTitle = (t: string | undefined) => (t === undefined ? undefined : gidByXlsxTitle.get(sheetTitleKey(t)));

  const namedRanges: NamedRangeRec[] = [];
  for (const dn of els(wb, NS_MAIN, 'definedName')) {
    const name = dn.getAttribute('name') ?? '';
    if (!name || name.startsWith('_xlnm.')) continue;
    const rr = parseRange(dn.textContent ?? '');
    if (!rr) continue;
    const localSheet = dn.getAttribute('localSheetId');
    const gid = rr.unquotedSheetTitle !== undefined ? gidOfSheetTitle(rr.unquotedSheetTitle) : localSheet !== null ? sheetsMeta[Number(localSheet)]?.gid : undefined;
    if (gid === undefined) continue;
    namedRanges.push({ id: name, name, gid, r1: rr.r1, c1: rr.c1, r2: rr.r2, c2: rr.c2 });
  }

  const linkFromLocation = (location: string): string => {
    const loc = location.replace(/^#/, '');
    if (loc.includes('!')) {
      const rr = parseRange(loc);
      const gid = gidOfSheetTitle(rr?.unquotedSheetTitle);
      if (rr && gid !== undefined) return `#gid=${gid}&range=${rangeToA1(rr.r1, rr.c1, rr.r2, rr.c2)}`;
      return `#${loc}`;
    }
    return `#rangeid=${loc}`;
  };

  const sheets: SheetGrid[] = sheetsMeta.map((meta) => {
    const grid: SheetGrid = { gid: meta.gid, title: meta.title, index: meta.index, cells: [], merges: [] };
    const sheetBytes = files[meta.path];
    if (!sheetBytes) return grid;
    const doc = parseXml(strFromU8(sheetBytes));
    const rels = readRels(files, meta.path, parseXml);

    let notes = new Map<string, string>();
    for (const rel of rels.values()) if (rel.type === REL_COMMENTS) notes = readComments(files, rel.target, parseXml);

    const links = new Map<string, string>();
    for (const h of els(doc, NS_MAIN, 'hyperlink')) {
      const ref = h.getAttribute('ref');
      if (!ref) continue;
      const rr = parseRange(ref);
      if (!rr) continue;
      let link: string | undefined;
      const location = h.getAttribute('location');
      const rid = relId(h);
      if (location) link = linkFromLocation(location);
      else if (rid) link = rels.get(rid)?.target;
      if (!link) continue;
      for (let r = rr.r1; r <= rr.r2; r++) for (let c = rr.c1; c <= rr.c2; c++) links.set(rangeToA1(r, c, r, c), link);
    }

    const merges: MergeRec[] = [];
    for (const m of els(doc, NS_MAIN, 'mergeCell')) {
      const rr = parseRange(m.getAttribute('ref') ?? '');
      if (rr) merges.push({ r1: rr.r1, c1: rr.c1, r2: rr.r2, c2: rr.c2 });
    }
    grid.merges = merges;

    const byKey = new Map<string, CellRec>();
    let rowIdx = 0;
    for (const row of els(doc, NS_MAIN, 'row')) {
      rowIdx = Number(row.getAttribute('r') ?? rowIdx + 1);
      let colIdx = 0;
      for (const c of childEls(row, 'c')) {
        const ref = c.getAttribute('r');
        const pos = ref ? decodeRef(ref) : { r: rowIdx, c: colIdx + 1 };
        if (!pos) continue;
        colIdx = pos.c;
        const a1 = rangeToA1(pos.r, pos.c, pos.r, pos.c);
        const rec: CellRec = { r: pos.r, c: pos.c };
        const v = cellValue(c, shared, styles);
        if (v !== undefined && v !== '') rec.v = v;
        const bg = styles.fillOfXf[Number(c.getAttribute('s') ?? 0)];
        if (bg) rec.bg = bg;
        if (rec.v !== undefined || rec.bg !== undefined) byKey.set(a1, rec);
      }
    }
    const ensure = (a1: string): CellRec | undefined => {
      let rec = byKey.get(a1);
      if (!rec) {
        const p = decodeRef(a1);
        if (!p) return undefined;
        rec = { r: p.r, c: p.c };
        byKey.set(a1, rec);
      }
      return rec;
    };
    for (const [a1, note] of notes) {
      const rec = ensure(a1);
      if (rec) rec.note = note;
    }
    for (const [a1, link] of links) {
      const rec = ensure(a1);
      if (rec) rec.link = link;
    }
    grid.cells = Array.from(byKey.values()).sort((a, b) => a.r - b.r || a.c - b.c);
    return grid;
  });

  return {
    spreadsheetId: opts.spreadsheetId ?? '',
    title: '',
    fetchedAt: opts.fetchedAt ?? new Date().toISOString(),
    sourceStamp: opts.sourceStamp ?? '',
    sheets,
    namedRanges,
  };
}

export interface SheetImage {
  ext: string;
  data: Uint8Array;
}

export function sheetImages(bytes: Uint8Array, sheetTitle: string, parseXml: (xml: string) => Document): SheetImage[] {
  const files = unzipSync(bytes) as Files;
  const wbPath = 'xl/workbook.xml';
  const wb = parseXml(strFromU8(files[wbPath]));
  const wbRels = readRels(files, wbPath, parseXml);
  const el = els(wb, NS_MAIN, 'sheet').find((s) => sheetTitleKey(s.getAttribute('name') ?? '') === sheetTitleKey(sheetTitle));
  const sheetPath = el ? wbRels.get(relId(el) ?? '')?.target : undefined;
  if (!sheetPath) return [];
  const out: SheetImage[] = [];
  for (const rel of readRels(files, sheetPath, parseXml).values()) {
    if (!rel.type.endsWith('/drawing') || rel.external) continue;
    for (const img of readRels(files, rel.target, parseXml).values()) {
      if (!img.type.endsWith('/image') || img.external) continue;
      const data = files[img.target];
      const ext = (img.target.split('.').pop() ?? '').toLowerCase();
      if (data && ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) out.push({ ext: ext === 'jpeg' ? 'jpg' : ext, data });
    }
  }
  return out;
}
