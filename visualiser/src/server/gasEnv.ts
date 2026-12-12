import type { ServerEnv, GzipCodec, PropertyStore, ScriptLock } from './env';
import type { KeyValueStore } from './chunks';
import { extractApi, SHEETS_FIELD_MASK, type ApiSpreadsheet } from './extractApi';
import { PROP_EXTRA } from './config';

declare const SpreadsheetApp: any;
declare const CacheService: any;
declare const PropertiesService: any;
declare const LockService: any;
declare const Utilities: any;
declare const Sheets: any;
declare const Drive: any;

export function gasCodec_(): GzipCodec {
  return {
    gzipToBase64(text) {
      const blob = Utilities.newBlob(text, 'application/json');
      return Utilities.base64Encode(Utilities.gzip(blob).getBytes());
    },
    base64ToText(gzBase64) {
      const blob = Utilities.newBlob(Utilities.base64Decode(gzBase64), 'application/x-gzip');
      return Utilities.ungzip(blob).getDataAsString('UTF-8');
    },
  };
}

function gasCache_(): KeyValueStore {
  const cache = CacheService.getScriptCache();
  return {
    get: (k) => cache.get(k),
    getAll: (ks) => cache.getAll(ks),
    putAll: (values, ttl) => cache.putAll(values, ttl),
    removeAll: (ks) => cache.removeAll(ks),
  };
}

function gasProps_(): PropertyStore {
  const props = PropertiesService.getScriptProperties();
  return {
    getProperty: (k) => props.getProperty(k),
    getProperties: () => props.getProperties(),
    setProperties: (values) => props.setProperties(values),
    deleteProperty: (k) => props.deleteProperty(k),
  };
}

function gasLock_(): ScriptLock {
  return LockService.getScriptLock();
}

export function spreadsheetId_(): string {
  const props = PropertiesService.getScriptProperties();
  const stored = props.getProperty(PROP_EXTRA.spreadsheetId);
  if (stored) return stored;
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('The workbook id is not known. Open the workbook and use the Family tree menu once.');
  const id = active.getId();
  props.setProperty(PROP_EXTRA.spreadsheetId, id);
  return id;
}

export function gasEnv_(): ServerEnv {
  const id = spreadsheetId_();
  return {
    cache: gasCache_(),
    props: gasProps_(),
    codec: gasCodec_(),
    lock: gasLock_,
    now: () => new Date(),
    readModifiedTime: () => String(Drive.Files.get(id, { fields: 'modifiedTime', supportsAllDrives: true }).modifiedTime),
    fetchSnapshot: (sourceStamp) => {
      const response: ApiSpreadsheet = Sheets.Spreadsheets.get(id, { includeGridData: true, fields: SHEETS_FIELD_MASK });
      return extractApi(response, { spreadsheetId: id, sourceStamp, fetchedAt: new Date().toISOString() });
    },
  };
}
