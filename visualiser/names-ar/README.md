# Arabic names (not used by the website yet)

A Latin-to-Arabic lexicon for every name word in the family tree, kept here so it can be added to the workbook later as a `Names_AR` tab. The website does not read this folder. Once the workbook has a `Names_AR` tab, the existing parser (`src/shared/names/namesAr.ts`, called from `src/shared/parse/index.ts`) fills `person.name.ar`, `union.partnerNameAr` and `family.titleAr`, and Arabic mode shows them.

Written as a draft by Claude, cross-checked with Google Input Tools and Google Translate, and not yet read by a native reader. Real names are committed here as a one-time owner exception (2026-12-13).

## Files

| File | What it is |
|---|---|
| `source/lex1.txt`, `source/lex2.txt` | The translations themselves, one line per folded Latin key: `key=arabic\|confidence\|note`. Confidence is empty (high), `m` (medium), `l` (low) or `skip` (not a name). Edit these. |
| `Names_AR.csv` | Ready to paste into a `Names_AR` tab of the workbook (columns `latin, arabic, status, kind, count, source, same_as, comment`). Every row is `draft`, `skip` rows stay Latin. |
| `lexicon.json` | Every key with its Arabic, confidence, roles, count, notes and engine votes. |
| `review.md` | All medium and low entries, grouped, for a human to check. |
| `coverage.json` | How much of the tree would show in Arabic. |
| `engine-stats.json`, `engines-cache.json` | Agreement with the two Google engines, and their cached answers per word. |

## Conventions

- One Arabic spelling per folded Latin key (lower case, accents and punctuation removed). Spelling variants of one name share the Arabic: Girgis, Gerges, Girges all become جرجس.
- Lebanese Maronite parish usage: Youssef يوسف, Hanna حنا (man), Hanneh حنّة (woman), Boutros بطرس, Tannous طنوس, Elias الياس, Charbel شربل.
- Western forms carried by people born abroad keep their Western spelling (Joseph جوزيف, George جورج, John جون) and are not merged with the old Arabic name.
- The family's own Arabic on the Links tab wins over everything else: Dagher داغر, Sandaroussi سندروسي, Mikhael مخايل, Abi Nader ابي نادر.
- No vowel marks; the only shadda is in حنّة and منّة. Initial alef without hamza (ابراهيم, انطوان), as on the Links tab.
- English note words, places and dates found inside name cells are `skip`: a name containing one stays in Latin.
- The engines are votes, not the answer. When they disagree with the chosen spelling, the entry drops one confidence step and is listed in `review.md`, unless the family writes it that way on the Links tab.

## Regenerate

From `visualiser/`, with the real workbook model at `test/fixtures/real/model.json` (gitignored):

```
npx tsx scripts/names-ar/extract-words.ts   # every name word, counts and roles -> names-ar/work/ (gitignored)
node scripts/names-ar/engines.mjs           # optional: ask the two Google engines about new words (cached, 3 per second)
npx tsx scripts/names-ar/build-lexicon.ts   # lexicon.json, Names_AR.csv, coverage.json, engine-stats.json
npx tsx scripts/names-ar/review.ts          # review.md
```

A new name word in the sheet shows up as `missing` in the output of `build-lexicon.ts`; add a line for it to `source/lex2.txt`.

## Using it later

1. Review `review.md` and fix lines in `source/`, then rebuild.
2. In the workbook, add a tab named `Names_AR` and import `Names_AR.csv`. Set `status` to empty or `ok` for reviewed rows; `draft` rows show with a draft mark.
3. Optional parser fix for full coverage (99.8% instead of 98.2% of people): in `src/shared/parse/index.ts`, look names up with `wordsOf(text).join(' ')` so `_`, `?` and brackets do not block a match.
