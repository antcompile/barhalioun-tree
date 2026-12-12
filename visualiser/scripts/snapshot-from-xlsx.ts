import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { DOMParser } from '@xmldom/xmldom';
import { extractXlsx } from '../src/xlsx/extractXlsx';

const input = resolve(process.argv[2] ?? 'test/fixtures/real/Barhalioun_Families.xlsx');
const output = resolve(process.argv[3] ?? 'test/fixtures/real/snapshot.json');

const bytes = new Uint8Array(readFileSync(input));
const parser = new DOMParser();
const snapshot = extractXlsx(bytes, {
  parseXml: (s) => parser.parseFromString(s, 'text/xml') as unknown as Document,
  sourceStamp: createHash('sha256').update(bytes).digest('hex').slice(0, 16),
  fetchedAt: statSync(input).mtime.toISOString(),
});
writeFileSync(output, JSON.stringify(snapshot));
const cells = snapshot.sheets.reduce((n, s) => n + s.cells.length, 0);
console.log(`wrote ${output}: ${snapshot.sheets.length} tabs, ${cells} cells, ${snapshot.namedRanges.length} named ranges`);
