# Search benchmark at 3,000 people

Measured on 2026-12-12 with `npx tsx --expose-gc scripts/search-bench.ts --write`.

- Machine: desktop, Apple M5, Node v26.13.1.
- Fixture: the pseudonymised model (2042 people), enlarged to 3000 people by copying its largest family under new keys.
- Index: 3000 records, 3306 distinct exact keys.
- Keystrokes: 297 prefixes of 48 queries (names, prefixes, typos, two words, years, countries, Arabic).

| Measure | Desktop | Pass mark (plan 01, 6.8) | Result |
|---|---|---|---|
| Build time (median of 7) | 106.5 ms | under 150 ms | pass |
| Memory of the index | 7.5 MB | 3 to 6 MB | fail |
| Time per keystroke (median) | 0.51 ms | under 10 ms | pass |
| Time per keystroke (95th percentile) | 1.31 ms | under 10 ms | pass |

Memory is the heap growth for building one index, including the search records made from the model. The 3 to 6 MB mark was an estimate in the plan; the search still meets the time marks, so this is recorded rather than fixed.

## Mid-range phone

Not measured yet. The phone marks are under 600 ms to build and under 30 ms per keystroke. A rough rule is that a mid-range phone runs this kind of code 4 to 6 times slower than the desktop above; measure on a real phone during the device matrix of phase 8 and add the row here.
