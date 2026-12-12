# Barhalioun Families: interactive tree visualiser inside the Google Sheets / Drive ecosystem

Implementation plan. Status: plan only, nothing has been built. First written 2026-12-12, revised several times the same day with the owner's decisions.

Scope: a visualiser that reads the existing Google Sheets workbook (its id is kept out of this repository) and is hosted inside the Google ecosystem. The workbook stays the only source of truth and the only editing surface. The owner does not change the template. A separate website (GitHub Pages, built from one public repository) is planned in `plans/02-self-hosted-website-plan.md` and is out of scope here, except for the points where the two share something: the bound script project (section 6.14), the `Names_AR` tab (section 6.13), the decision on what is shown to whom (section 6.11) and the design language (section 7).

How to read this document: "Owner decisions" lists what is settled. Sections 1 and 2 are findings (what the workbook really looks like and what follows for a parser). Sections 3 to 5 are the options researched and the decision. Section 6 is the architecture. Section 7 points to the shared design specification in plan 02, and holds what is specific to the visualiser, the phone rules and the rules for displayed text. Sections 8 to 10 are features, step-by-step work and tests. Section 11 lists risks, privacy points and remaining questions. Section 12 lists the sources.

Everything stated as a number about the workbook was measured on `Barhalioun_Families.xlsx` in the project directory. A fresh download of the live workbook on 2026-12-12 was compared cell by cell and note by note and was identical. Things that could not be verified are marked "not verified".

---

## Owner decisions

Decided by the owner. The rest of the plan follows these.

Hosting and access:

1. A script bound to the workbook is allowed. It adds a menu and changes no cell in the existing tabs. The Apps Script web app is the chosen host.
2. Version 1 shows every field to every visitor: names, dates, spouses, emigration and notes, for living and deceased people alike. There is no password and no unlock step. The owner has confirmed this. The website publishes the same fields in clear; its indexing by search engines waits for its custom domain (plan 02). Hiding the same fields in the visualiser would protect nothing.
3. Access control may be added later, to both tools together: names only without a password, one shared static password for the rest, one rotation procedure for both, no per-account lists. That design is kept as a separate later phase (section 9.14). Version 1 is built so that switching it on is a setting plus that phase's code, not a restructuring (section 6.11).
4. The workbook stays readable by anyone with the link for now. Restricting it is no longer scheduled; section 9.13 keeps the steps as an optional later step. Because the workbook is link-readable, the web app never shows the workbook id or a link to a sheet cell, and the data check stays in the workbook (section 6.10).
5. Everything in a note is shown as written: `E`, `N`, and free text after `D` included.
6. Update of 2026-12-12: the workbook is no longer readable by link, so the reason below no longer holds. The published website now has a "Check the data" page with similar spellings, name and date checks, and the data-check findings with tab and cell (no workbook id, no links to cells). The findings are added to the published copy by `scripts/add-checks.ts`; the visitor model itself still carries no owner field. Original text: The data check (problems with tab and cell reference) is written for the owner. With no password in version 1, this plan places it in the workbook only: a menu item opens it, and choosing a problem jumps to the cell. The web app has no data-check page and sends no cell references to visitors. Section 6.10 gives the reasons.
7. No "About" page from `Read_ME`.
8. The "Official R#" numbers of the Links tab are internal join keys. They are never displayed.

Meaning of the sheet:

9. The tabs `AN`, `T` and `Sheet14` are ignored.
10. `B` is birth. Full dates are day first.
11. The number after the slash in a birth such as `1896/375` is a register entry number. It is kept apart from the date and shown as a source reference.
12. A word after `D` marks the person as deceased. "Single" means died unmarried. "Young" means died young.
13. Extra colour shades have no known meaning. They are classified by hue, and every colour that is not in the legend is listed with its cell in the data check.
14. A man with two wives (`S1`, `S2`): all children are attributed to the first wife. The attribution is marked as inferred in the model and in the interface. Free wording in a note such as "kids from S2" is shown as written and is searchable, but it does not move children in version 1 (section 2.7). Both tools apply the same rule, so they show the same mother for the same child.
15. A spouse who exists only in a note is shown as a small linked box beside the partner and in the partner's panel. Such a spouse is not a full person in the tree.
16. Siblings are in no particular order in the sheet. The visualiser sorts them by birth year where known and keeps the sheet order otherwise. It never presents the order as birth order.

Search:

- Everything must be easily searchable by everyone: older relatives, relatives abroad who do not read Arabic, people who read only Arabic, people on phones. Search is a first-class must-have (sections 6.8 and 6.15, features M7, M20 and M21). The rules for folding, variants and ranking are written once, in section 6.15, and the website plan uses the same ones.
- Handling of take-down requests is out of scope for now. Removing someone means editing the sheet.

Language and text:

17. Arabic names come from a new tab `Names_AR`, which maps each distinct Latin name spelling to Arabic. A script pre-fills a draft, the family corrects it, and the existing tabs do not change. Section 6.13 is the full specification and is shared with the website plan.
18. Draft Arabic spellings are shown from the start, with the mark defined in section 6.13. There is no dedicated reviewer and no review step for now. Corrections happen when anyone with edit access edits `Names_AR`, and possibly through the website's suggestion form if plan 02 decides so. Nothing in this plan waits for a reviewer.
19. The default language is English. Western digits are used everywhere. There is no French.
20. Displayed text contains no em dashes or en dashes, and all interface copy goes through a de-slop writing check. Text from the sheet and interface strings pass through a display-text sanitiser (section 7.7). The raw sheet value is never modified.
21. The interface must not look generic, and it must work well on phones. One design specification serves both tools: section 6 of plan 02. Section 7 of this plan refers to it and adds what is specific to the visualiser, including a device matrix with pass marks (7.9).

Shared with the website:

22. The website is built from a single public GitHub repository and served by GitHub Pages, at the default `github.io` address now and a custom domain later. Every link from the visualiser to the website is built from one configurable base address (section 6.14). A link to a person uses the shared person key that plan 02 section 4.7 defines on top of the path key of section 2.8.
23. The website is rebuilt when the bound script sends it a ping. The same bound script project hosts that ping and the visualiser. Section 6.14 sets the rules so the two do not collide.
24. The website's suggestions phase is wanted (plan 02 phase 13 and section 7.6): relatives suggest additions and corrections, and the owner reviews each one in a sidebar of the same bound script and applies it with one click. The shared script project therefore writes to family tabs, through that review module only. The visualiser's own code still writes only to the `Names_AR` tab, and what the web app page can call does not change. Sections 6.12 and 6.14 describe the separation.
25. Fonts: a request to Google Fonts is acceptable. The visualiser uses the simplest loading that works in the sandbox (section 7.5). Inlined font subsets are built only if phase 0 shows that the simple route fails.
26. The website's indexing waits for its custom domain. For the visualiser this changes nothing beyond the configurable base address of decision 22.

Assumptions for questions the owner was not asked. They are used by this plan and stay in the open-questions list (section 11.3):

