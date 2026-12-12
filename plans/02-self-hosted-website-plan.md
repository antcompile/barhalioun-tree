# Plan 02: Website generated from the "Barhalioun Families" workbook, hosted on GitHub Pages

Status: plan only. Nothing in this document has been implemented. Written 2026-12-12 and revised the same day to follow the owner's decisions, which are listed in section 0.

Scope: a new bilingual (English and Arabic), phone-first website that is derived from the owner's Google Sheets workbook by an atomic, idempotent sync. The workbook stays the only place the owner edits. The website does not depend on Google when a visitor views it. In version 1 everything is public and there is no password. The in-Sheets visualiser is covered by `plans/01-sheets-visualiser-plan.md` and is out of scope here, except for what the two plans share: the `Names_AR` contract and the search rules (both defined in plan 01, sections 6.13 and 6.15, and adopted here), the design specification (defined here in section 6 and adopted there), and the bound script project.

How to read this plan: section 0 lists the owner's decisions and the summary. Sections 1 to 7 are findings and design; section 6 is the design specification for both tools. Section 8 is the step-by-step implementation. Section 9 lists risks, rejected alternatives, open questions and what could not be verified. Section 10 lists the sources.

Note for whoever executes this: the owner decided that the family data is published (D4). That decision covers what the sync writes to the repository and the site. It does not cover the workbook file itself, the spreadsheet id, or the tabs the site does not use; keep those out of the repository, out of logs and out of outside services (4.5). Real search test cases stay on the engineer's machine (4.6). This plan uses a handful of old-generation examples only where a concrete cell is needed to explain the structure.

---

## 0. Owner decisions and summary

### 0.1 Owner decisions (binding)

Hosting and sync

- D1. **One public GitHub repository on GitHub Free** holds the code, the normalised data and the GitHub Pages deployment, as `danysbees` does. No VPS, Docker or proxy. "Public is fine for now": a later move to a private source repository is sketched in 7.7.
- D2. The sync is a **GitHub Actions workflow**, scheduled and manually triggerable, that fetches, parses, diffs, commits the data change and deploys.
- D3. A **script bound to the workbook (Apps Script) is allowed**. It pings the workflow when the workbook changes or when the owner uses a menu item.

What is published

- D4. **Everything is public in version 1.** Names, relations, dates, spouses, emigration and notes, for living and deceased people alike, are committed in clear to the public repository and shown on the site. Confirmed by the owner a second time when asked directly.
- D5. **No password and no encryption on the website in version 1.** Access control may come later (7.7). Consequence, stated once: whatever is committed now stays in the public git history, in forks and in copies made by others, permanently. Protection added later covers only what is added or changed afterwards, unless the repository is deleted and recreated, and even that does not recall copies already taken.
- D6. Everything is shown exactly as in the notes: `E`, `N`, and the free text after `D`.
- D7. Search engines **may index** the site.
- D8. A **data-check page** (problems with tab and cell reference) is written for the owner. In version 1 it is a plain public page built from a committed report.

Data rules

- D9. Tabs `AN`, `T` and `Sheet14` are ignored.
- D10. In births such as `1896/375`, the number after the slash is a **register entry number**. It is stored separately as a source reference and shown on the person page.
- D11. `B` is birth. Full dates are day first.
- D12. A word after `D` such as "Single" means died unmarried and "Young" means died young. Both mark the person as deceased.
- D13. Extra colour shades have no known meaning. Classify by hue and list every non-legend colour with its cell in the data-check report.
- D14. A man with two wives (`S1`/`S2`): all children are attributed to the first wife. This is recorded as an **inferred** value and shown as assumed. In version 1 nothing overrides the rule, in either tool; a correction is made in the sheet. Overrides are a later item for both tools together (7.7).
- D15. Spouses that exist only in notes are shown as a small linked box beside the partner and in the partner's panel. No separate page.
- D16. Siblings are in no particular order in the sheet. Sort by birth year where known, otherwise keep sheet order. Never present the order as birth order.
- D17. Arabic names come from a new tab `Names_AR` in the workbook, under the shared contract of plan 01 section 6.13. **Unreviewed draft spellings are shown from the start**, with the mark the contract defines. There is no dedicated reviewer and no review step: anyone with edit access corrects a spelling in `Names_AR`, and a relative can suggest a correction through the form of 7.6.
- D18. Default language English. Western digits everywhere. No French.
- D19. An About page shows the "Thanks and appreciation" block and the "General" project note of `Read_ME`, read on every sync (owner decision of 2026-12-12, replacing "no About page"). The tab's legend, its instructions for the sheet and its image are not shown. "Official R#" register numbers of the Links tab are internal join keys only and are never displayed. In a public repository "never displayed" also means never committed (2.1).

Design and copy

- D20. The tree and the site must not look generic, and the website and the in-Sheets visualiser share **one design language**. Section 6 of this plan is the single canonical specification for both tools.
- D21. Public-facing display text contains no em dashes or en dashes and no filler phrasing. A display-text sanitiser runs in the pipeline (section 3.6).

Suggestions from relatives

- D22. **Wanted, and a scheduled phase (phase 13).** Relatives can suggest a new person, a marriage link, a correction or a better Arabic spelling from the website, and the owner accepts each suggestion with one button in the workbook, optionally after editing it. No hand-copying. Section 7.6. It does not touch the sync design. Consequence, accepted by the owner: **the bound script will write to family tabs**, which plan 01 until now forbade; the changes plan 01 needs are listed in 7.6.

Later changes

- D23. **Custom domain later.** The site runs on the default `github.io` project address now and moves to a custom domain later through the switch of 5.11.
- D24. **The workbook stays open to everyone with the link for now.** No date is set for restricting it. The anonymous export remains the fetch path. An authenticated fetch and the cut-over are an optional later step (7.8). The spreadsheet id and links to sheet cells stay out of the site and the repository regardless (4.5).
- D25. **One password shared by the website and the visualiser** applies only if access control is added later (7.7). Neither tool has a password in version 1.
- D26. **Take-down handling is out of scope for now.** There is no hide list in version 1. Removing someone means editing the sheet.

Metadata, indexing and fonts

- D27. **Page titles and descriptions carry full detail**, not names only (`metaDetail: full`, 5.8).
- D28. **Search-engine indexing waits for the custom domain.** While the site is on the `github.io` address every page carries `noindex` and no sitemap is published or submitted. Indexing switches on as a step of the custom-domain switch (5.11).
- D29. **Fonts: the simplest option, nothing fancy** (5.12).

### 0.2 Assumptions for questions the owner was not asked

These are working assumptions. They stay in the open-questions list (9.3).

- A1. No correction-request flow other than the suggestion form of 7.6, no copying of photos or documents from Drive, no email reports in the first version.
- A2. Two-surname tabs keep the tab's combined family label. No surname is guessed per branch.
- A3. Questions the owner has not answered keep their current defaults (9.3): extra colour shades are classified by hue; red register numbers in the Links tab get no meaning; wording such as "kids from S2" in a note is shown as written and does not move children; register entry numbers of births are public and searchable.
- A4. While the workbook is readable by link, the spreadsheet id and links to sheet cells stay out of the site, the repository and the logs, because the id opens the whole workbook, which holds more than the site shows (4.5). Cell references are given as tab name plus A1 address. The Links tab register numbers stay out permanently (D19).
- A5. Raw workbook snapshots are not committed (4.4). The normalised data in git is the history.

### 0.3 Summary of the recommended architecture

1. **Pipeline.** A TypeScript command (`sync`) runs inside a GitHub Actions workflow. It downloads the workbook as `.xlsx` (anonymous export), parses the visual tree layout (merged cells, fill colours, cell notes, hyperlinks, named ranges) into a canonical data model, assigns stable person identifiers through a committed identifier map, computes a semantic diff against the committed data, and pushes one commit when something changed. No change means no commit and no deploy.
2. **Storage.** Canonical data is deterministic, readable JSON committed in the same public repository as the code. The pushed commit is the transaction, the history, the readable diff and the rollback point.
3. **Site.** Astro 7, fully static, all fields shown. One page per family and per person, an outline tree that works without JavaScript, an interactive tree drawn with `d3-hierarchy`, a client-side search, and a data-check page for the owner.
4. **Hosting.** GitHub Pages, published by the same workflow. Actions time is not metered for public repositories, so cost is not a constraint on the schedule. Freshness comes from the bound script, which notices a changed workbook and starts the workflow, plus an hourly scheduled run as a safety net and a manual button.
5. **Safeguards that need no encryption.** The spreadsheet id and the script's token kept as secrets, no links to sheet cells, and workflow settings that keep secrets away from pull requests from forks. Removing a person means editing the sheet; take-down handling is out of scope for now.
6. **Later, not built now.** A names-only public view with details behind a shared password (7.7), and an authenticated fetch if the workbook is ever restricted (7.8).

---

## 1. Findings: how the workbook is really structured

All findings below were obtained by reading the `.xlsx` file structure directly (zip members, worksheet XML, styles, merged ranges, hyperlinks, comments, defined names). The local file `Barhalioun_Families.xlsx` and two fresh downloads of the live workbook were parsed. All three give the same semantic content.

### 1.1 Tabs

The workbook has 15 tabs. The `gid` values were read from the public HTML view of the live workbook. The `.xlsx` export does not contain gids, and it strips the `/` character from tab names, so two tabs have a different name in the export than in the Google Sheets interface.

| # | Name in Google Sheets | Name in `.xlsx` export | gid | Role | Content |
|---|---|---|---|---|---|
| 1 | Read_ME | Read_ME | 347076964 | About page (D19) | Acknowledgements, legend, instructions |
| 2 | Karam | Karam | 2044667540 | family | 182 people, columns A to I, 42 merged ranges, 18 links |
| 3 | Links | Links | 1017195745 | index | Branch index ("link page"). 78 links, 136 formulas |
| 4 | Dagher/Khalifeh | DagherKhalifeh | 936893757 | family | 345 people, columns A to H, 77 merged ranges, 13 links |
| 5 | Dib | Dib | 528946468 | family | 76 people, columns A to H, 19 merged ranges, 9 links |
| 6 | AL_Alam | AL_Alam | 1876730235 | family | 87 people, columns A to F, 21 merged ranges, 10 links |
| 7 | Akkary | Akkary | 1579737815 | family | 81 people, columns A to H, 20 merged ranges, 7 links |
| 8 | Srour/Lattouf | SrourLattouf | 746797957 | family | 132 people, columns A to G, 33 merged ranges, 5 links |
| 9 | Abi Nader | Abi Nader | 1819164412 | family | 100 people, columns A to G, 29 merged ranges, 6 links |
| 10 | AL-Khoury | AL-Khoury | 218775057 | family | 128 people, columns A to H, 29 merged ranges, 11 links |
| 11 | Sandaroussi | Sandaroussi | 364413105 | family | 131 people, columns A to I, 28 merged ranges, 10 links |
| 12 | Trad | Trad | 1199901432 | family | 754 people, columns A to H, 167 merged ranges, 27 links, row groups |
| 13 | Sheet14 | Sheet14 | 1655500798 | ignored (D9) | Empty except a colour legend in row 1 |
| 14 | AN | AN | 0 | ignored (D9) | 41 rows in an experimental record format |
| 15 | T | T | 1036921978 | ignored (D9) | 30 rows in the same record format |
| new | Names_AR | Names_AR | assigned by Google on creation | lexicon (D17) | Latin to Arabic name map, see 3.7 |

Data volume: **2,016 named people** in the ten family tabs, about 20 coloured but unnamed placeholder cells, about 890 spouse mentions inside cell notes, 1,989 cell notes on people, 116 hyperlinks in family tabs, 78 hyperlinks in the Links tab, 127 named ranges. Generations go up to nine columns deep. People per generation column (A to I): 12, 46, 154, 249, 402, 509, 458, 150, 36.

### 1.2 The tree is drawn with merged cells, not stored as records

Each family tab is a horizontal indented tree:

- **One cell is one person.** The cell text is the given name.
- **The column is the generation.** Column A holds the oldest known ancestors, column B their children, and so on.
- **A person with descendants is a vertically merged cell** that spans all the rows used by the descendants. A person without descendants is a single unmerged cell.
- **Parent-child rule:** the parent of the cell at column `c`, starting row `r`, is the cell in column `c-1` whose row span contains `r`.
- **Roots** are the cells in column A. Most tabs have one root. `Dagher/Khalifeh` and `Dib` have two.

Concrete example from the `Dib` tab: `A2:A10` is merged and holds one ancestor. `B2:B8` (merged) is his son. `C2:C8` (merged) is the grandson. `D2` to `D8` are seven single cells: the seven children of `C2`. `B9` and `B10` contain `?` with no fill colour: placeholders for unknown children of `A2`.

This rule was checked against every family tab with a prototype parser. Result: 0 cells whose span exceeds the parent span, 0 horizontal merges, and only 4 cells with no parent in the column directly to the left. All 4 are stray annotations two columns to the right of a person (see 1.6), not people.

### 1.3 Fill colour encodes sex and religious role

Every family tab has a legend of four coloured empty cells in row 1 (male, female, priest, nun), each carrying a note with the blank note template. The legend sits in different columns depending on the tab (`G1:J1` in Karam, `H1:K1` in most tabs, `F1:I1` in AL-Khoury and Trad, `J1:M1` in Abi Nader).

The colours are not consistent between tabs, and some tabs use shades that are not in their own legend:

| Meaning | Fill colours seen |
|---|---|
| Male | theme colour 9 (most tabs), `D0E0E3`, `D3E3FD`, `9FC5E8` |
| Female | `FF00FF` (most tabs), `C27BA0` (AL-Khoury), `D5A6BD` (4 cells) |
| Priest | `FFFF00` |
| Nun | `FF9900` |
| No legend entry | `46BDC6` (1 cell), `D9EAD3` (1 cell) |

The `Trad` tab uses three male shades (`D0E0E3` 230 cells, `D3E3FD` 103, `9FC5E8` 95) while its legend only shows the first. Per decision D13 the shades are treated as having no meaning: cells are classified by hue (3.4) and every non-legend colour is listed with its cell in the data-check report.

Totals over all family tabs: 1,112 male, about 882 female, 11 priests, 9 nuns, 12 text cells with no fill.

### 1.4 Dates, spouses and remarks live in cell notes with a line-based template

Almost every person cell has a note (exported in the `.xlsx` as a legacy comment with no author, which is how Google exports notes). The owner's template is:

```
B <birth>    D <death>
S <spouse>
E <emigration>
N <free notes>
```

An optional first line `Or <other name>` gives an alternative name. `R` refers to the official records of the village.

Measured over 1,989 person notes:

- 1,590 follow the template exactly. 399 do not, and 395 of those are in the `Trad` tab, where notes are often a subset of the lines (`S <name>` alone, `B1844/28 D <text>` without spaces, an extra `R` line). There are 92 distinct line patterns.
- Birth values: a plain year (746 notes), `YYYY/NNN` (about 290, year and register entry number, D10), a full date such as `14/1/1976` (about 41, day first, D11), question marks, two values joined by `&`, and free text. 479 template notes have an empty birth.
- Death values are mostly empty (1,467). When present they are usually words. The most frequent first words are "Young" (34), "Single" (32), an abbreviation for a war (12), "around" (6) and "baby" (6). Only some are dates.
- Two marriages: 20 notes use `S1` and `S2` lines, and 19 notes have two or more spouse lines.
- Filled fields: birth 1,111, spouse 687 in template notes (891 `S` lines overall), notes 134, death 123, emigration 114.
- 49 people in `Trad` have no note at all.

Derived statistics: 1,307 people have a birth year. 624 people were born in 1930 or later and have no death information. 709 people have no birth year.

### 1.5 Name cells have their own small grammar

- 168 name cells contain `/`, meaning "or": `Primary/Alternative`. 140 contain a line break, usually before the `/`.
- 62 contain `?`. 43 have leading or trailing spaces. 51 contain several words. 5 contain a four-digit year. 2 use `$` as a separator between several names in one cell.
- Names are written in **Latin transliteration only**. Exactly one cell in the family tabs contains Arabic script.
- There are 907 distinct name strings. The 300 most frequent cover 70% of people, 563 occur once.
- Surnames are not stored per person. They come from the tab.
- 14 people share the same normalised name as a sibling, and 13 people share an identical name path from the root with someone else. Name paths alone are therefore not unique.

### 1.6 Cells that are not people

- **Row 1** of every family tab: cell `A1` holds a counter formula, plus the four legend cells. The counter does not equal the number of people (the Dib tab shows 68 for 76 people), so it cannot be used as a checksum.
- **Text without fill colour** (12 cells): `?` and `??` placeholders for unknown children, and a few free-text annotations two columns to the right of a person, for example a spouse's full name and year.
- **Coloured cells without text** (about 20): placeholders for children whose sex is known but whose name is not.
- `Trad` uses row grouping (outline levels 1 to 3) so that the owner can collapse branches. This is presentation only. Collapsed groups would be exported as hidden rows, so the parser must never skip hidden rows.

### 1.7 Link inventory and how each kind is converted

| Kind | Count | Where | Meaning | Conversion on the site |
|---|---|---|---|---|
| A. Named-range link from a person cell | 91 (85 to another tab, 6 inside the same tab) | Family tabs | A married daughter in her father's tab points to her husband's cell, where her children are listed | A **union** between the two people. Each person page links to the spouse page. The tree marks the daughter with a marriage link that jumps to the husband's family |
| B. Direct range link (`Tab!D323:D329`) | 21 in family tabs | Mostly Abi Nader, AL-Khoury, Trad | Same meaning as A, written as a fixed cell range | Same as A after resolution. 17 of the 21 are **stale**: rows were inserted later and the range no longer starts on a person cell. Resolution in 3.5 |
| C. Pseudo-external link `http://some_name/` | 4 (Dib 1, Srour/Lattouf 2, Sandaroussi 1) | Family tabs | A named-range link that was typed as text and became a URL | The host part equals a named range in all 4 cases (case-insensitive), so it is converted like A. If no named range matches, the data-check report lists it |
| D. Links tab | 78 (71 named ranges, 7 direct) | `Links` | The "link page": an index of branches (heads of household) | A **branch index** page of names. Each entry links to the person page of the branch head. The "Official R#" is used only to join the English and Arabic blocks of the tab and is never displayed (D19) |
| E. Real external URLs | 0 today | n/a | n/a | Rule for the future: an `http(s)` link with a real host is shown as a link in the person's details with `rel="noopener noreferrer"`, and listed in the data check so the owner knows it is published |
| F. Embedded image | 1, in `Read_ME` | `Read_ME` | n/a | Not used (D19) |

The 127 named ranges follow the pattern `Given_Father_Grandfather_Family` and are attached to branch heads. All 127 start on a person cell. 109 cover a range and 18 a single cell. 9 have an end row that no longer matches the merged span, and 8 are not referenced by any link. For 19 of them the first word differs from the current cell text (spelling variants), so the name of a range is an anchor, not reliable text. Named ranges are valuable because Google keeps them attached to the cell when rows are inserted, unlike direct ranges.

In 83 of the 99 resolvable spouse links, the first name of the target person appears in the `S` line of the source person's note, which confirms the meaning of the links. One link points from a woman to a cell coloured female, a data inconsistency for the data-check report.

### 1.8 Other tabs

- **Links.** Rows 1 to 45: columns A (branch name) and B (official register number), both linked. Rows 49 to 177: the official list numbered 1 to 128 with the branch head's name **in Arabic** in column A, an English machine translation in column B produced by `GOOGLETRANSLATE`, and the number in column C. Only 48 of the 128 rows have an Arabic name. 78 translation cells show `#VALUE!` because their source cell is empty. This is the only place in the workbook with Arabic names today, and it seeds the `Names_AR` draft (3.7).
- **Read_ME, AN, T, Sheet14.** Ignored (D9, D19).
- Formulas are exported by Google as `IFERROR(__xludf.DUMMYFUNCTION("..."), cached)`. The parser reads cached values only and treats `#VALUE!` as empty.

### 1.9 Character census of the sheet text

Counted over 4,518 texts (cells and notes) to see what the display sanitiser of 3.6 will meet in practice:

| Character class | Occurrences |
|---|---|
| Asterisks, em dashes, en dashes, other Unicode dashes | 0 |
| Non-breaking spaces, zero-width characters, direction marks, bidi controls | 0 |
| Ellipsis character, markdown heading markers at line start | 0 |
| Arabic presentation forms, Arabic-Indic digits, tatweel, Cyrillic, Greek | 0 |
| Curly quotes | 2 texts, both in `Read_ME` (ignored tab) |
| Texts changed by NFKC normalisation | 0 |
| Texts with trailing whitespace at a line end | 1,730 |
| Three ASCII dots | 12 notes |

Today the sanitiser therefore only trims whitespace. Its other operations are protection against future edits and pasted text, which is exactly when they matter.

### 1.10 Parsing rules that follow from the findings

1. Read the `.xlsx`, never the CSV. The CSV loses merged ranges, fill colours, notes, hyperlinks and named ranges, which together carry all the relations.
2. A tab is a family tab when its role in `config/workbook.yaml` says so. Unknown new tabs that look like family tabs (legend in row 1) are reported, not silently published.
3. A person is a cell in row 2 or below with a fill colour. A coloured cell without text is an unnamed person. A text cell without fill is an annotation.
4. Parent and children come from merged spans as in 1.2.
5. Sex and role come from the fill colour: first the tab's own legend, then classification by hue (3.4).
6. Name cells are split on `/` and line breaks into a primary name and alternatives. A trailing four-digit year is extracted as a birth-year hint and is not part of the name.
7. Notes are parsed line by line with a tolerant keyed parser (`Or`, `B`, `D`, `S`, `S1`, `S2`, `E`, `N`, `R`). The raw note is always stored. Anything that cannot be parsed stays available as raw text on the person page and produces a data-check entry, never a failure.
8. Links are resolved in the order: named range, pseudo-external named range, direct range, direct range repaired by spouse-name search.
9. Hidden rows, row groups, column widths, fonts and borders are ignored.
10. The byte content of the export is **not stable**: two downloads a few seconds apart had different hashes (shared strings and styles are reordered). Change detection must use a hash of the parsed content, which was verified to be identical across the three files.

---

## 2. Canonical data model

### 2.1 What is published, and the few things that are not

Version 1 publishes every field (D4). The model still tags each field with a **class**, for three reasons: the class is what the `metaDetail` setting uses to decide what goes into page titles and descriptions (5.8), it documents what a later access-control layer would move behind a password (7.7), and it names the small set of values that never reach the repository.

