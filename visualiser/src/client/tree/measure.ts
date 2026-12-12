export const FONT_NAME = '500 16px Literata, Georgia, serif';
export const FONT_NAME_AR = '500 18px "Noto Naskh Arabic", "Geeza Pro", "Segoe UI", Tahoma, sans-serif';
export const FONT_ALT = '400 13px Literata, Georgia, serif';
export const FONT_ALT_AR = '400 15px "Noto Naskh Arabic", "Geeza Pro", "Segoe UI", Tahoma, sans-serif';
export const FONT_SMALL = '400 12px "IBM Plex Sans", system-ui, "Segoe UI", Roboto, sans-serif';
export const FONT_SPOUSE = '400 13px "IBM Plex Sans", system-ui, "Segoe UI", Roboto, sans-serif';

let ctx: CanvasRenderingContext2D | null | undefined;
const cache = new Map<string, number>();

function context(): CanvasRenderingContext2D | null {
  if (ctx !== undefined) return ctx;
  if (typeof document === 'undefined') return (ctx = null);
  ctx = document.createElement('canvas').getContext('2d');
  return ctx;
}

const ESTIMATE: Record<string, number> = { [FONT_NAME]: 8.4, [FONT_NAME_AR]: 8.8, [FONT_SMALL]: 6.6, [FONT_SPOUSE]: 7.2, [FONT_ALT]: 7, [FONT_ALT_AR]: 7.4 };

export function textWidth(text: string, font: string): number {
  const key = font + '\u0000' + text;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const c = context();
  let w: number;
  if (c) {
    c.font = font;
    w = c.measureText(text).width;
  } else {
    w = text.length * (ESTIMATE[font] ?? 8);
  }
  cache.set(key, w);
  return w;
}

export function resetMeasure(): void {
  cache.clear();
}
