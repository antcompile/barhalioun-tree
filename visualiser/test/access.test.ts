import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { PAGE_FUNCTIONS } from '../src/server/config';
import { EditorContextRequired, TriggerContextRequired } from '../src/server/env';

const EDITOR_FUNCTIONS = [
  'onOpen',
  'menuOpenVisualiser',
  'menuCheckSheet',
  'menuRefreshNow',
  'menuUpdateNamesTab',
  'menuUpdateWebsite',
  'menuSetWebsiteToken',
  'menuReviewSuggestions',
  'menuUndoLastApply',
  'getCheckReport',
  'sidebarSelectCell',
  'installTriggers',
] as const;

const TRIGGER_FUNCTIONS = ['onChangeTrigger', 'onEditTrigger'] as const;

const GAS_GLOBALS = ['SpreadsheetApp', 'HtmlService', 'PropertiesService', 'ScriptApp', 'CacheService', 'LockService', 'Utilities', 'Sheets', 'Drive'];

function installRecordingGlobals(touched: string[]) {
  const g = globalThis as Record<string, unknown>;
  for (const name of GAS_GLOBALS) {
    g[name] = new Proxy(
      {},
      {
        get(_t, prop) {
          const path = `${name}.${String(prop)}`;
          touched.push(path);
          if (path === 'SpreadsheetApp.getUi') return () => {
            throw new Error('Cannot call SpreadsheetApp.getUi() from this context.');
          };
          throw new Error(`unexpected access ${path}`);
        },
      },
    );
  }
}

function removeGlobals() {
  for (const name of GAS_GLOBALS) delete (globalThis as Record<string, unknown>)[name];
}

describe('what the web app page can reach', () => {
  const codePath = 'dist/gas/Code.js';

  beforeAll(() => {
    if (!existsSync('dist/index.html')) execFileSync('node', ['build.mjs'], { stdio: 'ignore' });
    execFileSync('node', ['build-gas.mjs'], { stdio: 'ignore' });
  });

  it('every top-level function of the bundle is a page function, a guarded editor function or a guarded trigger', () => {
    const code = readFileSync(codePath, 'utf8');
    const topLevel = [...code.matchAll(/^function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map((m) => m[1]);
    const allowed = new Set<string>([...PAGE_FUNCTIONS, ...EDITOR_FUNCTIONS, ...TRIGGER_FUNCTIONS]);
    const unexpected = topLevel.filter((name) => !allowed.has(name) && !name.endsWith('_'));
    expect(unexpected).toEqual([]);
    for (const name of PAGE_FUNCTIONS) expect(topLevel).toContain(name);
    expect(topLevel.filter((n) => (PAGE_FUNCTIONS as readonly string[]).includes(n)).sort()).toEqual([...PAGE_FUNCTIONS].sort());
  });

  it('the bundle declares no top-level variable other than the module namespace', () => {
    const code = readFileSync(codePath, 'utf8');
    const vars = [...code.matchAll(/^(?:var|let|const)\s+([\w$]+)/gm)].map((m) => m[1]);
    expect(vars).toEqual(['__viz']);
  });

  const sheetIdFile = 'test/fixtures/real/sheet-id.txt';
  const sheetId = process.env.FAMILY_SHEET_ID || (existsSync(sheetIdFile) ? readFileSync(sheetIdFile, 'utf8').trim() : '');
  it.skipIf(!sheetId)('the bundle and the page contain no workbook id', () => {
    expect(readFileSync(codePath, 'utf8')).not.toContain(sheetId);
    expect(readFileSync('dist/gas/index.html', 'utf8')).not.toContain(sheetId);
  });

  describe('guards, called as the web app page would call them', () => {
    let main: Record<string, (...args: unknown[]) => unknown>;
    const touched: string[] = [];

    beforeAll(async () => {
      main = (await import('../src/server/main')) as unknown as Record<string, (...args: unknown[]) => unknown>;
    });
    beforeEach(() => {
      touched.length = 0;
      installRecordingGlobals(touched);
    });
    afterAll(removeGlobals);

    it.each(EDITOR_FUNCTIONS)('%s refuses before touching anything else', (name) => {
      expect(() => main[name](555, 'A1')).toThrow(EditorContextRequired);
      expect(touched).toEqual(['SpreadsheetApp.getUi']);
    });

    it.each(TRIGGER_FUNCTIONS)('%s refuses a forged event object', (name) => {
      expect(() => main[name]({ changeType: 'EDIT', triggerUid: '1', authMode: 'FULL', source: { getId: 'x' } })).toThrow(TriggerContextRequired);
      expect(() => main[name](undefined)).toThrow(TriggerContextRequired);
      expect(touched).toEqual([]);
    });
  });
});
