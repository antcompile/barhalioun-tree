import { readFileSync, existsSync } from 'node:fs';
import type { GridSnapshot } from '../src/shared/grid';
import type { Model } from '../src/shared/model';
import { getModelWith, getCheckReportWith, refreshNowWith, currentStamp, warmFamilies, bootScript, injectBoot } from '../src/server/core';
import { loadRegistry, saveRegistry } from '../src/server/registry';
import { parseWorkbook } from '../src/shared/parse';
import { fakeEnv, nodeCodec, fakeProps } from './helpers/fakeServer';

const realPath = 'test/fixtures/real/snapshot.json';
const pseudoPath = 'test/fixtures/pseudo/snapshot.json';
const snapshotPath = existsSync(realPath) ? realPath : pseudoPath;
const hasSnapshot = existsSync(snapshotPath);
const load = (): GridSnapshot => JSON.parse(readFileSync(snapshotPath, 'utf8'));

function inflate(gz: string): Model {
  return JSON.parse(nodeCodec.base64ToText(gz));
}

function ownerLeaks(json: string): string[] {
  const found: string[] = [];
  if (/"cell"\s*:/.test(json)) found.push('cell');
  if (/"a1"\s*:/.test(json)) found.push('a1');
  if (/"issues"\s*:/.test(json)) found.push('issues');
  if (/"colour"\s*:/.test(json)) found.push('colour');
  if (/"spreadsheetId"\s*:/.test(json)) found.push('spreadsheetId');
  if (/"ignoredTabs"\s*:/.test(json)) found.push('ignoredTabs');
  if (/Official R#|"register"\s*:/i.test(json)) found.push('register');
  return found;
}

describe.skipIf(!hasSnapshot)('server core with fakes', () => {
  let snapshot: GridSnapshot;
  beforeAll(() => {
    snapshot = load();
  });

  it('builds once, then serves from the cache, and answers unchanged for a known stamp', () => {
    const env = fakeEnv(() => snapshot);
    const first = getModelWith(env);
    expect(first.unchanged).toBeFalsy();
    expect(env.fetches).toBe(1);
    const second = getModelWith(env);
    expect(env.fetches).toBe(1);
    expect(second).toEqual(first);
    const model = inflate((first as { gz: string }).gz);
    expect(model.sourceStamp).toBe(first.stamp);
    expect(getModelWith(env, first.stamp)).toEqual({ unchanged: true, stamp: first.stamp });
    expect([...env.cacheData.values()].every((v) => v.length <= 90_000)).toBe(true);
  });

  it('rebuilds after the workbook changes and after Refresh now', () => {
    const env = fakeEnv(() => snapshot);
    const a = getModelWith(env);
    env.modifiedTime = '2026-12-12T11:00:00.000Z';
    const b = getModelWith(env, a.stamp);
    expect(b.unchanged).toBeFalsy();
    expect(env.fetches).toBe(2);
    const stamp = refreshNowWith(env);
    expect(stamp).not.toBe(b.stamp);
    expect(env.fetches).toBe(3);
    expect(currentStamp(env)).toBe(stamp);
  });

  it('M4: the visitor copy has no owner field, in all and names modes', () => {
    const env = fakeEnv(() => snapshot);
    const all = inflate((getModelWith(env) as { gz: string }).gz);
    const json = JSON.stringify(all);
    expect(ownerLeaks(json)).toEqual([]);
    expect(all.fieldSet).toBe('all');
    expect(all.people.some((p) => p.noteLines?.length)).toBe(true);

    const namesEnv = fakeEnv(() => snapshot);
    namesEnv.propData.set('VIZ_VISITOR_FIELDS', 'names');
    const names = inflate((getModelWith(namesEnv) as { gz: string }).gz);
    const namesJson = JSON.stringify(names);
    expect(names.fieldSet).toBe('names');
    expect(ownerLeaks(namesJson)).toEqual([]);
    expect(namesJson).not.toMatch(/"noteLines"|"birth"|"death"|"emigration"|"registerEntry"|"annotations"/);
  });

  it('keeps ids stable across two parses through the stored registry', () => {
    const env = fakeEnv(() => snapshot);
    const first = inflate((getModelWith(env) as { gz: string }).gz);
    expect(Number(env.propData.get('VIZ_REG_COUNT'))).toBeGreaterThan(0);
    env.cacheData.clear();
    env.modifiedTime = '2026-12-12T11:00:00.000Z';
    const second = inflate((getModelWith(env) as { gz: string }).gz);
    expect(second.people.map((p) => p.id)).toEqual(first.people.map((p) => p.id));
    expect(env.fetches).toBe(2);
  });

  it('registry storage round-trips and removes stale chunks', () => {
    const props = fakeProps();
    const { registry } = parseWorkbook(snapshot);
    saveRegistry(props, nodeCodec, registry);
    expect(loadRegistry(props, nodeCodec)).toEqual(registry);
    saveRegistry(props, nodeCodec, { version: 1, entries: {} });
    expect(props.getProperty('VIZ_REG_COUNT')).toBe('1');
    expect(props.getProperty('VIZ_REG_1')).toBeNull();
    expect(loadRegistry(props, nodeCodec)).toEqual({ version: 1, entries: {} });
  });

  it('a busy lock with no warm cache gives a readable error; a warm cache answers', () => {
    const env = fakeEnv(() => snapshot);
    env.lockAvailable = false;
    expect(() => getModelWith(env)).toThrow(/another visitor/);
    env.lockAvailable = true;
    const built = getModelWith(env);
    env.lockAvailable = false;
    expect(getModelWith(env)).toEqual(built);
  });

  it('check report comes from the same rebuild and its counts equal the parser issues', () => {
    const env = fakeEnv(() => snapshot);
    const report = getCheckReportWith(env);
    expect(env.fetches).toBe(1);
    const { model } = parseWorkbook(snapshot);
    const byCode: Record<string, number> = {};
    for (const i of model.issues ?? []) byCode[i.code] = (byCode[i.code] ?? 0) + 1;
    expect(report.summary.byCode).toEqual(byCode);
    getModelWith(env);
    expect(env.fetches).toBe(1);
  });

  it('warm families feed the first screen, safely escaped', () => {
    const env = fakeEnv(() => snapshot);
    expect(warmFamilies(env)).toBeNull();
    getModelWith(env);
    const families = warmFamilies(env)!;
    expect(families.length).toBeGreaterThan(0);
    expect(Object.keys(families[0]).sort()).toEqual(expect.arrayContaining(['id', 'personCount', 'title']));
    const script = bootScript([{ id: 'f1', title: '</script><b>', personCount: 1 }], ' ');
    expect(script).not.toContain('</script><b>');
    expect(injectBoot('<html><head></head></html>', script)).toContain(`${script}</head>`);
  });
});
