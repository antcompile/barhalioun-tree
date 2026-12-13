import { accessEmails } from '../src/shared/access';
import type { GridSnapshot, SheetGrid } from '../src/shared/grid';
import { emailKey, openVaultOrNull, seal, vaultKey } from '../src/shared/vault';
import { appUrl, privateDescription, redirectHtml, sitemapXml } from '../seo.mjs';

const FAST = 1000;
const MODEL = JSON.stringify({ sourceStamp: 'abc', families: [{ title: 'Quorvan' }], people: [{ name: 'Elian Quorvan' }] });

const tab = (title: string, rows: string[][]): SheetGrid => ({
  gid: 1,
  title,
  index: 1,
  merges: [],
  cells: rows.flatMap((row, r) => row.map((v, c) => ({ r: r + 1, c: c + 1, v })).filter((x) => x.v !== '')),
});
const snapshot = (...sheets: SheetGrid[]): GridSnapshot => ({ spreadsheetId: '', title: '', fetchedAt: '', sourceStamp: '', sheets, namedRanges: [] });

describe('access list from the workbook', () => {
  it('reads the Email column of the "Acess" tab, lower-cased and without duplicates', () => {
    const snap = snapshot(
      tab('Karam', [['someone@else.com']]),
      tab('Acess', [
        ['Name_Family', 'Email', 'Sharing type'],
        ['Elian Q', ' Elian.Q@Example.com ', 'Commenter'],
        ['Mara K', 'mara@example.org', 'Owner'],
        ['Mara again', 'MARA@example.org', 'Editor'],
        ['No email', '', 'Editor'],
        ['Bad', 'not an email', 'Editor'],
      ]),
    );
    expect(accessEmails(snap)).toEqual(['elian.q@example.com', 'mara@example.org']);
  });

  it('also accepts the "Access" spelling', () => {
    expect(accessEmails(snapshot(tab('Access ', [['Email'], ['a@b.co']])))).toEqual(['a@b.co']);
  });

  it('returns null when the tab is missing', () => {
    expect(accessEmails(snapshot(tab('Karam', [['a@b.co']])))).toBeNull();
  });
});

describe('sealed family data', () => {
  it('opens with an allowed email, whatever its case or spaces', async () => {
    const vault = await seal(MODEL, ['elian@example.com', 'mara@example.org'], { sourceStamp: 'abc', iterations: FAST });
    expect(await openVaultOrNull(vault, await vaultKey(vault, '  ELIAN@example.com '))).toBe(MODEL);
    expect(await openVaultOrNull(vault, await vaultKey(vault, 'mara@example.org'))).toBe(MODEL);
  });

  it('stays closed for an email not on the list', async () => {
    const vault = await seal(MODEL, ['elian@example.com'], { sourceStamp: 'abc', iterations: FAST });
    expect(await openVaultOrNull(vault, await vaultKey(vault, 'elian@example.co'))).toBeNull();
  });

  it('holds no email and no family text in plain', async () => {
    const vault = await seal(MODEL, ['elian@example.com'], { sourceStamp: 'abc', iterations: FAST });
    const text = JSON.stringify(vault);
    expect(text).not.toContain('elian');
    expect(text).not.toContain('example.com');
    expect(text).not.toContain('Quorvan');
    expect(vault.keys).toHaveLength(1);
  });

  it('uses a new data key on every build, but the same email key, so a saved device key keeps working', async () => {
    const a = await seal(MODEL, ['elian@example.com'], { sourceStamp: 'abc', iterations: FAST });
    const b = await seal(MODEL, ['elian@example.com'], { sourceStamp: 'abc', iterations: FAST });
    expect(a.data.ct).not.toBe(b.data.ct);
    const saved = await vaultKey(a, 'elian@example.com');
    expect(await openVaultOrNull(b, saved)).toBe(MODEL);
  });

  it('locks out a device once its email is removed from the list', async () => {
    const saved = await emailKey('elian@example.com', FAST);
    const later = await seal(MODEL, ['mara@example.org'], { sourceStamp: 'def', iterations: FAST });
    expect(await openVaultOrNull(later, saved)).toBeNull();
  });

  it('refuses to seal for nobody', async () => {
    await expect(seal(MODEL, ['not an email'], { sourceStamp: 'abc', iterations: FAST })).rejects.toThrow(/nobody/);
  });
});

describe('site under /families', () => {
  it('puts the page at /families/ and sends the bare address there', () => {
    const page = appUrl('https://barhalioun.com/');
    expect(page).toBe('https://barhalioun.com/families/');
    const html = redirectHtml(page);
    expect(html).toContain('url=families/');
    expect(html).toContain("location.replace('families/' + location.search + location.hash)");
    expect(html).toContain('<link rel="canonical" href="https://barhalioun.com/families/" />');
    expect(sitemapXml(page, '2026-12-13')).toContain('<loc>https://barhalioun.com/families/</loc>');
  });

  it('describes the site without family names', () => {
    expect(privateDescription()).not.toMatch(/people|Karam|Trad/);
  });
});
