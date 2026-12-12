import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { readAbout } from '../src/shared/parse/about';
import { toVisitorModel } from '../src/server/visitorModel';
import { sheetImages } from '../src/xlsx/extractXlsx';
import { DOMParser } from '@xmldom/xmldom';
import type { GridSnapshot, SheetGrid } from '../src/shared/grid';
import type { Model } from '../src/shared/model';
import { describe as describeSite, headTags, iconTags, normaliseSiteUrl, robotsTxt, sitemapXml } from '../seo.mjs';

const sheet = (cells: [number, number, string][], merges: SheetGrid['merges'] = []): SheetGrid => ({
  gid: 347076964,
  title: 'Read_ME',
  index: 0,
  cells: cells.map(([r, c, v]) => ({ r, c, v })),
  merges,
});

describe('About from the Read_ME tab', () => {
  const readme = sheet(
    [
      [1, 3, 'Parish'],
      [2, 1, 'Thanks and appreciation'],
      [2, 2, 'To Quorvan, for the census.'],
      [3, 2, 'To the parish.'],
      [4, 2, 'To the readers.\n•\tAnd the helpers.'],
      [5, 1, 'General '],
      [5, 2, 'A Note on This Project:\nWork in progress.'],
      [6, 1, 'B'],
      [6, 2, 'Stands For Birth'],
      [7, 1, 'Notes'],
      [7, 2, 'Comment in the cell and send your gmail.'],
    ],
    [{ r1: 2, c1: 1, r2: 4, c2: 1 }],
  );

  it('keeps the thanks block only', () => {
    const a = readAbout(readme)!;
    expect(a).toEqual({ thanks: ['To Quorvan, for the census.', 'To the parish.', 'To the readers.\n•\tAnd the helpers.'] });
    expect(JSON.stringify(a)).not.toMatch(/Stands For|gmail|Parish|Note on This Project/);
  });

  it('ends a section without a merge at the next heading', () => {
    const a = readAbout(sheet([[2, 1, 'Thanks'], [2, 2, 'One.'], [3, 2, 'Two.'], [4, 1, 'B'], [4, 2, 'Legend.']]))!;
    expect(a.thanks).toEqual(['One.', 'Two.']);
  });

  it('is absent when the tab is missing or has neither section', () => {
    expect(readAbout(undefined)).toBeUndefined();
    expect(readAbout(sheet([[1, 1, 'B'], [1, 2, 'Legend.']]))).toBeUndefined();
  });

  it('reaches visitors in both field sets', () => {
    const full = { schemaVersion: 2, fieldSet: 'all', sourceStamp: 's', generatedAt: 'g', families: [], people: [], unions: [], branches: [], about: { thanks: ['x'], qr: { src: 'about-qr.jpg' } } } as Model;
    expect(toVisitorModel(full, 'all').about).toEqual({ thanks: ['x'], qr: { src: 'about-qr.jpg' } });
    expect(toVisitorModel(full, 'names').about).toEqual({ thanks: ['x'], qr: { src: 'about-qr.jpg' } });
  });
});

const SNAP = resolve(__dirname, 'fixtures/real/snapshot.json');
describe.skipIf(!existsSync(SNAP))('About on the real workbook', () => {
  it('finds the thanks and the note but not the legend or the sheet instructions', () => {
    const snap = JSON.parse(readFileSync(SNAP, 'utf8')) as GridSnapshot;
    const a = readAbout(snap.sheets.find((s) => s.gid === 347076964))!;
    expect(a.thanks.length).toBe(5);
    expect(JSON.stringify(a)).not.toMatch(/Stands For|gmail|wallet|Note on This Project/i);
  });

  it('finds the one image of the Read_ME tab', () => {
    const xlsx = resolve(__dirname, 'fixtures/real/Barhalioun_Families.xlsx');
    if (!existsSync(xlsx)) return;
    const parser = new DOMParser();
    const imgs = sheetImages(new Uint8Array(readFileSync(xlsx)), 'Read_ME', (s) => parser.parseFromString(s, 'text/xml') as unknown as Document);
    expect(imgs.map((i) => i.ext)).toEqual(['jpg']);
    expect(imgs[0].data.length).toBeGreaterThan(1000);
  });
});

describe('search engine tags', () => {
  it('adds canonical and preview tags only with a site address', () => {
    const d = describeSite({ families: [{ title: 'Quorvan' }, { title: 'Korvan' }], people: [1, 2, 3] });
    expect(d).toContain('3 people: Quorvan, Korvan.');
    expect(headTags({ siteUrl: null, description: d })).not.toContain('canonical');
    const site = normaliseSiteUrl('https://barhalioun.com')!;
    expect(site).toBe('https://barhalioun.com/');
    const tags = headTags({ siteUrl: site, description: 'a "b" <c>' });
    expect(tags).toContain('<link rel="canonical" href="https://barhalioun.com/" />');
    expect(tags).toContain('content="a &quot;b&quot; &lt;c&gt;"');
    expect(robotsTxt(site)).toContain('Sitemap: https://barhalioun.com/sitemap.xml');
    expect(iconTags({ siteUrl: site, svg: '<svg/>' })).toContain('href="favicon.svg"');
    expect(iconTags({ siteUrl: null, svg: '<svg/>' })).toContain('href="data:image/svg+xml;base64,');
    expect(sitemapXml(site, '2026-12-12')).toContain('<loc>https://barhalioun.com/</loc><lastmod>2026-12-12</lastmod>');
  });
});
