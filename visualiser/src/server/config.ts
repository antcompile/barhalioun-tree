export const SCHEMA_VERSION = 2;

export const PROP = {
  visitorFields: 'VIZ_VISITOR_FIELDS',
  sheetLinks: 'VIZ_SHEET_LINKS',
  siteBaseUrl: 'VIZ_SITE_BASE_URL',
  registryPrefix: 'VIZ_REG_',
  staleFlag: 'VIZ_STALE',
} as const;

export const CACHE = {
  modelPrefix: 'VIZ:model',
  checkPrefix: 'VIZ:check',
  chunkSize: 90_000,
  lifetimeSeconds: 6 * 60 * 60,
} as const;

export const REGISTRY_CHUNK = 8_000;

export const PAGE_FUNCTIONS = ['doGet', 'getStamp', 'getModel'] as const;

export const NAMES_AR_TITLE = 'Names_AR';

export const PROP_EXTRA = {
  spreadsheetId: 'VIZ_SPREADSHEET_ID',
  refreshCounter: 'VIZ_REFRESH',
} as const;

export const VISUALISER_MENU = [
  { label: 'Open the visualiser', handler: 'menuOpenVisualiser' },
  { label: 'Check the sheet', handler: 'menuCheckSheet' },
  { label: 'Refresh now', handler: 'menuRefreshNow' },
  { label: 'Update the Arabic names tab', handler: 'menuUpdateNamesTab' },
] as const;

export const MENU_TITLE = 'Family tree';
