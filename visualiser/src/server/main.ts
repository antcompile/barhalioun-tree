import { gasEnv_, spreadsheetId_ } from './gasEnv';
import { bootScript, currentStamp, getCheckReportWith, getModelWith, injectBoot, parseFresh, refreshNowWith, warmFamilies, type ModelResponse } from './core';
import { EditorContextRequired, TriggerContextRequired } from './env';
import { MENU_TITLE, NAMES_AR_TITLE, PROP, VISUALISER_MENU } from './config';
import { SITE_MENU_GROUPS, SITE_NOT_BUILT, siteOnChange_, siteOnEdit_ } from './sitePing';
import type { CheckReport } from './checkReport';
import { writeNamesTab_, type SheetAids, type WritableSheet } from './namesTab';
import { tabRole } from '../shared/parse/detectTabs';
import { readLinksTab } from '../shared/parse/linksTab';
import { readNamesArRows } from '../shared/names/namesAr';
import { collectSpellings } from '../shared/names/collect';
import { linkWordPairs, planNamesTabUpdate } from '../shared/names/draft';

declare const SpreadsheetApp: any;
declare const HtmlService: any;
declare const PropertiesService: any;
declare const ScriptApp: any;

const PAGE_TITLE = 'Barhalioun families';

export function assertEditorContext_(): any {
  try {
    return SpreadsheetApp.getUi();
  } catch {
    throw new EditorContextRequired();
  }
}

export function assertTriggerEvent_(event: any): void {
  const source = event && event.source;
  if (!source || typeof source.getId !== 'function') throw new TriggerContextRequired();
}

function siteBaseUrl_(): string | null {
  return PropertiesService.getScriptProperties().getProperty(PROP.siteBaseUrl);
}

export function doGet(_e?: unknown): any {
  let families = null;
  try {
    families = warmFamilies(gasEnv_());
  } catch {
    families = null;
  }
  const html = HtmlService.createHtmlOutputFromFile('index').getContent();
  let execUrl: string | null = null;
  try {
    execUrl = ScriptApp.getService().getUrl();
  } catch {
    execUrl = null;
  }
  return HtmlService.createHtmlOutput(injectBoot(html, bootScript(families, siteBaseUrl_(), execUrl)))
    .setTitle(PAGE_TITLE)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

export function getStamp(): string {
  return currentStamp(gasEnv_());
}

export function getModel(knownStamp?: string | null): ModelResponse {
  return getModelWith(gasEnv_(), typeof knownStamp === 'string' ? knownStamp : null);
}

export function onOpen(_e?: unknown): void {
  const ui = assertEditorContext_();
  const menu = ui.createMenu(MENU_TITLE);
  for (const item of VISUALISER_MENU) menu.addItem(item.label, item.handler);
  for (const group of SITE_MENU_GROUPS) {
    menu.addSeparator();
    for (const item of group) menu.addItem(item.label, item.handler);
  }
  menu.addToUi();
}

export function menuOpenVisualiser(): void {
  const ui = assertEditorContext_();
  const url = ScriptApp.getService().getUrl();
  const safeUrl = String(url).replace(/"/g, '&quot;');
  const html = HtmlService.createHtmlOutput(
    `<p style="font:14px system-ui,sans-serif">Opening the visualiser in a new tab. If nothing opens, use this link: <a href="${safeUrl}" target="_blank" rel="noopener">open the visualiser</a>.</p><script>window.open("${safeUrl}","_blank");</script>`,
  )
    .setWidth(360)
    .setHeight(120);
  ui.showModelessDialog(html, 'Open the visualiser');
}

export function menuCheckSheet(): void {
  const ui = assertEditorContext_();
  spreadsheetId_();
  ui.showSidebar(HtmlService.createHtmlOutputFromFile('sidebar').setTitle('Check the sheet'));
}

export function menuRefreshNow(): void {
  assertEditorContext_();
  spreadsheetId_();
  refreshNowWith(gasEnv_());
  SpreadsheetApp.getActiveSpreadsheet().toast('The visualiser has read the sheet again.', MENU_TITLE, 5);
}

function namesTabAids_(): SheetAids {
  return {
    applyStatusAids(sheet: any, statusColumn: number, lastRow: number) {
      const rows = Math.max(lastRow - 1, 1);
      const range = sheet.getRange(2, statusColumn, rows, 1);
      range.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['draft', 'ok', 'skip'], true).setAllowInvalid(true).build());
      const letter = String.fromCharCode(64 + statusColumn);
      const whole = sheet.getRange(2, 1, rows, sheet.getLastColumn());
      const rule = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(`=$${letter}2="draft"`).setBackground('#f9f3eb').setRanges([whole]).build();
      const others = sheet.getConditionalFormatRules().filter((r: any) => {
        const c = r.getBooleanCondition && r.getBooleanCondition();
        return !(c && String(c.getCriteriaValues?.()[0] ?? '').includes('"draft"'));
      });
      sheet.setConditionalFormatRules([...others, rule]);
    },
  };
}

