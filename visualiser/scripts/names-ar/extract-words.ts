import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { wordsOf } from '../../src/shared/names/collect';
import { namesArKey } from '../../src/shared/names/namesAr';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const NAMES = resolve(ROOT, 'names-ar');
const WORK = resolve(NAMES, 'work');
const OUT = WORK;
mkdirSync(OUT, { recursive: true });
const m = JSON.parse(readFileSync(resolve(ROOT, 'test/fixtures/real/model.json'), 'utf8'));
const PLACE = new Set(['?', 'unknown', 'unkown', 'unknow']);
type E = { latin: string; count: number; tags: Record<string, number>; ex: string[] };
const W = new Map<string, E>();
const add = (w: string, tag: string, ctx: string) => {
  const k = namesArKey(w);
  if (!k || PLACE.has(k)) return;
  const e = W.get(k) ?? { latin: w, count: 0, tags: {}, ex: [] };
  e.count++; e.tags[tag] = (e.tags[tag] ?? 0) + 1;
  if (e.ex.length < 3 && !e.ex.includes(ctx)) e.ex.push(ctx);
  W.set(k, e);
};
const byId = new Map(m.people.map((p: any) => [p.id, p]));
for (const p of m.people) {
  const g = p.sex === 'M' ? 'male' : p.sex === 'F' ? 'female' : 'given?';
  for (const [i, nm] of [p.name.primary, ...p.name.alternates].entries()) {
    if (!nm) continue;
    wordsOf(nm).forEach((w, j) => add(w, j === 0 ? g : 'inname', nm));
  }
}
for (const u of m.unions) {
  if (!u.partnerName) continue;
  const p: any = byId.get(u.personId);
  const sg = p?.sex === 'M' ? 'female' : p?.sex === 'F' ? 'male' : 'given?';
  const ws = wordsOf(u.partnerName);
  ws.forEach((w, j) => {
    let tag = j === 0 ? sg : j === ws.length - 1 && ws.length >= 3 ? 'family' : ws.length === 2 ? 'male|family' : 'male';
    if (/^[a-z]/.test(w) || /\d/.test(w)) tag = 'other';
    add(w, tag, u.partnerName);
  });
}
for (const f of m.families) wordsOf(f.title.replace(/[\/_-]/g, ' ')).forEach((w) => add(w, 'family', f.title));
const rows = [...W.entries()].sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]));
writeFileSync(`${OUT}/words.json`, JSON.stringify(Object.fromEntries(rows)));
writeFileSync(`${OUT}/words.tsv`, rows.map(([k, e]) => `${k}\t${e.count}\t${Object.entries(e.tags).map(([t, n]) => t + ':' + n).join(',')}`).join('\n'));
console.log('distinct', rows.length, 'occurrences', rows.reduce((n, r) => n + r[1].count, 0));