| Class | Fields | Version 1 |
|---|---|---|
| `name` | Person: `id`, `familyId`, `parentId`, display order, generation, sanitised name (Latin and Arabic), alternate names, `unnamed`, sex and role. Union: ids, order, outside spouse name, `inferred` flags. Family: id, slug, title, roots. Branch: id, label, head person | Committed, shown, used in titles and descriptions |
| `detail` | Birth, death text, deceased flag, emigration, notes, register entry of a birth (D10), the rest of a spouse line (origin, year, remarks), raw cell text and raw note, source tab and cell, data-check findings | Committed and shown on pages. Used in descriptions under the default `metaDetail: full` |
| `withheld` | The spreadsheet id and any link to a sheet cell (until the workbook is restricted). The "Official R#" register numbers of the Links tab (D19). The content of tabs without a role | Never written to the repository, the site, the logs or a workflow artifact (4.5) |

Notes:

- The "Official R#" numbers are used in the runner's memory to join the English and Arabic blocks of the Links tab and are then dropped.
- Sorting siblings by birth year (D16) is unaffected.
- An outside spouse's name is still separated from the rest of the `S` line (cut at the first digit or opening parenthesis), because the small box in the tree shows the name only and the panel shows the full line.

### 2.2 Entities

All files are UTF-8 JSON with sorted keys, two-space indentation, one entity per key and a trailing newline, so that git diffs are small and stable.

```ts
type I18n = { en?: string; ar?: string };

interface Family {
  id: string;                // "f_" + gid. Survives tab renames
  slug: string;              // from config, for example "dib"
  title: I18n;               // the tab's combined label (A2). Arabic from Names_AR
  rootPersonIds: string[];
  order: number;
  source: { gid: number; tab: string };
}

interface Person {
  id: string;                // "p_" + 8 base32 characters, see 2.3
  familyId: string;
  parentId: string | null;   // the person in the previous column, null for roots
  sheetOrder: number;        // row order in the sheet
  displayOrder: number;      // D16: known birth years first, ascending, then sheet order
  generation: number;        // 1 for column A
  name: {
    display: I18n;           // sanitised (3.6). Arabic only when Names_AR has it
    alternates: I18n[];      // from "/" in the cell and "Or" in the note
    unnamed: boolean;        // coloured cell without text
    raw: string;             // exact cell text
    arStatus: 'ok' | 'draft' | 'none';   // per the Names_AR contract (3.7)
  };
  sex: 'M' | 'F' | 'unknown';
  role: 'priest' | 'nun' | null;
  sexSource: 'legend' | 'hue' | 'none';            // feeds the data check
  // Everything below has the class `detail` (2.1)
  birth: DateValue | null;
  registerRef: { year: number; entry: string; raw: string } | null;   // D10
  death: { raw: string; date?: DateValue; status?: 'unmarried' | 'young' } | null;   // D12
  deceased: boolean;         // true when the D field has any content
  emigration: string | null; // "E" text, shown as written
  notes: string | null;      // "N" text, shown as written
  records: string[];         // "R" lines
  unknownChildren: boolean;  // "?" placeholders under this person
  rawNote: string | null;
  source: { tab: string; cell: string; span: string };
}

interface DateValue {
  raw: string;                       // always kept
  year?: number; month?: number; day?: number;     // day first (D11)
  precision: 'day' | 'year' | 'approx' | 'unparsed';
}

interface Union {
  id: string;
  partnerIds: [string, string | null];   // second is null for an outside spouse
  outsideSpouse?: { name: I18n; rest: string | null; raw: string };   // name: class `name`; rest and raw: class `detail`
  order: 1 | 2 | 3;                      // from S, S1, S2
  childIds: string[];                    // children attributed to this union
  childrenInferred: boolean;             // D14: true when attributed by the first-wife rule
  inference?: 'single-union' | 'first-wife-default';
  evidence: 'link' | 'note' | 'link+note';
  source: { tab: string; cell: string; linkKind?: 'named' | 'direct' | 'pseudo-url' | 'repaired' };
}

interface Branch {                     // one per branch of the Links tab
  id: string;                          // "b_" + head person id, or a hash of the label when there is no head
  label: I18n;                         // Arabic from the official list block
  headPersonId: string | null;
}
```

Rules that implement the decisions:

- **D10.** `1896/375` gives `birth.year = 1896` and `registerRef = { year: 1896, entry: "375" }`.
- **D12.** Any content after `D` sets `deceased = true`. "Single" sets `status: 'unmarried'`, "Young" sets `status: 'young'`. Other words are kept as written in `death.raw` and shown as written.
- **D14.** With one union, children belong to it (`inference: 'single-union'`). With `S1` and `S2`, all children go to the first union with `childrenInferred: true` and `inference: 'first-wife-default'`. Version 1 has no override: neither a note line nor a file replaces the inference, so that the website and the visualiser always show the same mother. The interface states the inference with the sentence "Mother assumed to be the first wife." (6.8). If the attribution is wrong, the owner changes the sheet.
- **D15.** Outside spouses are stored inside the union and never become people. About 790 such spouses exist today.
- **D16.** `displayOrder` is computed from the sort key (has birth year, birth year, sheet order). No label, tooltip or text ever calls it birth order.
- **Women with children under their own cell** (about 30): those children get the woman as `parentId`.
- **Stray annotations** (text without fill beside a person) are attached to that person as `annotations` (class `detail`) and listed in the data check.

### 2.3 Stable identifiers

The sheet has no identifiers, rows move whenever a child is added, and names get corrected. The identifier strategy is **match first, mint last**, with the result persisted.

**Persisted state:** `data/id-map.json`, committed in the same commit as the data. One entry per identifier ever issued:

```json
"p_k3f9a2qz": {
  "familyId": "f_528946468",
  "fingerprint": { "path": ["yaakoub","dib","yaakoub"], "dup": 0,
                   "birthKey": "1836/22", "anchor": null },
  "firstSeen": "2026-12-12", "retired": null,
  "history": [ { "run": "20261212T101500Z", "event": "minted" } ]
}
```

**Fingerprint parts:**

- `path`: normalised given names from the root to the person (lower case, trimmed, primary name only).
- `dup`: ordinal among siblings with the same normalised name (0 unless duplicated).
- `birthKey`: the raw birth value when it contains a year, most valuable when it has a register entry number.
- `anchor`: the named range that starts on this cell, if any (127 people have one).

**Matching, run top-down from the roots, one family at a time.** For each already matched parent, the old children and the new children are paired by the first rule that gives a unique pair:

1. Same named-range anchor.
2. Same normalised name and same `dup`.
3. Same `birthKey` with a register entry number (detects a rename or spelling fix).
4. Same name after the folding of the shared search rules (4.7), or edit distance of at most 2, with compatible sex and birth year.
5. Exactly one old child and one new child remain unmatched, with the same sex and overlapping children's names.

After the top-down pass, a **move pass** pairs still unmatched old and new people anywhere in the workbook whose name, birth key and children's names agree (a subtree that was cut and pasted under another parent or into another tab keeps its identifiers). What remains unmatched on the new side gets a new identifier. What remains unmatched on the old side is retired: the entry stays in the map with `retired` set and is revived with the same identifier if the same fingerprint reappears later (an undo in the sheet).

**Minting is deterministic:** the identifier is the first 8 base32 characters of SHA-256 over family id, path, `dup` and a collision counter. A first import run twice on the same workbook gives the same identifiers even before the map exists.

**Ambiguity:** when a rule finds several candidates of equal score, the pipeline picks the candidate with the closest sibling position, records the decision in `data/id-decisions.json` (run, rule, candidates, choice) and lists it in the data check under "Identity decisions to review". A pin in `data/overrides/id-pins.yaml` (`{ gid, anchorOrPath, id }`) overrules any decision and is applied before rule 1.

The map contains birth keys. They are public like the rest of the data (D4). The map is committed and is not part of the built site.

URLs use the identifier plus a cosmetic slug: `/en/people/p_k3f9a2qz-yaakoub-dib/`. Only the identifier is significant. When a spelling correction changes the slug, the old path is emitted as a small redirect page for as long as the old slug is remembered in the id-map history, so indexed links keep working. A retired identifier gets a page that says the entry was removed or merged, with `noindex`.

### 2.4 Validation rules and the data-check report

Severity `error` blocks the data apply and keeps the previous data. `warning` is applied and reported. `info` is listed only.

| Code | Severity | Rule |
|---|---|---|
| E01 | error | A tab with role `family` or `index` in the config is missing from the workbook |
| E02 | error | A family tab yields zero people, or has no cell in column A |
| E03 | error | The run would remove more than 5% of all people or an entire family (override with the `allow_mass_delete` workflow input) |
| E04 | error | The export is not a valid `.xlsx` (wrong content type, zip error, HTML login page) |
| E05 | error | The parent rule fails for more than 1% of cells in a tab (the layout convention changed) |
| E06 | error | The withheld-values check of 4.5 fails on the working tree or the built site |
| W01 | warning | Person cell whose colour is not in the tab's legend. Listed with tab, cell, colour and the hue class that was applied (D13) |
| W02 | warning | Person cell whose hue matches no class (sex unknown) |
| W03 | warning | Text cell without fill that is not `?` (possible forgotten colour) |
| W04 | warning | Link whose target is not a person cell and cannot be repaired |
| W05 | warning | Spouse link between two people of the same sex colour |
| W06 | warning | Link target's name does not appear in the source's `S` line |
| W07 | warning | New tab that looks like a family tab but is not in the config |
| W08 | warning | Death before birth, birth year outside 1700 to the current year, parent born after child |
| W09 | warning | Named range whose end row differs from the merged span |
| W10 | warning | Identity decision taken under ambiguity |
| W11 | warning | Text that the sanitiser changed beyond trimming, text with tokens mixing Latin with Cyrillic or Greek letters, or text with unusual control characters |
| I01 | info | Note that does not follow the template (raw text kept) |
| I02 | info | Person without note |
| I03 | info | Unnamed coloured cell, `?` placeholder |
| I04 | info | Arabic names: rows by status, missing spellings with the number of people affected, duplicate keys, unknown status texts |
| I05 | info | Children attributed by the first-wife rule (D14) |

**The data-check page (D8).** Every finding carries the tab name and the cell in A1 notation. The report is committed as `data/check/latest.json` and rendered at `/en/check/` as an ordinary page with `noindex`. The page is written for the owner: findings are grouped by tab, sorted by severity, each with a plain sentence saying what to change in the sheet. It also shows the time of the last successful sync, the summary of the last change, and a "find a person's cell" lookup. When a run is blocked by an `error`, the report is still published (4.3 step 5), so the owner sees why the site did not update.

**No links to the sheet.** A finding names its cell as tab name plus A1 address, for example `Dib, D58`, and nothing more. The page and the committed report contain no link to the workbook and no spreadsheet id (A4, 4.5). The owner opens the sheet as usual and goes to the cell with the name box. If the workbook is ever restricted (7.8) the id is no longer sensitive; setting `sheetLinks: true` and the id in `config/site.yaml` then turns each reference into a link.

---

## 3. Sync pipeline

### 3.1 Overview

```
trigger -> fetch xlsx -> read -> parse tabs -> normalise + sanitise -> validate -> identify -> diff
        -> (no change and already deployed: stop)
        -> commit + push data -> build site -> verify -> deploy to Pages
```

Everything runs in one workflow, `.github/workflows/sync.yml`. The same command runs locally for development (`npm run sync -- --dry-run --from <file>`). Language: TypeScript on Node 22 or later.

### 3.2 Fetch

The fetch path is the anonymous export (D24).

- `GET https://docs.google.com/spreadsheets/d/<id>/export?format=xlsx`. Verified to return HTTP 200 after a 307 redirect, with merged ranges, fills, notes, hyperlinks and named ranges.
- It works only while the workbook is readable by anyone with the link. The owner has no plan to change that for now. If the workbook is ever restricted, an authenticated fetcher must be in place first; that optional step is described in 7.8. The fetcher sits behind one interface, `fetchWorkbook(): { bytes, fetchedAt }`, so adding a second one later changes nothing else.

**Failing safely when access is lost** (the file deleted or moved, or sharing restricted without the step of 7.8):

- Any fetch error, any response that is not a valid `.xlsx` (error E04, which includes an HTML sign-in page), and any workbook missing an expected tab (E01) stops the run **before** data is touched. An empty or unreadable answer is never interpreted as "the workbook is now empty". The mass-delete gate (E03) is a second barrier.
- The site and the committed data stay at the last good state.
- The run writes one entry to the data-check report ("The family sheet could not be read since 12 December 2026") and publishes it through the normal path. The entry carries the date of the first failure, not of each attempt, so a persistent failure produces one commit, not one per run.
- The run ends as failed, which makes GitHub send its failure notification to the repository owner.

**Other points.**

- The spreadsheet id is the Actions secret `WORKBOOK_ID`. It never appears in the repository, the site or the logs (4.5).
- **Change detection:** the export bytes are not stable between two downloads, so the run computes `semanticHash`, SHA-256 over the canonical JSON of the parsed raw workbook (cell text, fill, merged spans, notes, links, named ranges of the tabs that have a role). The hash of the last applied state is stored in `data/raw-hash.txt`. Equal hash and a site already deployed for the current commit means the run ends in under a minute.
- **Retries:** three attempts with backoff. A failed fetch fails the run and changes nothing.
- Facts checked in the Drive documentation: `headRevisionId` and the checksums are not available for Sheets files. `modifiedTime` and `version` are.

### 3.3 Read and parse

- **Reader.** A thin reader built on `fflate` (unzip) and `fast-xml-parser`, about 300 lines. Per tab it returns cells (text, cached value, fill), merged ranges, hyperlinks (location, or external target through the relationship file) and notes (from `xl/commentsN.xml`), and for the workbook the defined names. Fills given as theme references are resolved to RGB with the palette in `xl/theme/theme1.xml` (index and tint), because hue classification needs real colours. A Python prototype of this reader was run on the real workbook during planning, so the approach is known to work.
- **Family tab parser.** Implements the rules of 1.10 and returns a raw tree of cells with spans.
- **Note parser.** A small state machine: split into lines, recognise a leading key (`Or`, `B`, `D`, `S`, `S1`, `S2`, `E`, `N`, `R`) followed by a space or a digit, allow `B ... D ...` on the same line, allow repeated spouse lines, append lines without a key to the previous field.
- **Date parser.** Recognises `YYYY`, `YYYY/N` (year and register entry, D10), `D/M/YYYY` (day first, D11), a year followed by `?`, and otherwise stores the raw text with precision `unparsed`.
- **Links tab parser.** Reads the two blocks and joins them on the register number to pair each branch with its Arabic label.
- **Names_AR parser.** See 3.7.

All parsers work on the raw text. The display sanitiser (3.6) runs afterwards on the parsed fields. Parsers do their own tolerant matching (for example any Unicode space counts as a space).

### 3.4 Sex and role from colour (D13)

1. Read the four legend cells of the tab's row 1 and map their colours to male, female, priest, nun by position.
2. A person cell whose colour equals a legend colour gets that meaning with `sexSource: 'legend'`.
3. Any other colour is converted to hue, saturation and lightness and classified by hue:

| Hue range (degrees) | Class |
|---|---|
| 170 to 260 (cyan to blue) | male |
| 280 to 350 (magenta to pink) | female |
| 45 to 70 (yellow) | priest, sex male |
| 20 to 45 (orange) | nun, sex female |
| anything else, or saturation under 8% | unknown |

The result gets `sexSource: 'hue'` and a W01 entry in the data check with tab, cell and colour. With today's data this classifies the three extra male shades and the two extra female shades correctly, classifies the single teal cell as male, and leaves the single pale green cell as unknown (W02). The ranges live in `config/colors.yaml`.

### 3.5 Link resolution

1. Named range: look up the defined name (case-insensitive), take the first cell of its range, require a person there.
2. Pseudo-external (`http://name/`): strip scheme and slashes, then as 1.
3. Direct range: take the first cell. If it is a person, done.
4. Repair of a stale direct range: in the target tab, search the people whose normalised name appears at the start of the source's `S` line, prefer the candidate whose row is closest to the stale row and whose sex differs from the source. A unique candidate is accepted with `linkKind: 'repaired'` and an info entry. Otherwise W04.

### 3.6 Display-text sanitiser (D21)

**Principle.** The raw value from the sheet is stored unchanged in the data (`raw` fields). The sanitiser produces the **display form**, used for rendering. Search keys are computed from the display form by the shared search rules (4.7). Parsing never depends on the sanitiser. The same function, in lint mode, checks the interface dictionaries: there it does not rewrite, it fails the build and names the key, so the source text gets fixed.

**Operations, in order, with behaviour per script.** "Arabic context" means the character sits between two Arabic-script letters, ignoring combining marks.

| # | Operation | Latin text | Arabic and mixed-direction text | Reason |
|---|---|---|---|---|
| 1 | Unicode NFKC normalisation | Folds ligatures (`ﬁ` to `fi`), full-width forms, superscripts, the ellipsis character and the non-breaking space | Converts Arabic presentation forms (blocks FB50 to FDFF and FE70 to FEFF) to the standard letters, so a lam-alef ligature pasted from a PDF becomes the two letters lam and alef. Word ligatures expand to their full words. It does **not** change Arabic-Indic digits, vowel marks, tatweel, or the joining and direction controls. It composes alef plus combining hamza and puts combining marks in canonical order, which does not change how text looks | The W3C Arabic layout requirements call the presentation forms deprecated for interchange. Standard letters are what fonts shape and what search expects. Any text changed by this step is listed under W11 so the owner can see what was pasted |
| 2 | Remove hidden characters | Remove U+200B zero-width space, U+2060 word joiner, U+FEFF byte-order mark, U+00AD soft hyphen, U+180E, and C0 and C1 control characters except line feed | Same list. The joiners and direction marks are **not** in this list, see rows 3 and 4 | These never carry meaning in names or notes |
| 3 | Zero-width joiner U+200D and non-joiner U+200C | Removed | **Kept in Arabic context**, where they control letter joining and can be part of the correct spelling. Removed at the start or end of a string, next to a space, or between non-Arabic characters | They are meaningful in Arabic-script text and meaningless noise elsewhere |
| 4 | Direction controls | U+200E and U+200F marks and U+061C removed when the string has only one direction | In a string that mixes right-to-left and left-to-right letters, marks **inside** the string are kept, because they can be what makes a number, a slash or a bracket sit on the correct side. Marks at the very start or end are removed, since every sheet text is rendered inside an isolating element (`<bdi>` or `dir="auto"`). Embedding and override controls U+202A to U+202E are always removed. Isolate controls U+2066 to U+2069 are kept only when balanced | Overrides can be used to disguise text. Isolation in markup makes edge marks redundant. Interior marks are the author's intent |
| 5 | Non-breaking spaces to regular spaces | U+00A0, U+202F and U+2007 become a space | Same | Uniform wrapping and matching. The loss of a no-break hint is acceptable |
| 6 | Dashes to hyphen | U+2010 to U+2015 and U+2212 become `-` (NFKC alone does not do this) | Same. **Tatweel U+0640 is not a dash and is left alone** in the display form | D21 |
| 7 | Curly quotes to straight quotes | U+2018, U+2019, U+201A, U+201B become `'`. U+201C to U+201F become `"` | Same. Guillemets and Arabic punctuation (Arabic comma, semicolon, question mark) are untouched. The transliteration letters U+02BF and U+02BE (ayn and hamza marks) are letters, not quotes, and are untouched | D21 |
| 8 | Ellipsis to three dots | Already done by step 1. Kept as an explicit step so it works if step 1 is ever disabled | Same | D21 |
| 9 | Remove asterisks | `*` removed | Same. The Arabic five-pointed star U+066D is also removed | D21. Zero occurrences today |
| 10 | Strip markdown heading markers | At the start of a line, one to six `#` followed by a space are removed. `#12` without a space is kept | Same | D21. Zero occurrences today |
| 11 | Remove trailing whitespace | At the end of each line and of the string. Leading whitespace of the string is also removed. Line breaks inside notes are kept | Same | 1,730 texts today |
| 12 | Digits to Western | Not needed | Arabic-Indic digits U+0660 to U+0669 and extended U+06F0 to U+06F9 become `0` to `9` | D18. NFKC does not do this |
| 13 | Lookalike letters, **off by default** | When switched on, a Cyrillic or Greek letter is replaced by its Latin lookalike only inside a token whose other letters are all Latin | Never applied to Arabic-script text. A token that is entirely Cyrillic or Greek is never touched | Off because it can damage genuine foreign words. Mixed-script tokens are reported under W11 whether the option is on or off |

Notes on design:

- Steps 3 and 4 are the reason the sanitiser is script-aware. A blanket "remove zero-width characters" would break correct Arabic text and mixed-direction notes.
- Search keys go further than the display form (they drop tatweel, vowel marks, joiners and direction marks, among other things). They are defined in plan 01 section 6.15 (4.7) and are never shown.
- The sanitiser is a pure function with no configuration other than the lookalike switch. It is applied to names, alternates, spouse names, labels, and to the note texts (`E`, `N`, death text). For note texts D6 says "exactly as in the notes": the display form changes invisible characters, quote and dash shapes and edge whitespace only, never words. If the owner wants byte-exact notes, a switch renders `raw` there instead. This is listed in 9.3.

**Tests for the sanitiser** (unit, table-driven, part of phase 4):

- One case per operation and script, with the expected output, including: a Latin name with a zero-width space inside; an Arabic word with a zero-width non-joiner between two letters (kept); the same character between two Latin letters (removed); a mixed note with a right-to-left mark before a slash (kept) and one at the end (removed); a lam-alef presentation form (two standard letters out); Arabic-Indic year (Western digits out); tatweel (kept in display, removed in search); en dash, em dash and minus (hyphen); curly apostrophe in a Latin name (straight); the ayn transliteration letter (unchanged); `# Title` and `#12`; trailing spaces before a line break.
- Idempotence: applying the sanitiser twice equals applying it once, as a property test over generated strings in both scripts.
- Raw preservation: the stored `raw` equals the input byte for byte.
- No-op on today's data: on the real workbook, the only difference between raw and display is whitespace trimming (matches the census in 1.9).
- Lint mode: a dictionary value with an em dash fails with the key name.

### 3.7 The `Names_AR` tab (D17)

**One contract for both projects.** The exact specification of the tab is section 6.13 of `plans/01-sheets-visualiser-plan.md`, which is written as the shared contract for the visualiser and the website. This plan adopts it without change. The summary below is for the reader's convenience. If the two texts ever differ, section 6.13 of plan 01 is authoritative and this section must be corrected.

**Location and layout.** A tab titled exactly `Names_AR` in the same workbook. Row 1 is the header. Consumers find columns by header text (trimmed, case ignored), not by position, ignore unknown columns and skip empty rows.

| Header | Written by | Content |
|---|---|---|
| `latin` | script, or a person adding a row | One spelling as it appears in the workbook after the display-text sanitiser, trimmed. Normally one word. A person may add a phrase of several words. Required |
| `arabic` | script draft, then people | The Arabic spelling. May be empty |
| `status` | script, then people | `draft` (proposed by the script, unchecked), `ok` (checked by a person), `skip` (not a name, or keep it in Latin) |
| `kind` | script | `given`, `family` or `mixed`. Information for reviewers. Ignored by the sync |
| `count` | script | Occurrences at the last update. Ignored by the sync |
| `source` | script | `links`, `seed`, `rule` or `manual`. Ignored by the sync |
| `same_as` | people | Optional. Another `latin` spelling that is the same name. Used for search only |
| `comment` | people | Free text. Ignored by the sync |

