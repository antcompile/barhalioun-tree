export function normaliseHex(input: string | undefined | null): string | undefined {
  if (!input) return undefined;
  let h = input.trim().replace(/^#/, '').toLowerCase();
  const isShortForm = /^[0-9a-f]{3}$/.test(h);
  const isArgb = /^[0-9a-f]{8}$/.test(h);
  if (isShortForm) h = h.split('').map((ch) => ch + ch).join('');
  else if (isArgb) h = h.slice(2);
  if (!/^[0-9a-f]{6}$/.test(h)) return undefined;
  return `#${h}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = normaliseHex(hex);
  if (!h) throw new RangeError(`bad colour ${hex}`);
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const byte = (x: number) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0');
  return `#${byte(r)}${byte(g)}${byte(b)}`;
}

export interface Hsl {
  hueDegrees: number;
  saturation: number;
  lightness: number;
}

export function hexToHsl(hex: string): Hsl {
  const [r8, g8, b8] = hexToRgb(hex);
  const r = r8 / 255;
  const g = g8 / 255;
  const b = b8 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { hueDegrees: 0, saturation: 0, lightness };
  const saturation = d / (1 - Math.abs(2 * lightness - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { hueDegrees: h, saturation, lightness };
}

export function hslToHex({ hueDegrees: h, saturation: s, lightness: l }: Hsl): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb: [number, number, number];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgbToHex((rgb[0] + m) * 255, (rgb[1] + m) * 255, (rgb[2] + m) * 255);
}

export type HueClass = 'M' | 'F' | 'priest' | 'nun';

const inHueBand = (h: number, from: number, to: number) => h >= from && h <= to;

export function classifyByHue(hex: string): HueClass | undefined {
  const n = normaliseHex(hex);
  if (!n) return undefined;
  const { hueDegrees: h, saturation: s } = hexToHsl(n);
  if (s === 0) return undefined;
  const vivid = s > 0.8;
  if (vivid && inHueBand(h, 50, 65)) return 'priest';
  if (vivid && inHueBand(h, 25, 45)) return 'nun';
  if (inHueBand(h, 170, 260)) return 'M';
  if (inHueBand(h, 280, 350)) return 'F';
  return undefined;
}

export function applyExcelTint(hex: string, tint: number): string {
  const base = normaliseHex(hex)!;
  if (!tint) return base;
  const hsl = hexToHsl(base);
  const lightness = tint < 0 ? hsl.lightness * (1 + tint) : hsl.lightness * (1 - tint) + tint;
  return hslToHex({ ...hsl, lightness });
}
