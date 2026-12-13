import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const NAMES = resolve(ROOT, 'names-ar');
const WORK = resolve(NAMES, 'work');
const OUT = NAMES;
const lex: Record<string, any> = JSON.parse(readFileSync(`${OUT}/lexicon.json`, 'utf8'));
const cov = JSON.parse(readFileSync(`${OUT}/coverage.json`, 'utf8'));
const used = new Set<string>();
const row = (k: string) => { const e = lex[k]; used.add(k); return `| ${k} | ${e.ar ?? '(none)'} | ${e.confidence} | ${e.count} | ${e.roles.filter((r: string) => r !== 'not a name').join(', ')} | ${e.note ?? ''} | ${e.engines ? (e.engines.inputtools.slice(0, 3).join(' / ') || '-') + ' ; ' + (e.engines.translate ?? '-') : ''} |`; };
const head = '| Latin key | Arabic | Confidence | Count | Roles | Reason | Engines (input tools top 3 ; translate) |\n|---|---|---|---|---|---|---|';
const table = (keys: string[]) => [head, ...keys.filter((k) => lex[k]).sort((a, b) => lex[b].count - lex[a].count || a.localeCompare(b)).map(row)].join('\n');
const pick = (f: (k: string, e: any) => boolean) => Object.keys(lex).filter((k) => !used.has(k) && f(k, lex[k]));
const s: string[] = [];
s.push(`# Arabic name lexicon: review list

Written by Claude as a draft, not checked by a native reader. Every entry here is medium or low confidence; ${Object.values(lex).filter((e: any) => e.confidence === 'high').length} high-confidence entries are not listed. Fix an entry by changing its \`ar\` in lexicon.json (or the \`arabic\` cell of Names_AR.csv).

Conventions used throughout:
- One Arabic spelling per folded Latin key. Spelling variants of the same name share the Arabic (Girgis / Gerges / Girges / Gergis / Grges -> جرجس).
- Western forms carried by people born abroad keep their Western Arabic spelling (Joseph جوزيف, George جورج, Peter بيتر, John جون), and are not merged with the old Arabic name (يوسف, جرجس, بطرس, يوحنا).
- No vowel marks. The only shadda is in حنّة (Hanneh and its spellings) and منّة.
- Initial alef written without hamza (ابراهيم, انطوان, اسعد, ابي نادر), as in the family's own Arabic list on the Links tab. To switch to أ/إ, change these entries only; nothing else depends on it.

Coverage on the published model (model.json): named people fully in Arabic ${cov.peopleFullyArabic_currentLookup} with today's lookup, ${cov.peopleFullyArabic_withWordsOfLookup} if the lookup tokenises like the collector; unlinked spouse chips ${cov.spouseChipsArabic_currentLookup} (${cov.spouseChipsArabic_withWordsOfLookup}); family titles ${cov.familyTitles}.
`);
s.push('## 1. Decisions to confirm first (they change many names)\n');
s.push('These differ from the spellings in the brief or from seed.json, based on the family\'s own Arabic on the Links tab.\n');
s.push(table(['dagher', 'sandaroussi', 'mikhael', 'mikhayel', 'doumit', 'joseph', 'mary', 'john', 'peter', 'susane', 'saada', 'mantoura', 'alkassis', 'abinader']));
s.push('\nAlso check, though high confidence: daher = ضاهر (a different family from Dagher), hanneh = حنّة, abinader = ابي نادر (brief wrote أبي نادر).\n');
const es = JSON.parse(readFileSync(`${OUT}/engine-stats.json`, 'utf8'));
s.push(`## 1b. Engines disagree with the chosen spelling\n\nChecked ${es.words} single words against Google Input Tools (Arabic transliteration, top 5) and Google Translate (en to ar). Agreement with the chosen spelling, ignoring hamza on alef and vowel marks: Input Tools top 1 ${es.inputtools.top1}/${es.inputtools.n}, top 5 ${es.inputtools.top5}/${es.inputtools.n} (${es.inputtools.top5loose} also ignoring ة/ه and ى/ي); Translate ${es.translate.eq}/${es.translate.n} (${es.translate.eqLoose} loose). The engines agree with each other on ${es.enginesAgreeEachOther}. Entries below had no engine support or a split with neither top choice matching; their confidence was lowered one step, except ${es.keptFamily} the family itself writes this way on the Links tab. Engines are votes only: Translate often translates meaning (Rose, May, Hind) and Input Tools favours Gulf and Egyptian spellings.\n`);
s.push(table(pick((k, e) => !!e.engines?.flag)));
s.push('');
s.push('## 2. Titles and abbreviations inside names\n');
s.push(table(pick((k) => ['priest', 'p', 'p.ibrahim', 'ptiest', 'the priest', 'syster', 'chorbishop', 'abed', 'alam', 'boustany', 'dowayhi'].includes(k))));
s.push('\n## 3. Western form or old Arabic form\n');
s.push(table(pick((k, e) => /modern|Western|old form|Naomi|Spanish|Turkish|Magdalena|Philomena|Pelagia|Euphrosyne|French|Gideon|Habakkuk/.test(e.note ?? '') && e.confidence !== 'skip')));
s.push('\n## 4. Probable typing slips in the workbook (mapped to the intended name)\n');
s.push(table(pick((k, e) => /slip|typed|joined/.test(e.note ?? '') && e.ar)));
for (const [title, role] of [['male given names', 'male given'], ['female given names', 'female given'], ['family names', 'family']] as const) {
  s.push(`\n## ${title === 'male given names' ? 5 : title === 'female given names' ? 6 : 7}. Uncertain ${title}\n`);
  s.push(table(pick((k, e) => (e.confidence === 'low' || e.confidence === 'medium') && e.roles.includes(role))));
}
s.push('\n## 8. Everything else medium or low\n');
s.push(table(pick((k, e) => e.confidence === 'low' || e.confidence === 'medium')));
const skips = Object.keys(lex).filter((k) => lex[k].confidence === 'skip').sort();
s.push(`\n## 9. Words left without Arabic (${skips.length})\n\nEnglish words, abbreviations, places and dates that sit inside spouse cells as notes. Any name that contains one stays in Latin (${cov.spouseChipsStillLatinCount} spouse chips). The fix is in the data (move the note out of the S line) or in the code (strip them before lookup), not in the lexicon.\n\n${skips.join(', ')}\n`);
writeFileSync(`${OUT}/review.md`, s.join('\n'));
const notListed = Object.keys(lex).filter((k) => !used.has(k) && ['low', 'medium'].includes(lex[k].confidence));
console.log('medium/low not listed:', notListed);