export function menuUpdateNamesTab(): void {
  const ui = assertEditorContext_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  spreadsheetId_();
  const env = gasEnv_();
  const { snapshot, model } = parseFresh(env, currentStamp(env));
  const namesSheetGrid = snapshot.sheets.find((s) => tabRole(s) === 'namesAr');
  const linksSheet = snapshot.sheets.find((s) => tabRole(s) === 'links');
  const rows = namesSheetGrid ? readNamesArRows(namesSheetGrid) : [];
  const pairs = linkWordPairs(linksSheet ? readLinksTab(linksSheet).labelPairs : []);
  const plan = planNamesTabUpdate(rows, collectSpellings(model), pairs);
  const forbidden = new Set(snapshot.sheets.filter((s) => tabRole(s) !== 'namesAr').map((s) => s.gid));
  const sheet: WritableSheet = ss.getSheetByName(NAMES_AR_TITLE) ?? ss.insertSheet(NAMES_AR_TITLE);
  const result = writeNamesTab_(sheet, plan, forbidden, namesTabAids_());
  ui.alert(
    'Arabic names tab',
    `${result.appended} new spellings added, ${result.proposalsFilled} empty spellings given a proposal, ${result.countsUpdated} counts updated.`,
    ui.ButtonSet.OK,
  );
}

function siteNotBuilt_(): void {
  const ui = assertEditorContext_();
  ui.alert(MENU_TITLE, SITE_NOT_BUILT, ui.ButtonSet.OK);
}

export function menuUpdateWebsite(): void {
  siteNotBuilt_();
}

export function menuSetWebsiteToken(): void {
  siteNotBuilt_();
}

export function menuReviewSuggestions(): void {
  siteNotBuilt_();
}

export function menuUndoLastApply(): void {
  siteNotBuilt_();
}

export function getCheckReport(): CheckReport & { visualiserUrl: string | null } {
  assertEditorContext_();
  const report = getCheckReportWith(gasEnv_());
  let visualiserUrl: string | null = null;
  try {
    visualiserUrl = ScriptApp.getService().getUrl() || null;
  } catch {
    visualiserUrl = null;
  }
  return { ...report, visualiserUrl };
}

export function sidebarSelectCell(gid: number, a1: string): boolean {
  assertEditorContext_();
  if (!/^[A-Z]{1,3}[0-9]{1,7}$/.test(String(a1))) return false;
  const sheet = SpreadsheetApp.getActiveSpreadsheet()
    .getSheets()
    .find((s: any) => s.getSheetId() === Number(gid));
  if (!sheet) return false;
  sheet.activate();
  sheet.getRange(a1).activate();
  return true;
}

export function onChangeTrigger(e: any): void {
  assertTriggerEvent_(e);
  try {
    getModelWith(gasEnv_());
  } catch (err) {
    console.error('visualiser change handler', err);
  }
  try {
    siteOnChange_(e);
  } catch (err) {
    console.error('website change handler', err);
  }
}

export function onEditTrigger(e: any): void {
  assertTriggerEvent_(e);
  try {
    siteOnEdit_(e);
  } catch (err) {
    console.error('website edit handler', err);
  }
}

export function installTriggers(): string {
  assertEditorContext_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  spreadsheetId_();
  const wanted = ['onChangeTrigger', 'onEditTrigger'];
  for (const t of ScriptApp.getProjectTriggers()) if (wanted.includes(t.getHandlerFunction())) ScriptApp.deleteTrigger(t);
  ScriptApp.newTrigger('onChangeTrigger').forSpreadsheet(ss).onChange().create();
  ScriptApp.newTrigger('onEditTrigger').forSpreadsheet(ss).onEdit().create();
  return 'Triggers installed: onChangeTrigger, onEditTrigger.';
}
