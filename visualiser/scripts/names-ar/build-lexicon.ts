import { readFileSync, writeFileSync } from 'node:fs';
import { wordsOf } from '../../src/shared/names/collect';
import { namesArKey, buildNamesAr, arabicFor, type NamesArRow } from '../../src/shared/names/namesAr';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const NAMES = resolve(ROOT, 'names-ar');
const WORK = resolve(NAMES, 'work');
const W = WORK;
const OUT = NAMES;
const SOURCE = resolve(NAMES, 'source');
const words: Record<string, { latin: string; count: number; tags: Record<string, number>; ex: string[] }> = JSON.parse(readFileSync(`${W}/words.json`, 'utf8'));
type L = { ar: string | null; confidence: 'high' | 'medium' | 'low' | 'skip'; note?: string };
const lex = new Map<string, L>();
const dup: string[] = [];
for (const f of ['lex1.txt', 'lex2.txt']) for (const line of readFileSync(`${SOURCE}/${f}`, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const eq = line.indexOf('=');
  const key = namesArKey(line.slice(0, eq));
  const [ar, c, note] = line.slice(eq + 1).split('|');
  const conf = c === 'skip' ? 'skip' : c === 'm' ? 'medium' : c === 'l' ? 'low' : 'high';
  if (lex.has(key)) dup.push(key);
  lex.set(key, { ar: ar.trim() || null, confidence: conf as L['confidence'], note });
  if (conf === 'low' && !note) console.log('LOW WITHOUT REASON', key);
}
const missing = Object.keys(words).filter((k) => !lex.has(k));
const extra = [...lex.keys()].filter((k) => !words[k] && !k.includes(' '));
console.log('dups', dup, 'missing', missing, 'extra', extra);
// Arabic consistency: Arabic text must be Arabic letters, spaces, shadda only
for (const [k, v] of lex) if (v.ar && !/^[ء-يّ ]+$/.test(v.ar)) console.log('NON-ARABIC CHAR', k, v.ar, [...v.ar].map((c) => c.charCodeAt(0).toString(16)));
const roleOf = (t: string, all: Record<string, number>) =>
  t === 'male' ? 'male given' : t === 'female' ? 'female given' : t === 'family' ? 'family' : t === 'male|family' ? (all.family ? 'family' : 'male given') : t === 'given?' ? 'given (sex not recorded)' : t === 'inname' ? 'other (later word of a person\'s own name)' : 'other';
// ---- engine votes ----
import { existsSync } from 'node:fs';
const ENG = existsSync(`${OUT}/engines-cache.json`) ? JSON.parse(readFileSync(`${OUT}/engines-cache.json`, 'utf8')) : {};
const norm = (s: string, loose: boolean) => { let t = s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/\s+/g, '').trim(); if (loose) t = t.replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, ''); return t; };
const FAMILY_ATTESTED = new Set('nehme khoury alkhoury roufael makhlouf khalifa mikhael nader akkary antonious sandaroussi doumit boutros betros moussa trad zakaria tannous dagher girgis gerges habib rached demianos sarkis saba kozhaya kiryakos kiriakos isaac melhem lichea massad ibrahim issa wehbeh khalil alalam saad rashid ghantous assaf massoud youssef wadih stephan nakhl zeidan abboud medlej medleg zeiter farid boulos karam saliba lattouf nadim salim semaan abinader kalim nassim yazbek hanna'.split(' '));
const engStats = { words: 0, inputtools: { n: 0, top1: 0, top5: 0, top5loose: 0 }, translate: { n: 0, eq: 0, eqLoose: 0 }, enginesAgreeEachOther: 0, noSupport: 0, lowered: 0, keptFamily: 0 };
const engNote = new Map<string, any>();
for (const [k, v] of lex) {
  const e = ENG[k];
  if (!v.ar || !e || (!e.inputtools && !e.translate)) continue;
  engStats.words++;
  const it: string[] = e.inputtools ?? []; const tr: string | undefined = e.translate?.[0];
  const mine = norm(v.ar, false), mineL = norm(v.ar, true);
  const itTop1 = it.length ? norm(it[0], false) === mine : undefined;
  const itTop5 = it.length ? it.some((c) => norm(c, false) === mine) : undefined;
  const itTop5L = it.length ? it.some((c) => norm(c, true) === mineL) : undefined;
  const trEq = tr !== undefined ? norm(tr, false) === mine : undefined;
  const trEqL = tr !== undefined ? norm(tr, true) === mineL : undefined;
  if (it.length) { engStats.inputtools.n++; if (itTop1) engStats.inputtools.top1++; if (itTop5) engStats.inputtools.top5++; if (itTop5L) engStats.inputtools.top5loose++; }
  if (tr !== undefined) { engStats.translate.n++; if (trEq) engStats.translate.eq++; if (trEqL) engStats.translate.eqLoose++; }
  const eachOther = it.length && tr !== undefined ? norm(it[0], true) === norm(tr, true) : undefined;
  if (eachOther) engStats.enginesAgreeEachOther++;
  const support = !!(itTop5L || trEqL);
  let flag: string | undefined;
  if (!support) { engStats.noSupport++; flag = eachOther ? `both engines prefer ${tr}` : `no engine proposes this (input tools ${it.slice(0, 3).join(' / ') || '-'}; translate ${tr ?? '-'})`; }
  else if (eachOther === false && !trEqL && !(it.length && norm(it[0], true) === mineL)) flag = `engines split and neither top choice matches (input tools ${it[0]}; translate ${tr})`;
  if (flag) {
    if (FAMILY_ATTESTED.has(k)) { engStats.keptFamily++; flag += '; kept because the family writes it this way on the Links tab'; }
    else { const before = v.confidence; v.confidence = v.confidence === 'high' ? 'medium' : 'low'; if (before !== v.confidence) engStats.lowered++; v.note = (v.note ? v.note + '; ' : '') + 'engines: ' + flag; }
  }
  engNote.set(k, { inputtools: it, translate: tr ?? null, agrees: { inputtoolsTop1: itTop1 ?? null, inputtoolsTop5: itTop5L ?? null, translate: trEqL ?? null }, enginesAgreeWithEachOther: eachOther ?? null, ...(flag ? { flag } : {}) });
}
writeFileSync(`${OUT}/engine-stats.json`, JSON.stringify(engStats, null, 1));
console.log('ENGINES', JSON.stringify(engStats));
const out: Record<string, any> = {};
for (const [k, v] of lex) {
  const w = words[k];
  const roles = w ? [...new Set(Object.keys(w.tags).map((t) => roleOf(t, w.tags)))] : ['phrase'];
  if (v.confidence === 'skip') roles.push('not a name');
  out[k] = { ar: v.ar, confidence: v.confidence, roles, count: w?.count ?? 0, ...(v.note ? { note: v.note } : {}), ...(engNote.has(k) ? { engines: engNote.get(k) } : {}) };
}
writeFileSync(`${OUT}/lexicon.json`, JSON.stringify(out, null, 1));
// Names_AR-shaped rows (status draft for everything, skip for skip)
const rows: NamesArRow[] = [...lex.entries()].map(([k, v], i) => ({ row: i + 2, latin: k, arabic: v.ar ?? '', status: v.confidence === 'skip' ? 'skip' : v.confidence === 'high' ? 'ok' : 'draft', kind: '', count: '', source: 'manual', same_as: '', comment: v.note ?? '' }));
const csvq = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
writeFileSync(`${OUT}/Names_AR.csv`, ['latin,arabic,status,kind,count,source,same_as,comment', ...[...lex.entries()].map(([k, v]) => [k, v.ar ?? '', v.confidence === 'skip' ? 'skip' : 'draft', '', String(words[k]?.count ?? 0), 'manual', '', v.confidence + (v.note ? ': ' + v.note : '')].map(csvq).join(','))].join('\n') + '\n');
const names = buildNamesAr(rows);
// coverage on the published model
const m = JSON.parse(readFileSync(resolve(ROOT, 'test/fixtures/real/model.json'), 'utf8'));
const placeholder = (s: string) => !s.trim() || /^\?*$/.test(s.trim()) || /^(unknown|unkown|unknow)$/i.test(s.trim());
const viaWordsOf = (s: string) => { const ws = wordsOf(s); return ws.length ? arabicFor(names, ws.join(' ')) : undefined; };
const pct = (a: number, b: number) => `${a}/${b} = ${(100 * a / b).toFixed(1)}%`;
const named = m.people.filter((p: any) => !p.unnamed && !placeholder(p.name.primary));
const pNow = named.filter((p: any) => arabicFor(names, p.name.primary));
const pFix = named.filter((p: any) => viaWordsOf(p.name.primary));
const pOk = named.filter((p: any) => arabicFor(names, p.name.primary)?.status === 'ok');
const linked = new Set(m.unions.filter((u: any) => u.partnerId).map((u: any) => u.id));
const chips = m.unions.filter((u: any) => !u.partnerId && u.partnerName && !placeholder(u.partnerName));
const cNow = chips.filter((u: any) => arabicFor(names, u.partnerName));
const cFix = chips.filter((u: any) => viaWordsOf(u.partnerName));
const fNow = m.families.filter((f: any) => arabicFor(names, f.title.replace(/[\/_-]/g, ' ')));
// occurrence-weighted word coverage
let occ = 0, occAr = 0;
for (const [k, w] of Object.entries(words)) { occ += w.count; if (lex.get(k)?.ar) occAr += w.count; }
const failP = named.filter((p: any) => !arabicFor(names, p.name.primary)).map((p: any) => p.name.primary);
const failC = chips.filter((u: any) => !viaWordsOf(u.partnerName)).map((u: any) => u.partnerName);
const conf: Record<string, number> = {};
for (const v of lex.values()) conf[v.confidence] = (conf[v.confidence] ?? 0) + 1;
const stats = {
  distinctWords: Object.keys(words).length, phraseEntries: [...lex.keys()].filter((k) => k.includes(' ')).length, occurrences: occ,
  confidence: conf, wordOccurrencesWithArabic: pct(occAr, occ),
  people: m.people.length, namedPeople: named.length,
  peopleFullyArabic_currentLookup: pct(pNow.length, named.length),
  peopleFullyArabic_withWordsOfLookup: pct(pFix.length, named.length),
  peopleArabicAllHigh: pct(pOk.length, named.length),
  unlinkedSpouseChips: chips.length, linkedSpouses: linked.size,
  spouseChipsArabic_currentLookup: pct(cNow.length, chips.length),
  spouseChipsArabic_withWordsOfLookup: pct(cFix.length, chips.length),
  familyTitles: pct(fNow.length, m.families.length),
  peopleStillLatin: failP, spouseChipsStillLatinSample: failC.slice(0, 40), spouseChipsStillLatinCount: failC.length,
};
writeFileSync(`${W}/coverage-full.json`, JSON.stringify(stats, null, 1));
const { peopleStillLatin: _p, spouseChipsStillLatinSample: _c, ...publicStats } = stats;
writeFileSync(`${OUT}/coverage.json`, JSON.stringify(publicStats, null, 1));
const { peopleStillLatin, spouseChipsStillLatinSample, ...brief } = stats;
console.log(JSON.stringify(brief, null, 1));
console.log('people still Latin:', peopleStillLatin.join(' | '));
