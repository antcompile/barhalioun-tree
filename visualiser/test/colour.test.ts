import { applyExcelTint, classifyByHue, hexToHsl, normaliseHex } from '../src/shared/colour';

describe('colour', () => {
  it('normalises hex forms', () => {
    expect(normaliseHex('#FF00FF')).toBe('#ff00ff');
    expect(normaliseHex('FF46BDC6')).toBe('#46bdc6');
    expect(normaliseHex('#abc')).toBe('#aabbcc');
    expect(normaliseHex('nope')).toBeUndefined();
    expect(normaliseHex(undefined)).toBeUndefined();
  });
  it('computes HSL', () => {
    expect(hexToHsl('#ff0000')).toEqual({ hueDegrees: 0, saturation: 1, lightness: 0.5 });
    expect(Math.round(hexToHsl('#46bdc6').hueDegrees)).toBe(184);
  });
  it('classifies every colour seen in the workbook by hue', () => {
    const expected: Record<string, string | undefined> = {
      '#46bdc6': 'M', '#d0e0e3': 'M', '#d3e3fd': 'M', '#9fc5e8': 'M',
      '#ff00ff': 'F', '#c27ba0': 'F', '#d5a6bd': 'F',
      '#ffff00': 'priest', '#ff9900': 'nun',
      '#d9ead3': undefined, '#ffffff': undefined, '#000000': undefined,
    };
    for (const [hex, cls] of Object.entries(expected)) expect([hex, classifyByHue(hex)]).toEqual([hex, cls]);
  });
  it('applies Excel tints', () => {
    expect(applyExcelTint('#000000', 0.5)).toBe('#808080');
    expect(applyExcelTint('#ffffff', -0.5)).toBe('#808080');
    expect(applyExcelTint('#46bdc6', 0)).toBe('#46bdc6');
  });
});