**Key.** The `latin` value after the display-text sanitiser, NFKC, lower case and collapse of inner spaces. Hyphens, apostrophes and doubled letters are kept, so each distinct spelling has its own row. With two rows of the same key the first wins and the data check reports the second.

**Rows are per word.** Name parts from person cells (split on `/` and line breaks), `Or` lines, the name part of `S` lines and the family tab titles are split on spaces. Words with at least one Latin letter get a row.

**Status rules the sync applies.**

| `arabic` | `status` | Sync behaviour |
|---|---|---|
| filled | `ok` | Use it |
| filled | empty | Use it and treat it as `ok` |
| filled | `draft` | Use it and mark the resulting name as draft |
| any | `skip` | Do not translate. A name containing this word stays in Latin |
| empty | any other | Missing. A name containing this word stays in Latin |
| filled | any other text | Treat as `draft` and report it in the data check |

**Building a person's Arabic name.** Split the primary name part into words. Match the longest phrase first, otherwise each word. If every word has a usable Arabic spelling, the Arabic name is those spellings joined by single spaces in the same order, with status `ok` if every row used was `ok`, else `draft`. If any word is missing or `skip`, the person has no Arabic name and the Latin name is shown inside the Arabic page, isolated with `<bdi lang="en">`. The same steps apply to alternative names, spouse names and family titles. Lineage names join the Arabic names of the person, the father and the grandfather.

**Draft generation and review flags.** Owned by the bound script of plan 01 (menu "Family tree", item "Update the Arabic names tab"). In short: it creates the tab if missing, appends a row with status `draft` for each new spelling with a proposal from the Links tab (`links`), from a shipped list of common names (`seed`) or from a letter table (`rule`), never changes a row whose `arabic` is filled, never deletes or reorders rows, and tints `draft` rows through a conditional format on that tab only. No translation service is called. This plan does not build a second generator.

**How the sync consumes it.**

- The tab has role `lexicon` in `config/workbook.yaml` and is found by title. It is read from the same `.xlsx` export as plain cell values. If it is absent, there are no Arabic names and everything else works.
- Parsed rows are committed as `data/canonical/names-ar.json` (key, arabic, status, same_as), so a change in the tab is a normal data change: new semantic hash, a diff of the form `name.ar changed`, a deploy.
- Arabic values go through the sanitiser of 3.6.
- **Draft display.** By the owner's decision draft spellings are displayed from the start. The mark is the one the contract defines for every consumer: the name is drawn like any other on the tree, and the person's panel and page carry the line "Arabic spelling not reviewed". A switch `showDraftArabic` in `config/site.yaml` (default `true`) can limit display to reviewed spellings. Draft spellings are searchable (4.7).
- The data check has a section "Arabic names": rows by status, missing spellings ordered by number of people, duplicate keys, unknown status texts (I04).
- `same_as` groups feed the equivalent-name groups of the shared search rules (4.7).

### 3.8 Normalise

Builds the entities of section 2 from the raw trees, applies `Names_AR`, runs the sanitiser, computes `displayOrder` (D16), attributes children to unions (D14), applies the identifier pins in `data/overrides/id-pins.yaml`, and sorts everything deterministically.

### 3.9 Diff

**Unit of diff:** the field of an entity, keyed by stable identifier, between the canonical data at the head of the default branch and the newly computed data.

| Change class | Detected how |
|---|---|
| `person.added`, `person.removed` | Identifier only on one side (after the identity matching of 2.3) |
| `person.renamed` | Same identifier, different name |
| `person.moved` | Same identifier, different `parentId` or `familyId` |
| `person.changed` | Any other field: sex, role, birth, death, emigration, notes, Arabic name |
| `union.added/removed/changed`, `branch.*`, `family.*` | Same principle |
| `layout.only` | Only `source.cell` or `source.span` changed. Counted, not listed |

Because identifiers are resolved before the diff, inserting a row above a person, correcting a spelling or moving a branch does not appear as "delete plus add".

**Human-readable report:** a summary line (`+3 people, 2 renamed, 1 moved, 5 field changes, 412 layout-only`), then one line per change with the person's lineage name, the old and new values, and the tab and cell as text. It becomes the commit message body, the workflow run summary, the "last change" block of the data-check page, and `data/check/changes/<runId>.json`. It contains no link to the sheet (4.5).

---

## 4. Apply and deploy on GitHub

### 4.1 One public repository

Code, data and the Pages deployment share one public repository (D1).

- **What that gives:** one checkout, one commit that the workflow's own token can push, code version and data version tied together so that a rollback is one revert, no second credential, free Pages and unmetered Actions on GitHub Free.
- **What it means:** every committed file, every past version of it, every commit message, every workflow log, run summary and artifact is readable by anyone, and can be forked or copied. Owner decision D5 accepts this for the family data. Section 4.5 lists the few values that are kept out anyway.

Layout of the data:

```
data/
  canonical/families/<slug>.json     people of one family, keyed by id
  canonical/unions.json  branches.json  families.json  names-ar.json
  id-map.json  id-decisions.json
  check/latest.json  check/changes/<runId>.json
  raw-hash.txt                       semantic hash of the last applied workbook
  overrides/id-pins.yaml
  HOLD                               present only while a rollback hold is active
```

### 4.2 Triggers and freshness

| Trigger | Mechanism | Role |
|---|---|---|
| **Workbook watcher (primary)** | In the shared bound script. The project's change and edit triggers mark the workbook as "dirty". A time-driven trigger every 10 minutes, running as the owner, also compares the workbook's last-modified time with the last ping, which catches any edit the other triggers miss. When the workbook is dirty and has been quiet for 2 minutes, the script starts the workflow | Site updated about 5 to 15 minutes after the owner stops editing |
| **Menu item** | "Family tree > Update the website now" calls the same function immediately | For the owner |
| **Hourly schedule** | `schedule` in the workflow, once an hour at an off-peak minute | Safety net if the script or its token fails. A run that finds nothing new ends in under a minute |
| **Manual** | `workflow_dispatch` from the Actions tab, with inputs `dry_run`, `force_rebuild`, `allow_mass_delete` | For the engineer |
| **Push to the default branch** | Normal `push` trigger | A code change rebuilds and redeploys from the current data |

**Actions cost.** Standard GitHub-hosted runners are free for public repositories and do not count against the account's included usage (verified on GitHub's billing page). Cost therefore does not limit the schedule, and the safety-net run is hourly. Hourly is a courtesy limit, not a billing one: a tighter schedule would add nothing, because the watcher is the fast path.

Why the last-modified check is needed: the documentation says the edit trigger fires when a user modifies a value, and it was not verified that editing a **note** or changing a **fill colour** fires either trigger. Notes and colours carry dates and sex. The last-modified time of the file is expected to cover every kind of edit, which is checked once in phase 11.

**The ping.** The script calls `POST /repos/<owner>/<repo>/actions/workflows/sync.yml/dispatches` with `{"ref":"main"}`.

- `workflow_dispatch` is chosen over `repository_dispatch` because of token scope. The repository dispatch endpoint requires the fine-grained permission "Contents: write", which would let a leaked token push code and data. The workflow dispatch endpoint requires "Actions: write", which can start and cancel workflows but cannot change repository content.
- **Token:** a fine-grained personal access token of the repository owner, limited to this one repository, with permissions "Actions: read and write" and the mandatory "Metadata: read". Nothing else.
- **Where it is stored:** in the **user properties** of the owner's account in the bound script (key `SITE_GH_TOKEN`), entered once through the menu item "Family tree > Set the website token". User properties are private to the account that set them, so other editors of the workbook cannot read the token, unlike script properties or a cell. Triggers installed by the owner run as the owner and can read it. Plan 01 section 6.14 currently says the ping's secret sits in script properties under the `SITE_` prefix and that the ping has no trigger of its own. That section needs two small updates: the token is in user properties, and the project has one additional time-driven trigger.
- **Safe if called from the visualiser's page.** In plan 01 every top-level function of the project can be called from the web app page and runs as the owner. The ping function takes no arguments, does nothing but start the workflow, and refuses to run more often than once every 2 minutes. The workflow's concurrency group absorbs anything beyond that.
- **Expiry:** fine-grained tokens are created with an expiry date. The script emails the owner when a ping is rejected. Until the token is renewed, the hourly schedule keeps the site current within about an hour.

Facts about GitHub schedules that shaped this: the shortest interval is 5 minutes, scheduled runs can be delayed or dropped at busy times, they run only from the default branch, and **in public repositories scheduled workflows are disabled automatically after 60 days without repository activity**. A quiet workbook produces no commits, so this can happen here. Mitigation: once a calendar month the workflow commits a one-line `data/heartbeat.txt` holding the month. Whether a commit made by the workflow's own token counts as activity for this rule was not verified; if it does not, GitHub emails the owner before disabling and one click re-enables the schedule, and the watcher keeps working meanwhile.

### 4.3 Workflow steps and atomicity

```yaml
# outline only
on: { workflow_dispatch: {inputs...}, schedule: [{cron: "23 * * * *"}], push: {branches: [main]} }
concurrency: { group: sync-and-deploy, cancel-in-progress: false }
permissions: { contents: read }          # raised per job: contents: write, pages: write, id-token: write
```

One job runs the following steps in order.

1. **Checkout** the default branch at its head.
2. **Fetch and compute** (3.2 to 3.9), all in the runner's memory and working tree. Nothing outside the runner has changed.
3. **Dry run exit.** If `dry_run` is set: write the report to the run summary and stop. No artifact is uploaded.
4. **Hold check.** If `data/HOLD` exists, behave like a dry run, and continue at step 7 with the existing data so that code changes still deploy.
5. **Gate.** If validation found an `error`: do not touch `data/canonical`, `data/raw-hash.txt` or `data/id-map.json`. Write only `data/check/latest.json`. Continue at step 6 so the owner can read the reason on the data-check page. The run is marked failed at the end.
6. **Commit and push.** If the working tree differs from the head: one commit `data: sync <runId> (+3 -0 ~8)` containing canonical data, id-map, hash and report together, with the readable change report as the commit body, pushed with the workflow token. **The push is the atomic point.** A git push updates the branch reference in one step: before it, the repository holds the old data and nothing of the new, after it, all of the new. If the push is rejected because someone pushed code meanwhile, the step rebases once and retries. If that fails the run fails with nothing changed, and the next run recomputes the same result.
7. **Decide whether to deploy.** Deploy when the head commit differs from the commit recorded by the last successful deploy (the lightweight tag `deployed`), or when `force_rebuild` is set. Otherwise stop: nothing changed and the site is current.
8. **Build** the site from the checked-out head (section 5). The site address and base path come from the Pages configuration step (5.11).
9. **Verify** the build output: page counts match the data, internal links resolve, and the withheld-values check of 4.5 passes. A failure stops the run before anything is published.
10. **Deploy** with `actions/upload-pages-artifact` and `actions/deploy-pages`, as `danysbees` does. A Pages deployment publishes the uploaded artifact as a whole. If the deployment fails, GitHub keeps serving the previous deployment.
11. **Record.** Move the tag `deployed` to the deployed commit and push the tag. Write the change report to the run summary.

**Convergence instead of two-phase commit.** Data commit and site deploy are two steps, so a run can die between them. Step 7 repairs this: any later run (the hourly one at the latest) sees that the head differs from `deployed` and builds and deploys without any change in the workbook. The live site is always a complete, verified build of some committed state.

**Idempotency.**

- Same workbook content gives the same semantic hash and the same canonical files, so the working tree does not differ from the head and no commit is made.
- Parser, sanitiser and normaliser are pure functions of (workbook, config, overrides, id-map). Serialisation is deterministic and canonical files contain no timestamps.
- Identifier minting is deterministic and persisted.
- Running the workflow twice in a row produces at most one data commit and at most one deploy.
- The build is a pure function of the commit, so rebuilding the same commit gives the same pages.

**Locking.** The `concurrency` group lets one run of this workflow execute at a time. A second run waits. If a third arrives while one is waiting, GitHub cancels the older waiting run and keeps the newest, which is the wanted behaviour (the newest run reads the newest workbook). `cancel-in-progress: false` means a run that is committing or deploying is never interrupted. The push in step 6 is a second, optimistic lock against anything outside the workflow.

**Dry run.** `workflow_dispatch` with `dry_run: true`, or locally `npm run sync -- --dry-run [--from file.xlsx]`. Writes nothing to the repository and deploys nothing.

**Rollback.**

- *Site only, fastest:* re-run the deploy of the last good workflow run from the Actions interface while its Pages artifact still exists. How long Pages artifacts are retained was not verified, so this is a convenience, not the documented procedure.
- *Data, documented procedure:* `git revert <data commit>` (or several), add the file `data/HOLD` in the same commit, push. The push triggers the workflow, which sees the hold, skips applying the workbook, and deploys the reverted data. The data-check page shows "Sync is on hold since 12 December 2026". After the owner has fixed the workbook, delete `data/HOLD` and push, or run the workflow by hand.
- History is never rewritten. A revert is a new commit. A revert corrects the site; it does not remove the reverted content from the public history.

### 4.4 History and snapshots

| What | Where | Why |
|---|---|---|
| Normalised data, identifier map, check reports | Committed on every change | The readable history. Each data commit shows exactly which person and field changed |
| Raw workbook (per-tab text dump or the `.xlsx`) | **Not committed and not uploaded as a workflow artifact** | The raw workbook contains the `Read_ME` acknowledgements, the draft tabs and the Links tab register numbers, none of which the site shows. In a public repository a committed file or an artifact is a publication. Redacting a raw dump would make it no longer raw |
| Google's own version history | In the workbook | The record of the raw source, independent of this project |
| A local copy for the engineer | A git-ignored folder on the engineer's machine | Needed for real-data regression tests (8.3) |

What is lost by not keeping raw snapshots: the ability to re-parse an old workbook state with newer parser code from git alone. The live workbook is re-parsed on every run, and Google's version history can restore any earlier state, so the loss is small. If the repository later becomes private (7.7), committing a raw text snapshot per change becomes reasonable again and takes a few lines.

Repository growth: text only, a few hundred kilobytes of JSON with small deltas. GitHub's recommended repository size limit is 1 GB, which is out of reach.

### 4.5 Safeguards that need no encryption

**Kept out of the repository, the site, the logs and artifacts** (the `withheld` class of 2.1):

| Value | Where it lives | How it is kept out |
|---|---|---|
| Spreadsheet id | Actions **secret** `WORKBOOK_ID` (a secret, not a variable: variables are shown in clear in logs and settings) | Read from the environment by the fetcher only. Never printed, never written to a file |
| Links to sheet cells | Nowhere | The site and the committed reports give a cell as tab name plus A1 address only. A link to a cell would contain the spreadsheet id |
| Links tab register numbers (D19) | Runner memory during a run | Used for the join, then discarded. The schema of `branches.json` has no field for them |
| Content of tabs without a role (`Read_ME`, `AN`, `T`, `Sheet14`) | Runner memory during a run | Read by the xlsx reader as part of the file, never parsed into data, never written |
| Service account key (only if the later step of 7.8 is done) | Actions secret `GOOGLE_SA_KEY` | Used by the fetcher only |
| Script token | User properties of the owner in the bound script (4.2) | Never in a cell, a script property or the repository |

**Why the spreadsheet id matters.** While the workbook is readable by anyone with the link, which is the case for the foreseeable future (D24), the id is the key to the whole workbook, and the workbook holds more than the site shows: the `Read_ME` acknowledgements, the draft tabs and the register numbers. The visualiser of plan 01 follows the same rule: no workbook id and no links to cells on anything public. If the workbook is ever restricted (7.8), the id opens nothing for strangers and cell links can be added to the data-check page with one configuration line.

**What a public repository's logs can still reveal.** Workflow logs and run summaries are readable by anyone.

- GitHub masks the exact value of a secret when it appears in a log. Masking is best effort: GitHub's own guidance says automatic redaction is not guaranteed, and a value that appears transformed (inside an encoded redirect address, split across lines, or partly quoted in a library's error message) is not masked.
- The fetcher therefore never lets a raw error through. It catches every failure and prints one of a fixed set of messages ("fetch failed: HTTP 403", "fetch failed: not an xlsx"), without the address, the redirect target or response headers. HTTP debug logging is never enabled, and the workflow must not be re-run with "debug logging" switched on; the operations page says so.
- The logs do show, to anyone: when the workbook changed, how often, how many people were added or changed, and the change report itself. The change report is public data anyway (it describes what was just committed).
- No workflow artifact is uploaded except the Pages artifact, which is the site itself. In particular the `.xlsx` is never uploaded.

**Withheld-values check.** A small test in step 9 searches the working tree and the built site for the spreadsheet id and for the pattern of a Google Sheets address, and fails the run on a hit, reporting the file and line number only. It cannot scan the log of its own run, so the logging rule above is enforced by a unit test on the fetcher's error handling and by review.

**Secrets and pull requests from forks.** Anyone can fork a public repository and open a pull request.

