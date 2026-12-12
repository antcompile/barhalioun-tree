import type { Family, FieldSet, Model } from '../shared/model';
import type { GridSnapshot } from '../shared/grid';
import { parseWorkbook } from '../shared/parse';
import { tabRole } from '../shared/parse/detectTabs';
import { readNamesArRows } from '../shared/names/namesAr';
import { PROP, PROP_EXTRA } from './config';
import { checkCacheKey, familiesCacheKey, modelCacheKey, readCached, writeCached } from './cache';
import { loadRegistry, saveRegistry } from './registry';
import { toVisitorModel, visitorFieldSetFromProperty } from './visitorModel';
import { buildCheckReport, type CheckReport } from './checkReport';
import type { ServerEnv } from './env';

export type ModelResponse = { unchanged: true; stamp: string } | { unchanged?: false; stamp: string; gz: string };

export type FamilySummary = Pick<Family, 'id' | 'title' | 'titleAr' | 'personCount'>;

const LOCK_WAIT_MS = 30_000;

export function currentStamp(env: ServerEnv): string {
  const refresh = env.props.getProperty(PROP_EXTRA.refreshCounter) ?? '0';
  return `${env.readModifiedTime()}~${refresh}`;
}

export function visitorFieldSet(env: ServerEnv): FieldSet {
  return visitorFieldSetFromProperty(env.props.getProperty(PROP.visitorFields));
}

export interface ParsedState {
  snapshot: GridSnapshot;
  model: Model;
}

export function parseFresh(env: ServerEnv, stamp: string): ParsedState {
  const snapshot = env.fetchSnapshot(stamp);
  const previous = loadRegistry(env.props, env.codec);
  const { model, registry } = parseWorkbook(snapshot, { registry: previous, now: env.now() });
  saveRegistry(env.props, env.codec, registry);
  return { snapshot, model };
}

function namesArRowsOf(snapshot: GridSnapshot) {
  const sheet = snapshot.sheets.find((s) => tabRole(s) === 'namesAr');
  return sheet ? readNamesArRows(sheet) : undefined;
}

export function familySummaries(model: Model): FamilySummary[] {
  return model.families.map((f) => {
    const out: FamilySummary = { id: f.id, title: f.title, personCount: f.personCount };
    if (f.titleAr) out.titleAr = f.titleAr;
    return out;
  });
}

function rebuildCaches(env: ServerEnv, stamp: string, fieldSet: FieldSet): { gz: string; report: CheckReport } {
  const { snapshot, model } = parseFresh(env, stamp);
  const gz = env.codec.gzipToBase64(JSON.stringify(toVisitorModel(model, fieldSet)));
  const report = buildCheckReport({ model, namesArRows: namesArRowsOf(snapshot) });
  writeCached(env.cache, modelCacheKey(stamp, fieldSet), gz);
  writeCached(env.cache, checkCacheKey(stamp), env.codec.gzipToBase64(JSON.stringify(report)));
  writeCached(env.cache, familiesCacheKey(stamp), JSON.stringify(familySummaries(model)));
  return { gz, report };
}

function withRebuildLock<T>(env: ServerEnv, readWarm: () => T | null, build: () => T): T {
  const warm = readWarm();
  if (warm !== null) return warm;
  const lock = env.lock();
  if (!lock.tryLock(LOCK_WAIT_MS)) {
    const late = readWarm();
    if (late !== null) return late;
    throw new Error('The sheet is being read by another visitor. Try again in a moment.');
  }
  try {
    return readWarm() ?? build();
  } finally {
    lock.releaseLock();
  }
}

export function getModelWith(env: ServerEnv, knownStamp?: string | null): ModelResponse {
  const stamp = currentStamp(env);
  if (knownStamp && knownStamp === stamp) return { unchanged: true, stamp };
  const fieldSet = visitorFieldSet(env);
  const key = modelCacheKey(stamp, fieldSet);
  const gz = withRebuildLock(
    env,
    () => readCached(env.cache, key),
    () => rebuildCaches(env, stamp, fieldSet).gz,
  );
  return { stamp, gz };
}

export function getCheckReportWith(env: ServerEnv): CheckReport {
  const stamp = currentStamp(env);
  const fieldSet = visitorFieldSet(env);
  const readWarm = () => {
    const gz = readCached(env.cache, checkCacheKey(stamp));
    return gz === null ? null : (JSON.parse(env.codec.base64ToText(gz)) as CheckReport);
  };
  return withRebuildLock(env, readWarm, () => rebuildCaches(env, stamp, fieldSet).report);
}

export function warmFamilies(env: ServerEnv): FamilySummary[] | null {
  const raw = readCached(env.cache, familiesCacheKey(currentStamp(env)));
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as FamilySummary[];
  } catch {
    return null;
  }
}

export function refreshNowWith(env: ServerEnv): string {
  const next = Number(env.props.getProperty(PROP_EXTRA.refreshCounter) ?? '0') + 1;
  env.props.setProperties({ [PROP_EXTRA.refreshCounter]: String(next) });
  getModelWith(env);
  return currentStamp(env);
}

export function bootScript(families: FamilySummary[] | null, siteBaseUrl: string | null, execUrl: string | null = null): string {
  const boot = { families, siteBaseUrl: siteBaseUrl?.trim() || null, execUrl: execUrl || null };
  const json = JSON.stringify(boot).replace(/[<\u2028\u2029]/g, (ch) => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
  return `<script>window.__VIZ_BOOT__=${json};</script>`;
}

export function injectBoot(html: string, script: string): string {
  return html.includes('</head>') ? html.replace('</head>', () => `${script}</head>`) : script + html;
}
