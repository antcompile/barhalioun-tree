export function inlineX(rtl: boolean, w: number, x: number): number {
  return rtl ? w - x : x;
}
export function anchor(rtl: boolean): 'start' | 'end' {
  return rtl ? 'end' : 'start';
}
