import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { publicIssue } from '../src/server/visitorModel';
import type { Model } from '../src/shared/model';

const [fullArg, siteArg] = process.argv.slice(2);
if (!fullArg || !siteArg) {
  console.error('Usage: tsx scripts/add-checks.ts <model.full.json> <site model.json>');
  process.exit(2);
}

const full = JSON.parse(readFileSync(resolve(fullArg), 'utf8')) as Model;
const sitePath = resolve(siteArg);
const site = JSON.parse(readFileSync(sitePath, 'utf8')) as Model;
const ids = new Set(site.people.map((p) => p.id));
site.issues = (full.issues ?? []).map(publicIssue).map((i) => (i.personId && !ids.has(i.personId) ? { ...i, personId: undefined } : i));
writeFileSync(sitePath, JSON.stringify(site));
console.log(`Sheet findings added: ${site.issues.length}`);
