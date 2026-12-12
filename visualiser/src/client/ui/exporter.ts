import { t } from '../i18n';
import { familyTitle } from '../state/people';
import { rootsFor, VILLAGE, type State } from '../state/store';
import { branchSvg, PAPER, type PaperSize } from '../tree/printSvg';
import { shownName } from '../tree/metrics';
import type { TreeHandle } from './TreeView';

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export function download(name: string, blob: Blob): boolean {
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return true;
  } catch {
    return false;
  }
}

export function exportViewSvg(tree: TreeHandle): boolean {
  const svg = tree.renderer?.exportSvg();
  if (!svg) return false;
  return download(`family-tree-${stamp()}.svg`, new Blob([svg], { type: 'image/svg+xml' }));
}

export async function exportViewPng(tree: TreeHandle): Promise<boolean> {
  const svg = tree.renderer?.exportSvg();
  if (!svg) return false;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('image'));
      img.src = url;
    });
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    const c = canvas.getContext('2d');
    if (!c) return false;
    c.scale(scale, scale);
    c.drawImage(img, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    return !!blob && download(`family-tree-${stamp()}.png`, blob);
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function printRoots(state: State): string[] {
  if (state.selection) return [state.selection];
  return state.index && state.familyId ? rootsFor(state.index, state.familyId) : [];
}

export function printTitle(state: State): string {
  const index = state.index!;
  if (state.selection) {
    const p = index.byId.get(state.selection)!;
    return t.listJoin(shownName(p, state.nameMode), familyTitle(index, p.familyId, state.lang));
  }
  return state.familyId === VILLAGE ? t.wholeVillage : familyTitle(index, state.familyId ?? '', state.lang);
}

export function printBranch(state: State, paper: PaperSize): boolean {
  const index = state.index;
  const roots = printRoots(state);
  if (!index || !roots.length) return false;
  const date = new Intl.DateTimeFormat(state.lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  const { svg } = branchSvg(index, {
    rootIds: roots,
    mode: state.nameMode,
    rtl: state.lang === 'ar',
    title: printTitle(state),
    dateLine: t.printedOn(date),
    paper,
  });
  const size = PAPER[paper];
  const html = `<!doctype html><html lang="${state.lang}" dir="${state.lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${paper}</title><style>@page{size:${paper} landscape;margin:8mm}html,body{margin:0}svg{width:${size.w - 16}mm;height:${size.h - 16}mm;display:block}</style></head><body>${svg}</body></html>`;
  try {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;inset-inline-start:-10px';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    if (!doc) throw new Error('frame');
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
      } catch {
        download(`family-branch-${paper}-${stamp()}.svg`, new Blob([svg], { type: 'image/svg+xml' }));
      }
      setTimeout(() => frame.remove(), 60000);
    }, 50);
    return true;
  } catch {
    return download(`family-branch-${paper}-${stamp()}.svg`, new Blob([svg], { type: 'image/svg+xml' }));
  }
}