- GitHub does not pass repository secrets to workflows triggered from a fork, with the exception of the read-only workflow token (verified in GitHub's documentation on secrets).
- `ci.yml` runs on `pull_request`, uses synthetic fixtures only, needs no secret and has `permissions: contents: read`.
- No workflow uses `pull_request_target`, which GitHub documents as privileged, with access to secrets, and none runs untrusted code after a `workflow_run` trigger.
- `sync.yml` runs only on `schedule`, `workflow_dispatch` and `push` to `main`. Only people with write access can start a dispatch or push, and the owner is the only one.
- Repository settings: "Require approval for all outside collaborators" before workflows run on fork pull requests; default workflow token permissions set to read-only, raised per job; "Allow GitHub Actions to create and approve pull requests" off; third-party actions pinned to a full commit hash.
- The `github-pages` environment is restricted to the `main` branch.

**Protection of the default branch.** A ruleset on `main` that blocks force pushes and branch deletion, so history cannot be rewritten by accident and a compromised token cannot erase it. Pull requests are not made mandatory, because the workflow must push data commits directly and the owner is the only person with write access. Whether a ruleset on a personal repository can require pull requests for people while letting the workflow token through was not verified; if it can, add it. Two-factor authentication on the owner's GitHub account is assumed.

**Removing a person in version 1** means editing the sheet. The next run removes the person from the site and from the current data. Earlier commits keep them (D5). Take-down handling beyond that is out of scope by owner decision; a hide list is sketched in 7.7.

### 4.6 Search and browsing: a first-class requirement

Owner requirement: everything must be easily searchable by everyone. That means older relatives, members of the diaspora who do not read Arabic, people who read only Arabic, and people on phones. There is no syntax to learn. A person types what they know, in any order, in either script.

The matching rules (folding, variants, fields, weights, tiers, ranking, test cases) are **not defined here**. They are the shared rules of plan 01 section 6.15, adopted unchanged (4.7). This subsection covers what is specific to the website: where the search is, the results, the browse pages, and how the rules run in a static site.

**Where the search is.**

- A search field in the header of every page, and a large one as the first element of the home page.
- On phones the field is a full-width row at the top of every page, always visible, not an icon that has to be opened first (6.17).
- On desktop, pressing `/` (when no field has focus) or Ctrl+K / Cmd+K moves focus to it. The shortcut is shown as a hint inside the field.
- One field accepts Latin and Arabic script, on either language version of the site. The field's direction follows the first strong character typed (`dir="auto"`).

**What is searchable.** The field list and weights of 6.15: given name, alternate spellings, Arabic names from `Names_AR` (reviewed and draft), father's and grandfather's given names, family and branch in both languages, named-range names, spouse names from notes, birth year, death year, register entry number, emigration country and text, note lines. A query that combines them, such as a name with a father's name or a name with a year, ranks the right person first through the lineage-order bonus and the year weights of 6.15.

**Results.**

- Each result is one entry: the sex symbol of 6.7; the lineage name in the script of the page ("Given, son of Father, son of Grandfather, Family", with "daughter of" for a woman, and the other script's form under it when it exists); the years; and a position hint, "Generation 5, branch of <branch head>".
- When the match is not in the name, the reason is shown in muted text: "Spouse: ...", "Emigrated: ...", or a note snippet with the matched words marked.
- Close matches (6.15, ranking rule 1) are shown under the sentence "No one matches every word. Closest results:".
- Two actions per result: the row opens the person page; a second control, "Show in the tree", opens the family tree centred and focused on the person (`/families/<slug>/tree/#p_<id>`).
- Filters, each a plain control with counts: family, generation, sex, "marked deceased" or "not marked deceased" (the sheet records only who has a `D` entry, so the site does not claim to know who is living), emigration country. On phones the filters open in a bottom sheet (6.17).
- Results are grouped by family when more than one family matches, with the count per family.
- While typing on desktop, a dropdown shows the first 8 results and a last row "See all 43 results", which opens the results page. On phones the results replace the page content below the field.
- The results page is deep-linkable: `/<lang>/search/?q=...&family=...&gen=...&sex=...&deceased=...&country=...`. The address updates as the query changes (history replace), and loading such an address runs the search.
- Wording (6.12): before typing, "Search a name, a year or a place". No result: "No one found for <query>. Try another spelling, or fewer words." followed by links to the browse pages below.

**Browsing, for people who do not know what to type.** Static pages, no JavaScript needed, linked from the home page and from the empty and no-result states:

| Page | Content |
|---|---|
| `/<lang>/names/` and `/<lang>/families/<slug>/names/` | Alphabetical index of given names, overall and per family, each name with its count and the list of people carrying it shown with lineage and years. Latin alphabet on the English page, Arabic alphabet on the Arabic page. Spellings that share the sound key of 6.15 or an equivalence group are listed together |
| `/<lang>/families/<slug>/generations/` | People of the family by generation |
| `/<lang>/emigration/` | People by emigration country, then by family, using the shared `countries.json` |
| `/<lang>/years/` | People by decade of birth, with a last group "No birth year recorded" |

Emigration text that the country table does not cover is listed under "Other, as written" and appears in the data check so the table can grow.

**Mechanics in a static site.**

| Topic | Decision |
|---|---|
| No server | The search data is a static file built with the site |
| Engine | The shared matcher and scorer of 6.15, run in the browser over an index built at build time. No search library is used (4.7) |
| What the build writes | Compact person records with their keys already computed (the three Latin keys, the Arabic key, joined-phrase keys, years, register entry, country codes), so the phone does no folding except for the query |
| One index for both languages | Latin and Arabic keys are in the same records, so either script works on either language version |
| Where it runs | In a web worker, so typing never stutters. The worker builds the key-to-people maps from the records on load |
| Size and loading | Core records (everything except note lines): 220 KB gzip or less for 3,000 people. Notes records: 150 KB gzip or less, loaded after the core, never blocking it; when they arrive, the current query is run again so note matches and the "every word must match" rule take them into account. Both files have hashed names. The core is fetched when the field first gets focus; on the home page and the search page it is fetched when the browser is idle |
| Speed | Maps ready within 300 ms of the file arriving on a desktop and 600 ms on a mid-range phone. A query answered within 50 ms at 3,000 people. Results update on every keystroke |
| Offline | After the first load the hashed files come from the browser cache, so repeated searches need no network. The site as a whole does not work offline (5.12) |
| Screen readers and keyboard | The field follows the combobox pattern: `role="combobox"`, a `listbox` of results, arrow keys move through results, Enter opens, Escape closes. A polite live region announces "43 people found" or the no-result sentence. Every result is a real link. The results page works with the keyboard alone and its filters are native controls |
| Without JavaScript | The search page says that search needs JavaScript and lists the browse pages, which do not |

**Findable from a web search.** Indexing is allowed (D7), so a person page should be found by name plus family in a search engine:

- The page title and the main heading are the lineage name and the family, in the page's language; the other script's form and all alternate spellings appear in the visible text of the page.
- A small `Person` structured-data block (JSON-LD) carries `name`, `alternateName` (alternate spellings and the other script), `familyName` and `url`. What else it carries follows `metaDetail` (5.8).
- The sitemap lists every person, family, browse and branch page in both languages, with `hreflang` alternates.
- Browse pages link to every person, so crawlers reach all pages through plain links.

**Tests.** The shared test-case file and pass marks of 6.15, run by the website against its own index: the pseudonymised cases are committed and run in CI; the cases built from the real workbook stay in a git-ignored local folder and are never committed, uploaded or pasted into an outside tool. Cases are keyed by path key, which the website derives as described in 4.7. On top of the shared cases the website adds its own: size and timing budgets on a 3,000-person synthetic set, the combobox behaviour, deep-link reload, filters, and "Show in the tree".

### 4.7 The shared search rules of plan 01 section 6.15, and how the website implements them

**Adopted by reference.** Plan 01 section 6.15, "Shared search rules: folding, variants, fields and ranking", is the single description, in the same way as section 6.13 is for `Names_AR`. The website adopts it as written: the Latin keys (plain K1, sound K2, consonant skeleton K3), the Arabic key KA, joined phrases, optional particles and dropped joining words, cross-script matching through `Names_AR` with the Arabic-to-skeleton fallback, the shipped `equivalents.json` and `countries.json`, the reading of years, decades and register numbers in a query, the field weight table, the match tiers and their factors, the draft factor, the lineage-order bonus, the tie order, and the shared test-case format with its pass marks. Nothing in this plan redefines any of it. If the two plans ever differ, 6.15 wins and this plan is corrected.

**Code.** Plan 01 puts the rules in pure TypeScript under `src/shared/search/`, to be imported or copied unchanged. In the website repository that directory is `shared/search/`, with the same files and tests. Whichever tool is built first creates it; the other takes it as it is. A test in each repository pins a hash of the directory so that a local edit is noticed.

**Can a static index implement the tiers and weights? Yes, with one change of tool.** The check asked for:

| Rule of 6.15 | In a static site |
|---|---|
| Exact, prefix, equivalent, sound and skeleton tiers | Lookups in maps built from the precomputed keys: K1 and KA maps for exact, a sorted K1 and KA word list for prefix, group ids for equivalents, K2 and K3 maps for sound and skeleton |
| Typing-mistake tier | Edit distance of the query word against the distinct K1 words (plan 01 estimates 8,000 to 12,000 with note text; names alone are far fewer), bucketed by length. A few milliseconds in a worker |
| Field weights times tier factors, summed per query word, best field per word, one field not serving two words | Plain arithmetic over the matched fields of each candidate |
| Lineage-order bonus, optional particles, tie order | The shared scorer, unchanged |
| Query reading | The shared parser, unchanged |

A general client-side search library such as MiniSearch cannot produce these scores: its ranking is a text-relevance formula with field boosts, not "weight times tier factor", and it has no notion of sound and skeleton tiers or of the lineage-order bonus. Using it for retrieval and then re-scoring would work but adds a dependency that does nothing the maps above do not. **Decision: no search library.** The website ships the shared module plus about 200 lines that build the maps and collect candidates. Nothing in 6.15 is infeasible in a static site.

**Three points where the website must take care, none of them a divergence:**

1. **Notes load later.** Note lines have weight 1 and are in a second file. Until it arrives, a word that matches only in a note has no match yet. The query is run again when the file arrives, which normally happens within a second or two of the first.
2. **Path key.** Test cases identify people by the path key of plan 01 section 2.8, because the two tools mint ids separately. The website does not build that string with code of its own: it calls the shared `pathKey()` of `shared/search/personKey.ts` on the parsed tree, in the same run that builds the identifier map, and stores the result in each identifier-map entry as `pathKey`. The separate `fingerprint.path` and `fingerprint.dup` of 2.3 remain what the website's own matching uses. That matching does not need an ordinal on every segment, because it runs top-down: a child is compared only among the children of a parent whose identifier is already resolved, so two same-name siblings who each have a child of the same name are told apart by their parents' identifiers. Phase 5 checks that `pathKey` is unique across each tab of the pseudonymised fixture and of the real workbook.
3. **Sanitiser.** 6.15 folds the sanitised display strings. The website's sanitiser (3.6) and plan 01's (its section 7.7) must give the same display strings for the same cell. They follow the same list of operations; the shared test cases would expose a difference.

**A shared person address, built on the path key.** The two tools mint person ids separately, so an id of one means nothing to the other. The path key can serve as the common address cheaply, and this plan specifies it as follows; plan 01 can adopt it by reference.

- **Path key string.** Defined byte for byte in plan 01 section 2.8 and not redefined here. In short: the gid in decimal; then one segment per generation from the root down to the person; each segment is K1 of the sanitised primary given name, its words joined by one space, or `_` for an unnamed cell; **each segment ends in `~` and a zero-based ordinal among same-name siblings in sheet order**; segments are joined with `/`. Example: `528946468/yaakoub~0/dib~0/yaakoub~0`. The ordinal is on every segment, not only the last, because two same-name siblings who each have a child of the same name would otherwise give those children the same string.
- **Person key.** SHA-256 over the UTF-8 bytes of the path key string, encoded in base32 with the RFC 4648 alphabet, lower case, no padding, first 12 characters. Both values come from the shared functions `pathKey()` and `personKey()` in `shared/search/personKey.ts`, which use a plain TypeScript SHA-256 so that the same code runs in Apps Script, in a browser and in Node. Neither tool computes them any other way.
- **Test values.** Plan 01 section 2.8 gives two: `123/adam~0/nouh~1` gives `w7abrdcwlaj3`, and `123/adam~0/_~0` gives `tk7kxine4jpf`. They are a unit test in this repository too. They were computed by hand in the other plan and are **to be confirmed by running the shared function**; if the function disagrees, the function is checked against a standard SHA-256 first, and then the two values are corrected in both plans.
- **On the website.** The build writes `data/person-keys.json`, a map from person key to person id, at a fixed address without a content hash. The page `/go/` reads the key from the fragment (`/go/#k=<person key>`, with the optional parameters `&lang=ar`, `&view=tree` and `&suggest=1`), looks it up and replaces itself with the person page or the tree focused on the person. An unknown key shows "This person was not found. They may have been renamed or moved." with the search field. The map also contains the keys of earlier paths recorded in the identifier map's history, so a link made before a rename still resolves.
- **From the visualiser.** A link to the site is `https://<site>/go/#k=<person key>`. The site's address is one setting in the visualiser.
- **Opening the suggestion form from the visualiser.** `https://<site>/go/#k=<person key>&suggest=1` resolves the person and then opens the prefilled suggestion form for that person, exactly as the website's own "Suggest an addition or correction" control does (7.6). A further optional `&kind=person|link|correction|arabic` preselects the kind of suggestion. The form address and its field identifiers therefore stay only in the website's `config/site.yaml`; the visualiser knows nothing about the form. Before phase 13 is live, `suggest=1` is ignored and the person page opens.
- **In the suggestion form.** The prefilled locator carries the person key next to the lineage path, so a form opened from the visualiser and one opened from the website identify the person the same way, and the review sidebar resolves either.
- **Limits.** A path key changes when a person or an ancestor is renamed or moved, so the person key is an address for links generated now, not a permanent one. The website's own person addresses, built on its stable ids, remain the permanent ones. Same-name siblings can swap keys if reordered (plan 01 accepts the same for its ids). It rests on the two tools computing identical path keys, which is tested on the pseudonymised fixture in phase 5 and has not been run yet.
- **Cost.** One shared function, one small JSON file (about 2,000 short entries), one static page. Under an hour of extra work in phase 8.

---

## 5. Site architecture and hosting

### 5.1 GitHub Pages: what was verified

| Fact | Source statement |
|---|---|
| Pages on GitHub Free | Available for public repositories. This plan uses one (D1) |
| A Pages site is public | "GitHub Pages sites are publicly available on the internet" |
| Published site size | At most 1 GB. This site is expected under 60 MB |
| Bandwidth | Soft limit of 100 GB a month |
| Builds | Soft limit of 10 builds an hour, which does not apply when the site is built and published by a custom Actions workflow, as here |
| Deployment time | A deployment times out after 10 minutes |
| Rate limiting | May apply, with HTTP 429 responses |
| Not for | Running an online business, or sensitive transactions such as sending passwords or card numbers |
| Logging | GitHub logs visitor IP addresses for security purposes |
| Actions | Standard runners are free for public repositories |
| Custom domain with an Actions-published site | Set in the repository's Pages settings. No `CNAME` file is created, and an existing one is ignored |

The Pages source is set to "GitHub Actions", exactly as in `danysbees`. The address now is the project address `https://<account>.github.io/<repository>/`; the move to a custom domain is in 5.11.

**Later option, not planned:** if per-person accounts, revocation or server-side access checks are ever needed, the same static build can be served from a small server or a host with access control in front. Nothing in the data or build design would change.

### 5.2 What is reused from `danysbees`

`/Users/anthonyt/Git/perso/danysbees` is the only Astro project found. It declares `astro ^5.7.10`, `@astrojs/sitemap`, Tailwind 4 through `@tailwindcss/vite`, TypeScript strict, static output, and deploys to GitHub Pages with a custom domain. Its dependencies are not installed locally, so the exact resolved Astro version was not verified. The other sibling directories contain nothing reusable for this project (empty directories, command-line tools, documents).

Reused as conventions and as copied starting files:

- **Deploy workflow:** `.github/workflows/deploy.yml` (checkout, Node setup with npm cache, `npm ci`, build, `upload-pages-artifact`, `deploy-pages`, Pages permissions, a concurrency group). The build and deploy steps of 4.3 are this file with the sync steps in front.
- **Routing by language parameter:** `src/pages/[lang]/...` with `getStaticPaths()`.
- **i18n helpers:** `src/i18n/languages.ts` (language table with direction) and `src/i18n/utils.ts` (`useTranslation`, `getLocalizedPath`, `getDirection`), reduced to `en` and `ar`.
- **Base layout:** `<html lang dir>`, Arabic fonts preloaded only on Arabic pages, skip link.
- **Self-hosted fonts** in `public/fonts`, no third-party font requests.
- **Tailwind 4 tokens** under `@theme` in `src/styles/global.css`, logical properties (`ms-*`, `start-*`, `padding-inline-start`).
- **Content collections** in `src/content.config.ts` with loaders and Zod schemas.
- **Components to adapt:** `LanguageSwitcher.astro`, `SEO.astro`.
- **Project settings:** strict TypeScript with the `@/*` alias, npm, `robots.txt`, `CNAME` convention.

Not reused: the service worker (5.12), all shop and booking components, the French locale (D18), and the visual identity except what section 6.3 keeps. The web manifest convention is reused.

### 5.3 Astro version and rendering mode

- **Astro 7** (7.5.1 at the time of writing, Node 22 or later). Points to respect from the upgrade guides: collections are defined in `src/content.config.ts` with loaders, Zod 4 is imported from `astro/zod`, Vite 8 is used, and the new compiler rejects unclosed tags and invalid nesting. The compatibility of `@tailwindcss/vite` with Vite 8 was not verified. Phase 8 starts with a minimal build to confirm it and falls back to Astro 6 if needed.
- **Static output**, no adapter. GitHub Pages serves files only, which is also what makes the deployment a single replaceable unit. Astro's built-in i18n routing is not enabled: the manual `[lang]` parameter approach is already proven in `danysbees`, and how the built-in routing interacts with a dynamic language folder was not verified.

### 5.4 Routes

`<lang>` is `en` or `ar`. English is the default (D18): the root address redirects to `/en/` with a static redirect page, and the Arabic version is always one click away. No automatic language detection. Every path below is relative to the base path (5.11).

| Route | Content |
|---|---|
| `/<lang>/` | A large search field, families with counts of names, links to the browse pages |
| `/<lang>/families/<slug>/` | Outline tree with names and years, link to the interactive tree |
| `/<lang>/families/<slug>/tree/` | Interactive tree, deep-linkable with `#p_...`, details panel with everything from the note |
| `/<lang>/people/<id>-<slug>/` | Lineage name, parents, spouses, children, siblings, birth, death as written, emigration, notes, register entry, "mother assumed" marks, source tab and cell |
| `/<lang>/branches/` | Branch heads by name, linked to their pages |
| `/<lang>/search/?q=...` | Search results with filters, deep-linkable (4.6) |
| `/<lang>/names/`, `/<lang>/families/<slug>/names/`, `/<lang>/families/<slug>/generations/`, `/<lang>/emigration/`, `/<lang>/years/` | Browse pages (4.6) |
| `/<lang>/check/` | The data-check report (D8) and last changes, `noindex` |
| `/data/tree/<slug>.<hash>.json`, `/data/search-core.<hash>.json`, `/data/search-notes.<hash>.json` | Data for the tree island and the search |
| `/go/#k=<person key>` | Shared person address: a small page that turns a person key into the person's page, the tree, or the prefilled suggestion form (4.7) |
| `/404.html` | Bilingual not-found page |

There is no About page (D19). Page count: about 2 x (2,016 people + 10 families x 2 + 4), roughly 4,100 pages, plus about 60 browse pages.

### 5.5 Content collections

`src/content.config.ts` defines `families`, `people`, `unions` and `branches`. Their loaders read the canonical JSON and validate it with the schemas of 2.2. Each field keeps its class from 2.1 in the schema (a `name` or `detail` tag), and the head component builds titles and descriptions through one helper that takes the `metaDetail` setting and the field classes, so the choice of 5.8 is made in one place. `src/lib/graph.ts` builds the in-memory indexes used by pages (children by parent, unions by person, lineage name).

The **lineage name** used as a page title follows the local convention already used by the owner's named ranges: given name, father's given name, grandfather's given name, family label.

### 5.6 Languages, right-to-left and digits

- `<html lang="ar" dir="rtl">` on Arabic pages. Only CSS logical properties are used, so one stylesheet serves both directions.
- Every piece of sheet text is wrapped in `<bdi>` with its own `lang` attribute, so a Latin name inside an Arabic sentence does not reorder the punctuation.
- Arabic names come only from `Names_AR`, under the shared contract (3.7).
- **Western digits everywhere (D18).** Sheet text is converted by the sanitiser. Numbers produced by the interface are formatted with the locale `ar-u-nu-latn` in Arabic and `en` in English. A test renders an Arabic page and asserts that no Arabic-Indic digit appears.
- Interface strings in `src/i18n/en.json` and `src/i18n/ar.json`. A test fails if a key exists in one file and not in the other, and the sanitiser's lint mode runs on both (3.6).

### 5.7 Tree visualisation library

The data of one family tab is a strict tree (one recorded parent line), with spouses as attached boxes and marriage links between families.

| Library | Fit | Notes |
|---|---|---|
| **d3-hierarchy + d3-zoom, custom rendering (chosen)** | Exact fit for a descendant tree. Tidy layout, collapse and expand, pan and zoom, full control over connectors, right-to-left mirroring, accessibility and the visual language of section 6 | Small and tree-shakeable. About 400 lines of rendering code to write |
| family-chart 0.9 | Person-centred view with spouses on HTML or SVG cards | Its default look is the gendered card style that section 6.16 lists as a pattern to avoid. Behaviour with a 750-person family and in right-to-left mode was not verified |
| Topola 4.1 | Ancestor, descendant and hourglass charts from GEDCOM-like data | Active. Would need a data adapter and restyling |
| d3-dag, elkjs | General graph layouts for people with two recorded parents | The sheet does not record such graphs. elkjs is large |
| Commercial widgets | Feature-rich | Licence cost and external dependency |

Views:

1. **Outline view (no JavaScript):** nested lists generated at build time on the family page, with `<details>` for branches, collapsed below the third generation for large families. It is the accessible and printable representation.
2. **Interactive view (island, loaded on demand):** horizontal tidy tree, root at the inline start (left in English, right in Arabic), collapsed beyond depth 3 by default. Details in section 6, with the phone behaviour in 6.17. On phones the outline view is the default and the tree is one tap away.
3. **Person page:** a static ancestor line and descendant list.

### 5.8 Indexing and metadata (D7, D27, D28)

**Titles and descriptions carry full detail (D27).** `metaDetail` in `config/site.yaml` has three values; the default is `full`.

| `metaDetail` | Title | Description |
|---|---|---|
| `full` (**default, owner decision**) | Lineage name, family and birth year | Relations by name, birth and death as written, emigration, and the first line of the notes, cut at about 160 characters at a word boundary |
| `names-and-years` | Lineage name, family and birth year | Relations by name, birth and death years |
| `names` | Lineage name and family | Relations by name only |

The same text feeds the sharing preview tags (5.12) and the `Person` structured-data block (4.6), which under `full` also carries `birthDate` and `deathDate` where a year or date was parsed.

**Indexing follows the address (D28).** There is no separate indexing switch. One derived value, `indexable`, is computed from the address source of 5.11: it is false when the site origin is a `github.io` host and true otherwise.

| | `indexable` false (the `github.io` address) | `indexable` true (the custom domain) |
|---|---|---|
| Robots meta tag | `noindex` on every page | Absent, except on the check page and the redirect pages |
| Sitemap | Not generated. Nothing is submitted to search engines | Generated by `@astrojs/sitemap` for person, family, browse and branch pages in both languages, and referenced from `robots.txt` |
| `robots.txt` | Allows crawling, so that crawlers can read the `noindex` tags. A robots file under a project path is not at the root of the host and is ignored anyway | Allows everything except `/<lang>/check/` |
| Canonical and `hreflang` links | Present, built from the current origin | Present, built from the custom domain |

Because the temporary address is never indexed, no search result points to it and nothing has to be redirected or re-indexed at the switch. Being findable by name plus family from a web search (4.6) therefore starts with the custom domain. A locally built or staging site is never indexable either, because its origin is not the custom domain; the build treats any origin other than the configured production domain as not indexable once that domain is set.

Social preview images are a single generic image, not one per person.

### 5.9 Accessibility

- Target WCAG 2.2 level AA.
- Sex and role are never conveyed by colour at all (6.7).
- The outline tree is real nested lists. The interactive tree has keyboard navigation (arrow keys move between parent, child and sibling, Enter opens the person) and an accessible name per node. It is an enhancement, never the only way to reach a person.
- Dialogs and sheets are native `<dialog>` elements or follow the same focus rules: focus moves in, is kept inside, and returns to the trigger on close.
- Focus is visible, a skip link is present, `prefers-reduced-motion` and `forced-colors` are respected.
- Automated checks with axe on the home page, one family page, one person page and the search page, in both languages.

### 5.10 Performance budget

| Item | Budget |
|---|---|
| Person page HTML | 30 KB or less uncompressed, readable without JavaScript |
| JavaScript on ordinary pages | 15 KB gzip or less (language switch, search field and loader) |
| Tree island | 60 KB gzip or less of code. Tree data 120 KB gzip or less for the largest family, notes included |
| Search | Core records 220 KB gzip or less, notes records 150 KB gzip or less, worker code 30 KB gzip or less. Maps ready in 600 ms on a mid-range phone, a query answered in 50 ms, at 3,000 people (4.6) |
| Fonts | Prebuilt `woff2` files from the font packages, loaded with `swap` so they never delay text: 150 KB or less on an English page, 250 KB or less on an Arabic page (5.12) |
| First text visible and Largest Contentful Paint | 1.8 s and 2.5 s or less under the reference conditions of 5.12 |
| Workflow | No-change run under 1 minute. Full run under 6 minutes |

Asset file names are content-hashed. Cache headers cannot be configured on GitHub Pages, so hashed names are what makes a new deploy visible without stale assets. How long Pages lets browsers cache HTML was not verified. A short delay after a deploy is possible.

### 5.11 Project address now, custom domain later

The site must work at `https://<account>.github.io/<repository>/` now and at a custom domain later (D23), and the switch must not need a code change.

**One source for the address.** The build reads two values, `SITE_ORIGIN` (for example `https://account.github.io`) and `BASE_PATH` (for example `/family-tree/`, or `/` on a custom domain), and passes them to Astro's `site` and `base` options. In the workflow they come from the outputs of the `actions/configure-pages` step, which reports the origin and base path that Pages is currently configured with, so they follow the repository's Pages settings automatically. That the step's outputs change as expected when a custom domain is set is to be confirmed in phase 7; if they do not, the two values become repository variables and the switch gains one step. Locally they default to `http://localhost:4321` and `/`.

**Rules that make the base path harmless.**

- No template writes an absolute path by hand. Every internal link, asset address and data address goes through one helper, `url(path)` in `src/lib/paths.ts`, which prefixes the base path. A lint rule rejects string literals starting with `/` in `href`, `src` and `fetch` calls.
- Client code receives the base path through a `data-base` attribute on `<html>` and uses the same helper, so the tree data and the search index load from the right place under both addresses.
- Fonts and other files referenced from CSS use relative addresses or Astro's asset handling, never a hard-coded root path.
- Canonical links, `hreflang` alternates, the sitemap and the `Sitemap:` line of `robots.txt` are built from `SITE_ORIGIN` plus the base path. Note that a `robots.txt` under a project path is not at the root of the host and is ignored by crawlers; on the `github.io` address the per-page `noindex` tags are what counts for the check page. On the custom domain the file is at the root and works normally.
- Person addresses contain the stable id, so the path part after the base is identical before and after the switch.
- Deep links into the tree use a fragment (`#p_...`), which is independent of the base.
- A build test renders the site twice, once with a `github.io` origin and a project base path and once with a custom origin and `/`. It runs the link checker on both and asserts that no address in the output starts with a path outside the base. It also asserts the indexing rule of 5.8: in the first build every page has `noindex` and there is no sitemap; in the second no page has `noindex` except the check and redirect pages, and the sitemap exists and lists the custom-domain addresses.

**Switch-over steps.**

1. Choose the domain. A subdomain (for example `family.example.org`) is simpler than an apex domain.
2. In the GitHub account settings, verify the domain (recommended by GitHub to prevent takeover by another account).
3. At the DNS provider, add a `CNAME` record for the subdomain pointing to `<account>.github.io` (without the repository name). For an apex domain, add the four `A` records and optionally the four `AAAA` records that GitHub documents instead. DNS changes can take up to 24 hours.
4. In the repository's Pages settings, enter the custom domain. No `CNAME` file is added to the repository: for a site published by an Actions workflow GitHub does not create one and ignores one if present.
5. Run the workflow with `force_rebuild`. The build now receives the new origin and the base path `/`, and every canonical link, alternate link and sitemap entry is rebuilt.
6. When GitHub offers it (up to 24 hours after the DNS change), switch on "Enforce HTTPS".
7. Check: the home page, one person page in each language, the tree, the search, the check page and one canonical link, all on the new address. Open one old `github.io` address and note whether it redirects.
8. **Indexing switches on by itself.** The rebuild of step 5 has a custom origin, so `noindex` is gone and the sitemap exists (5.8). Check both on the live site: view the source of one person page, and open the sitemap. Then submit the sitemap to the search engines the owner cares about.
9. The script's ping and its token are unaffected, because they address the repository, not the site.

The optional suggestion form (7.6) stores person ids, not addresses, so it is unaffected as well.

### 5.12 Phones: architecture, budgets and verification

The design rules for phones are in 6.17. This subsection covers what the site architecture does for them.

**Reference conditions.** A mid-range Android phone (in the lab: a desktop browser with 4 times CPU slowdown and a 360 by 640 viewport) on a slow mobile connection (about 1.6 Mbit/s down, 150 ms round trip). All targets below are for these conditions.

**Targets.**

| Measure | Target |
|---|---|
| Person or family page, first text visible | 1.8 s or less |
| Largest Contentful Paint | 2.5 s or less |
| Total blocking time | 200 ms or less |
| Layout shift | 0.05 or less, including the moment web fonts arrive |
| Search ready after first focus of the field | 2.5 s or less |
| Tree of the largest family interactive after tapping "Open the tree" | 3 s or less |
| Tree panning | 50 frames a second or better, with at most 1,500 elements of the tree in the document at any time |

**How the pages stay light.**

- Every page is complete HTML. Reading a person or a family needs no script.
- Script is loaded by need: the search worker and its data on first focus of the field, the tree code and the family's tree data only on the tree page, the notes records of the search after the core.
- Tree data is one file per family, so a visitor downloads only the family being viewed (120 KB gzip or less for the largest).
- Images: none, apart from the icons and the one sharing image.

**Fonts: the simplest loading that works (D29).** The four families of 6.6 are installed as npm font packages (the Fontsource packages) and self-hosted with the site. Those packages ship ready-made `woff2` files, already split by script, with the matching `@font-face` rules. Nothing is subset by hand and there is no font build step.

| Rule | Detail |
|---|---|
| Files | The packages' own Latin and Arabic files, as shipped. Each rule carries a `unicode-range`, so a browser fetches an Arabic file only when the page contains Arabic text. This comes with the packages and needs no work |
| `font-display: swap` | Text appears at once in the fallback face of 6.6 and is replaced when the font arrives. Fonts therefore never delay the first text, which is what the phone targets measure |
| Weights | The two weights per family of 6.6, imported explicitly. No italics |
| Preload | None. One less thing to maintain |
| Budget | English page: 150 KB or less of fonts. Arabic page: 250 KB or less. These load after the text is readable |
| If the budget or the layout-shift target is missed | Drop the second weight of the Arabic families first. No custom subsetting is planned; it would only be considered if a measurement on a real phone shows a problem that dropping a weight does not solve |

The sizes of the packaged files were not looked up; phase 8 measures them. The visualiser loads the same four families from Google Fonts (6.14), so both tools show the same faces.

**Installing and offline.**

- **Web app manifest: included.** It costs one small file and a set of icons, and lets a relative put the site on the phone's home screen. It declares the name in both languages' main form, the icons, `--surface` as background colour, and normal browser display so that the address bar and the back button stay.
- **Offline reading of visited families: not included in version 1.** It needs a service worker, and a service worker on a site that changes with every sync produces stale pages and the well-known difficulty of getting rid of a bad worker. The browser cache already makes repeat visits fast. If relatives ask for it, a small network-first worker that keeps the last visited family pages can be added later without changing anything else.

**Sharing.** Each page has Open Graph and equivalent tags in its static HTML: title (lineage name and family), description (per `metaDetail`, 5.8, so full detail by default), language, the absolute address built from the site origin (5.11), and one generic image of 1200 by 630 px, 100 KB or less. There is no image per person.

**Verification.**

Device and viewport matrix, each in English and in Arabic:

| Class | Viewport | How |
|---|---|---|
| Small Android phone | 360 x 640 | Automated (Chromium), and one real mid-range Android phone by hand |
| iPhone | 390 x 844 | Automated (WebKit), and one real iPhone by hand |
| Tablet, portrait and landscape | 768 x 1024, 1024 x 768 | Automated |
| Laptop | 1366 x 768 | Automated |
| Desktop | 1920 x 1080 | Automated |

Automated checks on every page type at every viewport: no horizontal overflow (`scrollWidth` equals `clientWidth` on the document); every interactive element at least 44 by 44 px at phone widths; computed text sizes at or above the minimums of 6.17; the sheet opens, reaches its three states and closes; the search list stays inside the visible viewport with a simulated keyboard; screenshots compared per page type and language; a performance run with the reference conditions against the targets above, failing the build on a miss.

Manual checklist on the two real phones, run at the end of phases 8, 9, 10 and 12. A phase passes when every line that applies to it passes in both languages:

1. The home page shows the search field and the first families without scrolling sideways.
2. A person page can be read and its links followed with one thumb.
3. Typing a name in Latin and in Arabic gives results that stay visible above the keyboard.
4. Filters open in a sheet and can be applied and cleared.
5. A result opens the person; "Show in the tree" opens the tree centred on that person with readable names.
6. Pinch, drag and double tap work on the tree; pinch outside the tree zooms the page.
7. Tapping a person opens the sheet; the sheet can be raised, lowered and closed; every focus action is reachable without a long press.
8. "Fit", "Back to selected person", "Back to root" and "List" work, and the list returns to the tree at the same person.
9. Collapse and expand can be hit at the first attempt.
10. In Arabic the root is at the right, the controls are mirrored, and dragging follows the finger.
11. With the phone's text size set to its largest, nothing is cut off.
12. With "reduce motion" on, nothing animates.
13. A person link sent through a chat app shows the name and family and opens the right page.
14. "Print or save this branch" produces a readable PDF.
15. On a throttled connection the first page is readable within about two seconds.

Lines 3 to 5 apply from phase 9, lines 5 to 10 from phase 10, all lines at phase 12.

---

## 6. Design: one specification for the website and the visualiser

### 6.1 Status and scope

This section is the **single canonical design specification** for both tools: the website of this plan and the in-Sheets visualiser of plan 01. It is self-contained. Plan 01 adopts it by reference and keeps only what is specific to its runtime. Where the two tools must differ, 6.14 says so. Both tools are designed for phones first; 6.17 holds those rules, marks each as applying to both tools or to the website only, and takes precedence over the desktop descriptions in the other subsections. Everything else (name, tokens, type, symbols, connectors, bands, motion, wording, patterns to avoid) is identical in both.

It merges two earlier drafts: "the register" (this plan) and "Terraces" (plan 01, section 7). Section 6.3 states what was taken from each.

### 6.2 Design-quality skills and guidelines

Research was done by text search and by reading project pages. Star counts are as shown on those pages when read and are not independently checked.

| Resource | What it is | Use in this project |
|---|---|---|
| **Impeccable** (`pbakaus/impeccable`, Apache-2.0, shown with about 125,000 stars) | A design toolkit for coding agents that grew out of Anthropic's frontend-design skill. Commands to steer, review (`critique`, `audit`) and finish (`polish`, `harden`) an interface. Writes `PRODUCT.md` and `DESIGN.md` context files that later commands read. Includes a deterministic detector of about 60 rules for common tells, usable from the command line and in CI without a model | **Primary.** Install with `npx impeccable install`. `DESIGN.md` is written from this section. The detector runs in CI |
| **Anthropic `frontend-design` skill** (`anthropics/skills`) | The base skill: commit to a clear aesthetic direction before coding, distinctive type, a deliberate palette, purposeful motion, and an explicit list of generic looks to avoid | Follow its process. Impeccable already contains its substance, so load one or the other, not both |
| **Vercel Web Interface Guidelines** (`vercel-labs/web-interface-guidelines`) | A prescriptive checklist for interaction, forms, focus, loading and accessibility details | **Correctness checklist** for the search box, tree controls, dialogs and forms. It governs behaviour, not taste |
| **Taste Skill** (`Leonxlnx/taste-skill`), **ui-skills** (`ibelick/ui-skills`) | Collections of opinionated constraints for agent-built interfaces | Optional reading. Their defaults lean toward product marketing sites |
| **A de-slop writing check** | The owner's Claude Code setup has a `stop-slop` skill for removing predictable phrasing from prose | **Required for all interface copy** in both languages, together with the sanitiser's lint mode (3.6) |

Rule of precedence: this section outranks any skill's defaults. The skills are there to catch generic output and to review, not to choose the look.

### 6.3 What was taken from where

| Element | Taken from | Reason |
|---|---|---|
| Name and concept: generations as terraces, one thread of lineage | Plan 01 ("Terraces") | It ties the look to the subject (a terraced mountain village) and to the sheet (one column per generation). It gives one bold element and lets everything else stay quiet |
| Paper surfaces in tonal steps, depth by tone instead of shadows, warm ink | `danysbees`, through plan 01 | A real kinship between the owner's sites that is not a generic default. The bands need tonal steps anyway |
| Latin type: a book serif and a plain technical sans | This plan ("the register") | Playfair Display and Inter, which `danysbees` and plan 01 use, are exactly the pairing generated interfaces default to, and Playfair tires at the small sizes of tree entries |
| Arabic type for names: Noto Naskh Arabic | `danysbees`, through plan 01 | Kept instead of this plan's earlier choice (Amiri), which is too light and small on the body at entry sizes |
| Arabic type for interface text: the Arabic companion of the Latin sans | This plan | One family designed for both scripts gives labels the same weight and height in both languages |
| The thread and selection colour: a second ink (oxblood), not gold | This plan | Gold and olive are the brand of the honey business. A red second ink is what registers use for emphasis |
| Sex and role by shape: square, circle, diamond | Both plans | The pedigree-chart convention, older than software, independent of colour |
| No colour difference between men and women at all | New in the merge | The two drafts used different colour pairs. Dropping colour removes the disagreement and the pink-and-blue reflex in one step. Shape and words carry the meaning |
| Role mark: a bar above the symbol | This plan | Plan 01's cross cut out of the symbol is not legible at 10 px |
| A person who has died gets no special symbol | Plan 01 | The years say it. A stroke through a symbol reads as crossing a person out |
| A person is a line of text on the band, not a card | This plan | A grid of identical rounded cards is the look to stay away from. A fill appears only on hover and selection |
| Right-angled connectors with a shared sibling line, softly rounded elbows | Both plans. The rounding from plan 01 | Chart convention. Slight rounding reads less mechanical without becoming an organisation chart |
| Short double line for a marriage, dashed curve for a marriage between two people on screen | Plan 01 | The double line is the genealogical equals sign. The curve can be switched off |
| Band labels "Generation 4", ruled band edges | Plan 01 for the label, this plan for the hairline rule | Generations are a real sequence. The rule keeps bands visible in print and for readers who cannot see the tonal step |
| Collapsed branch: a count with a small stack mark | Plan 01 | Hints at the size of what is hidden |
| Overview map, dimming of unrelated people to 35 percent, three levels of detail on zoom | Both plans | Navigation aids for large trees |
| Sentence-case labels, no letter spacing or italics in Arabic | Both plans | Arabic has no capitals, and spacing breaks its joins |
| Not carried over from `danysbees` | Both plans | Gold gradient, olive, hexagon and honeycomb motifs, full-page grain overlay, glass blur, hover lift and zoom, pill badges in tracked capitals, large rounding, Playfair Display, Inter |

### 6.4 The direction: "Terraces"

Subject. A mountain village's families, kept as a ledger by one of its members. The landscape of such a village is terraced. The sheet is terraced too: one column per generation, each block resting on its parent.

Concept. Generations are terraces. Each generation is a band of paper tone that runs across the whole canvas. People are written on their band like entries in a register: a small symbol, a name, and where shown, years. The line of descent of the selected person is a single thread of red ink that runs across the bands back to the root. Everything else is quiet, dense, legible in two scripts, and printable.

The one bold element is the bands with the thread. Entries, toolbar and panels stay plain.

### 6.5 Colour tokens

Light theme only in version 1. These names and values are the same in both tools.

| Token | Value | Use |
|---|---|---|
| `--surface` | `#fff8f1` | Page, even generation bands |
| `--surface-low` | `#f9f3eb` | Odd generation bands |
| `--surface-mid` | `#f4ede5` | Panels, toolbar |
| `--surface-high` | `#eee7df` | Recessed areas, overview map background |
| `--raised` | `#ffffff` | Hover and selected fill of an entry, dialogs, inputs |
| `--ink` | `#1e1b17` | Names, primary text, symbols |
| `--ink-muted` | `#514535` | Years, secondary text, labels |
| `--line` | `#837562` | Connectors, outline of the "unknown" symbol, input borders |
| `--rule` | `#d5c4af` | Band edges and other decorative hairlines |
| `--thread` | `#7a2e22` | The lineage thread, the selected entry, link underlines, the focus ring |
| `--error` | `#ba1a1a` | Errors and the data-issue mark |

Rules:

- One accent. `--thread` is the only colour that is not paper or ink, apart from `--error`.
- No colour encodes sex. No blue and pink, no purple, indigo or violet, no gradients.
- Contrast, estimated by hand and to be confirmed with a tool before use: `--ink` and `--ink-muted` on every surface exceed 4.5 to 1; `--line` and `--thread` on `--surface` and `--surface-low` exceed 3 to 1, which meaningful graphics need; `--rule` does not and is decoration only. Any pair that fails the tool check is darkened, in this table first.
- Spacing uses a 4 px base. Radii: 4 px for the entry fill and inputs, 8 px for panels and dialogs, full round only for the woman symbol.
- No drop shadows. Depth is a tonal step. Where a boundary is needed for accessibility it is a 1 px `--line` border.

### 6.6 Type

| Role | Latin | Arabic |
|---|---|---|
| Family title, page title | Literata 600 | Noto Naskh Arabic 700 |
| Person name in the tree | Literata 500, 16 px | Noto Naskh Arabic 500, 18 px |
| Years and secondary text | IBM Plex Sans 400, 12 px, tabular lining figures | IBM Plex Sans Arabic 400, 13 px, Western digits |
| Running text, notes, panels | IBM Plex Sans 400, 15 px, line height 1.6 | IBM Plex Sans Arabic 400, 16 px, line height 1.9 |
| Controls and labels | IBM Plex Sans 500, sentence case | IBM Plex Sans Arabic 500 |

- All four families are published under open font licences as far as known. Confirm each licence when downloading and keep the licence files with the fonts.
- Arabic is set one step larger than Latin at the same level and with more line height, because Naskh letterforms are smaller on the body. Arabic text gets no letter spacing and no italics.
- A name shown in both scripts puts each script in its own font and on its own line.
- Numbers use `font-variant-numeric: lining-nums tabular-nums` so that columns of years align. Digits are Western in both languages.
- Fallback stacks, always present: `Georgia, serif` for the Latin serif; `system-ui, "Segoe UI", Roboto, sans-serif` for the Latin sans; `"Geeza Pro", "Segoe UI", Tahoma, sans-serif` for Arabic.
- At most two weights per family are loaded.

### 6.7 People: symbols and entries

Symbols, 10 px, drawn in `--ink`, placed at the inline start of the name:

| Person | Symbol | Also in words |
|---|---|---|
| Man | Filled square | Accessible label "man" |
| Woman | Filled circle | Accessible label "woman" |
| Sex not recorded | Hollow diamond with a `--line` outline | Accessible label "sex not recorded" |
| Priest | The square with a short bar above it | The word "Priest" in the panel and on the person page |
| Nun | The circle with the same bar | The word "Nun" |
| Unnamed child | The symbol with a dotted outline instead of a fill | The words "name not recorded" |

Shape and words carry the meaning. The colours used in the sheet (blue, pink, yellow, orange) are not reproduced.

The entry:

- A line of text on the band: symbol, then the name in the serif. No box, no border, no shadow, no avatar.
- From the middle zoom level inward, a second line in the sans face and muted ink gives the years, for example `1896 - 1962`, with a plain hyphen.
- A person who has died gets no special symbol or colour.
- Hover: the entry gets a `--raised` fill with a 4 px radius. Nothing moves.
- Selected: the `--raised` fill, the symbol in `--thread`, and a 2 px `--thread` underline the width of the name.
- Keyboard focus: a 2 px `--thread` ring at 2 px offset.
- Collapsed branch: a small stack mark and the count of hidden descendants at the inline end, for example `14`.
- Has data issues (only where the issue filter is on): a small `--error` dot.
- A draft Arabic name is drawn like any other on the tree. The person's panel, and on the website the person page, carry the line "Arabic spelling not reviewed".
- Three levels of detail by zoom: far, symbols only; middle, symbols and names; near, names and years.

### 6.8 Spouses and marriage links

- An outside spouse (a spouse who exists only in a note) is a small box with a 1 px `--line` border, attached to the partner's entry by a short double line. On the canvas it holds the spouse's name only. A second spouse stacks under the first with its order number.
- If the spouse is a person in the tree, the box is a button with a small "jump" glyph and takes the viewer to that person, in the other family's tree if needed.
- Children whose mother was inferred (D14) are joined to the father as usual. The inference is stated in the child's panel: "Mother assumed to be the first wife."
- A marriage between two people who are both on screen can be drawn as a thin dashed `--ink-muted` curve. It is off by default in large families and can be switched.

### 6.9 Connectors

- Right-angled: a short stub from the parent, one shared sibling line, a stub to each child. 1 px, `--line`, corners rounded with a 4 px radius.
- The lineage thread of the selected person, from that person back to the root, is `--thread` at 2 px, drawn above the other connectors.
- No arrowheads and no free curves for descent. Direction is given by the bands.

### 6.10 Generation bands and orientation

- Bands alternate between `--surface` and `--surface-low` and run the full extent of the canvas behind everything. Each band edge carries a 1 px `--rule` hairline.
- Each band has a small sentence-case label at its head, "Generation 4" and its Arabic form, which stays visible while scrolling.
- The tree runs along the inline axis: the root at the inline start (left in English, right in Arabic), one band per generation. In Arabic the whole layout is mirrored, including the overview map and the pan direction.
- In a view that shows several families at once, generation numbers are per family and bands are drawn per family block.

### 6.11 Overview map, focus and motion

- **Overview map:** bottom corner at the inline end, on `--surface-high`. It shows the bands, the people as 1 px marks, the viewport as a `--thread` rectangle and the selected lineage as a `--thread` line. Dragging in it pans. It does not exist on phones (6.17) and can be closed elsewhere.
- **Lineage breadcrumb:** the names from the root to the selected person, each one a link, at the top of the canvas.
- **Focus:** when a person is selected, entries and connectors outside that person's ancestors and descendants drop to 35 percent opacity. No blur, no greyscale filter.
- **Motion:** only motion that answers an action. Expand and collapse 180 ms ease-out, children growing from the parent. Camera moves (centre on a person, fit) 300 ms. Panel open 160 ms. No entrance animation on load, no staggered reveals, no hover animation, no parallax. With "reduce motion" set in the system, all of these are instant.
- **Icons:** custom 1.5 px stroke icons in `--ink-muted`. No icon library look, no emoji.

### 6.12 States and wording

Final wording goes through the de-slop check. None of these strings contains an em dash or an en dash. The Arabic strings are written with care, not machine translated. There is no reviewer and no review step for now (D17); they are corrected as problems are reported.

| State | Behaviour and text |
|---|---|
| Tree loading | What is already on the page stays (the outline list on the website, the family list and bands in the visualiser). A 2 px `--thread` line fills above the canvas with the text "Reading the family sheet" (visualiser) or "Drawing the tree" (website). No grey shimmer blocks, no spinner |
| Search index being built (visualiser) | "Reading the names" |
| The workbook changed while the page was open (visualiser) | "The sheet has changed. Reload", with "Reload" as the button |
| Search before typing | Placeholder "Search a name, a year or a place" |
| Search with no result | "No one found for <query>. Try another spelling, or fewer words." Under the sentence, up to three nearby names may be offered as buttons (the closest names by the shared search rules), and on the website the links to the browse pages follow |
| Search with partial matches only | "No one matches every word. Closest results:" |
| No details recorded | "Nothing is recorded for this person yet." |
| Arabic name missing | The Latin name is shown. No placeholder text |
| Inferred mother | "Mother assumed to be the first wife." |
| Data could not be read | "The sheet could not be read just now." with a "Try again" button (visualiser). "The family sheet could not be read since 12 December 2026." on the data-check page (website) |
| Data check with no findings | "No problems found in the last sync." |
| Sync on hold | "Sync is on hold since 12 December 2026." |

Copy rules for both tools are in 7.2.

### 6.13 Print

Bands print as very light tones or as hairline rules only (a print option). The thread prints in its ink. Entries keep their shape symbols, so a black-and-white print still carries sex and role. On the website a family page prints as a descendant register: the outline fully expanded, generation numbers in the margin, page breaks between main branches.

### 6.14 Where the Apps Script sandbox forces the visualiser to differ

Only these points differ. Tokens, symbols, connectors, bands and wording do not.

| Point | Website | Visualiser |
|---|---|---|
| Font loading | The four families are self-hosted from npm font packages, as shipped, with `font-display: swap` (5.12). No request to a third party | Apps Script cannot serve font files. One stylesheet link to Google Fonts for the four families, with `display=swap` and the weights of 6.6. Inlined subsets are built only if plan 01's phase 0 shows that the link does not load inside the sandbox |
| Styles and scripts | Separate hashed files | Everything is inlined in the one HTML page: CSS, JavaScript, SVG icons |
| Token source | `src/styles/tokens.css` in the website repository is the source of the values of 6.5 | The visualiser's build inlines a copy of that block, and its token test holds a hand transcription of the table of 6.5. A change to 6.5 therefore needs a manual update of that transcription in the visualiser, in the same change |
| Measuring text | Entry widths are measured after `document.fonts.ready` | The same, and measured again if a font arrives late, because web fonts swap in |
| Page chrome | The site's own header | Google's grey banner sits above web apps and cannot be changed. The top of the page is kept calm: the toolbar is on `--surface-mid`, with no strong colour at the top edge |
| Static fallback | An outline of nested lists exists without JavaScript and is the print source | None. The visualiser is a script-driven page |
| Data check | A public page with tab and cell references as text | Inside the workbook, as plan 01 defines. Not on its public page |

### 6.15 Website pages

This subsection applies to the website only.

- Ordinary pages use a single text column of about 68 characters with a narrow margin column for generation numbers and symbols, like a register page. No hero section, no card grid.
- Home: the search field first, large; then a plain list of the families, set in the serif, each with its count of names; then the browse links. The first screen is the tool.
- Family page: title, the outline tree as nested lists with the same symbols, and the link to the interactive tree.
- Person page: the lineage name as the heading, then relations as short sentences and lists, then what the note records, each note line under its own plain label (Born, Died, Spouse, Emigrated, Notes), then the source reference.
- Header: site name, the search field (4.6), language switch. Solid `--surface-mid`, no blur.
- Search results: one entry per person in the style of 6.7 (symbol, lineage name in the serif, years and position hint in the sans), grouped under family headings. No cards.
- Forms: fields with a bottom border in `--line`, a visible label above, a `--thread` focus ring.

### 6.16 Patterns to avoid

A checklist for review in both tools.

- Blue for men and pink for women, or sex shown by colour at all.
- A grid of identical rounded cards with a soft shadow under each. Cards inside cards.
- A circle avatar with a silhouette or initials.
- Inter, Roboto or a system sans as the only typeface. Playfair Display or another fashion serif.
- Purple, indigo or violet. Gradients, gradient text, glowing borders, glass panels with blur.
- A decorative tree, leaves, or a parchment texture behind the chart.
- A hero screen with a slogan before the tree. A row of animated counters.
- Small all-caps labels with wide tracking, pill badges, meta strings joined with middle dots, arrows appended to links.
- An icon in a rounded square above every heading. Emoji as icons.
- One accent word in italic or in colour inside a heading.
- Entrance animations, elements that fade or slide in while scrolling, hover lift and zoom.
- Skeleton shimmer blocks and spinning loaders.
- Free-curved "organisation chart" links with arrowheads.
- Marketing voice: "Discover your roots", "Embark on a journey", "Unlock your heritage", exclamation marks, and any sentence that would fit any website.
- Em dashes, en dashes, curly quotes and filler phrases in displayed text (D21).

### 6.17 Phones first

Many visitors are relatives on phones, including older people and people on slow connections abroad. Both tools are designed at phone width first and widened from there. This subsection is binding on all the others: where an earlier subsection describes a side panel, a toolbar or an overview map, the phone form given here is the primary one.

Each rule is marked **Both** (website and visualiser) or **Website** (website only, usually because the visualiser runs inside the Apps Script page frame).

**Breakpoints and layout.**

| Rule | Applies to |
|---|---|
| Three widths: phone below 600 px (the base styles, designed at 360 px wide), tablet from 600 px, desktop from 1024 px. Styles are written for the phone and extended with `min-width` queries | Both |
| The page never scrolls sideways. Only the tree canvas pans, inside its own area | Both |
| The person panel is a **bottom sheet** on phones and tablets in portrait: a peek state showing symbol, name and years; a half state; a full state. It has a visible handle, a close button, closes on a downward drag and on Escape, and never traps the page behind it without a way out. From 1024 px it is a side panel at the inline end | Both |
| Primary controls sit at the bottom edge on phones, within reach of a thumb: on the tree, a cluster with "Fit", "Back to selected person", "Back to root", zoom in, zoom out and "List"; elsewhere a bottom bar with Families, Browse and Language | Both for the tree cluster. Website for the bottom bar |
| The search field is a full-width row at the top, always visible | Both |
| Person and family pages read as one column with 16 px side margins. Nothing needs two hands: no control in the top corners is required to read a page | Website |
| Safe areas: the viewport is declared with `viewport-fit=cover`, and bars, sheets and the control cluster add `env(safe-area-inset-*)` padding | Website. In the visualiser the page sits inside Google's frame and the viewport tag is set from the server; whether inset values reach the frame is not verified, so its bottom controls keep a fixed 12 px margin |

**The tree on touch.**

| Rule | Applies to |
|---|---|
| One finger drags to pan. Two fingers pinch to zoom. Double tap zooms in on the tapped point. Tap selects a person and opens the sheet at its peek state | Both |
| Nothing is shown on hover only. Everything a pointer can reveal is also in the sheet | Both |
| Focus actions (centre here, show this lineage only, collapse or expand this branch, show in the other family) are buttons in the sheet. A long press on a person opens the same actions; it is a shortcut, never the only way | Both |
| "Fit" shows the whole visible tree. "Back to selected person" and "Back to root" recentre at a readable zoom | Both |
| First view on a phone is never a small picture of several hundred people. Arriving with a person: that person centred, with parents, spouses, siblings and children, at the zoom level where names are readable. Arriving without one: the root and the first three generations at a readable zoom, deeper branches collapsed | Both |
| A vertical list view (the outline of nested, collapsible entries with the same symbols) is one tap away from the tree through the "List" control, and back. On the website it is the default on phones: the family page shows the outline, with a button "Open the tree" | Both for the one-tap list. Website for the default |
| The overview map does not exist on phones. The lineage breadcrumb, the "Jump to branch" list in the sheet, and "Fit" replace it | Both |
| Collapse and expand controls have a hit area of at least 44 by 44 px, whatever the size of the glyph | Both |
| Pinch on the canvas zooms the tree (`touch-action: none` on the canvas only). Pinch anywhere else zooms the page. Page zoom is never disabled: no `user-scalable=no`, no `maximum-scale` | Both |
| Only what is on screen is drawn: entries and connectors outside the viewport plus a margin are not in the document, collapsed branches are not laid out, and at the far zoom level only symbols are drawn | Both |

**Touch and readability.**

| Rule | Applies to |
|---|---|
| Every control has a target of at least 44 by 44 px, with at least 8 px between neighbouring targets | Both |
| Minimum text sizes at phone width: Latin running text 16 px, secondary text 13 px; Arabic running text 17 px, secondary text 14 px; names in the tree at the default zoom 16 px Latin, 18 px Arabic. Text fields use at least 16 px so that phones do not zoom the page on focus | Both |
| Contrast as in 6.5. Sex and role never by colour (6.7). Reduced motion respected (6.11) | Both |
| Text can be enlarged to 200 percent with the system setting without loss of content | Both |

**Right-to-left on phones.**

| Rule | Applies to |
|---|---|
| The whole layout mirrors: root at the right, control cluster at the left bottom corner, sheet content aligned to the right | Both |
| Dragging always moves the canvas with the finger. It is not mirrored. What mirrors is anything with a "next" or "back" meaning | Both |
| Sheets move vertically and behave the same in both directions | Both |
| Scroll and pan positions are computed with logical coordinates, and every gesture test runs in both languages | Both |

**Search on phones.**

| Rule | Applies to |
|---|---|
| Results appear in the page below the field, not in a floating dropdown, and the list is sized to the visible viewport so that results stay readable with the on-screen keyboard open | Both |
| Filters open in a bottom sheet with a button "Show 43 results" | Both |
| The field asks the keyboard for a search key (`enterkeyhint="search"`) and switches off autocapitalisation, autocorrection and spell checking, which fight with names | Both |

**Sharing, installing, printing.**

| Rule | Applies to |
|---|---|
| A person link pasted into a chat app shows a preview with the lineage name and family as the title, a description following `metaDetail` (5.8), and one generic site image. The tags are in the static HTML | Website. The visualiser's address is an Apps Script address whose preview cannot be controlled |
| A "Share" button on the person sheet and page uses the phone's share sheet where available and otherwise copies the link | Website |
| A web app manifest lets a phone add the site to its home screen with a name and icon. No offline mode (5.12) | Website |
| "Print or save this branch" on person and family pages produces the register layout of 6.13 for that branch, which a phone can save as a PDF | Website. The visualiser's export is defined in plan 01 and follows 6.13 |

---

## 7. Privacy, copy rules, the suggestion form, and later options

### 7.1 Privacy position in one place

- **Everything is public (D4):** names, relations, dates, spouses, emigration and notes of living and deceased people, on the indexed site and in the public repository, with its full history.
- **Not reversible (D5):** what has been committed stays in the history, in forks and in copies. Later protection covers later changes only.
- **Kept out regardless (4.5):** the spreadsheet id and links to sheet cells, the Links tab register numbers, and the tabs the site does not use.
- **Take-down handling is out of scope for now (D26).** Removing a person means editing the sheet.
- **Search engines (5.8):** titles and descriptions carry full detail (D27). Nothing is indexed until the custom domain is in place (D28).
- **Secrets (4.2, 4.5):** the script token and the spreadsheet id are secrets, never in the repository or the logs. Pull requests from forks get no secrets.
- The legal position on publishing personal details of living people on an indexed site was not assessed. This plan is not legal advice. The owner made the decision knowingly.

### 7.2 Display copy rules (D21)

These rules apply to interface text and to text rendered from the sheet, in the website and in the visualiser. They do not apply to code, comments, commit messages or this plan.

1. No em dash and no en dash. Use a plain hyphen or rewrite the sentence.
2. Plain, specific wording. Say what the thing is or does. No slogans, no invitations to "explore" or "discover", no exclamation marks.
3. Short labels. A button says what happens: "Show all generations", "Open in the sheet".
4. The same word for the same thing everywhere: "family" for a tab, "branch" for a Links entry, "generation" for a column.
5. Arabic copy is written with care, not machine translated, and follows the same rules. There is no separate review step; it is corrected as problems are reported.
6. Every dictionary change passes the de-slop check (6.2) and the sanitiser lint (3.6) before merge. The lint is automated in CI. The de-slop check is a review step for the engineer.

### 7.3 Who can see what, summary

| Viewer | Sees |
|---|---|
| Anyone, including search engines | The whole site: tree, names, dates, notes, search, the data-check page (not indexed) |
| Anyone on GitHub | The code, the normalised data, every past version, commit messages, workflow logs and run summaries |
| Only the owner | The secrets, and suggestions waiting for review (7.6) |

### 7.4 What this version does not protect against

Copying, scraping, forks, web archives and search-engine caches of anything published; and anyone who holds the workbook link, which stays open for now (D24).

### 7.5 Removal and correction in version 1

No built-in flow (A1, D26). The owner edits the workbook. The next run removes or corrects the person on the site and in the current data, but not in earlier history. The suggestion form below is the only addition.

### 7.6 Suggestions from relatives with one-click review (D22)

Wanted by the owner and scheduled as phase 13. It comes late and starts with a spike on a copy of the workbook.

**Owner requirement.** Relatives can suggest a new person, a new marriage link, a correction or a better Arabic spelling from the website. The owner reviews each suggestion in the workbook and accepts it with one button, optionally after editing some details. No hand-copying into the family tab.

**Constraints.** The sheet stays the single source of truth. The site is static, so a submission cannot change the site. Nothing a contributor sends is published before the owner approves it, and a contributor's own name and contact details are never published at all: they must not reach the public repository, a workflow log or the family workbook (which is readable by link). Submissions therefore live in a separate, private spreadsheet.

**Consequence: the bound script will write to family tabs, and plan 01 must change.** Plan 01 section 6.12 states that the only tab the bound script ever writes to is `Names_AR`, enforced by a single write helper that refuses any other tab by gid. The review-and-apply part of this phase writes to family tabs (cells, notes, merges, named ranges, links) and reads a second spreadsheet. The owner accepted this (D22). Plan 01 changes in four places: (1) the write rule becomes "`Names_AR`, plus family tabs through the suggestion-apply module only", with a second write helper that accepts only gids of tabs with the role `family` and only while holding the document lock; (2) the manifest gains access to the response spreadsheet, either the narrow per-file scope if the owner opens the file through a picker once or the wider spreadsheets scope that the project already declares, and the advanced Sheets service for named-range ids; (3) the list of functions meant for the visualiser's page stays at the three of version 1 (`doGet`, `getStamp`, `getModel`), and the apply functions refuse to run when called from the web app (see "Refusing calls from the web app" below); (4) its risk list gains "the script can now change family tabs".

**How a suggestion reaches the owner: routes compared.**

| Route | Effort | Spam and abuse | Privacy of submissions | Verdict |
|---|---|---|---|---|
| **Google Form with its own private response spreadsheet, opened from the site through a prefilled link** | About half a day. No server code | Google hosts the form and its bot defences. The form is public, so the measures below are needed | Responses go to a spreadsheet only the owner can open | **Chosen** |
| Form on the site posting to an Apps Script web app that appends to the private spreadsheet | 1.5 to 2 days. A public endpoint, cross-origin quirks, own validation and rate limiting | Built by hand (honeypot field, daily cap), with no shared secret possible on a public site | Private | Later upgrade if the form should look like the site. The review and apply part below would not change |
| Prefilled GitHub issue | Low | n/a | Issues on a public repository are public, so a contributor's details and unreviewed claims about relatives would be published at once. Contributors would also need GitHub accounts | Rejected |
| `mailto:` link | Minutes | n/a | Unstructured email, cannot feed one-click apply | Rejected |

**Spam protection for a fully public form.** The site has no login, so the form link is public and will be found by bots and strangers. Nothing submitted is published without review, so the damage spam can do is limited to wasting the owner's time. The measures aim at that:

| Measure | Effect | Cost |
|---|---|---|
| A required question that the family can answer and a stranger cannot, with response validation in the form (the answer must match a pattern, otherwise the form cannot be sent). The owner chooses the question and tells relatives nothing new: it should be something they already know | Stops generic bots and casual strangers. It is not a secret: anyone determined can find the answer | Minutes |
| The form link is assembled in the browser when "Suggest an addition or correction" is clicked. The static HTML contains neither the form address nor a crawlable link | Keeps the form out of search results and simple scrapers | A few lines |
| Optional: require sign-in with a Google account and limit to one response per account, a setting of Google Forms | Strong against bulk spam. Excludes relatives without a Google account | A setting. Off by default, on if spam appears |
| Automatic pause: a time-driven function counts pending rows. Above 50 pending, or more than 20 in one hour, it stops the form from accepting responses and emails the owner. The form then shows "Suggestions are paused. Please try again later." | Caps a flood. The owner reopens with one menu click | About an hour of work. Needs the script to have access to the form |
| Review sidebar: suggestions whose locator does not resolve to a real person, or with an empty contributor name, are grouped under "Probably not genuine" with one button "Reject all in this group" | Makes cleaning up fast | Included in part B |
| Field limits in the form (length, no links in the name fields) | Less room for abuse | Minutes |

The form asks contributors not to put anything in it that they would not want the owner to read, and states that accepted suggestions become public on the site.

**The form.**

- A person's panel and page show "Suggest an addition or correction". The link opens the Google Form with fields prefilled through URL parameters.
- Prefilled, placed in a "Do not change" section: the kind of suggestion, and a **locator** for each person involved: the person id, family gid, the lineage path (the chain of names from the root to the person), and the named range that starts on the person's cell if there is one. For a marriage link the second person is chosen with the site's search before the form opens.
- Filled by the contributor:
  - *Add a person:* name, sex, birth, spouse, emigration, note. The parent is the prefilled person.
  - *Add a marriage link:* the two prefilled people, and a note.
  - *Report a correction:* which field is wrong and what it should be.
  - *Correct an Arabic spelling:* the Latin name word (prefilled from the person, or typed) and the Arabic spelling it should have.
  - Always: the family question, the contributor's name and a way to contact them.
- The form address and its field identifiers are in `config/site.yaml`. They are public by nature.

**Review surface.** A sidebar opened from the bound script's menu, "Family tree > Review suggestions", in the family workbook. It reads the pending rows of the private response spreadsheet (the owner authorises the script once to open that file).

- One suggestion at a time, with a counter ("3 of 7 pending").
- Left: the suggestion with **editable fields** (name, sex, birth, death, spouse, emigration, note, and for a link the wording of the two spouse lines).
- Right: the current state of the affected branch, read live from the sheet: the parent, the existing children, and the note of the affected person. The script selects the target cell in the grid so the owner sees it.
- A **preview** of exactly what will be written, generated from the same plan object that the apply executes: "Insert 1 row after row 57 in tab Dib. Extend merged cells C16:C57, B12:B61. New cell D58: text, fill, note. Named range X extended. 2 direct links shifted."
- Buttons: **Accept** (applies as shown; if the owner edited a field first, the edited values are applied, so "accept with edits" is the same button), **Reject** (asks for an optional reason), **Skip**.
- **Accept all remaining** applies the pending suggestions that have no warning, one after another, and stops at the first failure. It is cheap because it reuses the single-apply path.
- "Family tree > Undo last apply" reverses the most recent apply.

**Locating the target and checking it has not moved.** The script contains the same merged-cell tree rule as the sync (the bound script of plan 01 already needs this parser, so it is shared). At review time it resolves the locator: first by named range, otherwise by walking the lineage path from the root of the tab. The build-time cell is only a hint, because rows shift. Outcomes:

- Exactly one match: proceed.
- No match (the branch was renamed or moved since the suggestion): the sidebar says so and lets the owner pick the person by selecting a cell. The pick is validated to be a person cell.
- Several matches (duplicate lineage paths, 13 people today): the candidates are listed and the owner picks one.

**Apply logic, by operation.** Every apply is first computed as a plan (a list of steps with their inverse), validated, shown as the preview, and only then executed.

*Add a child to a person who has no children yet* (parent `P` is a single cell at column `c`, row `r`):

1. Require `sheet.getRange(r, c+1)` to be empty and not part of a merge (`isPartOfMerge()`), otherwise stop.
2. `setValue(name)`, `setBackgroundObject(...)` copied from the tab's legend cell for that sex in row 1 (using the colour object keeps a theme colour a theme colour), `setBorder(...)` like the neighbouring person cells, `setNote(...)` with the standard template (`B <birth>    D <death>`, `S <spouse>`, `E <emigration>`, `N <note>`).
3. No row is inserted and no merge changes. This is the simplest and safest shape.

*Add a child to a person who already has children* (`P` is merged over rows `r0` to `r1`):

1. `sheet.insertRowAfter(r1)`. The new row is `r1 + 1`.
2. The inserted row inherits the formatting of the row above. Clear it on the tree columns with `clearFormat()` and `clearNote()` so no stray coloured cell appears (a coloured empty cell would be read as an unnamed person).
3. Merges of ancestors that continue below `r1` already contain the new row: Sheets extends a merge when a row is inserted inside it. Merges that **end exactly at `r1`** (always `P`, and each ancestor for which `P` is in the last rows) are not extended. For each of them, in order from `P` up to the root: `getRange(r0x, col, r1 + 1 - r0x + 1, 1).merge()` on the range that covers the old merge plus the new row. The list of merges comes from `getMergedRanges()` read before the insert.
4. Named ranges: for each `NamedRange` whose range ended at `r1` on one of the extended cells, `setRange(...)` to the extended range. Named ranges below the insert shift by themselves.
5. Hyperlinks: links that point to a named range are unaffected. Links written as a fixed cell range (21 today) do not shift by themselves. The script scans the link cells of all family tabs (`getRichTextValues()` and `getLinkUrl()`), and for each fixed-range link that targets this tab at or below the new row, rewrites it with the row moved by one (`newRichTextValue().setText(...).setLinkUrl(...)`, keeping the text style). This is what keeps existing links intact, and it stops the stale-link problem of 1.7 from getting worse.
6. Write the new cell at `(r1 + 1, c + 1)` as in the first shape.
7. `SpreadsheetApp.flush()`.

*Fill a placeholder instead of inserting.* If `P` has an unnamed coloured child cell of the same sex, or a `?` cell, the sidebar offers "Use the existing placeholder" as the target, which reduces the operation to writing one cell.

*Add a marriage link* between a woman `W` (a cell in her father's tab) and a man `H` (a cell in his tab):

1. Find a named range that starts on `H`'s cell (`getNamedRanges()`). Reuse it if present. Otherwise create one with `setNamedRange(name, range)` over `H`'s merged span, with the name built like the existing ones (`Given_Father_Grandfather_Family`, letters, digits and underscores only, made unique with a numeric suffix).
2. Set the hyperlink on `W`'s cell to that named range, never to a literal cell range, with the same blue underlined style as existing links. The link URL of a named range has the form `#rangeid=<id>`, and the id is read through the advanced Sheets service (`Sheets.Spreadsheets.get` with the field mask `namedRanges`). That the id returned there is the one the link expects must be confirmed in the spike below.
3. Update the `S` line of both notes only where it is empty. If a line already has text that differs, the preview shows both versions and the owner chooses.
4. Refuse when `W` already has a link, when the two cells have the same sex colour, or when `H` is `W`'s ancestor or descendant, unless the owner overrides.

*Apply a correction.* Supported for a name spelling and for the fields of a note (`B`, `D`, `S`, `E`, `N`): the script rewrites the cell text or the one line of the note and leaves everything else of the note untouched. Other corrections (moving a branch, deleting a person) are shown for information and marked "apply by hand".

*Apply an Arabic spelling.* The cheapest operation of all, and one the script is already allowed to do: find the row of `Names_AR` whose `latin` key matches the word, show the current and the proposed `arabic` side by side, and on Accept write the `arabic` cell and set `status` to `ok`. If no row exists, append one with source `manual`. No family tab is touched. Because there is no dedicated reviewer for Arabic (D17), this is the way relatives who read Arabic improve the draft spellings without edit access.

Not supported by the button: adding a new root or a new family tab.

**Safety.**

| Concern | Measure |
|---|---|
| Two applies at once | `LockService.getDocumentLock().tryLock(...)` around resolve, validate, execute and audit. A second apply waits or reports "busy" |
| Validation before writing | Target resolved uniquely, target cells empty, no partial overlap with existing merges, sex known, name not empty after sanitising, the tab is a family tab |
| Duplicates | Among the parent's existing children: same folded name, or edit distance of at most 1, or the same birth year with a similar name. A hit shows a warning and Accept needs a second confirmation. For links: an existing link or the same spouse text |
| Branch moved since the suggestion | The locator check above runs again inside the lock, immediately before writing |
| Failed apply leaves the tab unchanged | Each step is executed with its inverse recorded. On any exception the completed steps are undone in reverse order (delete the inserted row, which also shrinks the extended merges and named ranges; restore rewritten links from the journal; clear the written cell). Then a **structure check** runs: the tree rule of 1.2 over the tab must give zero violations and the person count must be the count before (after a failure) or the count before plus one (after a success). If the check fails after a success, the apply is rolled back and reported |
| A single undoable operation | Script edits are not reliably one step in the Sheets undo history, so the script provides its own "Undo last apply". It uses the journal and refuses if the affected rows changed since the apply. Google's version history remains the last resort |
| Audit trail | On the submission row in the private spreadsheet: status, who accepted (`Session.getActiveUser().getEmail()`), when, tab and target cell, the values written, the journal for undo, and the error text if it failed |
| Limits | An apply is a few dozen calls and takes seconds, far below the script run-time limit. The script still cannot be made transactional: if Google stops the script between two steps, the tab can be left half changed. The structure check at the next sidebar opening detects this state and offers to complete the rollback from the journal |

**After an apply.** Nothing special happens. The workbook's last-modified time changes, the watcher of 4.2 pings the workflow, and the normal sync publishes the new person. The sync design is unchanged.

**Is one-click apply reliable enough?** Assessment after working through the mechanics:

- Writing into an empty cell (first child, placeholder), correcting a note line, and creating a marriage link through a named range are single-cell or single-object writes. These are reliable.
- Inserting a row and extending merges is feasible with the steps above, but four behaviours of Sheets must be confirmed on a copy before it is built: that `merge()` on a range covering an existing merge plus one empty cell extends it and keeps the value; what formatting and row grouping an inserted row inherits (the largest tab uses row groups); that a named range is not extended by an insert directly after its last row; and the `#rangeid` identifier. These are the first task of the phase.
- If the spike shows that merge extension is not dependable, the closest safe alternative is: the script inserts the row and fills name, colour and note in the correct column, highlights the merges that must be extended, and asks the owner to confirm each extension with one click per ancestor while watching the grid. The other three operations stay one-click.

**Size.** Phase 13 has two parts. Part A, the form, the private spreadsheet and the spam measures, is about one day. Part B, review and one-click apply, is about 6 to 8 days including the spike, the Arabic-spelling operation and the test fixture, and shares the bound script project and its parser with plan 01. Neither part changes the sync or the site build, and the site launches before them.

**Refusing calls from the web app.** Every top-level function of the bound project can be called from the visualiser's page and then runs as the owner, so the apply functions must tell a call from the spreadsheet sidebar from a call from the web app. The first choice is to compare `Session.getActiveUser()` with the owner. Whether that call identifies the visitor in a web app that runs as the owner is not verified; plan 01 checks it in its phase 0. Fallback, which does not depend on it: when the owner opens the review sidebar from the menu, the script stores a random one-time value in the owner's user properties and hands it to the sidebar; every apply call must present it, and it is cleared when the sidebar closes or after one hour. A caller from the web app cannot obtain it. As a second barrier the apply functions call `SpreadsheetApp.getUi()` first, which plan 01 relies on being unavailable in a web app execution.

### 7.7 Later: access control (not in version 1)

The owner may later want a public view with names only and everything else behind one shared password. This is what that would add, kept short on purpose.

**What would be added.**

| Piece | Description |
|---|---|
| A public whitelist | Only fields of class `name` (2.1) go into pages, JSON and the search index. The classes already exist |
| An encrypted bundle | Fields of class `detail` and the data-check report, encrypted at build time with AES-256-GCM under a key derived from the password with PBKDF2-HMAC-SHA256 (at least 600,000 iterations), decrypted in the browser with Web Crypto after the password is typed |
| An unlock control | A password dialog, a "Lock" button, details and years filled in after decryption |
| A leak test | Fails the build if any `detail` value appears outside the ciphertext |
| A different repository arrangement | Clear data can no longer be committed to a public repository. Either the source moves to a private repository and the workflow pushes only the built output to a public one (the simpler route; needs a deploy key or a paid plan), or the data is committed only in encrypted form |

**The honest consequence.** Everything committed before that day stays readable in the public history, in forks and in any copy. Adding access control later protects only people and facts added or changed afterwards. To do better the repository would have to be deleted and recreated without its history, which still does not recall forks, clones, search-engine caches or web archives. If the owner expects to want names-only later, the cheapest moment to decide is before the first real sync.

**What migration to a private source repository would involve.** Create a private repository and push the current tree as a fresh first commit. Create a new public repository that holds only the built site, with a write deploy key stored as a secret in the private one. Move the secrets and the script token. Point Pages and the custom domain at the new public repository. Delete the old public repository. On GitHub Free, Actions time for private repositories is metered (an included amount of 12 US dollars a month, about 2,000 minutes on the standard Linux runner at the published rate), so the hourly safety-net run would go back to daily.

**One password for the website and the visualiser (D25).** This part is written to agree with plan 01 section 9.14, which describes the visualiser's side. Access control only makes sense on both tools at the same time: whatever one shows in clear, the other cannot hide.

- *Two mechanisms.* The website would derive a decryption key in the browser from the password and decrypt a public ciphertext, which anyone can download and attack offline without limit. The visualiser would check the password on Google's servers against a salted, iterated hash kept in the script's properties, with rate limits, and release the detail fields for a signed session token.
- *The password.* The rule of plan 01: at least four unrelated words or 14 characters, not a family name, a village name or a year. Both tools normalise the same way: NFKC, then removal of leading and trailing spaces; case matters. Because of the website's offline exposure, a generated passphrase is strongly advised.
- *Rotation, one procedure for both tools, in this order.* (1) Choose the new password. (2) Website: store it as the Actions secret by hand in the repository settings, then run the rotation workflow, which writes a new salt, rebuilds and publishes a new bundle; wait until the published site accepts the new password. (3) Visualiser: "Family tree", then "Set the family password", typed twice; it writes a new salt, hash and token secret and ends every open session. (4) Tell the family the new password through a private channel.
- *Why not one menu action for both.* The menu action cannot set the website's secret: writing a GitHub Actions secret needs encryption with the repository's public key, which Apps Script has no built-in function for, and a token allowed to write secrets, which the ping token is not. The website step stays manual.
- *What rotation achieves.* It limits future access. Old ciphertext, in the public history and in any copy, stays readable with the old password.

**Corrections of the mother, later and for both tools together.** Version 1 applies only the first-wife rule, with the "assumed" mark, in both tools (D14). Two refinements were considered and removed: reading a note line that names the mother, and a file of union corrections. They can only come back for both tools at once, or the tools would show different mothers. A corrections file would have to be published by the website at a fixed address, keyed by person key (4.7), so that the visualiser can read it; a note-line rule would have to be written into the shared parser and into plan 01.

**A hide list, also later.** Take-down handling is out of scope in version 1 (D26). If it is wanted, the simplest form is a list of people that the sync removes, with their descendants, right after parsing and before anything is written. In a public repository the list itself must not be a committed file, so it would be an Actions secret. It only fully works for people hidden before their first publication.

**What version 1 already does to keep this cheap.** Field classes in the schema, a head component that uses `name` fields only, and no dependence of pages on where the data is stored.

### 7.8 Later, optional: restricting the workbook and the authenticated fetch

The workbook stays open to everyone with the link for now (D24), so none of this is scheduled. It becomes necessary on the day the owner decides to restrict the workbook's sharing, because the anonymous export then returns a sign-in page. It must be done **before** the restriction. If the restriction happens first, the sync fails safely (3.2) and the site stays at its last good state until this step is done. Effort: 1 to 1.5 days.

**Two ways to fetch with authentication were compared.**

| | Service account with viewer access (chosen) | Bound script exports and hands the file to the workflow |
|---|---|---|
| How | A Google Cloud service account is added to the workbook as Viewer. Its key is the Actions secret `GOOGLE_SA_KEY`. The workflow calls the Drive API `files.export` with the xlsx type | The script, running as the owner, downloads the export and delivers it to GitHub |
| Delivery | The workflow fetches by itself | The file is about 440 KB, far more than a dispatch payload can carry (the exact payload limit was not looked up). The script would have to commit the file through the GitHub contents API, which needs a token with "Contents: write" inside the script, and would put the raw workbook, with its `Read_ME` tab, draft tabs and register numbers, in a public repository. The only way around that is encrypting the file first, which this version avoids |
| Self-sufficiency | Scheduled, manual and retried runs all work without the script | Every run depends on the script having delivered a file first |
| Credentials | One read-only Google key in GitHub. The script's GitHub token stays at "Actions: write" | A write token for code and data sits in the script. The script also needs a broader Drive scope |
| Setup | A Google Cloud project, the Drive API enabled, a key, one share entry. About 30 minutes, once | No Google Cloud project |
| Limits | `files.export` is capped at 10 MB of exported content. The workbook is 0.44 MB | The Apps Script file object does not offer conversion of a Sheet to xlsx. It would need an authenticated request to the export address from the script, which was not verified |
| Visible to the owner | The service account's address appears in the workbook's share list | Nothing |

Decision: the service account. The workflow stays the single actor that reads the workbook, writes data and publishes, the raw workbook never touches the repository, and the token held by the script stays as weak as possible. A keyless variant (GitHub's workflow identity federated to Google, no stored key) is a possible later hardening and is not planned.

Choice: the service account. The workflow stays the single actor that reads the workbook, writes data and publishes, the raw workbook never touches the repository, and the token held by the script stays as weak as possible. A keyless variant (GitHub's workflow identity federated to Google, no stored key) is a possible further hardening.

**Cut-over, in this order.** `config/site.yaml` gains `fetchMode: anonymous | service-account` and the workflow gains the input `compare_fetchers`.

1. Create the service account and key, share the workbook with it as Viewer, add the secret `GOOGLE_SA_KEY`.
2. Run the workflow with the input `compare_fetchers: true`. It downloads through both paths and compares the semantic hash (below) and the per-tab counts. They must be identical. This proves the authenticated export carries the same merged ranges, notes, links and named ranges.
3. Set `fetchMode: service-account`, commit, and let it run for a few days.
4. The owner restricts the workbook's sharing.
5. Run the workflow once more and confirm a normal result. A check asserts that the anonymous address now returns a sign-in page.

After the cut-over the spreadsheet id opens nothing for strangers, and `sheetLinks: true` may be switched on so that the data check links to cells (2.4).

---

## 8. Implementation phases

General rules for the engineer:

- Before starting, confirm with the owner whether this work belongs to an existing ticket and agree on a branch name, following the owner's usual workflow.
- Work test-first. Each phase ends with its verification, and nothing later starts before it passes.
- The project directory `/Users/anthonyt/Git/perso/family-tree` is not yet a git repository and contains the real workbook and its HTML export. The remote will be **public**. The `.gitignore` must exclude both before the first commit, and the first push is checked file by file.
- Real data reaches the repository only through the sync, never by hand.
- "Staging" below means a second, throwaway repository with its own Pages site, fed from a copy of the workbook or from the synthetic workbook, so the workflow can be exercised without touching the real site.
- Load the design skill of 6.2 before any interface work, and run its review commands at the end of phases 8, 9 and 10.

### 8.1 Repository layout

```
family-tree/
  plans/
  package.json  tsconfig.json  astro.config.mjs  vitest.config.ts
  PRODUCT.md  DESIGN.md                 written with the design skill from section 6
  .github/workflows/sync.yml  ci.yml
  config/
    workbook.yaml                       tabs: export name, role, slug, family label, gid (no spreadsheet id)
    colors.yaml                         hue ranges
    site.yaml                           metaDetail, productionDomain, showDraftArabic, sheetLinks
  shared/
    search/                             the shared rules of plan 01 section 6.15, unchanged: keys, query reader, scorer, equivalents.json, countries.json, tests
  sync/
    cli.ts
    fetch/      anonymous.ts
    xlsx/       reader.ts  theme.ts  refs.ts
    parse/      familyTab.ts  note.ts  date.ts  nameCell.ts  linksTab.ts  namesAr.ts  resolveLinks.ts  colour.ts
    text/       sanitise.ts
    normalize/  build.ts  unions.ts  order.ts  serialize.ts
    identity/   fingerprint.ts  match.ts  mint.ts  idMap.ts
    diff/       diff.ts  report.ts
    validate/   rules.ts
    apply/      gitApply.ts  hold.ts
  site-build/
    searchRecords.ts  withheldCheck.ts  verify.ts
  src/                                  Astro site
    content.config.ts
    lib/        graph.ts  fields.ts  names.ts  paths.ts
    client/     search/ (worker.ts  maps.ts  combobox.ts)  tree/  sheet.ts
    i18n/       languages.ts  utils.ts  en.json  ar.json
    layouts/    BaseLayout.astro
    components/ Header  BottomBar  Sheet  SearchField  LanguageSwitcher  SEO  PersonLine  OutlineTree  TreeIsland  DetailsPanel  ResultList
    pages/      index.astro  404.astro  [lang]/...
    styles/     tokens.css  global.css
  public/fonts/  public/robots.txt  public/manifest.webmanifest
  apps-script/                          watcher, menu items and token handling for the shared bound script, README.md
  data/                                 see 4.1
  fixtures/synthetic/                   hand-built and generated workbooks
  fixtures/search/                      shared pseudonymised test cases (the real cases stay in local/)
  tests/        unit/  snapshot/  pipeline/  site/  search/
  tools/        anonymise.ts
  .gitignore                            Barhalioun_Families.xlsx, Barhalioun_Families_HTML/, local/, dist/, node_modules/
```

The local workbook file and its HTML export stay on the engineer's machine and are never committed (4.4).

### 8.2 Phases

**Phase 0. Bootstrap (half a day)**

1. `git init`, `.gitignore` as above, create the **public** remote, push an empty skeleton. Check that the push contains no workbook file.
2. Apply the repository settings of 4.5: fork pull request approval, read-only default token, the ruleset on `main`, Pages source "GitHub Actions".
3. Create `package.json` (npm, Node 22 or later), TypeScript strict, Vitest, the directory layout, `config/workbook.yaml` from 1.1, `config/colors.yaml` from 3.4.
4. Add the secret `WORKBOOK_ID`.

Verification: `npm test` runs. No secret value and no workbook file is in the repository. A test pull request from a fork runs `ci.yml` without secrets.

**Phase 1. Fixtures and xlsx reader (1 to 2 days)**

1. `tools/anonymise.ts`: reads a real `.xlsx` and writes a structurally identical one with deterministic pseudonyms drawn from a public list of common given names, shifted years and placeholder note text. Styles, merged ranges, links, defined names and note structure are preserved. Commit the result as `fixtures/synthetic/full.xlsx`. Tests then do not depend on the live workbook.
2. Hand-built small workbooks for edge cases: two roots, off-legend colours, stale direct link, pseudo-external link, note variants including `S1`/`S2`, unnamed cell, `?` placeholder, tab with `/` in its name, a `Names_AR` tab, Arabic and mixed-direction text with joiners and marks.
3. `sync/xlsx/reader.ts` and `theme.ts`.

Verification: unit tests on the small fixtures. On the real workbook, run locally: 15 tabs, 127 defined names, per-tab counts of merged ranges and links equal to the table in 1.1.

**Phase 2. Family tab, name, note, date and colour parsers (2 to 3 days)**

Table-driven tests built from the patterns of 1.4 and 1.5, including `YYYY/N`, day-first dates, "Single" and "Young", `S1`/`S2`. Hue classification with the colours of 1.3.

Verification: on the real workbook, 2,016 named people with the per-tab numbers of 1.1, 0 span overflows, at least 1,590 notes fully parsed, every extra shade classified as in 3.4, 0 exceptions.

**Phase 3. Link resolution and Links tab (1 to 2 days)**

Verification: 116 links in family tabs classified as 91 named, 21 direct, 4 pseudo-external. All 4 pseudo-external links resolve. Repaired and unrepaired stale links are printed and reviewed by hand once against the sheet. Each of the 78 links of the Links tab is resolved or listed. The two blocks of the Links tab join on the register number, and no register number appears in any output file.

**Phase 4. Sanitiser, shared search rules, canonical model, normaliser, validation (3 to 4 days)**

1. `sync/text/sanitise.ts` with the tests of 3.6.
2. `shared/search/`: take it from the visualiser if that exists already, otherwise write it exactly to plan 01 section 6.15 with its tests.
3. Types and Zod schemas of 2.2 with the field classes of 2.1, `unions.ts` (D14, D15), `order.ts` (D16), deterministic `serialize.ts`.
4. `validate/rules.ts` and the data-check report with tab and cell references as text.

Verification: sanitiser tests green, including idempotence and the no-op check on real data. The shared module's own tests pass. Property test "serialise, parse, serialise gives identical bytes". Golden report for the synthetic workbook. The real report is read once with the owner to calibrate severities.

**Phase 5. Identity (2 to 3 days)**

Scenario tests, each built by editing a synthetic workbook programmatically: insert a row above, add a child, reorder siblings, correct a spelling, rename with a register entry present, move a subtree to another parent, move it to another tab, delete and re-add, two siblings with the same name, rename a tab.

Verification: in every scenario except true additions and deletions, all identifiers are unchanged. The first import run twice from scratch yields identical identifiers. The path key of every person comes from the shared `pathKey()` of `shared/search/personKey.ts`, not from code of the website's own, and is stored in the identifier map as `pathKey` (4.7). `pathKey` is unique within each tab, on the pseudonymised fixture and on the real workbook. A unit test runs `personKey()` on the two test values of plan 01 section 2.8 (`123/adam~0/nouh~1` gives `w7abrdcwlaj3`; `123/adam~0/_~0` gives `tk7kxine4jpf`), which are to be confirmed by that first run.

**Phase 6. Diff and report (1 day)**

Verification: each scenario of phase 5 yields exactly the expected change classes. A row insertion yields only `layout.only`.

**Phase 7. Apply and workflow (2 to 3 days)**

1. `apply/gitApply.ts` (write files, commit, push with one rebase retry), `hold.ts`, dry run, the `deployed` tag logic, the monthly heartbeat.
2. `.github/workflows/sync.yml` with a stub build that publishes a one-line page, so the whole flow is exercised before the site exists, including the address values from the Pages configuration step (5.11). `ci.yml` runs tests on pull requests without deploying.
3. The fetcher's fixed error messages and `site-build/withheldCheck.ts` (4.5).
4. A local harness for pipeline tests: a temporary bare git repository plays the remote, and an environment variable `SYNC_CRASH_AT=<step>` makes the process exit abruptly at a named step.

Verification:

- **Idempotency:** run twice on the same file. The second run makes no commit and requests no deploy.
- **Atomicity:** for each crash point (after fetch, while writing canonical files, before commit, after commit and before push, after push and before deploy), kill the process, then check that the remote head is either entirely the old commit or entirely the new one, and that the next normal run converges to "new data committed and deployed" without manual action.
- **Concurrency:** start the real workflow three times in quick succession. Observe one running, one waiting, one cancelled, and a single data commit.
- **Gate:** a workbook with a missing family tab leaves canonical data untouched, updates only the check report, and ends as failed.
- **Access lost:** a fetch that returns a sign-in page or an error changes no data, adds the single dated entry to the check report, and fails the run. A second failing run makes no further commit.
- **Hold:** with `data/HOLD` present, a changed workbook produces no data commit.
- **Rollback rehearsal:** revert a data commit with a hold, see the old data deployed, release the hold, see the new data return.
- **Withheld values:** the spreadsheet id is absent from the working tree, the built site and the log of a deliberately failing fetch (read by hand once).

**Phase 8. Site skeleton and design system (3 to 4 days)**

1. Minimal Astro 7 project with Tailwind 4, confirming the toolchain builds (fallback to Astro 6 if the Tailwind plugin is not compatible).
2. Install the design skill, write `PRODUCT.md` and `DESIGN.md` from section 6, set up `tokens.css`, fonts and the base layout.
3. Copy and adapt from `danysbees`: i18n helpers, language switcher, SEO component.
4. `content.config.ts`, `lib/graph.ts`, `lib/paths.ts` with the `url()` helper, then the routes of 5.4 in this order: person page with all fields, the `/go/` page and `person-keys.json` (4.7), family page with outline tree, home, branches, browse pages, check page, 404.
5. Sitemap, canonical and `hreflang` links, the `Person` structured-data block, `robots.txt`.

Verification: build from synthetic data. Page-count test. HTML validation. axe checks on five page types in both languages. Screenshot comparison of one person page in `en` and `ar`. Digit test (no Arabic-Indic digit in the Arabic build). Dictionary lint. **Base-path test:** the site built with a project base path and with `/` both pass the link checker (5.11). Titles and descriptions follow `metaDetail` in each of its three values. The indexing rule of 5.8 under both origins. The automated viewport checks of 5.12 on every page type, the measured font sizes against the budget, and the manual phone checklist lines that apply. Design review with the skill's critique and audit commands, findings fixed or recorded. Contrast check of every token pair of 6.5.

**Phase 9. Search (3 to 4 days)**

1. `site-build/searchRecords.ts`: core and notes records.
2. `client/search/`: worker, the key maps and candidate collection of 4.7 around the shared scorer, the combobox field in the header, the results page with filters and deep links, the keyboard shortcut, the phone layout of 6.17.
3. The shared test cases: the committed pseudonymised set in CI, the real set locally.

Verification: the shared cases meet the pass marks of plan 01 section 6.15. Size and timing budgets on a 3,000-person synthetic set. Browser tests: typing in Latin and in Arabic on both language versions, filters, deep link reload, "Show in the tree", keyboard-only use, live region announcements checked with a screen reader once by hand, the viewport checks and the manual phone checklist of 5.12.

**Phase 10. Interactive tree and details panel (5 to 6 days)**

`TreeIsland` with the entry, connector, band, overview map and focus design of section 6, built for touch first (6.17): gestures, the bottom sheet, the control cluster, the phone first view, the list toggle, drawing only what is on screen. Then right-to-left mirroring, keyboard navigation, deep links, the share button, print and save of a branch.

Verification: browser tests: the largest synthetic family renders, collapse and expand work, focus and dimming work, mirrored layout in Arabic, a deep link from a search result opens centred on the person, bundle sizes within 5.10, the performance targets, viewport checks and manual phone checklist of 5.12 in both languages. Design review as in phase 8.

**Phase 11. Bound script: watcher, menu and `Names_AR` (2 days)**

Coordinate with plan 01, which uses the same bound script project and the same tab.

1. In the shared bound script project: menu items "Update the website now" and "Set the website token", the time-driven watcher of 4.2, the failure email to the owner. The `Names_AR` generator belongs to plan 01 and is not duplicated.
2. `sync/parse/namesAr.ts` implementing the contract of 3.7, with tests for every row of its status table, phrase matching, duplicate keys and a missing tab.
3. Instructions for the owner: create the fine-grained token with the scope of 4.2, paste it once, install the trigger, authorise.
4. Measure on a copy of the workbook: does the last-modified time move on a value edit, a note edit, a colour change and a row insertion.

Verification: an edit of a note in a copy of the workbook reaches a staging deploy within 15 minutes without anyone touching GitHub. "Update the website now" starts a run within seconds. A revoked token produces the failure email and the hourly run still syncs. Changing one `arabic` cell in `Names_AR` changes exactly the people who carry that word, and they are found by an Arabic search.

**Phase 12. Launch on the `github.io` address (1 to 2 days)**

1. First real sync. The owner has confirmed that everything becomes public and stays in history (D4, D5).
2. Review of the site and of the data-check page with the owner.
3. Run the real search cases locally against the first real data. Going through the failures, the equivalent names and the countries with the owner is optional and does not block the launch.
4. Confirm that every page carries `noindex` and that no sitemap exists (D28).
5. The full manual phone checklist of 5.12 on two real phones.
6. Short operations page in the repository: read the data check, run a dry run, roll back and hold, renew the script token, never re-run with debug logging.

**Phase 13. Suggestions and one-click review (8 to 10 days)**

Wanted by the owner (D22). It starts only after the launch of phase 12 and after plan 01's write restriction has been changed as described in 7.6. Part B begins with the spike; nothing else of part B is built before the spike has been read.

Part A, form (about one day):

1. The owner creates the Google Form of 7.6 with a private response spreadsheet, the four kinds of suggestion (person, marriage link, correction, Arabic spelling), the family question with validation, and the field limits.
2. Add the form address and field identifiers to `config/site.yaml`, and the link, assembled in the browser, to the details panel and the person page.
3. The automatic pause.

Verification: the link opens the form with the person prefilled. The built HTML contains no form address. A test response arrives in the private spreadsheet. A wrong answer to the family question cannot be sent. Sixty scripted test responses trigger the pause and the email.

Part B, review and apply (5 to 7 days), coordinated with plan 01 because it lives in the same bound script:

1. **Spike on a copy of the workbook** for the four unverified behaviours listed in 7.6. Decide between full one-click apply and the guided-placement fallback for row insertion.
2. Locator resolution using the shared tree parser. Plan builder that returns steps with inverses and the preview text.
3. Executor with lock, validation, journal, rollback, structure check, audit columns. "Undo last apply". The Arabic-spelling operation, which needs none of the tree machinery, is built first and can be released on its own.
4. Sidebar: suggestion with editable fields, live branch view, preview, Accept, Reject, Skip, Accept all remaining, and the "Probably not genuine" group.

Verification, all on a copy of the real workbook kept as the test fixture:

- One case per insertion shape: first child of a childless person; child of a parent whose merge ends in the middle of its ancestors' spans; child of a parent that is in the last rows of every ancestor up to the root (every ancestor merge must be extended); parent in the last data row of the tab; parent that carries a named range (the range must grow); a parent inside row groups in the largest tab; fixed-range links pointing below the insertion row (they must still point at the same person); filling a placeholder.
- Marriage link with an existing named range, with a new named range, inside the same tab, and refused cases.
- Note-line and name corrections leave the rest of the note byte-identical.
- An accepted Arabic spelling changes exactly one row of `Names_AR` (or appends one), sets its status to `ok`, touches no family tab, and reaches the site through the normal sync.
- Duplicate warning, moved-branch detection, ambiguous lineage path.
- Undo after each case restores the tab: the raw dump of the tab (cells, fills, merges, notes, links, named ranges) is identical to the dump taken before.
- Injected failure after each step: the dump after automatic rollback is identical to the dump before.
- **After every successful apply, export the copy and run the sync parser on it: zero violations of the structure rule, person count increased by exactly one for an added person and unchanged otherwise, all previously resolvable links still resolve to the same people.**
- The apply functions refuse to run when called from the visualiser's web page.
- End to end: accept a suggestion in the copy, and the staging site shows the new person after the normal ping and sync.

**Phase 14. Custom domain and indexing (half a day, when the owner has chosen the domain)**

The steps of 5.11, which include switching indexing on. This phase is independent of phase 13 and can come before or after it.

Verification: the checks of step 7 and step 8 of 5.11.

Later, not scheduled: access control (7.7), a hide list (7.7), restricting the workbook with an authenticated fetch (7.8), person-centred cross-family view, GEDCOM export from the canonical data, offline reading, a custom form through an Apps Script web app.

Total: roughly **35 to 45 working days** for one engineer: 27 to 35 for phases 0 to 12 and 14, and 8 to 10 for phase 13.

### 8.3 Test strategy summary

| Layer | Tests | Data |
|---|---|---|
| Parsers (references, name cell, note, date, colour hue) | Table-driven unit tests | Inline strings |
| Sanitiser | Per-operation and per-script cases, idempotence property, raw preservation, lint mode | Inline strings in both scripts |
| Shared search rules (4.7) | The module's own tests, identical in both tools | Inline and shared fixtures |
| Reader and tab parser | Snapshot tests of the raw tree | Synthetic workbooks |
| Real-data regression | Counts: people per tab, links per kind | The engineer's local copy of the workbook, never committed. In CI the committed canonical data is checked against its schemas instead |
| Identity and diff | Scenario tests by programmatic edits | Synthetic |
| Pipeline | Idempotency (two runs, no second commit), atomicity (kill at each step, remote is old or new, next run converges), hold, gate, access lost, dry run writes nothing | Synthetic, temporary bare remote |
| Withheld values | Spreadsheet id and sheet addresses absent from tree and site; fetcher errors print fixed messages only | Synthetic, and the real run |
| Search | The shared test cases and pass marks of plan 01 section 6.15, size and timing budgets, combobox behaviour | Pseudonymised in CI, real cases locally only |
| Phones (5.12) | Viewport matrix: no sideways scroll, target sizes, text sizes, sheet states, search with keyboard, performance targets under the reference conditions; manual checklist on two real phones | Synthetic, staging |
| Site | Build, page counts, link check and indexing rule under both addresses, HTML validation, axe, direction screenshots, digit test, bundle budgets, dictionary lint, metadata per `metaDetail`, design detector | Synthetic |
| Workflow | Concurrency, schedule, dispatch from the script, rollback rehearsal, fork pull request without secrets | Staging deploy |
| Suggestion apply (phase 13) | Each insertion shape, links, corrections, Arabic spellings, undo, injected failures, structure rule after every apply | A copy of the real workbook |

---

## 9. Risks, rejected alternatives, open questions

### 9.1 Risks

| Risk | Likelihood | Effect | Mitigation |
|---|---|---|---|
| The owner or a relative later regrets that personal details are public | Medium | The details stay in git history, forks, caches and archives, and from the custom domain on in search results with full detail in titles and descriptions | Decided and confirmed by the owner (D4, D5, D27). Indexing starts only with the custom domain (D28). Later access control covers later changes only (7.7) |
| The spreadsheet id leaks through a log or an error message while the workbook is open by link | Low | Whoever finds it can read the whole workbook, including what the site does not show | A secret, fixed fetch error messages, no debug re-runs, the withheld-values check (4.5). Ends only if the workbook is restricted (7.8) |
| The workbook is restricted without the step of 7.8 | Low | The sync stops | It fails safely: last good site stays, the data check says why, GitHub notifies the owner (3.2) |
| A pull request from a fork tries to reach secrets or change the workflow | Low | Token or key exposure | No secrets for forks, no privileged pull request triggers, approval for outside contributors, read-only default token (4.5) |
| The owner changes the layout convention | Medium | Wrong or missing people | Layout rule E05, colour reporting, new-tab detection, mass-delete gate, data kept at the previous commit, data-check page |
| Notes stay free-form, especially in the largest tab | Certain | Some dates or spouses not extracted as fields, so not filterable | Tolerant parser. The raw note is always shown and its words are searchable |
| Wrong identity match after a heavy reorganisation | Low to medium | A page shows another person's history, indexed links point to the wrong person | Conservative rules, decision log, pins, retired identifiers revived on undo |
| Children attributed to the wrong wife | Certain in some cases | Wrong mother shown | Marked as assumed in both tools (D14). Corrected in the sheet. Overrides are a later item for both tools together (7.7) |
| Wrong Arabic names from drafts, with no reviewer | High at launch | Misspelt names in public | Owner decision D17. Drafts are marked. Anyone with edit access corrects `Names_AR`; relatives correct through the form (7.6). Nothing is indexed before the custom domain |
| The tree is unusable on a small phone for the largest family (754 people) | Medium | Phone visitors give up | Phone first view, list view as default on phones, drawing only what is on screen, targets and a manual checklist on real phones (6.17, 5.12) |
| Search returns the wrong person first, or misses a spelling | Medium at first | The main way into the site fails for someone | The shared rules and test cases of plan 01 section 6.15 with their pass marks, browse pages as a second way in (4.6, 4.7) |
| The scheduled workflow is disabled after 60 days without repository activity, or the script token expires | Medium | Slower updates | Three independent triggers, monthly heartbeat, failure email, GitHub's own warning email |
| Toolchain incompatibility (Astro 7, Vite 8, Tailwind plugin) | Low | Delay in phase 8 | Minimal build first, fallback to Astro 6 |
| Readers' comments in the shared workbook end up in exported notes | Unknown | Third-party text published | Only notes on person cells are read. Checked with a test comment in phase 11 |
| The same person appears in two tabs | Unknown | Duplicate people | Not detected automatically in version 1. A later data-check rule can list candidates with the same lineage name and birth key |
| Addresses change at the move to the custom domain | Certain | Links shared in chats before the move point to the temporary address | Nothing is indexed under the temporary address (D28). One address source, tests under both addresses (5.8, 5.11). Whether GitHub redirects the old address is noted at the switch |
| The public form attracts spam | Medium | The owner's time | Family question, link assembled in the browser, automatic pause, bulk reject (7.6) |
| The bound script now writes to family tabs, and one-click apply could damage one | Low after the spike | A branch attached to the wrong parent | Preview, lock, validation, journal with automatic rollback, structure check after every apply, undo, tests on a copy. Fallback to guided placement if the spike fails |
| The design drifts back to a generic look during implementation | Medium | Owner requirement D20 missed | `DESIGN.md` as the reference, skill reviews at three phases, the detector in CI, the list of 6.16 |

### 9.2 Rejected alternatives

| Alternative | Reason for rejection |
|---|---|
| VPS with Docker and a reverse proxy | Owner decision D1. It would give real access control and remains a later option |
| A private source repository with a public output repository | Not chosen for now (D1). Sketched in 7.7 as the migration path |
| Names-only public view with an encrypted bundle behind a shared password | Removed from version 1 by owner decision (D4, D5). Sketched in 7.7 |
| Committing raw workbook snapshots or the `.xlsx` | They contain tabs and numbers the site does not show (4.4) |
| An authenticated fetch now | The workbook stays open by link (D24). Kept as an optional later step (7.8) |
| Names-only titles and descriptions | The owner chose full detail (D27) |
| Indexing the temporary `github.io` address | The owner chose to wait for the custom domain (D28) |
| Custom font subsetting and preloading | The owner asked for the simplest option (D29). Packaged files with `swap` meet the targets, because fonts never delay text |
| A review gate for Arabic spellings before launch | No reviewer is available (D17) |
| A hide list in version 1 | Take-down handling is out of scope for now (D26) |
| Links from the data check to sheet cells | They contain the spreadsheet id, which opens the whole workbook until it is restricted (4.5) |
| The spreadsheet id as an Actions variable or in a config file | Variables and files are public in a public repository |
| Reading CSV exports per tab | Loses merged ranges, colours, notes, links and named ranges |
| Hashing the downloaded file to detect changes | The export bytes differ between two identical downloads (verified) |
| `repository_dispatch` for the ping | Needs "Contents: write" on the token. `workflow_dispatch` needs only "Actions: write" |
| On-edit Apps Script trigger as the only trigger | Not verified to fire on note and colour edits |
| The bound script exporting the workbook and committing it | Puts a write token in the script and the raw workbook in a public repository (3.2) |
| Token in script properties or in a cell | Readable by other editors of the workbook |
| Rendering pages on request from Google | Depends on Google at view time, no atomic good state, impossible on static hosting |
| SQLite as the store | No reviewable diff, history to build by hand, no benefit at this size |
| An off-the-shelf spreadsheet library as reader | The npm build of SheetJS dates from 2022 and ExcelJS from 2023. A 300-line reader on two small maintained dependencies covers the narrow need |
| A translation service for Arabic names | It translates meanings, which is wrong for names. Excluded by the shared `Names_AR` contract |
| MiniSearch, Pagefind or Fuse.js as the search | None can produce the tiers, weights and lineage-order bonus of the shared search rules (4.7) |
| A search server or hosted search service | Not needed at 3,000 people, and it would send queries about relatives to a third party |
| A service worker for offline reading in version 1 | Stale copies of a site that changes with every sync. A manifest is included; offline reading can be added later (5.12) |
| family-chart as the main tree | Its default visual language is the one D20 rules out, and large-family and right-to-left behaviour are unverified |
| Colour to show sex | The two design drafts disagreed on the colours, and shape alone is enough (6.3) |
| Blanket removal of zero-width and direction characters | Breaks correct Arabic and mixed-direction text (3.6) |
| A Submissions tab inside the workbook, or suggestions as GitHub issues | Contributors' details would be exposed (7.6) |
| Applying suggestions with no preview, journal or structure check | A mistake in span arithmetic would silently reattach a branch. The apply of 7.6 is always previewed, journaled and checked |

### 9.3 Open questions for the owner

None of these blocks the work. Each has a default that the plan uses until the owner says otherwise.

Not yet answered by the owner:

1. **Light green and yellow cells.** A few person cells have a fill that is not in the tab's legend (for example `D9EAD3`). Do these colours mean something? Default: no meaning; the cell is classified by hue where possible, otherwise sex is "not recorded", and every such cell is listed in the data check (D13).
2. **Red register numbers in the Links tab.** Some numbers there are in red. Does red mean something? Default: no meaning. The numbers are join keys only and are not published in any case (D19).
3. **"Kids from S2" and similar wording in notes.** How reliable is such wording as a statement of who the mother is? Default: the text is shown as written and is searchable, but it does not move children; all children stay attributed to the first wife and are marked "Mother assumed to be the first wife" (D14). Version 1 has no override in either tool; a correction is made in the sheet.
4. **Register entry numbers of births (D10).** Should they be public and searchable? Default, following D4: yes. The Links tab "Official R#" numbers stay unpublished.

Smaller points, with defaults:

5. **Symbols without colour.** Sex and role are shown by shape and words only (6.7). The sheet's blue, pink, yellow and orange are not reproduced.
6. **Notes as displayed.** Shown in the sanitised display form (invisible characters, quote and dash shapes, edge spaces normalised), not byte-exact (3.6).
7. **Other words after `D`.** Besides "Single" and "Young", the notes use a war abbreviation, "baby", "around" and others. They are shown as written and get no defined meaning.
8. **Outside spouse names.** The name in the small spouse box is cut at the first digit or bracket of the `S` line. Remark-like values such as "Unknown" are shown as they are.
9. **Two-surname tabs** keep their combined label (A2). **No raw workbook snapshots** in the repository (A5).
10. **Custom domain.** Which domain, and subdomain or apex (5.11)? Needed only for phase 14.
11. **Suggestion form details (phase 13).** Which question guards the form, and which contact details contributors give. Needed at the start of phase 13.
12. **Token upkeep.** The script emails the owner about once a year to renew a GitHub token.
13. **Optional review session.** The shared tables of equivalent names and of countries, and the failing real search cases, can be gone through with the owner once. Not required.

### 9.4 Things that could not be verified, and points not feasible exactly as stated

Not feasible exactly as stated:

- **Offline use.** Repeated visits and searches are served from the browser cache, and the site can be added to a phone's home screen. Reading visited families without a connection is not included: it needs a service worker, which is not cheap for a site that changes with every sync (5.12).
- **Filter "living or deceased".** The sheet records only who has a `D` entry. The filter is "marked deceased" or "not marked deceased".
- **A check that scans the workflow log for withheld values.** A run cannot read its own log. The rule is enforced in the fetcher's error handling and its tests (4.5).
- **"Shown exactly as in the notes"** and **the sanitiser** pull in slightly different directions. The plan applies the display form by default and offers a byte-exact switch (question 6).
- **One menu action that rotates the password for both tools.** Not possible: Apps Script cannot write a GitHub Actions secret. The joint procedure of 7.7 and of plan 01 section 9.14 has one manual website step and one menu action, in a fixed order.
- **Findable from a web search** applies only from the custom domain on, by the owner's decision to hold indexing until then (D28).
- **Unpublishing.** Nothing committed to a public repository can be reliably withdrawn.

Not verified:

- That the outputs of the Pages configuration step follow a custom domain setting as expected (5.11), and whether GitHub redirects the old project address after a custom domain is set.
- Whether a commit made by the workflow token counts as repository activity for the 60-day rule on scheduled workflows.
- Whether a ruleset on a personal repository can require pull requests for people while letting the workflow token push.
- How GitHub rounds job durations, and the payload size limit of a workflow dispatch. Neither matters for the chosen design.
- How long Pages deployment artifacts are kept (affects only the quick rollback) and how long Pages lets browsers cache HTML.
- That the workbook's last-modified time changes on note and colour edits, and whether Apps Script edit or change triggers fire on them.
- Whether fine-grained tokens can be created without an expiry date.
- Rate limits of the anonymous export endpoint.
- That `files.export` through a service account yields the same content as the anonymous export. The cut-over of 7.8 compares them, if it is ever done.
- How Google exports threaded comments (as opposed to notes) into the `.xlsx`.
- The exact Astro version resolved in `danysbees` and the compatibility of the Tailwind Vite plugin with Astro 7.
- Whether safe-area inset values reach a page inside the Apps Script frame (6.17).
- The performance targets of 5.12, which are goals until measured on a real phone.
- The licences of the four typefaces and the sizes of their packaged files, and the contrast ratios of 6.5, which were estimated by hand.
- That web fonts load inside the Apps Script frame (plan 01 checks this).
- The visual details of the genealogy viewers used as references. They were assessed from descriptions and documentation, not by inspecting their interfaces.
- Star counts and current contents of the design skill repositories beyond what their pages showed.
- That the website's path key and sanitised strings equal those of plan 01 for every person (4.7). Compared by reading only. The shared person address of 4.7 depends on it.
- Whether `Session.getActiveUser()` identifies the caller in a web app that runs as the owner. Phase 13 does not depend on it: the one-time value handed to the sidebar is the fallback (7.6).
- Google Forms details used in 7.6: response validation by pattern, the sign-in requirement, and closing a form from a script.
- For the one-click apply of 7.6: how `merge()` behaves on a range covering an existing merge plus an empty cell, what an inserted row inherits (formatting, row group), whether a named range grows when a row is inserted directly after it, and whether the named-range id from the advanced Sheets service is the one used in `#rangeid` links. These are the spike at the start of phase 13 part B.
- The legal framework for publishing personal details of living people.

---

## 10. Sources

Local:

- `/Users/anthonyt/Git/perso/family-tree/Barhalioun_Families.xlsx` and two downloads of the live workbook taken on 2026-12-12 (semantically identical, since deleted from the scratch directory).
- `/Users/anthonyt/Git/perso/family-tree/plans/01-sheets-visualiser-plan.md`, sections 6.13 (the shared `Names_AR` contract), 6.15 (the shared search rules), 2.8, 6.11, 6.12, 6.14 and 7 (its design draft, merged into section 6 here).
- `/Users/anthonyt/Git/perso/danysbees`: `package.json`, `astro.config.mjs`, `tsconfig.json`, `src/content.config.ts`, `src/i18n/*`, `src/layouts/BaseLayout.astro`, `src/styles/global.css`, `src/components/ProductCard.astro`, `.github/workflows/deploy.yml`, `README.md`. Repository visibility read with the local GitHub client: public.
- Directory listings of the sibling projects under `/Users/anthonyt/Git/perso`.
- Package versions and licences from the npm registry on 2026-12-12: astro 7.5.1, @astrojs/sitemap 3.7.8, tailwindcss 4.3.5, pagefind 1.6.0, minisearch 7.2.0, fuse.js 7.5.0, d3-hierarchy 3.1.3, d3-zoom 3.0.1, family-chart 0.9.0, topola 4.1.0, fflate 0.8.4, fast-xml-parser 5.12.1, zod 4.6.7, vitest 5.1.2, exceljs 4.4.0 (2023), xlsx 0.18.5 (2022).

GitHub:

- Pages limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Creating a Pages site (Free requires a public repository): https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- Visitor IP logging: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- Events that trigger workflows (schedule, `workflow_dispatch`, `repository_dispatch`): https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- Repository dispatch endpoint: https://docs.github.com/en/rest/repos/repos#create-a-repository-dispatch-event
- Permissions required for fine-grained tokens: https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens
- Actions billing (free standard runners for public repositories, included amounts for private ones): https://docs.github.com/en/billing/concepts/product-billing/github-actions
- Secrets and forks: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
- Secure use of Actions (privileged triggers, pinning, redaction not guaranteed): https://docs.github.com/en/actions/reference/security/secure-use
- Custom domains for Pages (DNS records, no `CNAME` file with an Actions-published site, HTTPS delay, domain verification): https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
- Pages publishing source: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- Deploy keys (read for the later two-repository option of 7.7): https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys

Google:

- Drive API, File resource: https://developers.google.com/workspace/drive/api/reference/rest/v3/files
- Drive API, `files.export`: https://developers.google.com/workspace/drive/api/reference/rest/v3/files/export
- Drive API, push notifications: https://developers.google.com/workspace/drive/api/guides/push
- Sheets API, `spreadsheets.get`: https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/get
- Apps Script installable triggers: https://developers.google.com/apps-script/guides/triggers/installable
- Apps Script event objects: https://developers.google.com/apps-script/guides/triggers/events
- Apps Script Drive file object (no xlsx conversion offered): https://developers.google.com/apps-script/reference/drive/file

Encryption (read for the earlier password-based design, relevant only to 7.7):

- StatiCrypt: https://github.com/robinmoisson/staticrypt
- OWASP Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- Web Crypto key derivation (reference to confirm during phase 10): https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey

Astro and search:

- Upgrade guides: https://docs.astro.build/en/guides/upgrade-to/v6/ and https://docs.astro.build/en/guides/upgrade-to/v7/
- Internationalisation: https://docs.astro.build/en/guides/internationalization/
- Content collections: https://docs.astro.build/en/guides/content-collections/
- Pagefind: https://pagefind.app/docs/ and https://pagefind.app/docs/multilingual/

Design, typography and text:

- Impeccable: https://github.com/pbakaus/impeccable and its anti-patterns page https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns
- Anthropic frontend-design skill: https://github.com/anthropics/skills/tree/main/skills/frontend-design
- Vercel Web Interface Guidelines: https://github.com/vercel-labs/web-interface-guidelines
- Taste Skill: https://github.com/Leonxlnx/taste-skill
- ui-skills: https://github.com/ibelick/ui-skills
- A de-slop variant of the frontend skill: https://www.skills.sh/samber/cc-skills/frontend-design-deslop
- W3C Arabic Layout Requirements: https://www.w3.org/TR/alreq/
- Unicode normalisation forms (reference to confirm during phase 4): https://unicode.org/reports/tr15/
- family-chart: https://github.com/donatso/family-chart
- Topola: https://github.com/PeWu/topola and https://github.com/PeWu/topola-viewer
- Fan and descendant charts for webtrees: https://github.com/magicsunday/webtrees-fan-chart and https://packagist.org/packages/magicsunday/webtrees-descendants-chart
