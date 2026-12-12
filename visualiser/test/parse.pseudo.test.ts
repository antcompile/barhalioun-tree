import { existsSync, readFileSync } from 'node:fs';
import { parseWorkbook } from '../src/shared/parse/index';
import type { GridSnapshot } from '../src/shared/grid';

const FILE = 'test/fixtures/pseudo/snapshot.json';
const NOW = new Date('2026-12-12T00:00:00Z');

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe.skipIf(!existsSync(FILE))('parser on the pseudonymised fixture', () => {
  const base: GridSnapshot = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : (undefined as never);

  it('whole model snapshot', () => {
    const { model } = parseWorkbook(base, { now: NOW });
    expect(model.people).toHaveLength(2042);
    expect(model).toMatchSnapshot();
  });

  it('never throws on damaged input (200 seeded runs)', () => {
    for (let run = 0; run < 200; run++) {
      const rand = rng(run + 1);
      const snap: GridSnapshot = JSON.parse(JSON.stringify(base));
      for (const sheet of snap.sheets) {
        sheet.cells = sheet.cells.filter(() => rand() > 0.05);
        sheet.merges = sheet.merges.filter(() => rand() > 0.1);
        for (const c of sheet.cells) {
          if (rand() < 0.05) delete c.note;
          if (rand() < 0.02) c.note = (c.note ?? '').split('').reverse().join('');
          if (rand() < 0.01) c.link = '#gid=1&range=ZZ99999';
          if (rand() < 0.01) c.bg = '#123456';
        }
      }
      if (rand() < 0.3) snap.namedRanges = snap.namedRanges.filter(() => rand() > 0.5);
      expect(() => parseWorkbook(snap, { now: NOW })).not.toThrow();
    }
  });
});
