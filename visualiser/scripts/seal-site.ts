import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { accessEmails } from '../src/shared/access';
import type { GridSnapshot } from '../src/shared/grid';
import type { Model } from '../src/shared/model';
import { allowedEmails, seal } from '../src/shared/vault';

const positional = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const option = (name: string) => process.argv.slice(2).find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const [modelArg, outArg] = positional;
const snapshotArg = option('snapshot');
const emailsArg = option('emails');
if (!modelArg || !outArg || (!snapshotArg && !emailsArg)) {
  console.error('Usage: tsx scripts/seal-site.ts <model.json> <output dir> (--snapshot=<snapshot.json> | --emails=a@x.com,b@y.com)');
  process.exit(2);
}

const emails = emailsArg
  ? allowedEmails(emailsArg.split(','))
  : accessEmails(JSON.parse(readFileSync(resolve(snapshotArg!), 'utf8')) as GridSnapshot);
if (!emails) {
  console.error('The workbook has no "Acess" (or "Access") tab: nobody could open the site. Nothing written.');
  process.exit(1);
}
if (!emails.length) {
  console.error('No allowed email found: nobody could open the site. Nothing written.');
  process.exit(1);
}

const json = readFileSync(resolve(modelArg), 'utf8');
const model = JSON.parse(json) as Model;
const vault = await seal(json, emails, { sourceStamp: model.sourceStamp });
const out = JSON.stringify(vault);

const plainModelMarkers = ['"people"', '"families"', '"unions"', '@'];
const leaked = plainModelMarkers.some((m) => out.includes(m)) || emails.some((e) => out.toLowerCase().includes(e));
if (leaked) {
  console.error('The sealed file contains plain text it should not. Nothing written.');
  process.exit(1);
}

writeFileSync(join(resolve(outArg), 'vault.json'), out);
console.log(`Sealed the family data for ${emails.length} allowed emails (${(out.length / 1024).toFixed(0)} KB).`);