- Text in uncoloured cells next to a person (a spouse's name, names separated by `$`) is shown as a side note in the person's panel and listed in the data check.
- There is no Google Sites front page and no second co-owner in the first version.
- New marriage links are expected through named ranges. Literal-range links are reported in the data check.

---

## 1. Findings: the real template

### 1.1 Tabs

The workbook has 15 tabs. The `gid` values come from the live workbook; they are stable when a tab is renamed or moved, so the visualiser must key everything on `gid`, never on the tab title.

| # | Tab title (live) | gid | Kind | Used area | Person cells |
|---|---|---|---|---|---|
| 1 | Read_ME | 347076964 | Intro, acknowledgements, legend | A1:F22 | none |
| 2 | Karam | 2044667540 | Family tree | A1:I149 | 184 |
| 3 | Links | 1017195745 | Index of branches ("link page") | A1:G172 | none |
| 4 | Dagher/Khalifeh | 936893757 | Family tree | A1:J256 | 347 |
| 5 | Dib | 528946468 | Family tree | A1:H63 | 78 |
| 6 | AL_Alam | 1876730235 | Family tree | A1:F68 | 88 |
| 7 | Akkary | 1579737815 | Family tree | A1:I66 | 81 |
| 8 | Srour/Lattouf | 746797957 | Family tree | A1:G104 | 132 |
| 9 | Abi Nader | 1819164412 | Family tree | A1:G111 | 102 |
| 10 | AL-Khoury | 218775057 | Family tree | A1:H103 | 128 |
| 11 | Sandaroussi | 364413105 | Family tree | A1:I105 | 131 |
| 12 | Trad | 1199901432 | Family tree | A1:I612 | 767 |
| 13 | Sheet14 | 1655500798 | Empty | none | none |
| 14 | AN | 0 | Draft record list (not the template) | A1:F999 | none |
| 15 | T | 1036921978 | Draft record list (not the template) | A1:F30 | none |

Notes on the table:

- In the xlsx download the "/" is dropped from tab titles ("DagherKhalifeh", "SrourLattouf"). This is one more reason to key on `gid`.
- Every tab has row 1 frozen.
- "Person cells" means cells with a background fill from row 2 downwards. See 1.3.

### 1.2 Data volume

- 2,038 person cells in 10 family tabs. 22 of them are unnamed placeholders (a coloured cell with an empty value).
- 12 root ancestors (column A cells). Dib and Dagher/Khalifeh have two roots each; the other tabs have one.
- 9 generations at most (depth 0 to 8). People per depth: 12, 46, 154, 250, 402, 519, 466, 153, 36.
- 1,545 people have no children in the sheet. The largest sibling group is 12.
- 1,989 cells in the family tabs carry a note (row 1 legend cells not counted). The notes hold about 83,000 characters in total; the longest is 432 characters.
- About 927 spouse entries are written in notes. Spouses are text only, so the workbook mentions roughly 2,900 individuals in total.
- 147 emigration entries.
- 1,337 birth years could be read, from 1804 to 2025. 582 of them are 1950 or later, so a large share of the people are alive.
- 116 hyperlinks sit on person cells. 127 named ranges exist.
- Arabic text: none in the family tabs apart from one stray cell and one note. Arabic exists only in the Links tab (47 branch labels) and in two helper cells. Section 1.9 explains what this means for the bilingual requirement.

This is small data. A full model is about 200 to 350 KB of JSON before compression (about 40 to 70 KB gzipped). No option below is limited by data size.

### 1.3 How a family tab encodes the tree

The tree is drawn as an indented outline, not as rows of records.

- One column is one generation. Column A holds the oldest known ancestor, column B the children, and so on.
- One person is one cell. The cell value is the given name only. The surname is implied by the tab and the ancestors.
- A person with descendants is a vertically merged cell. The merged rows are the "block" of that person. Everything to the right inside those rows descends from that person.
- The children of a person are the cells in the next column whose row lies inside the parent's block.
- A person with no descendants is a single unmerged cell.

Concrete example from the Dib tab (people born in the 1800s):

- `A11` is merged `A11:A63`. It is a root ancestor.
- `B12` is merged `B12:B61`. Its row lies inside `A11:A63`, so it is a child of `A11`.
- `C12`, `C13`, `C14`, `C15` are single cells and `C16` is merged `C16:C57`. All five lie inside `B12:B61`, so they are the children of `B12`.
- `D16` is merged `D16:D19` and lies inside `C16:C57`. `E16` to `E19` are its four children.

Measured on all 10 tabs, with this rule:

- No person cell is left without an ancestor. No child block reaches outside its parent block. No two blocks in a column overlap. No merge spans more than one column.
- 66 parents are single unmerged cells with exactly one child on the same row. The rule above covers this case.
- 34 merged cells have no children. The owner reserved rows for children to come. These are still leaf people.
- Blocks often contain empty rows (spare room). Empty rows mean nothing.
- 4 cells skip a generation column (their parent column is empty on that row). All 4 are either placeholders or side notes; see 1.8.
- 31 women have children under them. The parent rule is the same for both sexes.

Merges are useful but redundant: the parent of a cell at row r, column c is also "the last person cell at or above row r in column c-1". The parser uses merges as the primary signal and this rule as a cross-check, and reports a warning when the two disagree.

Only the Trad tab uses row groups (the "+ / -" outline toggles described in Read_ME): 603 rows carry outline levels 1 to 3. Groups are a viewing aid for the owner and carry no tree meaning. The parser ignores them.

### 1.4 Colour means sex and role

The background colour of a person cell is data.

Read_ME defines the legend in `A13:A16`: magenta `#FF00FF` is Female, teal `#46BDC6` (stored as theme colour 9) is Male, yellow `#FFFF00` is Priest, orange `#FF9900` is Nun.

Each family tab repeats the legend in row 1 as four adjacent coloured cells with an empty value, in the fixed order male, female, priest, nun. Their column varies: `G1:J1` in Karam, `H1:K1` in six tabs, `F1:I1` in AL-Khoury and Trad, `J1:M1` in Abi Nader.

The colours are not consistent between tabs, and not even inside one tab:

| Tab | Male colours found | Female colours found |
|---|---|---|
| Karam, Dib, AL_Alam, Akkary, Srour/Lattouf, Sandaroussi | theme 9 (`#46BDC6`) | `#FF00FF` |
| Dagher/Khalifeh | theme 9, plus one explicit `#46BDC6` | `#FF00FF` |
| Abi Nader | legend says `#D0E0E3`, cells use `#D3E3FD` | `#FF00FF`, `#D5A6BD` (3 cells) |
| AL-Khoury | `#D3E3FD`, one `#D0E0E3` | legend `#C27BA0`, also `#FF00FF` (14), `#D5A6BD` (1) |
| Trad | `#D0E0E3` (231), `#D3E3FD` (103), `#9FC5E8` (97) | `#FF00FF` |

Using only the row 1 legend leaves 270 of 2,038 people unclassified. One Trad cell is light green `#D9EAD3`, which is in no legend.

The owner has confirmed that the extra shades have no known meaning. They are classified by hue (section 2.4), and every colour that is not in the legend is listed with its cells in the data check.

Yellow and orange replace the male or female colour, so the sex of a priest or nun is implied by the role.

### 1.5 The cell note holds the person record

Almost every person cell has a note (a Google Sheets note, not a comment thread). The note is a small form.

Template A, used in most tabs (about 1,550 notes):

```
B <birth>   D <death>
S <spouse>
E <emigration>
N <free notes>
```

Template B, used in the newer parts of Trad (about 190 notes), adds a first line:

```
Or <other name>
B <birth>   D <death>
S <spouse>
E <emigration>
N <free notes>
```

Read_ME explains the letters: B is birth (Read_ME says "birth or baptism"; the owner has decided it is treated as birth), D is death, S is spouse, E is emigrated, R is the number in the official records of Barhalioun, and "/" or "Or" introduces another name (the baptismal name often differs from the official one).

Real variations the parser must survive:

- Trailing blank lines (about 400 notes).
- Only a `B` line, or only `B` and `S` (about 100 notes).
- `S1 ...` and `S2 ...` on two lines, also written `S 1 ...` (about 19 people have two spouses).
- An extra `R <number>` line, or `R 92` inside the `N` line.
- A lowercase `s`.
- A free first line with no letter, for example a nickname or the name repeated (about 200 notes, most of them the `Or` line of template B).
- Content on the wrong line. Example: one Karam note has the spouse written on the `E` line.
- A wrapped continuation line after `S`.
- About 60 person cells have no note at all.

Birth values (after `B`, before `D`), by shape:

| Shape | Count | Meaning |
|---|---|---|
| `1904` | 829 | year |
| empty | 566 | unknown |
| `1896/375` | about 400 | year, then a register entry number (confirmed by the owner). The number is a source reference and is kept apart from the date. |
| `17/02/1935` | about 41 | full date, day first |
| `1850?`, `?`, `??` | about 10 | uncertain |
| two values, or a value followed by words | about 20 | for example a second register entry, or "R6 report her birth in 1880" |

Death values (after `D`): mostly words. "Young" 33, "Single" 29, "WW1" 9, "Baby" 6, "WW2" 3, years, full dates, and free sentences. The owner has confirmed that any word here marks the person as deceased: "Single" means died unmarried and "Young" means died young.

Spouse values: 638 plain names, 197 with a place in brackets such as "(Hasroun)", 144 with a birth year at the end, 85 written with underscores in the style of a named range (for example `Given_Father_Family`).

Emigration values: free text. Australia leads (about 45 in several spellings such as "Australia", "Brisbane AU", "Sydney AU", "AU"), then Argentina, Canada, USA, France, Germany, with additions like "with all family".

### 1.6 Other things stored in the cell value

- Alternative names in the cell value, separated by "/" and often by a line break: 140 cells. Example shape: `First\n/Second`.
- A year typed after the name: 7 cells.
- `?` or `??` as a name.
- Several children in one cell, separated by `$`: 2 cells in Trad. These cells have no fill.

### 1.7 Hyperlinks, named ranges and the Links tab

Cross-family marriages are recorded with hyperlinks.

- A woman is listed as a daughter in her father's tab. If she married into another village family, her cell is a hyperlink (blue underlined text) that jumps to her husband's cell in his tab. Her note repeats the husband's name on the `S` line.
- All 116 hyperlinked person cells are women. 6 of the links stay inside the same tab (marriages inside one family, including cousins).
- The husband's note names his wife as plain text. There is no link back.
- The husband's children are listed under the husband only.

Three kinds of link target exist:

| Kind | Count | How it looks in Sheets | Reliability |
|---|---|---|---|
| Named range | 91 | `#rangeid=<number>` | Good. A named range moves with its cells when rows are inserted. |
| Literal range | 21 | `#gid=<gid>&range=D323:D329` | Poor. It does not move when rows are inserted. Only 4 of the 21 still point at the top-left cell of a person. The rest now point into some other person's block or at empty rows. |
| Mistyped link | 4 | `http://given_father_family/` | The owner typed a named-range name where a URL was expected. All 4 match an existing named range when compared without case. |

Named ranges: 127 in total (Trad 58, Karam 20, Dagher/Khalifeh 17, Akkary 8, Sandaroussi 7, Srour/Lattouf 6, AL_Alam 4, Abi Nader 3, AL-Khoury 2, Dib 2).

- The name follows the pattern `Given_Father_[Grandfather_]Family`.
- 118 of the 127 cover exactly the block of one person. The other 9 start on a person but have a different height.
- 89 are the target of at least one hyperlink in a family tab. Others are only used from the Links tab.
- Spelling inside names is not consistent (for example the same family name spelled in two ways). Names are labels, not keys.

The Links tab ("link page") has two parts:

- Rows 2 to 48: column A is the label of a branch (the head of a household line), column B is "Official R#" (the number of that branch in the official register). Both cells link to the named range of the branch head. Some of the numbers have a red fill. No meaning is assumed for it and nothing reads it. There are 78 hyperlinks to 39 distinct targets. Three rows link to a literal range instead of a named range.
- Rows 49 to 172: the same list in Arabic. Column A is the Arabic branch label, column B is a `GOOGLETRANSLATE` formula, column C is the register number (a running `=C89+1` sequence). Columns D to F hold a second small block of the same kind. 47 Arabic labels are filled in.

The Arabic label and the English label of a branch can be joined on the register number. The owner has decided that this number is an internal join key only. It is never displayed.

### 1.8 Odd cells the parser must not choke on

- 22 coloured cells with an empty value: children whose name is not known yet. They are people.
- Cells with a value and no fill, to the right of a person: side notes. Examples of the shape: a spouse's full name and birth year typed two columns to the right of a man (3 cells, one of them in Arabic), a list of grandchildren separated by `$`, a lone `?`. They are not people.
- 2 cells in Trad have a name and a note and no fill. They look like people whose colour was forgotten.
- 4 yellow cells in Trad with no value and no note, next to four siblings. Meaning unknown.
- `A1` of every family tab holds `=COUNTIF(2:1146,">b1")`. It is a rough people counter. It undercounts because names that start with "A" sort before "b1". The parser ignores row 1 except for the legend.
- Read_ME, Links: helper cells in row 1 with `GOOGLETRANSLATE` formulas. Ignored.
- Read_ME contains two images (QR codes). Ignored.

### 1.9 Arabic: what the sheet does and does not contain

The owner asks for Arabic and English. The workbook stores people's names in Latin letters only. Arabic exists for 47 branch labels in the Links tab.

Consequences:

- The interface (menus, labels, legend, panels) can be fully bilingual with right-to-left layout. This needs nothing from the sheet.
- Showing a person's name in Arabic needs a source of Arabic names. The names are built from a limited vocabulary: 921 distinct given-name tokens, and the 200 most frequent cover 61% of all name uses. A table from Latin spelling to Arabic spelling is therefore practical. The owner has approved a new tab, `Names_AR`, to hold it (section 6.13).
- Search across both scripts depends on the same tab.

### 1.10 The two draft tabs AN and T

`AN` (41 data rows) and `T` (30 data rows) list people as records: `Ref`, `Name`, `Year`, `Spouse`, `Notes`, plus a `CONCATENATE` column that builds a CSV line. The `Ref` is a path of initials (`T0`, `TI`, `TIM`, `TIMK`: the tab letter, then one letter per generation). They cover a small part of Abi Nader and Trad and duplicate data from the family tabs. They look like an experiment for exporting to another tool. The owner has confirmed that `AN`, `T` and `Sheet14` are ignored.

### 1.11 What the simple export endpoints lose

This matters for the hosting choice.

| Source | Values | Notes | Fill colours | Merges | Hyperlinks | Named ranges |
|---|---|---|---|---|---|---|
| CSV export (`export?format=csv&gid=`) | yes | no | no | no | no | no |
| gviz JSON (`gviz/tq`) | yes | no | no | no | no | no |
| "Publish to web" HTML | yes | no | as CSS classes | as `rowspan` | yes (`#rangeid=`) | no |
| HTML zip export (the `Barhalioun_Families_HTML` folder) | yes | no (checked: none in the files) | as CSS classes | as `rowspan` | yes | no |
| xlsx export (`export?format=xlsx`) | yes | yes | yes | yes | yes | yes |
| Sheets API v4 `spreadsheets.get` with grid data | yes | yes | yes | yes | yes | yes |
| Apps Script `SpreadsheetApp` | yes | yes | yes | yes | yes | yes |

Birth, death, spouse, emigration and notes all live in cell notes, and sex lives in the fill colour. Any option built on CSV, gviz or publish-to-web can show names and structure only. Those options are rejected for this reason alone.

---

## 2. Parsing rules that follow from the findings

The parser takes a neutral grid snapshot (section 6.2) and produces the model (section 6.3). It never throws on bad input. Anything it cannot interpret becomes an issue with a cell address (section 6.10).

### 2.1 Which tabs are family tabs

A tab is a family tab when both are true:

1. Row 1 contains a run of at least three adjacent cells that have a fill and an empty value (the legend).
2. From row 2 down, at least 10 cells have both a fill and a note.

On today's workbook this selects exactly the 10 family tabs and rejects Read_ME, Links, Sheet14, AN and T. In addition, `AN` (gid 0), `T` (gid 1036921978) and `Sheet14` (gid 1655500798) are on a fixed ignore list by gid, so they stay ignored whatever they contain later. A tab titled `Names_AR` is never treated as a family tab. The Links tab is recognised separately by its header cells ("Branch" in `A1` and "Official R#" in `B1`), with the gid `1017195745` as a fallback. Tabs that match nothing are listed in the diagnostics as "ignored".

A new family tab added by the owner is picked up automatically if it follows the template.

### 2.2 Which cells are people

For rows 2 and below in a family tab:

- A cell with a fill is a person, whether or not it has a value. An empty value gives the display name "(unnamed)" and an info-level issue.
- A cell with a value and a note and no fill is a person of unknown sex, with a warning ("no colour").
- A cell with a value, no fill and no note is an annotation. It is attached to the nearest person to its left on the same row and shown in that person's panel as a side note. It is never a node. Each one is listed in the data check (`CELL_SIDE_NOTE`, info).
- Only the top-left cell of a merged range counts.

### 2.3 Parent and children

- The block of a person is its merged range, or its single cell.
- The parent of a person in column c is the person in column c-1 whose block contains the person's row. If column c-1 has nobody there, look further left (c-2, c-3) and raise a warning "generation column skipped".
- A person in column A, or with no ancestor found, is a root.
- Display order of children. The owner has said that siblings are in no particular order in the sheet. The rule, applied to each group of siblings:
  1. If every sibling has a birth year, sort by year. Equal years keep their sheet order.
  2. If none has a birth year, keep the sheet order.
  3. If some have a year and some do not: the siblings without a year stay at their sheet positions. The siblings with a year are sorted by year and placed, in that order, into the positions that siblings with a year occupied.
  The interface never labels or numbers siblings in a way that claims birth order. The sheet order is kept on each person for id matching (section 2.8), which must not depend on years.
- Cross-check with the "last cell above in the previous column" rule. A disagreement is a warning that names both candidate parents.
- A child block that extends below its parent block is an error-level issue; the child is still attached to that parent.

### 2.4 Sex and role from colour

1. Read the legend of the tab from row 1: the four colours in order are male, female, priest, nun.
2. If the cell colour equals a legend colour of this tab, use it.
3. Otherwise compare with a workbook-wide table built from all legends and from Read_ME `A13:A16`.
4. Otherwise classify by hue, in HSL: hue 170 to 260 is male; hue 280 to 350 is female; hue 50 to 65 with saturation above 0.8 is priest; hue 25 to 45 with saturation above 0.8 is nun.
5. Otherwise the sex is unknown and a warning is raised with the colour.

Steps 2 to 4 classify every person cell in today's workbook except the single light green cell. Priest implies male, nun implies female.

The raw colour is kept on the person in the model on the server (an owner field, section 6.3). Every person cell whose colour is not one of the four legend colours of its own tab raises `COLOUR_NOT_IN_LEGEND` (info). The data check groups these by colour and lists the cells under each colour. On today's workbook that is 270 cells in 7 colours.

### 2.5 Name

- Split the cell value on "/" and on line breaks. Trim every part. The first part is the primary given name. The rest are alternative names.
- An `Or` line in the note adds more alternative names (split on "/" and on the word "Or").
- A trailing 4-digit year in the value is moved to the birth field if the note has no birth, and removed from the name.
- `?` and `??` give the display name "(unknown)".
- The lineage name is built on demand: given name, then the father's, then the grandfather's, then the family label. The family label is the last token of the nearest named range on the person or an ancestor, else the tab title when the title is a single surname.

### 2.6 Note

Parse line by line. Never assume the number or order of lines.

- A line starting with `B`, then a space, a digit or the end of the line: split at the first standalone `D`. The left part is the birth, the right part is the death. `B` is birth, by the owner's decision.
- A line starting with `S` or `s`, optionally followed by a digit: a spouse entry. The digit is the order. Inside one line, `1 <name> 2 <name>` is split into two entries.
- A line starting with `E`: emigration.
- A line starting with `N`: free notes.
- A line starting with `R`: a register reference that the owner wrote in the note. It is kept as a note line and shown as written. It is not the "Official R#" of the Links tab, which is never shown.
- A line starting with `Or`: alternative names.
- A line starting with `D` alone: death.
- Any other non-empty line: if it directly follows an `S`, `E` or `N` line, it continues that line; otherwise it is kept as a note line of kind `other`, which the panel shows as written.
- Every line of the note is kept, in order, as `noteLines`, and shown as written, after the display-text sanitiser (section 7.7). Parsed fields are an addition to the written text, never a replacement for it.

Birth and death values:

- `dd/mm/yyyy` or `d/m/yyyy`: a full date, day first.
- A 4-digit number from 1700 to the current year: a year.
- A year followed by `/` and 1 to 4 digits: a year plus a register entry number. The number goes to `registerEntry`, apart from the date. It is shown as a source reference, apart from the date.
- `?` after a year: approximate. `?` alone: unknown.
- More than one value: the first is the main one, the others go to `alternatives`.
- Any text after `D` marks the person as deceased. Words also set flags: "young", "baby", "kid" set `diedYoung`; "single" sets `diedUnmarried`; "ww1", "ww2" set `context`. The text itself is always shown as written.
- The raw text is kept in all cases. A value that fits none of the shapes produces an info-level issue only if it contains digits (words are legitimate).

Spouse entry: the name is the text before the first bracket or trailing year; a bracketed text is the place of origin; a trailing 4-digit year is the spouse's birth year; text such as "no offspring" or "11 Kids" stays in `comment`.

Emigration: keep the raw text and derive a country with a small alias table kept in code (for example "au", "australia", "australien", "brisbane", "sydney" all map to Australia). An unmapped value is shown raw and listed in the diagnostics so the alias table can grow.

### 2.7 Links and marriages

For each person cell with a hyperlink, resolve the target in this order:

1. `#rangeid=<id>`: find the named range with that id, take its top-left cell, find the person there.
2. A host name that equals a named-range name without regard to case (the mistyped `http://name/` links): as step 1, with an info-level issue "link typed as web address".
3. `#gid=<gid>&range=<A1>`: take the top-left cell. If a person starts exactly there, use that person. If not, the link is stale. Do not guess from position.
4. Whatever step found a candidate, validate it: the candidate's spouse entries should contain the woman's primary or alternative given name, or her `S` line should contain the candidate's given name. Compare with the folded form from section 6.8.
5. If no candidate was found or validation fails, try a rescue: the `S` line of her note written in named-range style (`Given_Father_Family`) is looked up in the named ranges; otherwise search the target tab for a man whose given name and father's name match the first two tokens of her `S` line and who names her as a spouse. Accept only a unique match.
6. Record the result on a `Union` (section 6.3) with `resolvedBy` and a confidence. An unresolved or unvalidated link becomes a warning at her cell: "link points to rows that no longer start at a person; re-link to a named range".

When a union is resolved, the wife (a real person in her father's tab) and the husband (a real person in his tab) are connected, and the husband's text-only spouse entry that matches her is merged into the same union.

Spouse entries written in named-range style are also resolved when the cell has no hyperlink.

Mother of the children:

- A father with exactly one union: his children get that union as `parentUnionId`.
- A father with two or more unions: by the owner's decision all his children are attributed to the first union, and each child gets `parentUnionInferred: true`. The interface says "Mother assumed to be the first wife." in the child's panel.
- Free wording about the mother. Some notes say in words which wife the children come from, for example "kids from S2". In version 1 this wording does not move children. It is shown as written in the father's panel and is searchable like any note text. The first-wife rule applies with its "assumed" mark. This is the default of plan 02 as well, so the two tools agree. Plan 02 has no other way to change the mother in version 1 either: no correction file and no rule for a note line that names the mother.
- Later option, for both tools together: recognise a small set of fixed wordings (`kids from S2`, `children from S2`, `no kids` on the line of one union) and move the children accordingly, still marked as assumed. It stays out of version 1 because the wording has not been checked for regularity with the owner, and because one tool doing it alone would show a different mother than the other.
- A man with several unions and children raises `MOTHER_INFERRED` (info) in the data check, so the owner can see the list.

Links tab: each row of the first block gives a `Branch` (label, target person). The register number is used only to join the Arabic block to the English one and is then dropped. The Arabic block is joined on the register number. A branch with a literal-range link goes through step 3.

### 2.8 Stable person ids

The sheet has no id column and none will be added. Cell addresses change every time the owner inserts a row, so an address cannot be the id.

Design:

- Each person gets a short opaque id (`p` plus 7 base-32 characters) the first time the parser sees them. The id is stored in a registry kept by the visualiser, outside the workbook (section 6.9).
- On every parse, people are matched to registry entries top-down (parents before children) with this cascade. The first rule that gives a unique, unused match wins.
  1. Path key, defined exactly below. Row insertions, new siblings with other names, colour changes and note edits do not change it.
  2. Anchor. The person owns a named range whose id is in the registry. This survives a rename of the person, because named ranges follow the cell.
  3. Same parent id, same sex, same normalised birth value, when the birth value is not empty. This catches a renamed person.
  4. Same parent id, same position among siblings, and at least half of the children's folded names in common. This catches a renamed person with no birth value.
  5. Same folded name and the same birth value including a register number, unique in the whole workbook. This catches a branch moved under another parent or to another tab.
  6. No match: mint a new id.
- When rule 2 to 5 matches, the registry entry is updated with the new path key and the old path key is kept as an alias.
- A registry entry not seen in a parse is kept as a tombstone for 400 days with its last known parent id. A deep link to a tombstone opens the parent and shows "this entry was renamed or removed".
- Measured today: the path key is unique for all but 33 people in 14 groups of same-name siblings, most of them unnamed placeholders. The sibling ordinal separates them. Their ids can swap if the owner reorders such siblings in the sheet; this is accepted.

The path key string, exactly. Two implementations must produce the same bytes, because the shared search cases (section 6.15) and the shared person address (below) depend on it.

- A segment is built for the person and for each ancestor. Take the primary given name of section 2.5 (the first part of the cell value after splitting on `/` and line breaks), after the display-text sanitiser (section 7.7). Apply the plain key K1 of section 6.15, using the shared code (`shared/search/keys.ts`). K1 yields zero or more words; join them with one space (U+0020). If the result is empty (an unnamed cell), the name part is `_`.
- Add `~` and an ordinal to every segment: the zero-based position of the person among the siblings whose name part is identical, in sheet order (ascending top row of the block). Siblings are the children of the same parent. For a root, the siblings are the other roots of the same tab. The ordinal is written in decimal and is always present, also when it is 0.
- The path key is the gid in decimal without leading zeros, then for each generation from the root down to the person a `/` and that person's segment. Example with made-up values: `123/adam~0/nouh~1`.
- No trailing separator, no surrounding spaces. The string is encoded as UTF-8 when hashed.
- Every ancestor carries its own ordinal. Without that, two same-name siblings who each have a child of the same name would give those children the same key.
- Once a registry exists, a change to K1 or to these rules changes path keys and needs a registry migration.

The shared person address. Plan 02 section 4.7 defines a person key on top of this string, and this plan adopts it by reference: the first 12 characters of the base32 form of SHA-256 over the path key. To make it exact: base32 as in RFC 4648, written in lower case (`a` to `z`, `2` to `7`), no padding. Test values that both repositories must reproduce: `123/adam~0/nouh~1` gives `w7abrdcwlaj3`, and `123/adam~0/_~0` gives `tk7kxine4jpf`.

- Two functions in the shared module compute it, `pathKey()` and `personKey()` in `shared/search/personKey.ts`. The module carries its own small SHA-256 in plain TypeScript, so the same code runs in Apps Script, in a browser and in Node without depending on what each offers.
- The visualiser computes the person key on the server when it builds the model and puts it on each person (`key`, in the `names` group).
- The website publishes `data/person-keys.json` and a page `/go/#k=<person key>` that leads to the person's page or to the tree (plan 02 section 4.7). The visualiser's links to a person on the website use that address (section 6.14).
- Limits, as plan 02 states them. A path key changes when the person or an ancestor is renamed or moved, so the person key is an address for links made now, not a permanent one. The website keeps the keys of earlier paths in its map, so many older links still resolve there. Same-name siblings can swap keys if the owner reorders them. It all rests on the two tools computing identical path keys, which the shared cases test on the pseudonymised fixture and which has not been run yet.
- The visualiser's own deep links keep using its registry id, which survives renames (the table below). The person key is for crossing to the website and for the suggestion form.

What survives what:

| Change in the sheet | Id kept? |
|---|---|
| Insert or delete rows anywhere | yes (rule 1) |
| Add a sibling, a child, a note, a colour | yes (rule 1) |
| Rename a tab, reorder tabs | yes (gid) |
| Rename a person who has a named range | yes (rule 2) |
| Rename a person who has a birth value or children | yes in most cases (rules 3, 4) |
| Rename an ancestor | yes: the ancestor is re-matched first, then descendants match through rules 3 and 4, and their new path keys are stored |
| Rename a leaf person with no birth value, no named range | no: new id, old id becomes a tombstone that redirects to the parent |
| Move a branch to another parent | yes if rule 5 applies, else new ids |

The static build (section 5.2) has no server and no registry. There the id is a hash of the path key alone, so a rename breaks old links to that person and to that person's descendants. This is a known limitation of the static build.

---

## 3. Hosting and integration options

### 3.1 What "inside Google Drive / Sheets" can mean

| Option | What it is |
|---|---|
| A | Container-bound Apps Script with a sidebar or dialog inside the Sheets editor |
| B | Apps Script web app (`doGet` + HtmlService), deployed from a script bound to the workbook |
| C | A static HTML page that fetches gviz, CSV or published-to-web data |
| D | A static HTML page that calls the Sheets API v4 with an API key |
| E | A static HTML page that downloads the xlsx export and parses it in the browser |
| F | Google Sites as the front door, embedding B, or holding D or E as "embed code" |

A static page needs a place to live. Google Drive stopped serving HTML files as web pages years ago (stated from memory, not re-verified today). Inside the Google ecosystem the remaining homes for a page are an Apps Script web app and a Google Sites embed.

### 3.2 Comparison

| Topic | A: sidebar or dialog | B: Apps Script web app | C: gviz / CSV / published | D: Sheets API + key | E: xlsx export in browser |
|---|---|---|---|---|---|
| Gets notes, colours, merges, links | yes | yes | no | yes | yes |
| Who can open it | only people who can edit the workbook, on a desktop browser | anyone with the URL, or anyone signed in to Google, by choice of the owner | anyone | anyone | anyone |
| Workbook must be public | no | no | yes | yes | yes |
| Works on phones | no (the Sheets mobile apps do not run script interfaces) | yes | yes | yes | yes |
| Screen space | sidebar is narrow and fixed; a dialog is a box over the sheet | whole browser tab | whole tab | whole tab | whole tab |
| Extra accounts or setup | none | none (one authorisation by the owner) | none | a Google Cloud project and an API key | none |
| Server-side cache and state | yes | yes | no | no | no |
| Stable ids across renames | possible | possible (registry) | no | no | no |
| Depends on undocumented behaviour | no | no | partly | no | yes |
| Updates after an edit | on reopen | on next page load | on next load, with some delay on published pages | on next load | on next load |

### 3.3 Facts about Apps Script that shape the design

Checked in the official documentation on 2026-12-12 unless marked otherwise.

- HtmlService pages run in a sandboxed iframe. The sandbox allows same-origin, forms, scripts, pop-ups, downloads and modal dialogs. Navigating the top window from code is not allowed; links must use `target="_top"` or `target="_blank"`. Scripts and stylesheets must load over HTTPS.
- Meta tags written in the HTML file are ignored. The viewport tag must be added on the server with `HtmlOutput.addMetaTag('viewport', ...)`. Without it the page renders at desktop width on phones.
- `google.script.url.getLocation` gives the page the URL parameters and the fragment. `google.script.history` pushes and replaces state. Both exist only in web apps, not in sidebars or dialogs, and Google advises against them for web apps embedded in Sites.
- `setXFrameOptionsMode(ALLOWALL)` is needed for the web app to be embedded in another page such as Google Sites.
- A web app runs either as the owner or as the visiting user. "As the owner" means visitors need no access to the workbook and grant nothing.
- Quotas for a consumer account: 6 minutes per execution, 30 simultaneous executions per user, 1,000 per script, 20 triggers per user per script, properties limited to 9 KB per value and 500 KB per store.
- CacheService: 100 KB per key, key length up to 250 characters, 1,000 entries, default lifetime 10 minutes. The maximum lifetime is 6 hours (from memory; the page fetched today showed the default only).
- Installable change triggers report a `changeType` of `EDIT`, `INSERT_ROW`, `INSERT_COLUMN`, `REMOVE_ROW`, `REMOVE_COLUMN`, `INSERT_GRID`, `REMOVE_GRID`, `FORMAT` or `OTHER`. Whether editing a note fires any trigger is not verified.
- The simple `onEdit` trigger fires when a value changes. It is not documented to fire for notes or colours.
- Not verified, to test in phase 0: the grey banner that Google shows above web apps opened by someone other than the owner ("This application was created by a Google Apps Script user"); the size limit of an HTML file in a script project; whether the Fullscreen API and `window.print()` work inside the sandbox; whether `localStorage` persists between visits in the sandboxed frame.

### 3.4 Facts about the direct endpoints

- Sheets API v4: 300 read requests per minute per project and 60 per minute per user. No daily cap is documented. A 2 MB payload is the recommended maximum. An unauthenticated call without a key returns HTTP 403 (tested today). A key works for workbooks shared as "anyone with the link" (from memory, not tested: no key was created).
- xlsx export: tested today with `curl` and an `Origin` header. The first response is a 307 redirect that echoes the origin in `Access-Control-Allow-Origin`; the final response (HTTP 200, about 440 KB) carries `Access-Control-Allow-Origin: *`. So a browser page on another origin should be able to fetch it. This was not tested in a real browser, and this behaviour is not documented by Google. It could change without notice.
- CSV export and gviz: both answer with CORS headers too, and both lack notes and colours (section 1.11).

### 3.5 How viewers without edit access open it

- Option A: they cannot. Custom menus and sidebars exist only for editors.
- Option B with "execute as me" and access "Anyone": they open a URL of the form `https://script.google.com/macros/s/<deployment id>/exec`. No Google account is needed. Nothing is asked of them.
- Option B with access "Anyone with a Google account": they must be signed in. The owner still cannot choose which accounts.
- Option B with "execute as the user": each visitor must have view access to the workbook and must accept a Google consent screen for a script that Google has not verified. This is the only built-in way to restrict the visualiser to named people. The consent screen is likely to stop older relatives.
- Options D and E: they open whatever page hosts the HTML (a Sites page). The workbook itself must stay shared as "anyone with the link".

### 3.6 Performance with the real data volume

- Reading 10 tabs with one Sheets API call from Apps Script and parsing 2,038 people: estimated 2 to 5 seconds, not measured. The Python prototype used for this plan loads and parses the xlsx in about 1 second.
- With the parsed model in CacheService, a page load costs one `google.script.run` round trip. Estimated well under 1 second of server time.
- 30 simultaneous executions is the ceiling for a web app that runs as the owner. One visitor uses one execution for about a second per load. This is far above what a village archive needs.
- Client side: layout of 2,038 nodes is a few milliseconds with a tidy-tree algorithm (expected, to be measured in phase 4). Rendering is the real cost and is handled by drawing only what is on screen (section 6.5).

---

## 4. Rendering stack options

Versions, licences and sizes were read from the npm registry, the GitHub API and bundlephobia on 2026-12-12. Sizes are minified and gzipped.

### 4.1 Shape of the data to draw

- A forest of 12 trees. Every person has exactly one parent in the sheet.
- Spouses are text attached to a person, not nodes, except for the 116 women who are also a person in another tab.
- About 116 extra edges for marriages between people who both exist as nodes.
- No person is listed twice by design. Duplicates may exist by accident (a woman retyped as a side note next to her husband).
- Unknown parents appear only at the roots. Unnamed children exist.

A general graph layout is therefore not needed. A tidy tree layout with entries of variable height, plus overlay edges for marriages, fits the data exactly.

### 4.2 Candidates

| Library | Licence | Size | Fit for this data | Arabic / RTL | At 2,000 nodes |
|---|---|---|---|---|---|
| d3-hierarchy + d3-zoom + d3-selection | ISC | about 6 + 18 + 4 KB | Tidy tree, any orientation, sibling order kept. Collapse, spouses and marriage edges are our own code. | Text is drawn by the browser in SVG, so shaping and bidi are correct. Mirroring the tree is a sign flip in our code. | Layout in milliseconds. SVG is fine when only visible nodes are in the DOM. |
| d3-flextree | WTFPL | about 3 KB | Same as above with per-node sizes, useful for entries of different heights. Last commit 2023. | same | same |
| family-chart | MIT on GitHub, ISC on npm | about 47 KB | Built around one "main person" with parents, spouses and children as full records. Our spouses are text, so about 900 synthetic people would be needed. The README lists tree filtering and performance optimisations as features of a paid "Premium" edition. | HTML or SVG entries, so shaping is fine. No documented RTL mode found. | Designed for a neighbourhood around one person, not for a whole lineage at once. |
| Topola | Apache-2.0 | about 49 KB | Genealogy charts (hourglass, relatives, and others) from GEDCOM-like data with individuals and families. Produces clean SVG for print. I found no collapsible branches in its documentation. | SVG text. No documented RTL mode found. | Aimed at static charts. |
| relatives-tree | MIT | about 4 KB | Computes positions for a person-centred tree. Needs full spouse and parent records. Small project. | not applicable (layout only) | not documented |
| Cytoscape.js | MIT | about 139 KB | General graph library on canvas. No genealogy layout; a tree layout comes from extensions. Good for analysis, heavy for a tree. | Canvas text is shaped by the browser. Its documentation has no RTL section. | Handles thousands of nodes. |
| dagre (`@dagrejs/dagre`) | MIT | about 16 KB | Layered layout for directed graphs. Does not keep sibling order or produce a compact tree. | layout only | fine |
| d3-dag | MIT | about 43 KB | Layered layouts for DAGs. Useful only if the data were a real DAG. | layout only | slower than a tree layout |
| ELK (elkjs) | EPL-2.0 or GPL-3.0-or-later | about 447 KB | Very capable layered layout. Far more than needed, and needs a worker. | layout only | fine in a worker |
| React Flow (`@xyflow/react`) | MIT, with an attribution mark | about 90 KB plus React | A node editor. Nodes are DOM elements; layout must come from elsewhere. | DOM text | DOM cost grows with nodes; needs virtualisation |
| GoJS | Commercial. Its deployment page says that since September 2026 it is free for personal non-commercial use with a special key; use on behalf of any organisation counts as commercial. Team licences start at several thousand US dollars. | about 278 KB | Has genogram and family tree samples, collapse, virtualisation. Closed source. | Canvas text | very good |
| Balkan FamilyTree JS | Commercial. 599 US dollars for one website domain; 30-day trial. | about 102 KB | Purpose-built family tree with partners, collapse, search, export. Closed source. | Not checked | good |

Canvas or WebGL versus SVG:

- At 2,000 nodes WebGL brings nothing and makes Arabic text, crisp export and accessibility harder.
- Canvas 2D would be faster than SVG when everything is expanded and zoomed out. SVG with on-screen-only rendering and a simplified zoomed-out mode reaches the same result, and gives real text (selectable, searchable by the browser, shaped correctly for Arabic), CSS styling, and vector export for print.

---

## 5. Recommendation

### 5.1 Recommended: Apps Script web app bound to the workbook, custom D3 tree in SVG

The owner has approved a bound script, so this is settled.

Hosting and data:

- One Apps Script project bound to the workbook. It is deployed as a web app that executes as the owner, with access "Anyone".
- The server reads all tabs in one call through the Sheets advanced service, builds the model, and caches the copy that visitors receive.
- In version 1 every visitor receives every field. The copy is still made through one field list on the server, so that a names-only mode can be switched on later (sections 6.3, 6.11 and 9.14).
- The page is one HTML file with all code and styles inlined. Fonts are the only outside resource (section 7.5).
- The same project adds a "Family tree" menu to the workbook for the owner, and hosts the ping for the website (section 6.14).

Rendering:

- TypeScript, D3 modules (`d3-hierarchy` or `d3-flextree`, `d3-zoom`, `d3-selection`, `d3-shape`) for the tree, and Preact for panels, search and toolbar. About 45 KB gzipped in total.
- SVG, drawing only the nodes in or near the viewport.

Reasons:

1. It is the only option that gives a full-screen, phone-friendly page to people without edit access and also reads notes, colours, merges and links through documented interfaces.
2. It is the only option inside the Google ecosystem that has a server. Version 1 does not need one for access, since everything is shown. It keeps the door open: if access control is added later, the protected fields can stay on the server until a password is checked, which no static page can do.
3. It needs no account, project or key beyond the owner's Google account. The code lives with the workbook.
4. A server also allows a cache, the id registry (ids survive renames), and a data check that is not computed in every visitor's browser.
5. The data is a forest with overlay links. A small custom layer on D3 covers it exactly, mirrors cleanly for Arabic, has permissive licences, stays small enough to inline in one HTML file, and leaves the visual design fully in our hands (section 7).

### 5.2 Fallback and development path: the same client reading the xlsx export

The parser is pure TypeScript and works on a neutral grid snapshot. Two extractors produce that snapshot: one from the Sheets API response (server), one from the xlsx file (browser or Node).

The xlsx path has two uses:

- Development and tests. The page runs from a local file against a fixture, with no Google account involved.
- Emergency fallback, if the web app stops working. A static page downloads the xlsx export and parses it in the browser.

The fallback has limits. It needs the workbook to be public, so it would stop working against the live workbook if link sharing were ever restricted (section 9.13) and would then only read a local xlsx file. It has no id registry (ids are path hashes), and it relies on the undocumented CORS behaviour of the export endpoint. It has no server, so it could never apply the later access control. It must not be published as the normal entry point.

The website of plan 02 is the proper second way in for visitors. In version 1 it shows the same fields as the visualiser.

### 5.3 Rejected alternatives

| Alternative | Why rejected |
|---|---|
| Sidebar or dialog inside Sheets as the main product | Editors only, desktop only, cramped. Kept as the owner's "check the sheet" tool. |
| gviz, CSV, publish-to-web | They lose notes and colours, which hold most of the data (section 1.11). |
| Static page with the Sheets API and a key, or with the xlsx export, as the main path | It would break if the workbook's link sharing were restricted, and a key would be visible in the page. No cache, no id registry, and no way to add access control later. |
| "Execute as the user" with per-person access | The owner wants no per-account lists, and version 1 is open to everyone. The Google consent screen for an unverified script is also a barrier for older relatives. |
| Google Sites front page | Not in the first version (assumption). Deep links do not work well in a Sites embed. |
| family-chart | Person-centred model and layout; needs full records for spouses; the features this project needs most at 2,000 people are in its paid edition. Its card style would also set the look for us. |
| Topola | Static charts from GEDCOM-like data; no collapsible exploration found. Could be revisited for print-quality charts. |
| Cytoscape.js, dagre, d3-dag, ELK | General graph tools. The data is a forest. They cost size and lose control of sibling order for no gain. |
| React Flow | Editor-oriented, DOM nodes, React runtime, attribution mark. |
| GoJS, Balkan FamilyTree JS | Closed source and commercial. A licence tied to a domain or to "non-commercial" wording is a risk for a parish and municipality archive served from Google domains. |
| Canvas or WebGL rendering | Not needed at this size; worse for Arabic text, export and accessibility. |
| Adding id or Arabic columns to the family tabs | The owner will not restructure the template. Arabic lives in the separate `Names_AR` tab. |

---

## 6. Architecture

### 6.1 Overview

```mermaid
flowchart LR
  W[Google Sheets workbook] -->|Sheets advanced service, one call| X[Extractor: API response to GridSnapshot]
  X --> P[Parser: GridSnapshot to Model + Issues]
  R[(Id registry in Script Properties)] <--> P
  N[Names_AR tab] --> P
  P --> F[Full model, on the server only]
  F --> A[Visitor field list, section 6.3] --> C[(Cache: visitor model)]
  F --> O[Data-check report] --> S[Sidebar in the workbook, editors only]
  C --> G[getModel via google.script.run]
  G --> U[Client: store, layout, SVG renderer, panels]
  W -.->|xlsx export, fallback only| X2[Extractor: xlsx to GridSnapshot, in browser]
  X2 --> P2[Same parser, in browser]
  P2 --> U
```

Three layers with strict boundaries:

- `shared`: pure TypeScript. No DOM, no Apps Script globals. Grid types, parser, model types, the display-text sanitiser, search folding, `Names_AR` logic, translations.
- `server`: Apps Script entry points. Extraction, cache, registry, the visitor field list, the `Names_AR` writer, menu, sidebar, and the website ping (section 6.14).
- `client`: browser code. Data adapters, state, layout, rendering, interface.

### 6.2 Extraction layer and the grid snapshot

```ts
interface GridSnapshot {
  spreadsheetId: string;
  title: string;
  fetchedAt: string;          // ISO time
  sourceStamp: string;        // modified time or content hash, used as cache key
  sheets: SheetGrid[];
  namedRanges: NamedRangeRec[];
}
interface SheetGrid {
  gid: number;
  title: string;
  index: number;
  cells: CellRec[];           // sparse: only cells with a value, note, fill or link
  merges: MergeRec[];
}
interface CellRec {
  r: number; c: number;       // 1-based
  v?: string;                 // displayed text, not the formula
  note?: string;
  bg?: string;                // "#rrggbb", resolved (no theme references); absent when white or none
  link?: string;              // raw link as stored
}
interface MergeRec { r1: number; c1: number; r2: number; c2: number; }
interface NamedRangeRec { id: string; name: string; gid: number; r1: number; c1: number; r2: number; c2: number; }
```

Server extractor (Sheets advanced service, `Sheets.Spreadsheets.get`):

- Parameters: `includeGridData: true` and a field mask limited to what the snapshot needs: `properties.title, namedRanges, sheets(properties(sheetId,title,index,gridProperties(rowCount,columnCount)), merges, data(rowData(values(formattedValue, note, hyperlink, effectiveFormat.backgroundColor, textFormatRuns.format.link.uri))))`.
- `effectiveFormat.backgroundColor` is already resolved to RGB, so theme colours need no handling. White and absent both map to "no fill".
- Whether in-sheet links come back in `hyperlink` or in `textFormatRuns` as `#rangeid=...` and `#gid=...&range=...`, and whether `namedRanges[].namedRangeId` equals the number in `#rangeid=`, is not verified. Phase 0 checks it. If the ids do not match, the extractor falls back to `SpreadsheetApp` (`getRichTextValues` for links and `getNamedRanges` for ranges) and resolves each link by its target range.
- Formula cells: only `formattedValue` is read, so `GOOGLETRANSLATE` and `COUNTIF` results arrive as text and are ignored by the parser anyway.

Browser extractor (fallback and tests), from the xlsx file:

- Unzip with `fflate` (about 13 KB). Parse the XML with `DOMParser` in the browser and with `@xmldom/xmldom` in tests.
- Read `xl/workbook.xml` (sheets, defined names), `xl/worksheets/sheetN.xml` (cells, merges, hyperlinks), `xl/sharedStrings.xml`, `xl/styles.xml` (fills), `xl/theme/theme1.xml` (to resolve theme colour 9 to `#46BDC6`), `xl/commentsN.xml` (notes), and the relationship files.
- The xlsx has no gid. The fallback gets the gid list from the page configuration (a constant list generated at build time and refreshed by a script), and matches tabs by order and title. A tab that cannot be matched gets a negative synthetic gid and deep links to cells are disabled for it.
- In xlsx a named-range link is stored as a location with the range name, and a literal-range link as `'Tab'!D323:D329`. The extractor rewrites both to the `#rangeid=` and `#gid=&range=` forms using the name as id, so the parser sees one format.

General libraries such as ExcelJS (about 256 KB gzipped) or SheetJS are not used: they are large and their handling of notes and theme colours would still need checking.

### 6.3 Normalised model

The server builds one full model. What a visitor receives is always a copy made through one field list (described after the types). In version 1 the list is set to send every visitor field, so every visitor gets names, dates, spouses, emigration and notes. Owner fields (cell addresses, issues, the spreadsheet id) stay on the server and feed the data check in the workbook. All strings in the model are already passed through the display-text sanitiser (section 7.7). The raw sheet text is not part of any model.

```ts
type FieldSet = 'all' | 'names';   // 'all' in version 1; 'names' is for the later phase, section 9.14

interface Model {
  schemaVersion: 2;
  fieldSet: FieldSet;          // what this copy contains
  sourceStamp: string;
  generatedAt: string;
  families: Family[];
  people: Person[];            // array index is not an id
  unions: Union[];
  branches: Branch[];
  // owner fields: on the server only, never in a visitor copy in version 1
  issues?: Issue[];
  ignoredTabs?: { gid: number; title: string }[];
  spreadsheetId?: string;      // needed for "Open in the sheet"
}
interface Family {
  id: string;                  // "f" + gid
  title: string;               // tab title, sanitised
  titleAr?: string;
  rootIds: string[];
  personCount: number;
}
interface Person {
  // name fields
  id: string;                  // stable id, section 2.8
  key: string;                 // shared person key, section 2.8
  familyId: string;
  name: {
    primary: string;           // first name part of the cell
    alternates: string[];      // other name parts and "Or" names
    ar?: string;               // from Names_AR, section 6.13
    arStatus?: 'ok' | 'draft';
    folded: string;            // search form
  };
  sex: 'M' | 'F' | 'U';
  role?: 'priest' | 'nun';
  parentId?: string;
  childIds: string[];          // display order, section 2.3
  generation: number;          // 0 at the root of the tab
  unionIds: string[];
  parentUnionId?: string;      // the union the person is attributed to
  parentUnionInferred?: boolean;
  unnamed?: boolean;

  // detail fields
  birth?: DateInfo;
  death?: DeathInfo;
  deceased?: boolean;          // true when the note has any text after D
  emigration?: { text: string; country?: string };
  noteLines?: NoteLine[];      // every line of the note, in order, as written
  annotations?: string[];      // text of uncoloured cells beside the person
  anchors?: string[];          // named-range names on this person

  // owner fields
  cell?: { gid: number; a1: string; row: number; col: number; rowEnd: number };
  colour?: string;             // raw fill
}
interface DateInfo {
  text: string;                // as written, without the register entry number
  year?: number; month?: number; day?: number;
  approx?: boolean;
  registerEntry?: string;      // the number after the slash, a source reference
  alternatives?: string[];
}
interface DeathInfo extends DateInfo {
  diedYoung?: boolean;
  diedUnmarried?: boolean;
  context?: string;            // for example a war
}
interface NoteLine {
  kind: 'or' | 'birthDeath' | 'spouse' | 'emigration' | 'note' | 'register' | 'other';
  text: string;                // the line as written, sanitised
}
interface Union {
  // name fields
  id: string;
  personId: string;            // the person whose note holds the entry
  order: number;               // 1, 2, ...
  partnerName: string;         // the name only
  partnerNameAr?: string;
  partnerId?: string;          // set when the partner is a person in the model

  // detail fields
  partnerOrigin?: string;      // text in brackets
  partnerBirthYear?: number;
  comment?: string;
  resolvedBy?: 'namedRange' | 'literalRange' | 'namedRangeText' | 'nameMatch';
  confidence?: 'high' | 'medium' | 'low';
}
interface Branch {
  labelEn: string;
  labelAr?: string;
  personId?: string;
  linked: boolean;
}
interface Issue {
  code: string;                // for example "LINK_STALE"
  severity: 'error' | 'warning' | 'info';
  gid: number;
  a1: string;
  personId?: string;
  message: string;             // English; translated by code on the client
  detail?: Record<string, string>;
}
```

The visitor field list:

- One function, `toVisitorModel(full, fieldSet)` in `server/visitorModel.ts`, makes every copy that leaves the server for the web app page. It is an allow-list: it copies named fields into new objects. Nothing is removed from a full object, so a field added to the model later is not sent until someone adds it to a group.
- There are three groups of fields. `names`: the name fields above, which include the tree structure, sex and role, alternative names, and for each union the partner's name and link. `details`: the detail fields above, which are dates, register entry numbers, emigration, note lines, side notes and spouse details. `owner`: cell addresses, raw colours, issues, ignored tabs and the spreadsheet id.
- The Script Property `VIZ_VISITOR_FIELDS` says what a visitor gets. `all` means `names` plus `details`. It is the value in version 1 and the default when the property is empty. `names` means the `names` group alone. Version 1 never sets it; it exists for the later access-control phase (section 9.14) and is covered by a test from the start (M4).
- The `owner` group is not sent to the web app page in version 1 (section 6.10 gives the reason). A second property, `VIZ_SHEET_LINKS`, can add the cell address and the spreadsheet id to the visitor copy so that the panel shows "Open in the sheet". It stays `off` as long as the workbook is readable by link. It may be set to `on` only if the optional restriction of section 9.13 is carried out.
- The client draws a line or a control only when its field is present. It has no second code path for a reduced model. A `names` copy therefore gives a correct, smaller interface with no client change other than the unlock form of the later phase.
- The Links tab register number is in no model. The server uses it to join the English and Arabic branch labels and then drops it.

`deceased` is true when the note has any text after `D` (a date, a year, or a word such as "Single" or "Young"). It is displayed. It is not used to hide anyone.

### 6.4 Layout

- Per view, build a `d3.hierarchy` from the visible people (collapsed branches are cut).
- Layout with a tidy tree and a fixed node size per axis. An entry is a line of text on its band, as plan 02 section 6.7 specifies. Entries have one of two heights (name; name and years), and twice that when a name is shown in both scripts. If the fixed size wastes too much space, switch to `d3-flextree`, which takes a size per node. Phase 4 decides after measuring.
- Bands, band labels and mirroring follow plan 02 section 6.10.
- Default orientation: horizontal. Generations are columns, as in the sheet, so the owner recognises it. In English the root is on the left; in Arabic the root is on the right and the tree grows to the left. Mirroring is done by negating the generation axis after layout.
- Second orientation: vertical, root on top. In Arabic the sibling order runs right to left.
- A spouse is drawn as a small linked box beside the person's entry (plan 02 section 6.8), not as a tree node, so that it does not disturb the layout. A box whose union has a `partnerId` is a button that jumps to that person.
- Marriage links between two visible people are drawn as dashed curves on a separate layer above the tree edges. When the partner is not visible, the box shows a small "in another family" mark instead.
- The "whole village" view puts the 12 roots under an invisible super-root, grouped by family with a family header.
- The "person focus" view shows: the chain of ancestors up to the root (one entry per generation, siblings collapsed into a count), the person, all descendants to a chosen depth, the spouses, and for a married-in woman a link to her birth family. When the mother of the person is a resolved person, her own ancestor chain is offered as a second line.
- Positions are computed in a pure function `layout(visibleTree, options)` and animated on change with a short transition. Transitions are skipped when more than 300 nodes move or when the user asked the system for reduced motion.

### 6.5 Rendering and performance

- One `<svg>` with a zoomable group. Layers in order: generation bands, tree edges, marriage curves, entries, the lineage thread and highlight overlays.
- Viewport culling: after each zoom or pan (throttled to one frame), only nodes inside the viewport plus a margin are in the DOM. With 2,038 people fully expanded this keeps the DOM to a few hundred nodes.
- Level of detail, as in plan 02 section 6.7: far, symbols only; middle, symbols and names; near, names and years. In the whole-village view one more level exists below "far": each family becomes a labelled block.
- Initial state: each family opens with the root and the first three generations, at a zoom where names are readable, on every screen size (section 7.9). "Expand all" is available per branch and per family.
- Budget: first paint of the page shell under 1 second after the HTML arrives; tree visible under 1 second after data arrives; pan and zoom at 50 frames per second or better on a mid-range phone with the largest family (767 people) in its default state, and 30 or better with it fully expanded. Phase 8 measures this with the device matrix of section 7.9.

### 6.6 Interaction model

- Pan by drag (one finger on touch), zoom by wheel, pinch and buttons. Double tap zooms in on the tapped point. On phones the controls "Fit", "Back to selected person", "Back to root", zoom in, zoom out and "List" form a cluster at the bottom edge (section 7.9); on a desktop they are in the toolbar.
- Click or tap on an entry selects the person, opens the panel (on phones the bottom sheet at its peek state), and highlights the lineage path to the root with the thread.
- A toggle on each entry with children collapses or expands the branch; its hit area is at least 44 by 44 px. The actions on a person (centre here, show this lineage only, expand all below, collapse all below, show in the other family, copy link) are buttons in the panel. Long press and right click open the same actions as a shortcut and are never the only way.
- "List" switches to an outline of the current family: nested, collapsible entries with the same symbols. "Tree" switches back. Nothing is shown on hover only.
- Highlight modes for the selected person: ancestors, descendants, both, and "path between two people" (pick a second person; the path goes through the nearest common ancestor inside a tab, and across tabs through resolved marriages when one exists).
- Search box, always visible, with results as you type (section 6.8). Choosing a result expands the needed branches, pans and zooms to the person, highlights the lineage path and opens the panel. All matches can be marked on the tree and stepped through with next and previous.
- Filters that dim non-matching people: family, generation, sex and role, emigrated (by country), marked deceased or not, born between two years. The same filters narrow the search results (section 6.8).
- Breadcrumb showing the lineage of the selected person; each crumb is clickable.
- Keyboard: arrow keys move along parent, child and sibling; Enter opens the panel; `/` or Ctrl+K (Cmd+K on a Mac) focuses search; `+` and `-` zoom; Escape closes panels.
- Person panel: names (primary, alternates, Arabic), sex and role in words, parents, children, siblings, spouses with their details and jump buttons, birth and death as written and as parsed, the register entry number as a separate "Register entry" line, every note line as written, side notes, marks for values that are assumed or approximate (mother assumed, approximate date, marriage link not resolved, Arabic spelling not reviewed), "Copy link to this person", and "Open on the family website" when `VIZ_SITE_BASE_URL` is set (section 6.14). An "Open in the sheet" link (`https://docs.google.com/spreadsheets/d/<id>/edit#gid=<gid>&range=<A1>`) appears only when `VIZ_SHEET_LINKS` is on (section 6.3).
- On phones, and on tablets in portrait, the panel is a bottom sheet with a peek, a half and a full state, and it holds a "Jump to branch" list. From 1024 px it is a side panel at the inline end. Every control is at least 44 by 44 px with 8 px between neighbours. Section 7.9 has the full list of phone rules and how each is met.

### 6.7 Languages and right-to-left

Interface text:

- Two dictionaries, `en` and `ar`, as typed TypeScript objects. No runtime dependency. There is no French.
- English is the default. The language is taken from the `lang` URL parameter, then from the saved choice. The browser language is not used to switch away from English. A visible toggle switches at any time.
- `<html lang dir>` is set to `ar` and `rtl` or `en` and `ltr`. The layout uses CSS logical properties (`margin-inline-start`, `inset-inline-end`) so one stylesheet serves both directions.
- Digits are Western (0 to 9) in both languages. Numbers produced by the interface never go through locale formatting that could yield Arabic-Indic digits: formatting uses the `en` locale or the `-u-nu-latn` extension.
- Every string in both dictionaries must pass the copy rules of section 7.6. The build fails otherwise.

Text from the sheet:

- Every piece of sheet text is rendered in an element with `dir="auto"` (or `unicode-bidi: plaintext` in SVG), so a Latin name inside an Arabic interface, or an Arabic word inside an English note, is ordered correctly.
- Notes are shown as written, after the display-text sanitiser. They are never machine translated.

Arabic names:

- They come from the `Names_AR` tab (section 6.13). A person's Arabic name is produced only when every word of the primary name has an Arabic spelling there. Otherwise the Latin name is shown, also in Arabic mode.
- Display modes for names: Latin only, Arabic only, both (Arabic on top in Arabic mode, below in English mode).
- An Arabic name built from at least one unreviewed row is marked as a draft in the panel.

Fonts and Arabic typography are specified in plan 02 section 6.6; how the fonts are loaded here is in section 7.5.

### 6.8 Search

The owner's requirement: everything is easily searchable by everyone. Search is the main way into the tree, ahead of panning. This section is the visualiser's side. The rules for what matches what (folding, variants, typing mistakes, fields, ranking) are in section 6.15 and are shared with the website plan.

Who it is for: older relatives, relatives abroad who do not read Arabic, people who read only Arabic, people on phones. There is no syntax to learn. A person types what they know, in any order, in either script.

The box:

- It is visible on every view. On phones and tablets it is a full-width row at the top, directly under Google's banner, not an icon that has to be opened first. On a desktop it is in the toolbar. The field asks the phone keyboard for a search key and switches off autocapitalisation, autocorrection and spell checking, which fight with names. Its text is at least 16 px so that phones do not zoom the page on focus.
- On a desktop, `/` and Ctrl+K (Cmd+K on a Mac) move the keyboard focus to it. Escape clears it and returns the focus to the tree.
- It accepts Latin and Arabic text in the same field (`dir="auto"`), whatever the interface language.
- Results appear as the person types, from the second character (from the first for a digit or an Arabic letter). There is no search button to press.

What can be searched (the field list of section 6.15): given names, alternative spellings (the `/` variants and `Or` names), family and branch, the father's and the grandfather's name, spouse names from notes, birth and death years, emigration country, the text of notes and side notes, and the register entry number. Arabic names from `Names_AR` are searchable, draft spellings included. Queries can mix these: a name and a father's name, a name and a year, a name and a country. "X son of Y son of Z", typed with or without the joining words, in English or Arabic, is understood.

The result list:

- Each row disambiguates the person, because given names repeat a lot: the lineage ("given, child of father, child of grandfather"), the family (tab) and branch, the generation, the years of birth and death when known, and the Arabic name when there is one. When the match came from a spouse, a note, a country or a register entry, the row shows that field with the matched words.
- A line above the list gives the count, for example "37 people".
- On phones and tablets the results appear in the page directly below the field, never in a floating dropdown, so that the first results stay visible above the on-screen keyboard (section 7.5 explains why the list is not sized to the keyboard). On a desktop they are a panel under the field.
- Filters narrow the list: family, generation, sex, marked deceased or not, emigration country. Each shows the number of results it would leave. On a desktop they are a row above the list. On phones and tablets in portrait they open in a bottom sheet whose button states the outcome, for example "Show 43 results". "Living" cannot be stated as a fact, because the sheet only knows who has a `D` entry; the filter is therefore worded as "marked deceased" and "not marked deceased".
- The list shows the first 50 results and a "Show more" control. Arrow keys move through it and Enter chooses.
- When no person matches every word, the list shows the closest ones under the sentence "No one matches every word. Closest results:" (section 6.15, ranking).

Choosing a result: the visualiser switches to the person's family if needed, expands every collapsed ancestor, pans and zooms to the entry, highlights the lineage path to the root, and opens the panel.

All matches on the tree:

- Pressing Enter in the box without choosing a row, or the control "Show all on the tree", marks every match on the tree with a ring. The overview map (S4) shows the same matches as dots; it does not exist on phones, where the counter and the next and previous buttons do that work.
- "Next" and "Previous" buttons, and Enter and Shift+Enter while the box has the focus, step through the matches in result order. A counter reads "3 of 37". Each step does what choosing a result does.
- A collapsed entry that hides matches carries the number of hidden matches. The family picker shows the number of matches per family. Stepping crosses from one family to the next.
- Clearing the box removes the marks.

States. The wording is that of plan 02 section 6.12 and follows section 7.6:

- Nothing typed: the placeholder "Search a name, a year or a place". When the box has the focus, the links to the browse lists appear below it.
- No result: "No one found for <query>. Try another spelling, or fewer words.", then up to three nearby names from the vocabulary as buttons, then the links to the browse lists. No error styling; not finding someone is not an error.
- Index not ready yet (first moments after load): the box is usable and shows "Reading the names".

Browsing, for people who do not know what to type. One "Browse" view with four lists, reachable from the first screen and from the empty and no-result states:

- By family: the people of one family in alphabetical order of given name, each with the lineage line, with a jump bar of initial letters (Latin or Arabic according to the language).
- By generation: for one family, the people of each generation.
- By country: people with an emigration entry, grouped by country.
- By decade: people grouped by decade of birth, and a group for "year not known".

Every entry of a list behaves like a search result. The generations view (S6) and the diaspora view (S8) are richer presentations of the second and third lists; the lists themselves are part of the must-have (M20).

Mechanics:

- The index is built on the client from the model, after the tree is first drawn, in slices that do not block input. It is a vocabulary of distinct folded words with, for each word, the people and fields where it occurs (section 6.15 defines the keys). No search library is used; the tiers of 6.15 are specific to these names and a general library would not apply them.
- Size today: 2,038 people. Design size: 3,000 people.
- Estimates, not measured: 8,000 to 12,000 distinct words at the design size once note text is included; build time under 150 ms on a desktop and under 600 ms on a mid-range phone; 3 to 6 MB of memory; under 10 ms per keystroke on a desktop and under 30 ms on a mid-range phone. Phase 5 measures all four on a fixture enlarged to 3,000 people, and these numbers are its pass marks. If the phone build time fails, note text is indexed in a second pass after the names.
- A typing mistake is looked up against the vocabulary, not against every person, which keeps the tolerant tiers cheap.
- If note text is indexed in a second pass, the current query is run again when that pass ends, so a word that matches only in a note appears without the person typing again. Plan 02 has the same rule for its notes file.
- Search state is part of the address (section 6.9): the query, the filters and the position among the matches. Opening such a link runs the search again and lands on the same match.
- Screen readers: the box follows the combobox pattern (`role="combobox"`, a `listbox` of results, `aria-activedescendant`). A polite live region announces the count after typing pauses ("37 people found", "No one found"), and the position when stepping ("3 of 37", then the lineage line).

### 6.9 State, deep links, caching, updates

URL state (web app): `?p=<personId>&v=<view>&f=<familyId>&lang=<en|ar>&o=<h|v>`, and for search `&q=<query>&qf=<filters>&qi=<position among the matches>`. The query is stored as typed, so a link written in Arabic stays in Arabic. Read with `google.script.url.getLocation`, written with `google.script.history.replace` on every selection and `push` on view changes. "Copy link" builds `https://script.google.com/macros/s/<id>/exec?...`. Links from the visualiser to the website are built from the single base address of section 6.14.

Client state: one store (plain object plus subscribe) holding model, selection, expanded set, view, filters, language. Language, orientation and the last family are saved in `localStorage` when available. The model is not saved in the browser.

Server cache:

- One entry per workbook state and field set: `VIZ:model:<schemaVersion>:<sourceStamp>:<fieldSet>`. In version 1 only the `all` entry exists. The value is the visitor copy as JSON, gzipped with `Utilities.gzip`, base64 encoded, split into chunks under 90 KB, written with `putAll` and a 6-hour lifetime, plus an index entry listing the chunks. The data-check report for the sidebar is cached the same way under `VIZ:check:<schemaVersion>:<sourceStamp>`.
- `sourceStamp` is the modified time of the workbook file, read through the Drive advanced service with the `drive.metadata.readonly` scope. Reading it costs one fast call per page load. The `Names_AR` tab is in the same workbook, so a correction there changes the stamp too. If phase 0 shows that note edits do not change the modified time promptly, the stamp is replaced by a 5-minute time bucket and the "Refresh now" action.
- On a cache miss the server extracts, parses, updates the registry, makes the visitor copy and the data-check report, stores both, and returns the visitor copy. A script lock (`LockService`) makes sure only one execution rebuilds at a time; the others wait and then read the cache.
- The change trigger rebuilds the cache in the background after edits, so the first visitor after an edit does not wait. The trigger is an optimisation, not a requirement.

How an edit shows up: the owner edits the sheet; the next page load (or the "Reload data" button in the visualiser) sees a new stamp and gets fresh data, a few seconds later at most. Pages already open show a small "The sheet has changed. Reload" notice, found by polling the stamp every 5 minutes while the tab is visible.

Registry storage: Script Properties under the `VIZ_REG_` prefix, as gzipped base64 JSON split into 8 KB values. Estimated size 60 to 90 KB, within the 500 KB limit that the whole project shares. If it outgrows the limit, move it to a JSON file in Drive created by the script.

Response to the client: `google.script.run.getModel(knownStamp)` returns either `{ unchanged: true }` or the gzipped base64 visitor copy, which the client inflates with `DecompressionStream` (or `fflate` when the browser lacks it).

### 6.10 Error reporting: how the owner learns which cell is wrong

The parser emits issues. Nothing is written into the existing tabs.

| Code | Severity | Raised when |
|---|---|---|
| `STRUCT_OVERFLOW` | error | a child block extends below its parent block |
| `STRUCT_OVERLAP` | error | two blocks in one column overlap |
| `STRUCT_ORPHAN` | error | a person cell has no ancestor and is not in column A |
| `STRUCT_SKIP` | warning | the parent column is empty on that row |
| `STRUCT_MERGE_MISMATCH` | warning | merge-based and position-based parents differ |
| `MERGE_HORIZONTAL` | warning | a merge spans several columns |
| `COLOUR_UNKNOWN` | warning | fill colour matches no legend and no hue rule |
| `COLOUR_MISSING` | warning | a named cell with a note has no fill |
| `NAME_EMPTY` | info | coloured cell without a name |
| `NAME_MULTI` | info | several names separated by `$` in one cell |
| `NOTE_MISSING` | info | person without a note |
| `NOTE_UNKNOWN_LINE` | info | a note line fits no letter |
| `NOTE_FIELD_SUSPECT` | info | a field looks misplaced, for example a person name on the `E` line |
| `DATE_UNPARSED` | info | a birth or death value with digits that fits no shape |
| `LINK_STALE` | warning | a literal-range link that no longer starts at a person |
| `LINK_UNVALIDATED` | warning | the link target does not name this person as a spouse |
| `LINK_AS_URL` | info | a named-range name typed as a web address |
| `LINK_RESCUED` | info | a stale link resolved by name; says which person was chosen |
| `RANGE_SPAN` | info | a named range does not cover exactly one person's block |
| `DUP_SIBLING_NAME` | info | siblings share a name (ids depend on their order) |
| `BRANCH_UNLINKED` | info | a row in the Links tab has no link |
| `LEGEND_MISSING` | warning | a family tab without a readable legend in row 1 |
| `COLOUR_NOT_IN_LEGEND` | info | a person cell whose colour is classified by hue but is not a legend colour of its tab; grouped by colour in the report |
| `CELL_SIDE_NOTE` | info | an uncoloured cell with text beside a person, shown as a side note |
| `MOTHER_INFERRED` | info | a man with several unions and children; the children are attributed by the rule of 2.7 |
| `TEXT_CHAR_REMOVED` | info | the sanitiser removed an asterisk or a heading marker from this cell's text |
| `NAMES_AR_DUPLICATE` | warning | two rows of `Names_AR` have the same key |
| `NAMES_AR_STATUS` | info | a `Names_AR` row has a status other than `draft`, `ok`, `skip` or empty |

Where the owner sees them:

- In the workbook: menu "Family tree", then "Check the sheet", opens a sidebar. It lists the issues grouped by tab and severity, and clicking an issue selects the cell in the sheet (`range.activate()`). Below the list it has a section for colours that are not in a legend (grouped by colour, with their cells), a section for side-note cells, and a section for `Names_AR` (rows by status, missing spellings by count, duplicate keys). A summary line gives the counts of people, families, unions resolved and unresolved, issues by severity, and the time the data was read.
- Every issue that belongs to a person has a link "Show in the visualiser". It opens the web app on that person in a new browser tab, through the ordinary deep link by person id.
- A sidebar is narrow, which suits a list. For the wider sections the same content can open in a dialog over the sheet (`showModelessDialog`). The size such a dialog may have is not verified; phase 0 checks it.
- In the visualiser: there is no data-check page. The marks that help any reader stay in the person's panel: mother assumed, approximate date, marriage link not resolved, Arabic spelling not reviewed. They come from fields of the model, not from the issue list.

Why the data check is in the workbook only. The owner decided that it no longer needs a password; where it lives is decided here, and the owner can overrule it (section 11.3).

1. Its readers are the owner and the editors. They work in the workbook, the fix is made in the workbook, and one click in the sidebar lands on the cell. A page in the web app would add a detour.
2. A data check in the web app needs the spreadsheet id and cell addresses in the page. The workbook is readable by anyone with its link, and the owner has decided to leave it so for now. Anyone who holds the id can open the whole workbook, and the workbook holds more than the two tools show: the Read_ME tab with acknowledgements that name living people, the draft tabs, and the register numbers of the Links tab, which the owner said are never displayed. A page open to everyone must not hand that out.
3. If the workbook is restricted one day (section 9.13), the links would work only for the accounts the owner has added, which are the same people who can open the sidebar. Nobody else would gain anything.
4. With no password, a page in the web app would be open to every visitor. A list of mistakes in the sheet is not what a relative should meet, and an unlisted address would only pretend to hide it.
5. The visitor copy stays smaller: no issues and no cell addresses for 2,038 people.

What is lost is seeing an issue in the context of the tree. "Show in the visualiser" covers that. If the later access-control phase is built, the page can come back behind the password: the issue list is in the `owner` group of the field list, so it is a setting and one page, not a redesign.

### 6.11 What visitors see in version 1, and the switch kept for later

Version 1 has no access control. The owner decided, and has confirmed, that the website publishes everything in clear, living people included. A password in the visualiser would hide nothing that is not already public there, so there is none.

| | Every visitor of the web app, version 1 |
|---|---|
| Tree structure, names, alternative names, Arabic names | yes |
| Sex and role (drawing style) | yes |
| Spouses: name, origin, birth year, comments | yes |
| Dates, register entry numbers | yes |
| Emigration, notes, every note line as written | yes |
| Side notes from uncoloured cells | yes |
| Search by name, year, spouse, place; statistics; diaspora | yes |
| Data check, cell references, "Open in the sheet" | no, in the workbook only (section 6.10) |
| Links tab register numbers | never |

There is no unlock form, no token, no password property, no rate limit and no rotation procedure in version 1. The page calls three server functions (section 6.12) and none of them takes a secret.

What version 1 keeps so that access control can be added without restructuring:

- The server builds every outgoing copy through the one field list of section 6.3. Restricting visitors to names is the setting `VIZ_VISITOR_FIELDS = names`.
- The cache key already carries the field set, so a names copy and a full copy can sit side by side.
- The client draws only what is present in the copy it holds.
- The full model and the owner fields never appear in the HTML page itself. The page gets its data only through `getModel`, apart from the family titles and counts that `doGet` writes into the first screen (section 7.4), which belong to the `names` group.
- A test (M4) runs the field list in `names` mode from the first release, so the seam cannot rot unnoticed.

The later design (names for everyone, one shared password for the rest, the same password as the website, one rotation procedure for both) is section 9.14. The decisions about the shared password and the joint rotation apply only there. No wording for a locked state exists in version 1; it is written when that phase is taken up.

Limits of version 1, stated plainly:

- Anyone with the web app address sees the dates and notes of living people, children included. This is the owner's decision and matches the website.
- There is no record of who looked at what.
- What has been public cannot be recalled later. Adding a password afterwards protects new and changed data only; copies, screenshots and search engine caches of the earlier state remain.

### 6.12 Server functions and what the web can call

Every top-level function of an Apps Script project can be called from the web app page through `google.script.run`, and in this project it would run as the owner. The server code therefore follows these rules:

- Exactly three functions are meant for the page: `doGet`, `getStamp`, `getModel`. None of them takes a secret, and none returns an owner field (section 6.3). The later access-control phase would add a fourth, `unlock` (section 9.14).
- Functions that write (to `Names_AR`, to properties, to the cache) or that send the website ping take no arguments from the caller that could steer them, and are safe to run at any time.
- Helper functions have names that end with an underscore, which Apps Script treats as private.
- Whether menu items and triggers can point at underscore-named functions is not verified. Phase 0 checks it. If they cannot, the menu handlers stay public and rely on the "safe to run at any time" rule, and the ping handler gets its own rate limit.
- Every function that writes, changes a property, or belongs to the owner's tools starts with one guard, `assertEditorContext_()`. It calls `SpreadsheetApp.getUi()`, which is expected to throw when the code was started from the web app page and to succeed when started from the workbook menu or a sidebar. Functions started by a trigger use a second guard that checks the trigger's event object. That `getUi()` fails in the web app context is not verified; phase 0 checks it. If it does not, the guard falls back to a secret that only the menu and sidebar code paths receive.
- The function that hands the data-check report to the sidebar carries the same guard. The report contains cell references, and the guard is what keeps the web app page from fetching it.
- Writing to the workbook. Two modules of the project write, each through its own helper, and nothing else does:
  - The visualiser writes to one tab only, `Names_AR`. One helper, `writeNamesTab_`, performs all its writes and refuses any other tab by gid.
  - The review module of plan 02 (its phase 13 and section 7.6) writes to family tabs when the owner accepts a suggestion. It has its own helper, which accepts only the gids of tabs with the role `family` (section 2.1) and only while it holds the document lock. It never writes to `Names_AR`, `Read_ME`, `Links` or the ignored tabs. Plan 02 owns that module, its apply steps, its journal and its undo.
- The review module cannot be reached from the web app page. Each of its top-level functions starts with the editor-context guard above, and its apply functions also check that `Session.getActiveUser()` is the owner, as plan 02 specifies. For an anonymous visitor of a web app that runs as the owner, the active user is expected to be empty, so the second check fails as well. This behaviour is not verified; phase 0 step 12 checks it together with the guard.
- The list of functions meant for the page stays at three. The build test of section 6.14 fails when a top-level function is neither on that list nor guarded.

### 6.13 The `Names_AR` tab: specification

This section is the shared contract for the visualiser and for the website. It is meant to be read on its own.

Purpose. Map each distinct Latin spelling of a name word found in the workbook to its Arabic spelling, so that names can be shown and searched in Arabic. The family corrects it over time. The existing tabs are not changed.

Location. A tab in the same workbook, titled exactly `Names_AR`. Consumers find it by title. It is not a family tab and is never parsed as one.

Layout. Row 1 is the header. Each later row is one entry. Consumers find columns by header text (trimmed, case ignored), not by position, and ignore columns they do not know. Empty rows are skipped.

| Header | Written by | Content |
|---|---|---|
| `latin` | script, or a person adding a row | One spelling, as it appears in the workbook after the display-text sanitiser, trimmed. Normally one word. A person may add a phrase of several words (for example a two-word family name). Required. |
| `arabic` | script draft, then people | The Arabic spelling. Vowel marks are not needed. May be empty. |
| `status` | script, then people | `draft`: proposed by the script, nobody has checked it. `ok`: checked by a person. `skip`: not a name, or keep it in Latin. |
| `kind` | script | `given`, `family` or `mixed`: where the spelling was seen (as a person's own name, only inside spouse or family labels, or both). Information for reviewers. Consumers ignore it. |
| `count` | script | How many times the spelling occurs in the workbook at the last update. Information for reviewers, useful for sorting. Consumers ignore it. |
| `source` | script | `links`, `seed` or `rule` for a draft made by the script (see below); `manual` for a row added by a person. Consumers ignore it. |
| `same_as` | people | Optional. Another `latin` spelling that is the same name (for example a French or English form). Used for search only. |
| `comment` | people | Free text. Consumers ignore it. |

Key. The lookup key of a row is its `latin` value after: the display-text sanitiser, NFKC, lower case, and collapse of inner spaces to one space. Hyphens, apostrophes and doubled letters are kept, so each distinct spelling has its own row. If two rows have the same key, the first one wins and the data check reports the second.

Which spellings get a row. The script collects words from:

- person cells in the family tabs: every name part (the value split on "/" and line breaks);
- names on `Or` lines of notes;
- spouse names on `S` lines (the name only: bracketed places, years and comments are left out; names written with underscores are split on the underscore);
- the titles of the family tabs.

Each name part is split on spaces. A word is kept if it has at least one Latin letter. Words made only of digits or question marks are left out, and so are words already in Arabic script.

Status rules for consumers:

| `arabic` | `status` | Meaning |
|---|---|---|
| filled | `ok` | Use it. |
| filled | empty | Use it and treat it as `ok`. A person typed it and forgot the status. |
| filled | `draft` | Use it, and mark the resulting name as a draft. |
| any | `skip` | Do not translate this word. A name containing it stays in Latin. |
| empty | any other | Missing. A name containing it stays in Latin. |
| filled | any other text | Treat as `draft` and report it in the data check. |

Building a person's Arabic name:

1. Take the primary name part and split it into words.
2. Match the longest phrase first: if two or more adjacent words form a key that exists, use that row; otherwise look up each word.
3. If every word has a usable Arabic spelling, the Arabic name is those spellings joined by single spaces, in the same order. Its status is `ok` if every row used was `ok`, else `draft`.
4. If any word is missing or `skip`, the person has no Arabic name.

The same steps give Arabic for alternative names, spouse names and family titles. Lineage names are built by joining the Arabic names of the person, the father and the grandfather.

Search. Rows with status `ok` and rows with status `draft` are both used for search, in both directions. `same_as` links spellings into groups; a query that matches one member of a group also finds the others. The full search rules are in section 6.15.

Draft generation. The owner runs "Family tree", then "Update the Arabic names tab". The script:

1. Creates the tab with the header row if it does not exist. It adds a dropdown on `status` (`draft`, `ok`, `skip`) and a conditional format that tints rows whose status is `draft`. These are aids in the sheet; consumers rely on the `status` text only.
2. Collects the spellings and their counts as described above.
3. Appends a row for every spelling that has no row yet, with a proposed Arabic spelling, status `draft` and the source:
   - `links`: taken from the Links tab. Each branch has an English label and an Arabic label, joined internally by register number. When both labels have the same number of words, the words are paired by position.
   - `seed`: taken from a list of common Lebanese given names and family names that ships with the script and was written by the engineer.
   - `rule`: produced by a letter-by-letter transliteration table (digraphs such as `kh`, `gh`, `ch`, `ou` first, then single letters). This is a rough guess and will often need correcting.
   A spelling with no proposal gets a row with an empty `arabic` and status `draft`.
4. Updates `count` and `kind` on existing rows.
5. Never changes `arabic`, `status`, `same_as` or `comment` on an existing row whose `arabic` is filled. To get a new proposal, a person clears the `arabic` cell and runs the update again.
6. Never deletes or reorders rows. A spelling that no longer occurs keeps its row with count 0. People may sort or filter the tab freely, because lookups go by key.

The script does not call a translation service. Machine translation translates meanings, which is wrong for names.

Marking drafts. There is no dedicated reviewer and no review step for now; anyone with edit access may correct a row at any time.

- In the sheet: status `draft` and the tinted row.
- In the workbook's data check: a section "Arabic names" with the number of rows by status, the missing spellings ordered by count, and duplicate keys.
- In the visualiser: by the owner's decision, draft spellings are displayed from the start. The mark for a draft is the same for every consumer: the name is drawn like any other on the tree, and the person's panel carries the line "Arabic spelling not reviewed". A consumer may offer a switch to hide drafts; its default is to show them.

If the tab is absent, there are no Arabic names. Everything else works.

How the tab reaches each consumer. The visualiser reads it with the other tabs in the same extraction call. The website reads it from the xlsx export as plain cell values. Neither needs notes, colours or merges from this tab.

### 6.14 One bound script project for the visualiser and the website

The website of plan 02 is built from one public GitHub repository and served by GitHub Pages. It is rebuilt when the bound script starts its build workflow. That code lives in the same bound Apps Script project as the visualiser. One project, one deployment process, no second bound script.

Who owns what:

| Thing | Visualiser (this plan) | Website (plan 02) |
|---|---|---|
| Source files | `src/server/*` except the two below | `src/server/sitePing.ts` (watcher, ping, token handling; plan 02 section 4.2); `src/server/siteSuggest.ts` and its sidebar for the review of suggestions (plan 02 phase 13) |
| Script Properties prefix | `VIZ_` | `SITE_`, for state that is not secret (for example the time of the last ping) |
| User Properties | none | the GitHub token for the ping, key `SITE_GH_TOKEN`, in the user properties of the owner's account. It is never in Script Properties, so other editors of the workbook cannot read it |
| Cache key prefix | `VIZ:` | `SITE:` |
| Menu items in the single "Family tree" menu | "Open the visualiser", "Check the sheet", "Refresh now", "Update the Arabic names tab" | after a separator: "Update the website now", "Set the website token"; after a second separator: "Review suggestions", "Undo last apply" |
| Triggers | a handler on the shared change and edit triggers that marks the cache stale (an optimisation) | a handler on the same two triggers that marks the workbook as changed, and one time-driven trigger, every 10 minutes, for its watcher |
| Scopes | `spreadsheets`, `drive.metadata.readonly`, `script.container.ui`, `script.scriptapp` | adds `script.external_request` and the mail scope for its failure email |
| Functions the web app page may call | `doGet`, `getStamp`, `getModel` | none |

Rules:

- There is one `onOpen`, which builds the whole menu from two lists, one per plan.
- Triggers. The project has one installable change trigger and one edit trigger. Each has a single dispatcher that calls the visualiser's handler and the website's handler in separate `try` blocks, so a failure on one side does not stop the other. The project has one time-driven trigger, which belongs to the website's watcher and runs as the owner (plan 02 section 4.2). Neither side reads the other's properties. Three triggers are far below the limit of 20.
- The ping function can be reached from the web app page like any top-level function (section 6.12). Plan 02 makes it safe: it takes no arguments, only starts the workflow, and refuses to run more often than once every 2 minutes.
- The manifest lists the union of the scopes. The owner authorises once, and again when a scope is added.
- Whichever of the two is implemented first creates the project. The second adds its files to it. The build produces one bundle.
- Menu names in this table are the ones to use. If plan 02 names an item differently, the two plans are reconciled before either is implemented.

The website's address. The visualiser reads one Script Property, `VIZ_SITE_BASE_URL` (for example the default `github.io` address now, the custom domain later). Every link to the website is built by one helper from that value. If the property is empty, no link is shown. Moving to a custom domain means changing this one property; no new deployment is needed. There are two kinds of link. The menu has a link to the website's front page. The person panel has "Open on the family website", which is `<base>/go/#k=<person key>`, with `&lang=ar` added in Arabic mode. The person key is the shared address of section 2.8, defined in plan 02 section 4.7; the website resolves it to the person's page. If the website does not know the key (a rename on one side that the other has not seen yet), its page says so and offers its search. The suggestion form's locator carries the same key (feature L1).

The review module for suggestions. The owner wants the suggestions phase of plan 02 (its phase 13 and section 7.6). Relatives send suggestions through a form into a private spreadsheet. The owner opens "Family tree", then "Review suggestions", sees each suggestion beside the current state of the branch, and accepts, edits or rejects it. An accepted suggestion is written into the family tab by the script. Plan 02 specifies all of it. This plan fixes how it lives in the shared project:

1. Separate module. All of its code is in `siteSuggest.ts` and its own sidebar file. It does not import the visualiser's writer helper, and the visualiser's code does not import it.
2. Separate menu entries: "Review suggestions" and "Undo last apply". No visualiser menu item, trigger or web app path leads to the module.
3. Not reachable from the web app page. Every top-level function of the module starts with the editor-context guard of section 6.12 and its apply functions check for the owner. Its helpers are private (names ending with an underscore). The sidebar calls the server through `google.script.run` from inside the spreadsheet, which the guard allows; the same call from the web app page is refused.
4. No change to what the web app can call. The list stays `doGet`, `getStamp`, `getModel`. A test in the build lists every top-level function of the bundle and fails if a function that is neither on that list nor guarded appears.
5. Two writers, two allow-lists. The module's writer accepts family tabs only, under the document lock. The visualiser's writer accepts `Names_AR` only.
6. Scopes. The `spreadsheets` scope that the project already declares covers the writes to family tabs and the reading of the private response spreadsheet, so the owner sees no new permission for those. Plan 02 adds whatever its form handling needs. Because the permission alone would not stop a write, the guard and the function test are what protect the family tabs.
7. Shared reading code. The module needs to find a person in a tab and to check the tab's structure before and after an apply. It uses the same pure parser as the visualiser (`shared/parse`), bundled once in the project. It reads the sheet live through its own guarded functions and does not use the visualiser's cache, because the cache can be a few minutes behind.
8. Showing the branch in the review sidebar. Plan 02 shows the parent, the existing children and the affected note as text. If a drawn outline is wanted there, the sidebar bundles the visualiser's list view component (`OutlineList`, section 7.9) at build time and feeds it from a guarded function of the review module that returns one branch. Nothing is added to the web app's callable list, and the web app page is not loaded inside the sidebar. For a wider look at the surroundings, a link "Show in the visualiser" opens the parent in the web app by its person id, as the data check does.
9. After each apply, the visualiser sees an ordinary edit: the stamp changes, the cache is rebuilt, and the new person appears. Person ids are kept by the matching rules of section 2.8; a row inserted by an apply is the same case as a row inserted by hand. Plan 02's test cases for row insertion include a check that the visualiser's ids are unchanged after an apply.
10. Undo. "Undo last apply" belongs to the module. After an undo the visualiser again sees an ordinary edit; the removed person's id becomes a tombstone (section 2.8).

### 6.15 Shared search rules: folding, variants, fields and ranking

This section is shared with `plans/02-self-hosted-website-plan.md`, like the `Names_AR` contract of section 6.13. Both tools must give the same people for the same query. Each tool keeps its own interface and its own way of building the index. The rules live in pure TypeScript and are the same files in both repositories: `src/shared/search/` here, `shared/search/` in the website repository. Whichever tool is built first creates the directory; the other takes it as it is. Neither tool uses a search library.

What the shared directory holds: `types.ts` (a neutral record of a person's searchable fields, and the shape of a match), `keys.ts`, `personKey.ts` (the path key string and the person key of section 2.8), `query.ts`, `rank.ts`, `equivalents.json`, `countries.json`, and their tests. It does not hold the index. Each tool fills the neutral records from its own model and builds its own maps: the visualiser in the browser after load (section 6.8), the website at build time. A test in each repository pins a hash of the directory (file contents with line endings normalised), so that a local edit is noticed and the two copies cannot drift silently.

Three points need care on both sides. Plan 02 lists them in its section 4.7; this is what they mean here:

1. Fields that arrive later. A tool that indexes note text after the names must run the current query again when the notes are indexed. The visualiser does this if it uses its second pass (section 6.8). The shared cases are run against the complete index.
2. The path key. The shared cases name people by the person key, which is a hash of the path key of section 2.8. Both tools must build it exactly as section 2.8 specifies, with the shared `pathKey()` function and not with code of their own. The visualiser's id code imports `keys.ts` for this. The two definitions were compared by reading only; the first run of the shared cases on the pseudonymised fixture in both repositories is the real check.
3. The sanitiser. The keys are computed from sanitised strings, so the sanitiser of section 7.7 and the one of plan 02 section 3.6 must give the same string for the same cell. The test table of 7.7 is kept as a data file, `shared/text/sanitise.cases.json`, that both repositories run.

Input. Search works on the sanitised display strings (section 7.7), never on raw sheet text. Folding is used for matching only. What is shown is always the sanitised string.

Latin words. Three keys are computed for each word, from strict to loose.

1. Key K1, the plain key:
   - Decompose (NFKD) and remove combining marks, so accents are ignored. Map `ß` to `ss`, `æ` to `ae`, `œ` to `oe`, `ø` to `o`, `ł` to `l`.
   - Lower case.
   - Split into words at spaces, hyphens, underscores, slashes, commas and brackets. Remove apostrophes, backticks and full stops inside a word.
   - In a query only: a digit inside a word that also has letters is read as chat-style Arabic: `3` and `2` are removed, `7` becomes `h`, `5` becomes `kh`.
2. Key K2, the sound key, computed from K1 by these replacements in this order:
   - `ph` to `f`; `ck` and `q` to `k`; `dj` to `j`; `gh` to `g`; `th` to `t`; `dh` to `d`.
   - `ch` to `sh`. `kh` is kept as its own sound.
   - `c` before `e`, `i` or `y` to `s`; any other `c` to `k`.
   - `g` before `e`, `i` or `y` to `j`.
   - `v` to `f`; `p` to `b`.
   - `ou` before a vowel, and `w`, to `w`.
   - Vowel groups: `ou`, `oo`, `au`, `u`, `o` to `o`; `ei`, `ee`, `ie`, `ey`, `ay`, `ai`, `i`, `y`, `e` to `e`; `aa` to `a`. A `y` at the start of a word before a vowel stays `y`.
   - Collapse doubled letters. Remove an `h` at the end of a word after a vowel.
3. Key K3, the skeleton: K2 with every vowel removed except a vowel that starts the word. `kh` and `sh` count as one consonant each. K3 is used only when it has at least two consonants.

Arabic words. One key, KA:

- Remove harakat (U+064B to U+065F, U+0670) and tatweel (U+0640). Remove zero-width joiners and direction marks.
- Alef forms `أ`, `إ`, `آ`, `ٱ` to `ا`. `ى` to `ي`. `ة` to `ه`. `ؤ` to `و`. `ئ` to `ي`. A lone hamza `ء` is removed.
- Persian `ک` to `ك` and `ی` to `ي`.
- Arabic-Indic and Persian digits to Western digits.
- Split into words at spaces and punctuation. A word that starts with `ال` is indexed with and without it, when at least three letters remain.

Phrases. For each name of two or more words, the words joined without spaces are indexed as well, in both scripts, so that a name written in one word finds the same name written in two.

Particles and joining words. The words `al`, `el`, `l`, `abi`, `abou`, `abu`, `bou` and the Arabic `ال`, `ابو`, `ابي`, `بو` are optional: they add to the score when they match and cost nothing when they are missing or extra. The joining words `son`, `daughter`, `of`, `bin`, `ben`, `ibn`, `bint`, `wife`, `husband`, `born`, `died`, `in`, `from`, the French `fils`, `fille`, `de`, `né`, `née`, and the Arabic `بن`, `ابن`, `بنت`, `زوجة`, `زوج` are dropped from a query. They are never required and never searched.

Across scripts:

- Through `Names_AR` (section 6.13). A person is indexed under the KA key of every Arabic spelling of every name word, from rows with status `ok` and from rows with status `draft`. An Arabic query word therefore finds people whose Latin spelling maps to it, and a person with an Arabic name is found in Arabic.
- Fallback for a name that has no row yet. An Arabic query word is turned into a Latin skeleton and compared with K3: `ب` b, `ت` `ط` `ث` t, `ج` j, `ح` `ه` h, `خ` kh, `د` `ض` `ذ` d, `ر` r, `ز` `ظ` z, `س` `ص` s, `ش` sh, `غ` g, `ف` f, `ق` `ك` k, `ل` l, `م` m, `ن` n; `ع` is removed; `ا`, `و`, `ي` are removed except at the start of a word, where `و` gives w and `ي` gives y; a final `h` is removed. This is the loosest tier and its results are ranked last.

Equivalent names. A name and its French, English or Arabic-origin forms are the same name for search. Two sources, merged into groups:

- The `same_as` column of `Names_AR`, kept by the family.
- A list that ships with the code, `src/shared/search/equivalents.json`, written by the engineer from general knowledge of common names and not from the workbook. Each line is a group of spellings in K1 form, for example the forms of Joseph, of George, of John, of Peter, of Mary, of Michael, of Anthony, of Paul and of Elias in English, French and transliterated Arabic. Both plans use the same file.

Countries. Emigration text is mapped to a country by `countries.json`. Each country has its names in English, French and Arabic and common short forms, all searchable. The text as written is searchable too.

Reading the query:

- Fold it and split it into words as above. Drop joining words.
- A number from 1700 to 2100 is a year. A year followed by `s` is a decade. `1896/375` is a year and a register entry number.
- Any other number is tried as a register entry number and as part of a year.
- Everything else is a name or text word. The last word of the query is also matched as a prefix, because the person may still be typing.

Fields and their weights:

| Field | Weight | Tiers allowed |
|---|---|---|
| Given name (primary) | 10 | all |
| Alternative spellings (`/` variants, `Or` names) | 9 | all |
| Arabic name from `Names_AR`, `ok` or `draft` | 10 | exact, prefix, skeleton fallback |
| Father's given name | 6 | all |
| Grandfather's given name | 5 | all |
| Family (tab title) and branch label, in both languages | 5 | all |
| Named-range names on the person | 3 | exact, prefix |
| Spouse names from notes | 4 | all |
| Birth year | 6 | exact; one year either side when the date is marked approximate, at half weight |
| Death year | 5 | exact |
| Register entry number | 6 | exact |
| Emigration country and text | 4 | exact, prefix, sound |
| Note lines and side notes | 1 | exact, prefix |

Tiers, from best to worst, with the factor applied to the field weight:

| Tier | What matches | Factor |
|---|---|---|
| Exact | K1 or KA equal | 1.0 |
| Prefix | K1 or KA of the indexed word starts with the query word (at least 2 characters) | 0.8 |
| Equivalent | the two words are in the same group of equivalent names | 0.75 |
| Sound | K2 equal | 0.7 |
| Typing mistake | K1 within one edit (insert, delete, replace, or swap of neighbours) for words of 4 to 7 letters, within two edits for 8 letters or more. Never for numbers | 0.5 |
| Skeleton | K3 equal, or the Arabic fallback | 0.4 |

A draft Arabic spelling matches at 0.9 of what a reviewed one would.

Ranking:

1. A person is a result when every word of the query (after dropping joining words and optional particles) matches at least one of the person's fields. If nobody qualifies, the people who match the most words are returned as "close matches", flagged as such.
2. Each query word takes its best field and tier. The score is the sum over the words of weight times factor.
3. Lineage order bonus. When consecutive name words match the given name, then the father's, then the grandfather's, in that order, the score is multiplied by 1.5 for two in a row and by 2 for three. This is what puts "given father" ahead of a person who merely has both words somewhere. A family or branch word may stand anywhere.
4. One field cannot satisfy two different query words unless the field really has both words.
5. Ties are broken by: more words matched at the exact tier; then family in tab order; then generation; then sheet order. The order is the same on every run.

Requirement that follows: a query made of a given name and a father's name, or a given name and a birth year, puts the right person first whenever that combination is unique in the data. When it is not unique, all people who share it come first, in the tie order.

Shared test cases. Both tools run the same file of cases against the same fixture.

- Format: `{ "query": string, "expectFirst": personKey, "pattern": string }`, one per case. `personKey` is the shared person key of section 2.8 and not an id, because the two tools mint ids separately. A case file also lists the path key string next to each person key, so that a mismatch between the two tools can be traced to the segment that differs.
- A script, `scripts/makeSearchCases.ts`, builds the cases from structural patterns in the data, with a fixed random seed: a given name with a father's name where the pair is unique; given, father and grandfather; a given name with a birth year; a second spelling from a `/` variant; a spouse name from a note with the family; a name with an emigration country; a register entry number; a rare word from a note; an Arabic query through an `ok` row and through a `draft` row; an Arabic query with a different alef or hamza form, with `ة` typed as `ه`, with `ى` typed as `ي`, and with harakat added; a Latin query with one letter dropped, one replaced and two swapped; a Latin query with the vowels respelt (`ou` for `u`, `ee` for `i`); a query in upper case and one with accents added; an equivalent French or English form.
- The script runs on the real workbook and on the pseudonymised fixture. The real cases stay in `test/fixtures/real/`, which is never committed, uploaded or pasted into any outside tool. The pseudonymised cases are committed.
- Pass marks: every case of every pattern has the expected person first, except the typing-mistake and skeleton patterns, where at least 95 percent have the expected person first and all have that person in the first three. Failures are listed by pattern.

---

## 7. Visual design and displayed text

The owner's requirements: the tree must not look like a generic generated interface, the visualiser and the website must look like one family, the design must work on phones first, and all displayed text follows strict rules.

### 7.1 One shared specification, in plan 02

The design of both tools is specified once, in section 6 of `plans/02-self-hosted-website-plan.md`, "Design: one specification for the website and the visualiser". This plan adopts it by reference. Nothing here restates its tokens, type, symbols or rules. If the two plans ever differ on a shared point, plan 02 section 6 wins and this plan is corrected.

Where to find what:

| Topic | Plan 02 section |
|---|---|
| What was taken from which earlier draft, and why | 6.3 |
| The direction "Terraces": generation bands, people as entries on a band, one thread of lineage | 6.4 |
| Colour tokens, the single accent `--thread`, contrast rule, spacing and radii, no shadows | 6.5 |
| Type: Literata, IBM Plex Sans, Noto Naskh Arabic, IBM Plex Sans Arabic; sizes, weights, fallback stacks | 6.6 |
| Symbols for sex and role (shape only, no colour), the entry, its hover, selected, focus and collapsed states, levels of detail | 6.7 |
| Outside spouses and marriage links | 6.8 |
| Connectors and the thread | 6.9 |
| Bands, band labels, orientation and mirroring | 6.10 |
| Overview map, lineage breadcrumb, dimming, motion, icons | 6.11 |
| States and their wording | 6.12 |
| Print | 6.13 |
| Where the Apps Script sandbox makes the visualiser differ | 6.14, expanded in 7.5 below |
| Patterns to avoid | 6.16 |
| Phones first, each rule marked Both or Website | 6.17, applied in 7.9 below |

Words. This plan says "entry" for a person's line of text on a band and "overview map" for the small map of the canvas, as plan 02 does. "Panel" means the person panel, which is a bottom sheet on phones and tablets in portrait and a side panel from 1024 px.

What stays in this section: research that plan 02 does not repeat (7.2, 7.3), the components that exist only in the visualiser (7.4), the sandbox constraints and how each is handled (7.5), the rules for displayed text and the sanitiser, which plan 02 refers to (7.6, 7.7), a short addition to the patterns to avoid (7.8), and how the phone rules are met inside the Apps Script page frame, with the device matrix (7.9).

### 7.2 Skills and guidelines: additions to plan 02 section 6.2

Plan 02 section 6.2 lists the design-quality skills and how they are used: Impeccable as the primary tool with its detector, the Anthropic `frontend-design` skill as the process (one or the other is loaded, not both), the Vercel Web Interface Guidelines as the correctness checklist, and the de-slop writing check for all copy. The same applies here. Points found in this plan's research that plan 02 does not state:

- The Vercel guidelines conflict with the owner's text rules in three places. They prefer curly quotes, the ellipsis character and non-breaking spaces. This project uses straight quotes, three dots and regular spaces (7.6). On these three points the owner's rules win.
- Impeccable installs a hook and a binary. Read what it installs before accepting it. For the visualiser the detector is run on the single built HTML page (`npx impeccable detect`), before each release.
- The de-slop check is the Stop Slop skill (`hardikpandya/stop-slop`, MIT). A copy is installed in the owner's Claude Code setup as `stop-slop`.
- The Anthropic skill names "a warm cream background with a high-contrast serif display and a warm accent" as the most common generated look. The shared specification keeps warm paper tones on purpose (plan 02 section 6.3 gives the reason) and moves away from the rest of that description. Reviews should watch that the paper tones do not pull the other choices back toward it.
- Other skill packs that searches return were not opened and are not used. Third-party skills can steer an agent in ways nobody reviewed.

### 7.3 References for tree and genealogy interfaces

What was looked at for this plan and what the shared specification took from it. Items marked "own knowledge" come from general familiarity with the genre and were not re-read online.

- Printed descendant charts and pedigree charts (own knowledge): right-angled connectors with a shared sibling line, a double line for a marriage, squares for men and circles for women.
- Parish registers and civil ledgers (own knowledge): columns, ruled bands, entries as lines of text. The sheet itself is a ledger with one column per generation.
- SpaceTree, cited in a survey of family tree visualisation found in the search: a collapsed subtree shows a mark that hints at its size. Taken: the count with a small stack mark.
- Research on semantic zoom for large trees, found in the same search. Taken: three levels of detail.
- A study comparing a plain node-link tree with an organic drawing, found in the same search: viewers rated the organic one as more appealing. Taken with care: softly rounded elbows, and nothing that turns the chart into an illustration of a tree.
- Commercial genealogy sites and the open-source libraries of section 4 (own knowledge, plus the library front pages): a grid of identical rounded cards with an avatar circle and a soft shadow, blue for men and pink for women. This is the look to stay away from.
- Map interfaces (own knowledge): a small overview with a viewport rectangle, and fit and centre controls.

Searches for interface references on overview maps and generation bands in genealogy tools returned nothing specific.

### 7.4 Components that exist only in the visualiser

Everything on the canvas follows plan 02 section 6. These parts have no counterpart on the website.

The first screen of the web app. Before a family is chosen: the search row, then the list of families as plain text entries in the serif, each with its count of people, then the link to "Browse". No slogan and no picture. When the cache is warm, `doGet` writes the family titles and counts into the page, so the list is there before the data call returns. With a cold cache the page shows the bands and the loading line of plan 02 section 6.12.

Search results and browse lists. One entry per person in the style of plan 02 section 6.7: symbol, lineage in the serif, years and family in the sans. No cards. The behaviour is in section 6.8.

Match marks. A search match on the tree is a 1 px `--thread` ring around the entry. On the overview map it is a `--thread` dot.

The "Family tree" menu in the workbook. A plain Sheets menu. Its item names are in section 6.14. They are sentence case and say what happens.

The data-check sidebar and dialog (section 6.10). They open inside Google Sheets, 300 px wide for the sidebar, and are read by the owner and the editors only.

- They use the shared tokens and the two sans faces only. No serif, no bands, no thread. They are work tools next to a spreadsheet and should look quiet beside it.
- Structure: a summary line, then issues grouped by tab and severity as a plain list. Each row is the cell reference, the person's name and one sentence. The whole row is the button that selects the cell. "Show in the visualiser" is a text link on the row.
- Severity is given in words ("Error", "Warning", "Note") with the `--error` dot for errors only. No coloured pills.
- The sections for colours, side notes and Arabic names are collapsible headings in the same list.
- The dialog is the same content at a larger width, in two columns from 700 px.
- Fonts in the sidebar: the system stack of plan 02 section 6.6. The sidebar does not load web fonts, so it opens at once.

The issue dot on an entry (plan 02 section 6.7) is never shown in the visualiser in version 1, because the web app receives no issues (section 6.10).

Wording that only the visualiser has: "Reading the family sheet" while loading, "Reading the names" while the search index is built, "The sheet has changed. Reload" for the change notice, "The sheet could not be read just now." with "Try again". All of it follows plan 02 section 6.12 and the rules of 7.6. The wording for a locked state is not part of version 1; it belongs to the later phase of section 9.14 and is written there when that phase is taken up.

### 7.5 The Apps Script sandbox: each constraint and how it is handled

Plan 02 section 6.14 lists the points where the visualiser differs. This is the full list from the visualiser's side.

| Constraint | Handling | Verified |
|---|---|---|
| Apps Script cannot serve font files | The owner accepts a request to Google Fonts and wants the simplest route. One `<link rel="stylesheet">` to Google Fonts in the page, naming the four families of plan 02 section 6.6 with only the weights listed there and `display=swap`. Nothing is loaded by script and nothing is switched by language: the stylesheet declares the Arabic files with their own character range, so a browser fetches them only when Arabic text is on the page. The fallback stacks of 6.6 are always present. Inlined base64 subsets are not built unless phase 0 shows that the stylesheet does not load inside the frame | No. Phase 0 step 11 |
| One HTML page, no separate files | All CSS, JavaScript and SVG icons are inlined by the build | Yes, by design |
| The tokens are defined in the website repository | The build inlines `client/styles/tokens.css`, a copy of the token block. A test, `tokens.test.ts`, holds the names and values of plan 02 section 6.5 and fails when the copy differs from them. When 6.5 changes, the test values and the copy are updated together | Test to be written in phase 4 |
| Web fonts swap in late | Entry widths are measured after `document.fonts.ready` and again when a font arrives late | Yes, by design |
| Google's grey banner sits above the page and cannot be changed | The top of the page is calm: the search row is on `--surface-mid`, with no strong colour at the top edge. The banner takes height from small screens, so phone layouts are checked with the banner present (7.9) | Banner height: no. Phase 0 step 4 |
| The page runs in a frame on another origin. Meta tags in the HTML are ignored | The viewport tag is set on the server with `addMetaTag('viewport', 'width=device-width, initial-scale=1')`. It never contains `user-scalable=no` or `maximum-scale` | Documented. Effect on phones: phase 0 step 4 |
| Safe-area insets may not reach the frame | Bottom controls and sheets keep a fixed 12 px margin from the bottom edge and do not rely on `env(safe-area-inset-*)`. If phase 0 shows that the values do arrive, they are added on top | No. Phase 0 step 15 |
| The visible area with the on-screen keyboard open may not be reported inside the frame (`visualViewport`) | Search results start directly under the search row at the top of the page, so the first results are in the part of the screen that a keyboard does not cover. The list scrolls with the page. No layout depends on knowing the keyboard height | No. Phase 0 step 15 |
| Copying a link from a frame on another origin may be refused by the browser (`navigator.clipboard`) | "Copy link" tries the clipboard interface, then the older copy command, and if both fail shows the link selected in a text field with the sentence "Copy this link". The phone share sheet is not used | No. Phase 0 step 14 |
| The address of the page is a long Apps Script address, and its link preview in chat apps cannot be set | Accepted. Deep links work (section 6.9). The website is the tool for sharing a person with a preview | Yes |
| Printing from the frame | The print layout of plan 02 section 6.13 is produced through the SVG and PNG export (S9) when `window.print()` does not work in the frame | No. Phase 0 step 4 |
| No page exists without JavaScript | None is possible here. The list view of 7.9 is built by script. The website has the static outline | Yes |
| The sidebar and dialog run inside Google Sheets on a desktop | System fonts, shared tokens, no web fonts (7.4). The Sheets phone apps do not run them, which is acceptable for an owner tool | Documented |

Points of plan 02 section 6 that cannot be met as written in the frame, or are not yet known, are listed in section 11.4.

### 7.6 Rules for displayed text

These apply to everything a visitor reads: interface strings in both languages, messages, exported images and prints. Plan 02 states the same rules in its section 7.2; the two lists must agree. They do not apply to source code or to this plan's own files.

- No em dash and no en dash, in any form. Use a plain hyphen or rewrite the sentence. Year ranges use a hyphen with spaces: `1896 - 1962`.
- Plain, specific wording. Say what the thing is or does. No filler, no praise of the product, no "seamless", "journey", "explore your heritage" and the like.
- Sentence case everywhere. No all-caps labels.
- No decorative arrows appended to links and buttons. No emoji.
- Straight quotes, three dots instead of the ellipsis character, regular spaces.
- Western digits.
- Every string in `en.ts` and `ar.ts` is reviewed with the Stop Slop skill before it is merged. The Arabic strings are written with care by the engineer and corrected by any Arabic reader who reports a problem. No release waits for a reviewer.
- A build step runs the sanitiser of 7.7 over both dictionaries and fails if any string changes. This guarantees that no forbidden character ships in interface copy.

### 7.7 The display-text sanitiser

One pure function in `shared/text/sanitise.ts`, used by the server when it builds the model, by the build check on interface strings, and by the website of plan 02 if it wants the same behaviour.

Principles:

- The sheet is never modified. The sanitiser works on a copy.
- The parser reads the letters of a note (`B`, `D`, `S` and so on) from text that has had steps 1 to 3 applied, so that an invisible character or a non-breaking space cannot hide a field. The fields it extracts then get the full sanitiser.
- The sanitised form is what is displayed and what is indexed for search. Search applies further folding on top (section 6.8).
- The function is idempotent: applying it twice gives the same result as once.

Operations, in order, with their behaviour on Arabic:

| # | Operation | Latin and general behaviour | Behaviour on Arabic and mixed text | Decision |
|---|---|---|---|---|
| 1 | NFKC normalisation | Ligatures such as "fi" become letters, full-width forms become ASCII, superscript digits become digits, the ellipsis becomes three dots, the non-breaking space becomes a space, a vulgar fraction becomes digits around a fraction slash. | Tested for this plan. Arabic presentation forms (the isolated, initial, medial and final shapes, and the lam-alef ligature) become the ordinary letters; this is what a font needs for correct shaping and what search needs. A decomposed alef plus hamza becomes the single letter. Word ligatures in one code point become their letters. Not changed: Arabic-Indic digits, tatweel, the Arabic comma, Persian yeh and kaf, the joiners, the direction marks, the order of vowel marks. | On for all scripts. After it, the fraction slash is turned into "/". |
| 2 | Remove hidden characters | Removes zero-width space, word joiner, byte-order mark, soft hyphen, and control characters other than line break and tab. | Zero-width joiner and non-joiner: kept when both neighbours are Arabic-script letters, where they can change how letters join; removed everywhere else. Left-to-right mark, right-to-left mark and Arabic letter mark: kept in the display form when the string contains both right-to-left and left-to-right letters, where they can fix the order of punctuation and numbers; removed from single-direction strings; always removed from the search form. Embedding, override and isolate controls: always removed, because each sheet text is rendered in its own `dir="auto"` element and an override could reorder text misleadingly. | On. |
| 3 | Non-breaking and special spaces to a regular space | Non-breaking space, narrow non-breaking space, the typographic spaces and the ideographic space become a regular space. | No Arabic-specific role. | On. |
| 4 | Dashes to hyphen | Em dash, en dash, figure dash, horizontal bar and the minus sign become "-". | Tatweel (the Arabic elongation stroke) is not a dash and is left alone in the display form. It is removed in the search form. A hyphen is direction-neutral and safe in right-to-left text. | On. |
| 5 | Curly quotes to straight | Single and double curly quotes, low quotes included, become `'` and `"`. | The modifier letters used for ayn and hamza in transliteration are letters, not quotes, and are left alone. Angle quotation marks are left alone. | On. |
| 6 | Ellipsis to three dots | Already done by step 1; kept as its own step so the function is correct if step 1 is ever turned off. | No Arabic-specific role. | On. |
| 7 | Remove asterisks | The ASCII asterisk and its compatibility forms are removed. | The Arabic five-pointed star is a different character and is left alone. | On. Note: if the owner uses an asterisk as a footnote mark in a note, it disappears from the display. The data check counts cells where this happened. |
| 8 | Strip heading markers | At the start of a line, one to six `#` followed by a space are removed. `#12` is untouched. | The rule works on logical order, so it is the same for a right-to-left line. | On. Note: `# 12` at the start of a line loses its `#`. |
| 9 | Arabic-Indic digits to Western | Not applicable. | Arabic-Indic and Persian digits become 0 to 9, to honour "Western digits everywhere". | On for display. This is an assumption about sheet text (section 11.3). |
| 10 | Remove trailing whitespace | At the end of every line and of the string. Leading whitespace is also removed for names. Runs of blank lines at the end of a note are dropped. | Same. | On. |
| 11 | Cyrillic and Greek lookalikes to Latin | Would turn letters that look like Latin ones into Latin. | Does not touch Arabic. Arabic variants that look alike (the two forms of yeh, the two forms of kaf) are a search matter and are handled by search folding, never here. | Off by default, and it stays off. The option exists behind a parameter for completeness. |

Tests for the sanitiser (in `test/sanitise.test.ts`), each with an exact expected output:

1. Each operation alone on a Latin sample.
2. NFKC on Arabic: presentation forms become base letters; the lam-alef ligature becomes two letters; decomposed alef plus hamza composes; tatweel, Arabic comma, Persian yeh, joiners and marks are unchanged by this step.
3. Zero-width non-joiner between two Arabic letters is kept; the same character between two Latin letters, next to a space, and at either end of a string is removed.
4. A right-to-left mark in a string with Arabic and Latin letters is kept in the display form and absent from the search form; in an Arabic-only string it is removed.
5. An override control is removed and the visible letters are unchanged.
6. Em dash and en dash between years become a hyphen; tatweel inside an Arabic word is kept in the display form and removed in the search form.
7. Curly apostrophe in a transliterated name becomes straight; the ayn modifier letter is unchanged.
8. Asterisks are removed; the Arabic star is unchanged.
9. `## Title` loses its marker; `#12` and a `#` in the middle of a line are unchanged.
10. Arabic-Indic digits in a date become Western digits.
11. Trailing spaces and trailing blank lines are removed; inner line breaks are kept.
12. Idempotence on a corpus: every note and every cell value of the pseudonymised fixture, plus a hand-written set of Arabic samples.
13. Lookalike conversion: with the default options a Cyrillic "a" stays Cyrillic; with the option on it becomes Latin; Arabic text is identical in both cases.
14. The note parser finds `B`, `D`, `S`, `E`, `N` in a note where the letter is followed by a non-breaking space or preceded by a zero-width space.
15. Every string of `en.ts` and `ar.ts` is unchanged by the sanitiser.

### 7.8 Patterns to avoid

The checklist is plan 02 section 6.16 and is used as it stands for every design review of the visualiser. Additions for the parts that only the visualiser has:

- The sidebar must not look like a web page squeezed into 300 px: no header bar, no logo, no cards.
- No Google add-on stylesheet look (blue primary buttons, Material shadows) in the sidebar or the dialog.
- No floating dropdown for search results on phones (7.9).
- No control that exists only as a long press or only on hover.

### 7.9 Phones: the shared rules inside the Apps Script frame, and the device matrix

The owner requires the design to work well on phones. Plan 02 section 6.17 holds the rules and marks each as Both or Website. Every rule marked Both is adopted here. The table says how each is met inside the frame. Rules marked Website are not listed, except where the visualiser has its own answer.

| Rule of plan 02 section 6.17 (Both) | How the visualiser meets it |
|---|---|
| Three widths: phone below 600 px, tablet from 600 px, desktop from 1024 px; phone styles first | Media queries measure the frame, which fills the window under the banner. Styles are written at 360 px and widened with `min-width` queries |
| The page never scrolls sideways; only the canvas pans | The page shell is one column of full width. The canvas is the only element that pans. Checked by script at every width of the matrix |
| The person panel is a bottom sheet on phones and on tablets in portrait, with peek, half and full states, a handle, a close button, closing on a downward drag and on Escape | Built as specified. Section 6.6 |
| Primary tree controls in a cluster at the bottom edge: "Fit", "Back to selected person", "Back to root", zoom in, zoom out, "List" | Built as specified, at the inline end, with the fixed 12 px bottom margin of 7.5 |
| The search field is a full-width row at the top, always visible | Section 6.8. It sits directly under Google's banner |
| Safe areas | Fixed 12 px margin, as plan 02 already states for the visualiser (7.5) |
| One finger pans, two fingers zoom, double tap zooms in, tap selects and opens the sheet at peek | `d3-zoom` on the canvas with touch handling; tap and double tap are told apart by time and distance |
| Nothing is shown on hover only | Every hover fill is decoration. All information is in the sheet |
| Focus actions are buttons in the sheet; long press is a shortcut only | The sheet has "Centre here", "Show this lineage only", "Collapse or expand this branch", "Show in the other family" and "Copy link". Long press and right click open the same list |
| "Fit", "Back to selected person", "Back to root" recentre at a readable zoom | In the cluster. "Readable" means names at their default size of plan 02 section 6.17 |
| The first view on a phone is never a small picture of hundreds of people | With a person in the link: that person centred with parents, spouses, siblings and children, names readable. With a family and no person: the root and the first three generations, deeper branches collapsed. With neither: the first screen of 7.4 |
| A list view is one tap away through "List", and back | The outline of the current family as nested, collapsible entries with the same symbols, built by script from the model. Choosing an entry opens the sheet; "Tree" returns to the canvas at that person |
| No overview map on phones; the breadcrumb, "Jump to branch" in the sheet, and "Fit" replace it | The overview map (S4) is not created below 600 px. "Jump to branch" lists the branches of the current family from the Links tab |
| Collapse and expand controls have a hit area of at least 44 by 44 px | An invisible hit rectangle in the SVG around each glyph |
| Pinch on the canvas zooms the tree; pinch elsewhere zooms the page; page zoom is never disabled | `touch-action: none` on the canvas only. The viewport tag of 7.5 has no zoom limits |
| Only what is on screen is drawn | Section 6.5: viewport culling, collapsed branches not laid out, symbols only at the far level |
| Targets of at least 44 by 44 px with 8 px between them | Applies to every control, in the page and in the sheet. Measured by script (below) |
| Minimum text sizes, and 16 px in text fields | The sizes of plan 02 section 6.17 are the phone base styles. Sizes are in `rem`, so the text size control (M18) and the system setting both scale them |
| Contrast, no colour for sex and role, reduced motion | Plan 02 sections 6.5, 6.7 and 6.11 |
| Text can be enlarged to 200 percent without loss of content | Layout in `rem` and flexible rows; checked in the matrix |
| The layout mirrors in Arabic: root at the right, cluster at the left bottom corner, sheet content aligned right | CSS logical properties and the mirrored layout of section 6.4 |
| Dragging moves the canvas with the finger and is not mirrored | Pan uses screen coordinates. Only "next" and "back" meanings mirror |
| Sheets move vertically in both directions | Built as specified |
| Logical coordinates, and gesture tests in both languages | The matrix below runs every gesture check in English and in Arabic |
| Search results appear in the page below the field, not in a floating dropdown, sized to the visible viewport with the keyboard open | Results are in the page, directly under the field, on phones and tablets. Sizing to the keyboard cannot be relied on in the frame (7.5); placing the list at the top gives the same effect. From 1024 px the list is a panel under the field |
| Filters open in a bottom sheet with a button "Show 43 results" | Built as specified on phones and tablets in portrait. From 1024 px the filters are a row above the results |
| The field asks for a search key and switches off autocapitalisation, autocorrection and spell checking | `enterkeyhint="search"`, `autocapitalize="off"`, `autocorrect="off"`, `spellcheck="false"`. The search key does what Enter does (section 6.8) |

Rules marked Website and what the visualiser does instead: link previews cannot be set for an Apps Script address; sharing is "Copy link" (7.5); there is no home-screen manifest; printing is the export of S9.

Device and viewport matrix. Each row is run in English and in Arabic. Layout checks may use browser emulation at the stated size. Gesture, keyboard, banner and font checks need the real device.

| Row | Device and browser | Viewport | Real device needed |
|---|---|---|---|
| A | Small Android phone, mid-range, Chrome | 360 by 640 | yes |
| B | iPhone, Safari, current iOS | 390 by 844 | yes |
| C | Small iPhone, Safari | 375 by 667 | emulation is enough if B is real |
| D | Tablet, portrait and landscape, Safari or Chrome | 768 by 1024 and 1024 by 768 | one real tablet |
| E | Desktop, Chrome, Firefox and Safari | 1280 by 800 and 1920 by 1080 | yes |

Pass marks. Every row must meet every mark that applies to it, in both languages:

1. No sideways scroll of the page at any step of the walk-through.
2. Every control measures at least 44 by 44 px with at least 8 px to its neighbour (rows A to D; a script measures the rendered page).
3. Text sizes are at or above the minimums of plan 02 section 6.17. A text field does not make the phone zoom the page on focus.
4. The search row is visible without scrolling, under Google's banner. With the keyboard open, at least the first three results are visible (rows A to C, real device).
5. First view: with a person link, the person and the nearest relatives are readable without zooming; with a family, the root and three generations.
6. The sheet reaches its three states, closes by drag, by its button and by Escape (where there is a keyboard), and never leaves the page stuck behind it.
7. The control cluster is fully visible and not covered by browser bars, at 12 px or more from the bottom edge. In Arabic it is at the left.
8. One finger pans, two fingers zoom the tree, double tap zooms in. Pinch outside the canvas zooms the page.
9. "List" opens the outline in one tap and "Tree" returns.
10. Pan and zoom hold 50 frames per second or better on row A with the largest family opened to its default state, and 30 or better with it fully expanded.
11. With the cache warm, a family's tree is visible within 5 seconds of opening the link on row A on a throttled connection (1.6 Mbit/s down, 150 ms delay). With a cold cache, within 12 seconds. These are targets; the measured values are recorded.
12. At 200 percent text size nothing is cut off or overlapped.
13. Fonts: names render in the intended faces, or in the fallback stack with no missing glyph boxes, in both scripts.
14. Rows D and E: the overview map is present, the side panel replaces the sheet from 1024 px, and `/` and Ctrl+K or Cmd+K focus the search field.
15. Copy link gives a working link by one of the three ways of 7.5.

The results are recorded in `docs/device-matrix.md`: one table per language, one line per row and mark, pass or fail, with the device model and browser version. A fail blocks the release unless the owner accepts it in writing in that file.

---

## 8. Features and acceptance criteria

In version 1 every visitor sees every feature below. Nothing is behind a password. Access control is feature L9 and has its own later phase (section 9.14).

### 8.1 Must have

| # | Feature | Acceptance criteria |
|---|---|---|
| M1 | Read the workbook as it is | With no change to the existing tabs, the model contains 10 families and 2,038 people for the 2026-12-12 fixture, 12 roots, and the generation counts listed in 1.2. `AN`, `T` and `Sheet14` are ignored. Parsing never throws on the fixture or on the damaged fixtures of section 10. |
| M2 | Family tree view with zoom and pan | Each family tab can be opened as a tree. Wheel, pinch, drag and the zoom buttons work on desktop Chrome, Firefox, Safari and on Android Chrome and iOS Safari. "Fit" shows the whole visible tree. |
| M3 | Collapse and expand | Any person with children can be collapsed and expanded. The count of hidden descendants is shown on a collapsed entry. "Expand all below" and "Collapse all below" work on a branch of 300 people in under 1 second. |
| M4 | One field list on the server | Every model sent to the page is made by `toVisitorModel` (section 6.3). A test runs it on the fixture with `all` and finds every detail field. It runs it with `names` and finds none of: a 4-digit year, a note line, an emigration text, a register entry number. In both copies, and in the HTML page itself, it finds no cell address, no spreadsheet id, no issue and no Links register number. A field added to the model type without being placed in a group fails a test. |
| M5 | Open to every visitor | In a private browser window, not signed in to Google, the web app opens and a person's panel shows dates and notes at once. The page has no password field. The page can call exactly `doGet`, `getStamp` and `getModel` (the build test of section 6.14). |
| M6 | Person panel | Names, alternative names, Arabic name, sex and role in words, parents, children, siblings, spouses with their details, birth and death as written, the register entry number shown apart from the date as "Register entry", every note line as written including `E`, `N` and the text after `D`, side notes, the marks for assumed and approximate values, and "Copy link to this person". No cell reference and no link into the sheet while `VIZ_SHEET_LINKS` is off. |
| M7 | Search everything, by everyone | The box is visible on every view and on a 360-pixel phone without opening anything; `/` and Ctrl+K or Cmd+K focus it. One box takes Latin and Arabic. Every field of section 6.15 is searchable: given names, alternative spellings, family and branch, father's and grandfather's name, spouse names, birth and death years, emigration country, note text, register entry number, and Arabic names including drafts. The shared test cases of 6.15 reach their pass marks on the real and on the pseudonymised fixture. Each result row shows lineage, family, generation and years. The result filters (family, generation, sex, marked deceased or not, country) work and show counts. Choosing a result switches family if needed, expands collapsed ancestors, pans and zooms to the person, highlights the lineage and opens the panel. The empty and no-result states are plain sentences with a way forward. At 3,000 people the measured build time, memory and time per keystroke meet the pass marks of 6.8. A link copied during a search reopens the same query, filters and match. A screen reader announces the number of results. |
| M8 | Focus and highlight | For a selected person, "ancestors", "descendants" and "lineage" highlight the right sets (checked against the model in tests). The focus view shows only the person's line and descendants. |
| M9 | English and Arabic interface with RTL | Every interface string exists in English and Arabic. English is the default. In Arabic the page is right-to-left, the horizontal tree is mirrored, and sheet text keeps its own direction. Digits are Western in both. The toggle works without a reload and keeps the selection. |
| M10 | Sex and role by shape | Men, women, priests, nuns and unknown are distinguishable in a greyscale screenshot. The panel states them in words. All people of the fixture except one are classified, matching the rule of 2.4. |
| M11 | Spouses and cross-family marriages | A spouse from a note appears as a small box beside the partner with the name; the details are in the panel. For a woman with a resolved link, her box at her husband and his box at her are buttons that jump between the two. Stale links are not followed silently: they show as unresolved, and appear in the data check. Children of a man with two wives are attributed to the first, and each such child's panel says "Mother assumed to be the first wife." |
| M12 | Sibling order | Siblings appear by birth year where known, in sheet order otherwise, following the rule of 2.3 exactly (unit tests with mixed known and unknown years). No label or number suggests birth order. |
| M13 | Deep links | "Copy link" produces a URL that reopens the same person, view and language. The link still works after rows are inserted in the sheet and after the person's tab is renamed. |
| M14 | Updates | After an edit in the sheet, a reload of the visualiser shows the change within 1 minute, without any action by the owner. |
| M15 | Data check for the owner, in the workbook | A menu item opens a sidebar listing all issues with tab and cell, every non-legend colour with its cells, side-note cells, and the state of `Names_AR`. Clicking an entry selects the cell. "Show in the visualiser" opens the person in the web app. The web app has no data-check page and receives no issue (M4). The fixture produces the expected issue counts (snapshot test). |
| M16 | Display-text sanitiser | All tests of 7.7 pass. No em dash, en dash, curly quote, ellipsis character, non-breaking space or asterisk appears in any rendered text when the fixture is loaded (an automated scan of the model and of both dictionaries). |
| M17 | Shared design | The built page follows plan 02 section 6: generation bands, people as text entries with shape symbols and no colour for sex or role, right-angled connectors with a shared sibling line, the single `--thread` accent for the lineage, the tokens of 6.5 (checked by `tokens.test.ts`) and the type of 6.6. A review against plan 02 section 6.16 and section 7.8 finds none of the listed patterns. The Impeccable detector reports no finding. |
| M18 | Phones first | Every rule marked Both in plan 02 section 6.17 is met as section 7.9 describes: bottom sheet, bottom control cluster, search row at the top, list view one tap away, first view readable, no overview map on phones, targets of 44 by 44 px, minimum text sizes, page zoom never disabled, mirrored layout in Arabic. Text can also be enlarged with a control (three sizes). The device matrix of 7.9 passes on every row in both languages, recorded in `docs/device-matrix.md`. |
| M19 | No change to the template | The project works with the existing tabs untouched. The visualiser's code writes only to `Names_AR`, and only when the owner runs the menu item. The only other code in the project that writes to the workbook is the review module of plan 02, and only when the owner accepts a suggestion. |
| M20 | Browse without typing | A "Browse" view, reachable from the first screen and from the empty and no-result states of search, lists people by family (alphabetical, with a letter jump bar), by generation, by emigration country and by decade of birth. Every person of the model appears in the first two lists. Choosing an entry does what choosing a search result does. |
| M21 | All matches on the tree | Enter in the search box marks every match on the tree. "Next" and "Previous" (and Enter, Shift+Enter) step through them with a counter, expanding collapsed branches and crossing families. Collapsed entries and the family picker show how many matches they hold. Clearing the box removes the marks. When the overview map (S4) is built, it shows the matches too. |

### 8.2 Should have

| # | Feature | Acceptance criteria |
|---|---|---|
| S1 | Arabic names from `Names_AR` | The menu item creates and updates the tab as specified in 6.13 (tested on a copy: existing filled rows are never changed, new spellings are appended, counts update). People whose name words all have a usable spelling show an Arabic name. Arabic queries find people. Draft spellings are marked in the panel. |
| S2 | Whole-village view | All 12 trees in one canvas with family headers; pan and zoom stay smooth with everything expanded (frame time under 20 ms on a desktop, under 33 ms on a mid-range phone). |
| S3 | Marriage curves | When both spouses are visible, a dashed curve joins them; selecting either one emphasises it. A toggle hides all curves. |
| S4 | Overview map | As plan 02 section 6.11: bands, people, viewport and the selected lineage, plus the current search matches; dragging pans. It does not exist below 600 px and can be closed elsewhere. |
| S5 | Branch index | A page listing the branches of the Links tab with the English and Arabic label; choosing one opens the branch head. No register number is shown. |
| S6 | Generations view | A richer form of the "by generation" list of M20: a table-like view with one column per generation of a family and counts per generation; choosing a cell lists the people. |
| S7 | Statistics | Counts per family, per generation, per sex; births per decade; most frequent given names; share of people with a known birth year; number of resolved marriages between families as a small matrix. |
| S8 | Diaspora | A richer form of the "by country" list of M20: people with an emigration entry grouped by country, with counts and lists; unmapped values listed separately. |
| S9 | Export | Download the current view as SVG and as PNG; a print layout for one branch on A4 or A3 with a title and date. |
| S10 | Path between two people | Pick two people; the path through the common ancestor (and through a resolved marriage if needed) is highlighted and described as a plain chain of names. |
| S11 | Filters on the tree | Family, generation, sex and role, emigrated country, birth year range, marked deceased or not. Non-matching entries are dimmed, not removed. The same filters on the search results are part of M7. |
| S12 | Change notice | An open page shows "The sheet has changed. Reload" within 5 minutes of an edit. |
| S13 | Vertical orientation | The tree can be turned to root-on-top; in Arabic the horizontal order runs right to left. |
| S14 | Links to the website | When `VIZ_SITE_BASE_URL` is set, the menu of the visualiser has one link "Family website", and the person panel has "Open on the family website", which opens `/go/#k=<person key>` on the site and lands on the same person (checked on five people of the fixture once the website exists, in both languages). When the property is empty there is no link. Changing the property changes the links without a new deployment. No other place in the code contains a website address (checked by a search of the built page). `personKey()` reproduces the two test values of section 2.8. |

### 8.3 Later

| # | Feature | Acceptance criteria (when taken up) |
|---|---|---|
| L1 | "Suggest a correction" | The person panel has a link "Suggest an addition or correction", which opens `<VIZ_SITE_BASE_URL>/go/#k=<person key>&suggest=1` on the website, with an optional `&kind=person`, `link`, `correction` or `arabic` (plan 02 section 4.7). The website opens its suggestion form with the locator prefilled, so a suggestion started in the visualiser and one started on the website identify the person the same way. Until the website's suggestions phase is live it ignores the parameter and opens the person's page, so the link is shown only once that phase is live. The visualiser needs no setting other than `VIZ_SITE_BASE_URL`. |
| L2 | Mother's line | For people whose mother is a resolved person, the focus view can show both lines. |
| L3 | Timeline | People placed on a time axis by birth year; uncertain years shown as such. |
| L4 | Possible duplicates | A section of the data check in the workbook: people who may be the same person in two tabs (a text-only spouse whose name, father and birth year match a person elsewhere), for the owner to link. |
| L5 | What changed | A list of people added or changed since a date, from registry history. |
| L6 | GEDCOM export | Download the model as GEDCOM for use in genealogy software. |
| L7 | Remember this device | Only together with L9: an opt-in longer session after unlocking. Needs the owner's agreement, because it weakens the session rule. |
| L8 | Per-account access | Only after L9: named Google accounts instead of a shared password. The owner has said no to this for now. |
| L9 | Access control: names for everyone, one shared password for the rest | The whole of section 9.14, built together with the matching change on the website. Its acceptance criteria are listed there. |

---

## 9. Implementation phases

Conventions:

- All new files go under `/Users/anthonyt/Git/perso/family-tree/visualiser/`. Existing files in the project directory are not modified.
- Node 22 or later, TypeScript, esbuild, Vitest, `@google/clasp` for deployment.
- Each phase ends with its verification. Do not start the next phase with a failing verification.

### 9.1 File layout

```
visualiser/
  package.json
  tsconfig.json
  build.mjs                      esbuild: builds server bundle, client bundle, inlines into one HTML
  appsscript.json                manifest: scopes, advanced services, web app settings, time zone
  .clasp.json                    script id (created in phase 7)
  .gitignore                     dist/, node_modules/, test/fixtures/real/
  src/
    shared/
      grid.ts                    GridSnapshot types
      model.ts                   Model types
      a1.ts                      A1 conversions
      colour.ts                  hex to HSL, hue classification
      text/
        sanitise.ts              display-text sanitiser, section 7.7
        fold.ts                  re-exports the folding of shared/search (kept for the parser's own use)
      parse/
        index.ts                 parseWorkbook(snapshot, registry) -> { model, registry }
        detectTabs.ts
        legend.ts
        cells.ts                 person or annotation
        structure.ts             blocks, parent, cross-check
        name.ts
        note.ts
        dates.ts
        unions.ts
        links.ts                 link resolution and validation
        linksTab.ts              branches
        ids.ts                   matching cascade
        siblings.ts              display order of children
        mothers.ts               attribution of children to a union
        issues.ts                codes and helpers
      names/
        namesAr.ts               read Names_AR rows, build Arabic names (section 6.13)
        collect.ts               collect spellings and counts
        draft.ts                 proposals: links, seed, rule
        seed.json                common names
        translit.json            letter rules for the rule source
      search/                    same files as shared/search/ in the website repository, section 6.15
        types.ts                 neutral search record and match types
        keys.ts                  K1, K2, K3 and KA
        personKey.ts             pathKey() and personKey(), with a plain SHA-256
        query.ts                 reading a query: words, years, register numbers, joining words
        rank.ts                  fields, weights, tiers, lineage bonus, tie order
        equivalents.json         groups of equivalent names
        countries.json           country names and emigration aliases
        *.test.ts                key, query and rank tests, shared with the website
      i18n/
        en.ts
        ar.ts
    xlsx/
      extractXlsx.ts             xlsx bytes -> GridSnapshot
    server/
      main.ts                    doGet, getModel, getStamp, onOpen, menu actions, trigger handler
      extractApi.ts              Sheets API response -> GridSnapshot
      cache.ts                   chunked gzip cache
      registry.ts                Script Properties storage
      visitorModel.ts            the one field list: full model -> the copy a visitor receives
      checkReport.ts             data-check report for the sidebar (editors only)
      namesTab.ts                create and update Names_AR (the only writer)
      sitePing.ts                website ping, owned by plan 02
      config.ts                  property names and options
      sidebar.html               data check sidebar
    client/
      index.html                 shell
      main.ts
      data/
        adapter.ts               interface DataAdapter { load(knownStamp): Promise<Model | 'unchanged'> }
        gasAdapter.ts            google.script.run
        xlsxAdapter.ts           fetch export, extract, parse (fallback, dev)
        fileAdapter.ts           local JSON model (dev, tests)
      state/
        store.ts
        url.ts                   read and write state for web app and for fragment
      tree/
        visible.ts               model + expanded set -> hierarchy
        layout.ts
        mirror.ts
        render.ts                SVG layers, culling, level of detail
        bands.ts                 generation bands
        markers.ts               shape markers for sex and role
        edges.ts
        zoom.ts
        focus.ts                 ancestors, descendants, path
      ui/
        App.tsx, Toolbar.tsx, ControlCluster.tsx, SearchBox.tsx, SearchResults.tsx, Browse.tsx, OutlineList.tsx, PersonPanel.tsx, Breadcrumb.tsx,
        Legend.tsx, FamilyPicker.tsx, OverviewMap.tsx, Stats.tsx,
        Branches.tsx, Diaspora.tsx
      export/
        svg.ts, png.ts, print.css
      styles/
        tokens.css               copy of the token block of plan 02 section 6.5; checked by tokens.test.ts
        app.css
  scripts/
    snapshot-from-xlsx.ts        xlsx -> GridSnapshot JSON
    pseudonymise.ts              GridSnapshot -> pseudonymised GridSnapshot
    fetch-gids.ts                read tab gids of the live workbook into src/client/gids.json
    bench-parse.ts
  test/
    fixtures/
      real/                      never committed, never uploaded: copies of the real workbook
      pseudo/                    pseudonymised snapshots, safe to commit
      synthetic/                 small hand-made grids, one per rule and per issue code
    parse.*.test.ts
    xlsx.test.ts
    ids.test.ts
    search.pin.test.ts           hash of src/shared/search/ equals the pinned value
    tokens.test.ts               tokens.css equals the values of plan 02 section 6.5
    touchTargets.test.ts         measures control sizes and gaps on the rendered page
    search.cases.test.ts         runs the shared cases of section 6.15
    search.bench.ts              build time, memory and time per keystroke at 3,000 people
    layout.test.ts
    visitorModel.test.ts
    access.test.ts
    sanitise.test.ts
    namesAr.test.ts
    siblings.test.ts
  docs/
    owner-guide.md               written in phase 10
    deploy.md                    written in phase 7
```

### 9.2 Phase 0: verify the open technical points (spikes)

Work in a copy of the workbook made by the owner or in a small test workbook that imitates the template. Do not attach anything to the real workbook yet.

Steps:

1. Create a test workbook with one family tab of about 20 people that has: merged blocks, notes, the four legend colours, one named-range link, one literal-range link, one `http://name/` link.
2. Bind a script. Call `Sheets.Spreadsheets.get` with the field mask of section 6.2. Record: where in-sheet links appear and in what form; whether `namedRangeId` equals the number after `#rangeid=`; the response size for the test tab; the time taken.
3. Edit only a note, then only a fill colour. Record whether the Drive modified time changes and how quickly, and whether an installable change trigger fires and with which `changeType`.
4. Deploy a web app that executes as the owner with access "Anyone". Open it signed out, on a desktop and on a phone. Record: the banner and its height; whether the viewport meta tag takes effect; whether `localStorage` survives a reload; whether `window.print()` and the Fullscreen API work; whether a 500 KB inlined HTML file is accepted and how long it takes to load.
5. Check `google.script.url.getLocation` and `google.script.history` with parameters and with a fragment.
6. In a real browser, from a local file, fetch the xlsx export of the public workbook. Record whether it succeeds.
7. Time the real extraction: with the owner's agreement, run step 2 against a copy of the real workbook. Record seconds and response size.
8. Look at the response headers of the deployed web app and record whether anything tells search engines not to index it. Try `addMetaTag('robots', 'noindex')` on the page and record whether Apps Script accepts it.
9. From the web app page, try to call through `google.script.run`: a public function, a function whose name ends with an underscore, and a menu handler. Then check whether a menu item and an installable trigger can point at an underscore-named function. Record what is reachable.
10. From a menu item, open a dialog with `showModelessDialog` at several sizes and record the largest size that works, for the wide form of the data check (section 6.10).
11. Check that one stylesheet link to Google Fonts loads the four families inside the web app page, on a desktop and on a phone, and that the Arabic files are fetched only when Arabic text is shown.
12. Check that `SpreadsheetApp.getUi()` throws when a function is started from the web app page through `google.script.run`, and succeeds from a menu item and from a sidebar. In the same three contexts, record what `Session.getActiveUser().getEmail()` returns.
13. For the optional later step of section 9.13 only: on the test workbook, set sharing to "Restricted" and confirm that the web app still serves a signed-out visitor with all fields, and that a rebuild of the cache still works.
14. In the web app page on a desktop and on a phone, try to copy a link with `navigator.clipboard.writeText` and with `document.execCommand('copy')`. Record which works.
15. On a real Android phone and a real iPhone, in the web app page: record the height of Google's banner, the values of `env(safe-area-inset-bottom)`, whether `visualViewport` changes when the on-screen keyboard opens, and whether a control fixed to the bottom edge stays visible while the browser bars move.

Verification: a short written record `docs/phase0-results.md` with a yes or no and the evidence for each point. Each "no" must name the fallback already described in this plan (for example `SpreadsheetApp` instead of the API for links, time bucket instead of modified time).

### 9.3 Phase 1: project skeleton, xlsx extractor, fixtures

1. Create `package.json`, `tsconfig.json`, `build.mjs`, Vitest configuration, `.gitignore`.
2. Write `shared/grid.ts`, `shared/a1.ts`, `shared/colour.ts` with unit tests.
3. Write `xlsx/extractXlsx.ts`. Handle shared strings, inline strings, fills with RGB and with theme references, merges, hyperlinks with a location and with a relationship target, legacy comments as notes, defined names.
4. Write `scripts/snapshot-from-xlsx.ts`. Copy `Barhalioun_Families.xlsx` into `test/fixtures/real/` and produce `real/snapshot.json`.
5. Write `scripts/pseudonymise.ts`: replace every name token by a stable fake token from a fixed list (same token gives the same replacement, so repeated names and name matches between a wife and a husband's note survive), shift every year by a fixed secret offset, keep letters `B D S E N R Or`, keep structure, colours, merges, links and named-range ids, and rename named ranges consistently. Produce `pseudo/snapshot.json`.
6. Write `scripts/fetch-gids.ts`.

Verification:

- A test asserts on the real snapshot: 15 tabs; per-tab counts of filled cells equal to the table in 1.1; 1,989 notes in the family tabs from row 2 down; 127 named ranges; 116 links on person cells split 91, 21 and 4; the legend colours of each tab.
- The pseudonymised snapshot has the same counts and contains none of the 200 most frequent real name tokens (checked by a script that reads both files locally).

### 9.4 Phase 2: parser core

1. `detectTabs.ts`, `legend.ts`, `cells.ts`, `structure.ts` with the rules of 2.1 to 2.4.
2. `name.ts`, `note.ts`, `dates.ts` with the rules of 2.5 and 2.6.
3. `issues.ts` and the issue codes that these modules raise.
4. `text/sanitise.ts` with the tests of 7.7. It is written first in this phase, because the note parser depends on it. Then `siblings.ts` (display order, section 2.3).
5. `parse/index.ts` producing a model without unions, branches and stable ids (temporary ids are path hashes).

Verification:

- Synthetic fixtures: one small grid per rule and per issue code, each with an exact expected model (for example: an unmerged parent with one child on the same row; a block with empty rows; a child overflowing its parent; a note with `S1` and `S2`; a note with only `B`; a `dd/mm/yyyy` birth; a year in the cell value; a cell with two names separated by a line break and "/"; an unfilled annotation cell; an unknown colour).
- Real fixture assertions: 2,038 people, 12 roots, depth histogram of 1.2, 31 women with children, 22 unnamed, exactly one `COLOUR_UNKNOWN`, zero `STRUCT_ORPHAN`, `STRUCT_OVERFLOW` and `STRUCT_OVERLAP`.
- Snapshot test of the whole model on the pseudonymised fixture (committed). Snapshot test on the real fixture, stored only under `test/fixtures/real/`.
- Damaged-input tests: delete random cells, unmerge random blocks, blank random notes in the pseudonymised snapshot (seeded random, 200 runs). The parser must return a model and never throw.

### 9.5 Phase 3: links, unions, branches, ids

1. `unions.ts`: spouse entries to unions.
2. `links.ts`: the resolution order and validation of 2.7.
3. `linksTab.ts`: branches and the Arabic join.
4. `ids.ts` and an in-memory registry interface; the cascade of 2.8.
5. `names/namesAr.ts`, `names/collect.ts`, `names/draft.ts`: reading the tab, building Arabic names, and producing draft rows, all as pure functions (section 6.13).
6. `mothers.ts`: attribution of children for men with several unions (section 2.7).

Verification:

- Real fixture: all 91 named-range links resolve to a person; the 4 mistyped links resolve with `LINK_AS_URL`; each of the 21 literal-range links ends as resolved exactly, `LINK_RESCUED` or `LINK_STALE`; the engineer reviews the rescued ones by hand against the sheet and records the review in the test as expected values.
- Id tests on the pseudonymised fixture, each comparing ids before and after a scripted change to the snapshot: insert 5 rows in the middle of a tab (all ids equal); rename a tab (all equal); rename a person with a named range (equal); rename a person with a birth value (equal); rename an ancestor with 50 descendants (all equal); rename a leaf with no birth value (new id, tombstone points to parent); move a branch to another parent (equal when rule 5 applies); swap two same-name siblings (ids swap, `DUP_SIBLING_NAME` present).
- Branch test: number of branches, number with Arabic labels (47), number linked. No register number appears in the model.
- `Names_AR` tests on synthetic tabs: key building, the status table of 6.13 row by row, longest-phrase matching, name building, and draft generation that appends new spellings and never changes a row whose `arabic` is filled.
- Mother attribution tests: one union; two unions with no wording; each recognised wording; the inferred flag in every multi-union case.

### 9.6 Phase 4: client core, run locally

1. `client/index.html`, `main.ts`, `state/store.ts`, `data/fileAdapter.ts` reading a model JSON produced from the fixture.
2. `tree/visible.ts`, `tree/layout.ts`, `tree/render.ts` with culling, `tree/zoom.ts`, `tree/edges.ts` for parent-child edges.
3. Family picker, collapse and expand, fit, legend.
4. The shared design from the start (plan 02 section 6): `tokens.css` and `tokens.test.ts`, entries with shape symbols, right-angled connectors with the shared sibling line, generation bands, the lineage thread. Styles are written at 360 px first (section 7.9). Load the design skill of plan 02 section 6.2 before this step and write no interface code without the tokens.
5. A local dev server (`build.mjs --serve`) that serves the page with the pseudonymised model by default and the real model when a local flag is set.

Verification:

- Layout unit tests: no two entries overlap for the largest family fully expanded; children keep sheet order; mirrored layout is the exact mirror.
- A benchmark script prints layout time and DOM node count for the largest family fully expanded and for all families. Targets: layout under 50 ms; DOM under 1,500 elements at any zoom.
- Manual check on desktop and one phone: M2 and M3, with one-finger pan, pinch and double tap.
- Design review from screenshots at three zoom levels and at 360, 768 and 1280 px wide, in English and Arabic, against plan 02 section 6 and the checklists of its 6.16 and of 7.8.

### 9.7 Phase 5: search, panel, focus, deep links

1. Search, in this order: `shared/search/keys.ts` with unit tests for every rule of 6.15; `query.ts`; `index.ts` and `rank.ts`; `scripts/makeSearchCases.ts` and the case files; `SearchBox.tsx` and `SearchResults.tsx` with the result filters, the states and the live region; the phone form of results and filters (section 7.9); marking of all matches with next and previous (M21); `Browse.tsx` (M20); search state in the address. Arabic names are not available until phase 6, so the Arabic cases run with a hand-made `Names_AR` fixture here and against the real tab after phase 6.
2. `PersonPanel.tsx` as a bottom sheet with three states and as a side panel from 1024 px, with the action buttons and "Jump to branch"; `Breadcrumb.tsx`; `ControlCluster.tsx`; `OutlineList.tsx`.
3. `tree/focus.ts`: ancestor set, descendant set, path between two people; highlight layer.
4. `state/url.ts` with the fragment variant (used locally and in the fallback).
5. Spouse boxes and the jump between spouses; marriage marks.

Verification:

- The shared search cases of 6.15 reach their pass marks on the pseudonymised fixture in continuous tests and on the real fixture locally. Key tests cover each folding rule with its own small table.
- `search.bench.ts` on a fixture enlarged to 3,000 people (one family copied under new keys) meets the pass marks of 6.8. Its numbers are recorded in `docs/search-bench.md`, for a desktop and for one mid-range phone.
- Focus tests comparing sets with a brute-force computation on the model.
- Manual check: M6, M7, M8, M11, M12, M20, M21, and M13 in fragment form. The search box is tried with a screen reader on one desktop and one phone. Run them once with the `all` copy and once with a `names` copy of the fixture, to confirm that the client copes with absent fields.

### 9.8 Phase 6: languages and Arabic names

1. `i18n/en.ts`, `i18n/ar.ts`; a test fails when a key exists in one and not in the other. Every string follows 7.6: it is reviewed with the Stop Slop skill, and the build step runs the sanitiser over both files and fails on any change.
2. Direction switching, logical CSS properties, mirrored tree, `dir="auto"` on sheet text.
3. Arabic names from `Names_AR`; display modes; the draft mark; the "Arabic names" section of the data check.
4. Cross-script search against the real `Names_AR` tab, `ok` and `draft` rows; the Arabic cases of 6.15.
5. Text size control.

Verification:

- Automated: key parity; the sanitiser scan of both dictionaries; Arabic folding tests; a test that a person whose name words all have a usable row gets an Arabic name and a person with one missing word does not.
- Manual, by the engineer and by any Arabic reader who is at hand: interface wording, direction of mixed text in notes, entry widths, the mirrored tree, fonts on Android, iPhone and Windows. Record the result. This check does not wait for a named reviewer; problems found later are fixed as they are reported.

### 9.9 Phase 7: Apps Script server and deployment

1. `appsscript.json`: V8 runtime; scopes `spreadsheets` (write access is used only for the `Names_AR` tab), `drive.metadata.readonly`, `script.container.ui`, `script.scriptapp` (for the triggers), and `script.external_request` once the website ping is added; Sheets and Drive advanced services; web app set to execute as the deploying user with access "Anyone".
2. `server/extractApi.ts`; unit-test it against recorded API responses from phase 0 (pseudonymised).
3. `server/cache.ts`, `server/registry.ts`, `server/config.ts`, `server/visitorModel.ts`, `server/checkReport.ts`, `server/namesTab.ts`.
4. `server/main.ts`: `doGet` returns the inlined page with the viewport tag and title (no `ALLOWALL`, because nothing embeds the page); `getStamp()`; `getModel(knownStamp)`; the guarded function that gives the data-check report to the sidebar; `onOpen` builds the single "Family tree" menu with "Open the visualiser", "Check the sheet", "Refresh now", "Update the Arabic names tab", and after a separator the website items of plan 02 (section 6.14); the visualiser's change-trigger handler (section 6.14); an install function for that trigger. The rules of 6.12 apply to every function.
5. `client/data/gasAdapter.ts`; `state/url.ts` web app variant.
6. `build.mjs` produces `dist/Code.js`, `dist/index.html`, `dist/sidebar.html`, `dist/appsscript.json`.
7. Deployment, written down in `docs/deploy.md`: first on a copy of the workbook; `clasp create` or `clasp clone` against the bound script; `clasp push`; create a versioned deployment; test; then repeat on the real workbook with the owner present, because the owner must authorise the scopes once. Updates reuse the same deployment id so that the URL never changes.
8. `sidebar.html`: issue list with click-to-cell, the sections for colours, side notes and Arabic names, the summary line, and "Show in the visualiser".

Verification:

- On the copy: the web app opens signed out; the model equals the model that the xlsx path produces for the same data, apart from ids and timestamps (a script compares both JSON files).
- Edit a name, a note and a colour in the copy; each change is visible after a reload within 1 minute (M14).
- Cold load (empty cache) and warm load times are recorded. Targets: cold under 8 seconds, warm under 2 seconds to a visible tree on a desktop.
- 20 parallel cold requests (a small script with `curl`) produce one rebuild and no errors (lock test).
- The sidebar lists the issues that the parser produces for the copy (the same counts as a local run on its xlsx export) and selects the right cell. Called from the web app page, the report function is refused.
- Exposure: M4 and M5 pass against the deployed copy.
- `Names_AR`: on the copy, the menu item creates the tab, a second run changes nothing, a hand-corrected row survives a third run, and no other tab is modified (compare an xlsx export before and after).

### 9.10 Phase 8: exposure review, phones, performance, accessibility

1. Exposure review: confirm that only the three functions of 6.12 answer the page, that every guarded function refuses a call from the page, and that the built HTML and the `getModel` response contain no owner field (cell address, spreadsheet id, issue, register number of the Links tab).
2. Phones: run the device matrix of section 7.9 on every row, in English and in Arabic, and fix what fails. `touchTargets.test.ts` covers mark 2 automatically; the other marks are a written walk-through.
3. Level of detail when zoomed out; transition rules; reduced-motion support.
4. Accessibility: keyboard navigation, focus outlines, ARIA labels on controls, a text list alternative of the selected person's relatives (already in the panel), contrast check of the colour scheme in both a light and a dark background.
5. Error states: workbook unreachable, quota exceeded, parse produced zero families. Each has a readable message in both languages and a retry, worded as in plan 02 section 6.12.
6. Design pass: run the Impeccable detector on the built page, review against plan 02 section 6.16 and section 7.8, fix what it finds.

Verification:

- `visitorModel.test.ts`: the `all` and `names` copies and the absence of owner fields (M4); the function list test (M5).
- `docs/device-matrix.md` is complete: every row, both languages, every pass mark of section 7.9, with device models and browser versions. No fail without the owner's written acceptance.
- A walk-through with two older relatives on their own phones: find yourself, find your grandfather, read a note, share the link on a messaging app, switch to Arabic. Note every point of confusion and fix or record it.

### 9.11 Phase 9: should-have features

One step per feature S1 to S14, in this order: S1 (whatever is left after phases 6 and 7), S2, S3, S4, S5, S11, S7, S8, S6, S10, S9, S12, S13, S14. Each step adds its view or control, its tests, and its strings in both languages.

Verification: the acceptance criteria of 8.2 for each feature, plus the full test suite.

### 9.12 Phase 10: static build and handover

1. `build.mjs --target=static`: one HTML file with the xlsx extractor, parser and client, configured with the workbook id and the gid list. It is for development and for emergencies only (section 5.2).
2. Test the static file opened locally against the fixture. It is not published.
3. `docs/owner-guide.md` in English and Arabic: how to open the visualiser, what each colour and letter means to the parser, how to make a marriage link that does not go stale (link to a named range, not to a range of cells), how to read the data check, how to refresh, what is public and to whom (section 11.2), why the web app shows no link into the sheet, how accepted suggestions appear in the visualiser, how to review the `Names_AR` tab, what to do when something breaks. The guide follows the text rules of 7.6.
4. A maintenance note: how to redeploy, where the registry lives, how to reset the cache.

Verification: the static build shows the same tree as the web app for the same data; the owner follows the guide to fix three issues from the data check without help.

### 9.13 Later, optional: restricting the sharing of the workbook

Status: not scheduled. The owner has decided that the workbook stays readable by anyone with the link for now. This section is not a phase of version 1. It keeps the steps for the day the owner wants to restrict the workbook, so that the switch can be made without breaking either tool. Until then every rule that depends on the workbook being link-readable stays in force: no workbook id and no sheet-cell link in the web app, and the data check in the workbook only.

Before the switch, all of these must be true:

1. The visualiser is deployed on the real workbook and phases 7 and 8 are verified.
2. The website no longer depends on the anonymous xlsx export. Plan 02 describes a fetch path with a Google service account for a private workbook; that path must be built, the service account must be added to the workbook as a viewer, and one full website build must have succeeded through it while the workbook was still public.
3. The owner has the list of people who need to open the workbook itself (editors, including anyone who corrects `Names_AR`) and has added each of them by account.

The switch:

1. In the workbook: Share, General access, change "Anyone with the link" to "Restricted". Leave the named people as they are.
2. Record the date and time.

Checks right after the switch. Every one must pass, otherwise the owner sets general access back to "Anyone with the link" and the problem is investigated:

1. From a machine that is not signed in to Google: `export?format=xlsx` and `export?format=csv` for the workbook no longer return data (a sign-in page or an error instead of HTTP 200 with a file).
2. In a private browser window, not signed in: the web app opens, shows the tree, and a deep link to a person works.
3. In the same window: a person's panel shows dates and notes.
4. In the workbook, "Family tree", then "Refresh now"; edit one test note; reload the private window; the change is visible. This proves that a fresh extraction works after the restriction, not only the cache.
5. On a phone on mobile data, not signed in to the owner's account: the same as checks 2 and 3.
6. The web app page still shows no link into the sheet (`VIZ_SHEET_LINKS` is off).
7. Optional, if the owner wants sheet links in the panel: set `VIZ_SHEET_LINKS` to `on`, use "Refresh now", and confirm that "Open in the sheet" opens the right cell for a named editor and leads a visitor without access to Google's access request page, not to the data.
8. The change trigger of the visualiser and the watcher of the website have each run at least once since the switch without an error (Apps Script executions page).
9. The website has completed one build since the switch, and its published pages still show current data.
10. The emergency static build (section 5.2) now fails against the live workbook, as expected, and still works on a local xlsx file.

Why the web app is expected to keep working: it executes as the owner, who keeps full access, and visitors never touch the workbook themselves. Phase 0 step 13 rehearses this on a test workbook.

After the switch:

- Old copies of the workbook that someone downloaded while it was public remain with that person. Restricting the link does not reach them.
- The owner guide and section 11.2 are updated from "before" to "after".

### 9.14 Later: access control (not in version 1)

Status: designed, not scheduled. Nothing in this section is built in version 1. The owner's decisions about one shared password and one joint rotation apply here and nowhere else.

When it makes sense. Only together with the same change on the website. Whatever one tool shows in clear, the other cannot hide. Plan 02 would have to move its protected fields into an encrypted bundle at the same time. Data that was public before the change stays in copies and search engine caches.

What it changes for visitors:

| | Without the password | With the password |
|---|---|---|
| Tree structure, names, alternative names, Arabic names, sex and role | yes | yes |
| Spouse | name only, as a small linked box | name, origin, birth year, comments |
| Dates, register entry numbers, emigration, notes, side notes | no | yes |
| Search | by name | by name, year, spouse, place |
| Statistics, diaspora, timeline, exports with details | no | yes |
| Data check and "Open in the sheet" in the web app | no | possible, by adding the `owner` group for unlocked visitors |
| Links tab register numbers | never | never |

How it is switched on. Four additions, no restructuring:

1. Set `VIZ_VISITOR_FIELDS` to `names`. From then on `getModel` without a valid token returns the `names` group alone.
2. Add `server/access.ts` and a fourth page function, `unlock(password, clientId)`. `getModel` becomes `getModel(knownStamp, token)` and returns the `all` copy for a valid token. The cache then holds two entries per workbook state; its key already carries the field set.
3. Add `Unlock.tsx`, a "Lock" button, and the wording for the locked state, written at that time under the rules of section 7.6 and in the style of plan 02 section 6.12. The rest of the client is unchanged, because it draws what is present.
4. Add three menu items: "Set the family password", "Password status", "Clear the unlock block".

Storage, in Script Properties:

- `VIZ_PW_SALT`: 16 random bytes, base64.
- `VIZ_PW_HASH`: iterated HMAC-SHA-256 (`Utilities.computeHmacSha256Signature`) of the password with the salt, 5,000 rounds, base64. The round count is tuned so that one check takes between 0.3 and 1 second.
- `VIZ_PW_VERSION`: a counter, increased at every rotation. `VIZ_PW_CHANGED_AT`: the date of the last change.
- `VIZ_TOKEN_SECRET`: 32 random bytes, replaced at every rotation.

The password is never stored and never logged. Before one has been set, unlocking is off and visitors get names only.

Check. `unlock` applies the rate limit, normalises the input (NFKC, trim), computes the hash and compares in constant time. A failure is recorded and answered after a fixed 1-second pause. A success returns a token: `base64url(payload) + "." + base64url(HMAC-SHA-256(payload, VIZ_TOKEN_SECRET))` with payload `{ v: <password version>, exp: <now + 12 hours> }`. `getModel` checks signature, expiry and version. No other function returns detail fields, and they never appear in the HTML page.

Session. The token lives in `sessionStorage`: the unlock lasts for the browser tab and at most 12 hours. If `sessionStorage` does not work inside the Apps Script frame, the token lives in memory and a reload asks again. The password and the token are never part of a URL. A deep link opened without a token shows the person's name and position, and the unlock form for the rest.

Rate limiting. A web app that runs as the owner receives neither the visitor's IP address nor an identity, so a limit per visitor is not possible. What is possible:

- A global counter of failures in `CacheService`. After 10 failures in 10 minutes every attempt waits 3 seconds. After 40 failures in one hour unlocking is off for everybody for 15 minutes. This caps guessing at under 1,000 attempts a day. It also lets someone who hammers the form lock the family out for 15 minutes at a time; "Clear the unlock block" is for that case.
- A counter per browser, keyed by a random `clientId` made by the page: after 5 failures the page waits 30 seconds. It slows honest mistakes and is trivial to bypass.

Rotation, one procedure for both tools:

1. Choose the new password: at least four unrelated words or 14 characters, not a family name, a village name or a year. Both tools apply the same normalisation: NFKC, then removal of leading and trailing spaces. Case matters.
2. Website: follow the rotation steps that plan 02 defines for its encrypted bundle. Wait until its build has finished and the published site accepts the new password.
3. Visualiser: "Family tree", then "Set the family password". The action runs only from the spreadsheet interface (section 6.12). It asks for the new password twice. If the entries differ or are shorter than 14 characters it changes nothing and says so. Otherwise it writes a new salt, hash and token secret, increases the version, records the date and clears the counters. It stores no password, writes to no cell and contacts no outside service. Every open session is locked at its next request.
4. In a private window, confirm on each tool that the old password fails and the new one works.
5. Tell the family the new password through a private channel.

The menu action cannot set the website's secret. Writing a GitHub Actions secret needs encryption with the repository's public key, which Apps Script has no built-in function for, and a token allowed to write secrets, which the ping token is not. The website step stays manual. When this phase is scheduled, the rotation texts of the two plans must be made identical; at the time of this revision plan 02 was being rewritten for a public first version.

Limits, stated plainly:

- A shared password leaks, and it cannot be withdrawn from one person without changing it for all.
- There is no record of who looked at what. Once unlocked, the data is in that person's browser and can be copied.
- It protects only against people who do not also hold the workbook link, so it is worth little while the workbook is readable by link (section 9.13).
- The names of all people stay public, and the sibling order reveals relative age within a family.
- It keeps strangers and search engines away from dates and notes. It is not strong access control.

To verify before building: the time of one hash check in Apps Script at 1,000, 5,000 and 20,000 rounds; that `sessionStorage` keeps a value across a reload of the web app page.

Acceptance criteria:

- `getModel` without a token, and with an invalid, expired or old-version token, returns none of: a 4-digit year, a note line, an emigration text, a register entry number, a cell address, the spreadsheet id, an issue. The HTML page contains none of these.
- The right password returns a token and the `all` copy. A wrong one returns an error after about 1 second. The token works for 12 hours. After "Set the family password" an old token is refused.
- The rate limits hold in a scripted run of wrong passwords.
- Search, export and deep links opened without a token show names only.
- The build test of section 6.14 allows exactly `doGet`, `getStamp`, `getModel`, `unlock`.

---

## 10. Test strategy

Fixtures:

- `real/`: the real xlsx and snapshots derived from it. They stay on the developer's machine, are listed in `.gitignore`, and are never uploaded, pasted into tools, or used in bug reports.
- `pseudo/`: pseudonymised snapshots with the same structure and the same irregularities. These are committed and used in continuous tests.
- `synthetic/`: hand-written small grids, one per rule and issue code.
- Recorded API responses from phase 0, pseudonymised with the same script.

Layers of tests:

1. Unit tests for A1 conversion, colours, folding, date shapes, note lines, spouse entries.
2. Parser tests on synthetic grids with exact expected models.
3. Whole-model snapshot tests on the pseudonymised fixture; any change in the snapshot must be reviewed and explained in the commit.
4. Count assertions on the real fixture (run locally), using the numbers in section 1.
5. Robustness tests with seeded random damage.
6. Id stability tests (phase 3).
7. Equivalence test between the two extractors: the xlsx snapshot and the API snapshot of the same workbook state give the same model.
8. Layout and focus tests on the model.
9. Tests of the visitor field list on server responses: the `all` and `names` copies, owner fields absent from both, and the list of functions the page can call.
10. Sanitiser tests (section 7.7) and the scan of interface strings.
11. `Names_AR` tests (section 6.13).
12. Search: key tests per rule, the shared cases of section 6.15 with their pass marks, and the benchmark at 3,000 people.
13. Design and phones: `tokens.test.ts`, `touchTargets.test.ts`, and the device matrix of section 7.9, which is run in full before the first release and on rows A, B and E before each later one.
14. Manual test script, run before each deployment: the walk-through of 9.10, the language switch, a deep link from a phone, an edit in the sheet followed by a reload, the data check sidebar.

Regression for template drift: when the owner adds a pattern the parser does not know, the data check shows it as an issue. The engineer adds a synthetic fixture reproducing the pattern, then the rule.

---

## 11. Risks, privacy, open questions

### 11.1 Risks

| Risk | Effect | Mitigation |
|---|---|---|
| The owner keeps making literal-range links | Marriages unresolved or wrong | Never trust a literal range without validation; report `LINK_STALE`; the owner guide explains named ranges |
| New colours appear | Unknown sex | Hue rule covers shades; anything else is reported with the cell |
| Note format drifts further | Fields missed | Line-based tolerant parser; every note line is shown as written; `NOTE_UNKNOWN_LINE` in the data check |
| Note edits do not change the stamp or fire triggers | Stale data for a while | Time-bucket cache key and "Refresh now"; verified in phase 0 |
| Apps Script web app banner, long URL, or a Google change to HtmlService | Worse experience or outage | The website of plan 02 is the second way in; the static build is for emergencies only (5.2) |
| The xlsx export stops allowing cross-origin reads | The emergency static build breaks | It is not a normal entry point. Development reads a local file and is unaffected |
| The owner's Google account is the single owner of script and data | Loss of access stops everything | Document the setup; suggest a second owner or a shared drive |
| Registry lost or corrupted | Deep links to renamed people break | Ids fall back to path-based matching, which restores all ids whose names did not change; keep a dated backup of the registry in a second property set |
| A draft Arabic spelling is wrong | Wrong name shown | Drafts are marked; the family corrects `Names_AR`; the Latin name is always available |
| Children of a man with two wives attributed to the wrong wife | Misinformation | The attribution is marked as assumed in the model and in the panel; free wording about the mother is shown as written beside it; the data check lists the cases; both tools apply the same rule |
| Two people with the same name are confused in search | Wrong person opened | Results always show the lineage, family, generation and years; the lineage bonus of 6.15 ranks a name with a father's name correctly |
| The loose search tiers bring too many wrong names | People stop trusting the box | Tiers are ranked strictly, loose matches come last, and the shared cases fail the build when an exact match is outranked |
| The two tools drift apart in what a query finds | Confusion between visualiser and website | One rule set in 6.15, one code folder, one file of cases run by both |
| A relative reads a parsing guess as a fact | Loss of trust | The panel shows every note line as written next to parsed values; approximate dates and inferred links are marked |
| Time zone or locale differences in date formatting | Wrong day and month order | Dates are parsed from note text only, day first, never from spreadsheet date cells |
| The workbook stays open to anyone with its link | Read_ME, the draft tabs and the register numbers, which the tools do not show, can be reached by whoever has that link | The web app sends no spreadsheet id and no cell reference; the optional step of 9.13 exists for the day the owner wants to close it |
| If the optional restriction of 9.13 is carried out, it breaks the website's data fetch | The website stops updating | The service-account path is a precondition of 9.13 and is proven before the switch; the switch is reversible in one setting |
| The script project can now change family tabs, through the review module of plan 02 | A write path becomes reachable from the web page, or a faulty apply damages a tab | Rules of 6.12 and 6.14: separate module, separate writer limited to family tabs under the document lock, the editor-context guard and the owner check, no new function for the page, a build test that lists what the page can call. Plan 02 adds the preview, the journal, the structure check and "Undo last apply" |
| An apply changes rows while the visualiser's cache is being rebuilt | A visitor briefly sees a half-applied state | The rebuild reads the workbook in one call after the edit; the next stamp change replaces it; the review module does not use the visualiser's cache |
| Nobody reviews the draft Arabic spellings | Wrong Arabic names stay visible | Accepted by the owner for now. Drafts carry their mark, the Latin name is always shown or one switch away, and any editor can fix a row |
| A server function is callable from the web page by mistake | Data leak or unwanted write | Rules of 6.12; the phase 0 check; a review step in phase 8; one writer helper that refuses every tab except `Names_AR` |
| Access control is wanted later, and the code has grown around "everything is public" | A costly retrofit | One field list on the server from the first release, tested in `names` mode (M4); the client draws only what is present; section 9.14 lists the four additions |
| An owner field is added to the visitor copy by mistake | The workbook link or cell references reach every visitor | The field list is an allow-list with an `owner` group, and M4 scans the response and the page |
| The sanitiser removes a character the owner meant | Small loss of meaning in display | The sheet is untouched; `TEXT_CHAR_REMOVED` lists the cells; operations are individually switchable |
| The visualiser and the website ping interfere in the shared script project | Broken menu, trigger or quota | Naming and trigger rules of 6.14; one dispatcher per shared trigger with separate `try` blocks |
| The two tools compute different person keys for the same person | Links from the visualiser to the website land on "not found"; shared search cases fail for no visible reason | One exact definition (section 2.8), one shared function, two fixed test values, and the path key string listed in the case files |
| The two tools drift apart in look | They stop reading as one family | One specification (plan 02 section 6), a token test in each repository, the same review checklist |
| The Apps Script frame behaves differently on phones than assumed (keyboard, safe areas, banner height, clipboard) | A phone rule of plan 02 section 6.17 is missed | Section 7.5 chooses handling that does not depend on the unknowns; phase 0 steps 14 and 15 measure them; the device matrix of 7.9 is the gate |
| Sibling order is read as birth order | Wrong conclusions | No numbering or wording that implies it; the years shown speak for themselves |
| The design drifts back to a generic look during implementation | The owner's requirement is missed | Tokens first with a test against plan 02 section 6.5, the design skill process, the checklists of plan 02 section 6.16 and of 7.8, and the detector at each release |

### 11.2 Privacy

Facts:

- The workbook holds names, birth years, some full birth dates, spouses, places and emigration details of living people, including children born up to 2025.
- Today the workbook is readable by anyone who has the link, without signing in. The unauthenticated export worked on 2026-12-12. Read_ME says the owner shares the file with individual relatives by Gmail address, so the owner may not intend it to be open to everyone. The owner has decided to leave it so for now. Restricting it is an optional later step (section 9.13).
- The acknowledgements in Read_ME name living individuals. The visualiser does not display Read_ME content.

Who can see what in the chosen setup:

| Who | Sees |
|---|---|
| Anyone with the web app URL | Everything in the family tabs: names, dates, spouses, emigration and notes of all people, living people and children included. Not shown: cell references, the workbook link, Read_ME, the draft tabs, the register numbers of the Links tab. |
| Anyone on the web | The same content on the website, which is public. Its indexing by search engines waits for its custom domain. |
| Anyone with the link to the workbook itself | Everything, directly in Google Sheets, whatever the visualiser does. This is the state now and for as long as the owner leaves the sharing as it is. |
| The same person, if the optional restriction of 9.13 is ever carried out | Nothing, unless the owner has added their account. |
| People the owner has added to the workbook | Everything, directly in Google Sheets. |
| Editors of the workbook | The menu and the data-check sidebar as well. |

Consequences to tell the owner:

- Version 1 publishes everything, by the owner's decision. The visualiser adds no exposure beyond what the website already has, and it protects nothing either.
- The workbook is open to anyone with its link, and it holds more than the tools show (the Read_ME acknowledgements, the draft tabs, the register numbers). For that reason the web app never sends the workbook id or a cell reference.
- If the owner restricts the workbook later (section 9.13), it is open only to the accounts the owner has added, and everyone else reads the data through the visualiser or the website. The visualiser is not affected, because it reads the workbook as the owner.
- Copies of the workbook that anyone has downloaded stay where they are. A later restriction cannot recall them.
- If the owner wants this narrower one day (a password, or hiding people born in the last 18 years), the field list on the server is the place and section 9.14 is the design. It would protect new and changed data only. Earlier copies, screenshots and search engine caches stay.
- Handling of take-down requests is out of scope for now, by the owner's decision. Removing someone means editing the sheet.

Other points:

- No analytics and no third-party scripts. The only outside request is for fonts from Google Fonts, which the owner accepts (section 7.5).
- The server never logs names. Apps Script execution logs keep function names and durations only.
- The model is not stored in the browser.
- Whether a web app URL can be indexed by search engines is not verified. The website will be indexed once it has its custom domain, so this is a point to know, not a blocker. From memory, `addMetaTag` accepts only a short list of names that does not include `robots`; phase 0 step 8 checks this and the response headers.
- Development rule: real data never leaves the developer's machine. Bug reports, screenshots in tickets and questions to outside services use the pseudonymised fixture.

### 11.3 Remaining open questions for the owner

Answered in the last round and moved to "Owner decisions": everything public with no password (2), the workbook stays link-readable (4), no Arabic reviewer and no review step (18), the suggestions phase is wanted (24), Google Fonts by the simplest route (25), website indexing waits for the custom domain (26). Links to individual people on the website are settled as well: they use the shared person key (decision 22, section 2.8).

Not answered. The plan proceeds on the default given with each:

1. Text in an uncoloured cell next to a person. Default: shown as a side note in the person's panel and listed in the data check.
2. What does the light green cell mean, and the four empty yellow cells next to four siblings in the Trad tab? Default: classified by hue where possible, otherwise "sex not recorded", and reported in the data check.
3. Some register numbers in the Links tab have a red fill. Default: no meaning is assumed and the colour is ignored. Nothing the visualiser shows depends on it: whether a branch is linked is read from the presence of a hyperlink, and the numbers themselves are never displayed.
4. When a note says in free text which wife the children come from (for example "Kids from S2"), is the wording regular enough to rely on? Default, the same in both plans: the wording is shown as written and is searchable, it does not move children, and the first-wife rule applies with its "assumed" mark. Recognising fixed wordings is a later option for both tools together (section 2.7).

Smaller defaults that the owner was not asked about and can overrule at any time:

5. No Google Sites front page and no second co-owner of the workbook and script in version 1.
6. New marriage links are made through named ranges. Existing literal-range links are listed in the data check for fixing at the owner's pace.
7. The data check is in the workbook only (section 6.10).
8. Digits typed in Arabic-Indic form inside sheet text are displayed as Western digits.

Only if the later phases are taken up: who performs the website's step of a password change and tells the family (section 9.14); which accounts keep access to the workbook if it is restricted (section 9.13).

### 11.4 Not verified, summary

- Google Drive no longer serving HTML files as pages (memory).
- The Apps Script banner for visitors, HTML file size limit, `localStorage`, print and fullscreen inside the sandbox.
- Whether Google Fonts loads inside the HtmlService frame.
- The 6-hour maximum cache lifetime (memory).
- The form of in-sheet links in the Sheets API response, and the relation between `namedRangeId` and `#rangeid=`.
- Whether note and colour edits change the Drive modified time or fire triggers.
- Whether menu items and triggers can call functions whose names end with an underscore, and exactly which functions the web page can call.
- The size a `showModelessDialog` dialog may have.
- Search build time, memory and time per keystroke at 3,000 people. Section 6.8 gives estimates; phase 5 measures them.
- How well the sound key and the equivalents list fit the real spellings. The rules of 6.15 were written from the kinds of variation seen in the workbook, and the shared cases are the check.
- For the later phase only (section 9.14): the time of one password check in Apps Script, and `sessionStorage` inside the web app frame.
- Cross-origin fetch of the xlsx export in a real browser (tested with `curl` only).
- Extraction time in Apps Script on the real workbook.
- RTL behaviour of family-chart, Topola, GoJS and Balkan FamilyTree JS beyond what their front pages state.
- Whether web app pages can be indexed by search engines, and whether a `robots` meta tag can be set on them.
- The contrast of the shared tokens, which plan 02 section 6.5 estimates by hand and asks to confirm with a tool.
- Inside the Apps Script frame on phones: the banner height, whether safe-area insets arrive, whether `visualViewport` reports the on-screen keyboard, whether the clipboard interface is allowed, and whether printing works. Section 7.5 gives the handling for each case. Until measured, two rules of plan 02 section 6.17 are met by other means than the ones it names: the result list is placed at the top instead of being sized to the visible viewport, and bottom controls use a fixed margin instead of safe-area insets.
- That one stylesheet link to Google Fonts loads all four font families inside the frame.
- That the visualiser and the website compute identical path keys and person keys for every person. Section 2.8 defines the string exactly and gives two test values; the first run of the shared cases in both repositories is the real check.
- What `Session.getActiveUser()` returns when a function is called from the web app page, which the review module's owner check relies on.
- The details of UI Skills and of the smaller anti-slop skill packs, which were not opened.
- That `SpreadsheetApp.getUi()` throws in the web app context, which the editor-context guard relies on.
- That the web app keeps serving visitors after the workbook is restricted. It is expected, because the app runs as the owner, and is rehearsed in phase 0. It matters only for the optional step of section 9.13.
- That the two plans agree word for word on everything they share. Plan 02 was read again for this revision: its section 6 (design), its section 4.2 (menu names, token in user properties, watcher trigger) and its section 4.7 (shared search code) agree with this plan. Its wording of the draft mark for Arabic names and its later access-control text were not compared line by line.

---

## 12. Sources

Google documentation, read 2026-12-12:

- HtmlService restrictions and sandbox: https://developers.google.com/apps-script/guides/html/restrictions
- Web apps (permissions, deployment, Sites embedding, history and URL APIs): https://developers.google.com/apps-script/guides/web
- Quotas for Google services: https://developers.google.com/apps-script/guides/services/quotas
- CacheService `Cache` class: https://developers.google.com/apps-script/reference/cache/cache
- `HtmlOutput` (meta tags, X-Frame-Options): https://developers.google.com/apps-script/reference/html/html-output
- `XFrameOptionsMode`: https://developers.google.com/apps-script/reference/html/x-frame-options-mode
- Client to server communication (`google.script.run`): https://developers.google.com/apps-script/guides/html/communication
- Dialogs and sidebars: https://developers.google.com/apps-script/guides/dialogs
- Simple triggers: https://developers.google.com/apps-script/guides/triggers
- Event objects (change types): https://developers.google.com/apps-script/guides/triggers/events
- Properties service: https://developers.google.com/apps-script/guides/properties
- Sheets API usage limits: https://developers.google.com/workspace/sheets/api/limits
- Sheets API `spreadsheets.get`: https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/get
- Google Sites, adding embeds and embed code: https://support.google.com/sites/answer/90569

Libraries, read 2026-12-12 (licence and activity from the GitHub API, version and licence from the npm registry, sizes from bundlephobia):

- D3 tree layout: https://d3js.org/d3-hierarchy/tree
- D3 zoom: https://d3js.org/d3-zoom
- d3-flextree: https://github.com/Klortho/d3-flextree
- family-chart: https://github.com/donatso/family-chart
- Topola: https://github.com/PeWu/topola
- relatives-tree: https://github.com/SanichKotikov/relatives-tree
- Cytoscape.js: https://js.cytoscape.org/
- dagre: https://github.com/dagrejs/dagre
- d3-dag: https://github.com/erikbrinkman/d3-dag
- elkjs: https://github.com/kieler/elkjs
- React Flow attribution: https://reactflow.dev/learn/troubleshooting/remove-attribution
- GoJS licence and deployment: https://gojs.net/latest/license.html and https://gojs.net/latest/intro/deployment.html and https://nwoods.com/sales/index.html
- Balkan FamilyTree JS pricing: https://balkan.app/FamilyTreeJS/Pricing
- fflate: https://github.com/101arrowz/fflate
- Registry and size lookups: https://registry.npmjs.org/ and https://bundlephobia.com/

Design and writing resources, read 2026-12-12:

- Anthropic `frontend-design` skill: https://github.com/anthropics/skills/tree/main/skills/frontend-design
- Impeccable: https://github.com/pbakaus/impeccable and https://impeccable.style
- Vercel Web Interface Guidelines: https://github.com/vercel-labs/web-interface-guidelines
- UI Skills: https://github.com/ibelick/ui-skills
- Stop Slop: https://github.com/hardikpandya/stop-slop
- Taste Skill (looked at, not used): https://github.com/Leonxlnx/taste-skill
- Survey of family tree visualisation that describes SpaceTree: https://www.evl.uic.edu/design/seminar/readings/familyTree.pdf (known from the search summary; the PDF itself was not read)
- Other results of the same search on tree visualisation (semantic zoom, organic tree drawings), known from the search summary only: https://cse.hkust.edu.hk/~huamin/tvcg_siwei_tree_2017.pdf and https://api.crossref.org/works/10.1177/1473871619845095
- The shared design specification: section 6 of `plans/02-self-hosted-website-plan.md`.
- The owner's existing site, read locally and read only: `/Users/anthonyt/Git/perso/danysbees` (`stitch/amber_terroir/DESIGN.md`, `src/styles/global.css`, components, `public/fonts`)
- Unicode behaviour of the sanitiser on Arabic: tested locally with Python's `unicodedata` (NFKC) on 2026-12-12

Endpoints tested directly on 2026-12-12 (workbook id only, no personal data in the requests):

- `https://docs.google.com/spreadsheets/d/<id>/export?format=xlsx`
- `https://docs.google.com/spreadsheets/d/<id>/export?format=csv&gid=<gid>`
- `https://docs.google.com/spreadsheets/d/<id>/gviz/tq?tqx=out:json&gid=<gid>`
- `https://docs.google.com/spreadsheets/d/<id>/htmlview` (to read the tab gids)
- `https://sheets.googleapis.com/v4/spreadsheets/<id>` without a key (HTTP 403)

Workbook analysis: throwaway scripts under `/private/tmp/claude-501/s/574661049790/scratchpad/agent-visualiser/scripts/` (`overview.py`, `dump.py`, `analyse.py`, `analyse2.py`, `samples.py`, `proto.py`, `stale.py`). They are scratch work and may be cleared; the numbers they produced are recorded in section 1.
