# Owner guide: the family tree visualiser

This guide is for you, the owner of the workbook, and for anyone who edits it. You need no technical knowledge. An Arabic version is in `owner-guide.ar.md`.

The names in the examples (Quorvan, Mimo, Bibba, Testfamily) are made up.

## 1. Open the visualiser

There are two ways to open it.

The live site:

- Address: https://antcompile.github.io/barhalioun-tree/
- It works on a computer and on a phone. No sign-in.
- It reads the Google Sheet by itself once a day, early in the morning. You do nothing after editing the sheet. To see a change the same day, use "Run workflow" (below).
- It opens in English. Use the language switch to read it in Arabic.

The version inside Google Sheets (once it is installed):

- In the workbook, open the menu "Family tree", then "Open the visualiser".
- Copy the address it shows and send it to relatives.
- This version reads the sheet again each time someone opens the page.
- It also gives you the data check (section 4). The live site has no data check.

## 2. What the visualiser reads in the sheet

The visualiser does not change your family tabs. It only reads them. Keep working as you always have.

### Where a person sits

- One column is one generation. Column A holds the oldest ancestor, column B the children, and so on.
- One coloured cell is one person. The cell holds the given name only.
- A person with children is a merged cell that runs down over several rows. The children are the cells in the next column, inside those rows.
- Empty rows inside a block mean nothing. You can leave room for children to come.

### Colours

The legend sits in row 1 of each family tab, four coloured cells in this order:

| Colour | Meaning |
|---|---|
| Teal (blue green) | Man |
| Magenta (pink) | Woman |
| Yellow | Priest (a man) |
| Orange | Nun (a woman) |

- Other shades of blue count as men. Other shades of pink and purple count as women.
- The data check lists every cell whose colour is not in the legend of its tab, so you can tidy them if you wish.
- A colour that is neither blue, pink, yellow nor orange (for example light green) gives a person whose sex is unknown.
- A coloured cell with no name is a person whose name you do not know yet.
- A cell with text but no colour is not a person. The visualiser shows it as a side note on the person to its left.

### The cell itself

- Put another name after a slash: `Quorvan / Korvan`. The visualiser shows the first as the name and searches all of them.
- `?` or `??` as a name shows as "(unknown)".

### The letters in the note

Each line of the note starts with a letter. The order of the lines does not matter.

| Letter | What the visualiser does with it |
|---|---|
| `B` | Birth. A year (`1904`), a full date written day first (`17/02/1935`), or a year with a question mark when you are not sure (`1850?`). |
| `D` | Death. Write it on the same line as `B`, after the birth: `B 1904 D 1980`. |
| `S` | Spouse. For two marriages, write `S1` and `S2` on two lines. You can add the place in brackets and the birth year: `S Bibba (Hasroun) 1910`. |
| `E` | Emigration: `E Australia`. The visualiser turns common spellings (AU, Sydney, Brisbane) into a country. |
| `N` | Free notes, shown as written. |
| `R` | A register reference you wrote. Shown as written. |
| `Or` | Another name for the person, for example the baptismal name. |

- A number after a slash in a birth, such as `B 1896/375`, is the register entry. The visualiser shows 1896 as the year and 375 apart, as the source.
- Any word after `D` means the person has died. "Young", "Baby" or "Kid" mean died young. "Single" means died unmarried. "WW1" and "WW2" are shown as context. The visualiser always shows the words as you wrote them.
- A man with two wives: the visualiser puts all his children under the first wife and says "Mother assumed to be the first wife." A line such as "kids from S2" shows as written but does not move the children.
- The visualiser shows every line of the note, even lines it does not understand.

## 3. Make a marriage link that does not go stale

A woman appears in her father's tab. When she marries into another family, her cell links to her husband's cell in his tab.

Link to a named range, not to a range of cells. A link to cells such as `D323:D329` stays on those rows. When you insert rows above, it points at someone else. A named range moves with the husband's cell.

Give the husband's cell a name (once per husband):

1. Go to the husband's tab and click his cell. If it is merged, one click selects the whole block.
2. Open the menu "Data", then "Named ranges".
3. Click "Add a range".
4. Type a name with no spaces, in this pattern: his name, his father's name, the family. Example: `Quorvan_Mimo_Testfamily`.
5. Click "Done".

Link the wife to it:

1. Go to the wife's tab and click her cell.
2. Open the menu "Insert", then "Link".
3. Click "Sheets and named ranges" under the box.
4. Under "Named ranges", choose the husband's name, for example `Quorvan_Mimo_Testfamily`.
5. Click "Apply".
6. In her note, write the husband on the `S` line: `S Quorvan`.

Avoid these:

- "Select a range of cells to link". It makes the kind of link that goes stale.
- Typing the name of the range into the link box as if it were a web address.

To fix an old link, click the cell, open "Insert", "Link" again, and choose the named range instead.

## 4. Read the data check

The data check lists mistakes in the sheet. It exists only in the version inside Google Sheets.

1. In the workbook, open "Family tree", then "Check the sheet".
2. A panel opens on the right. It groups the problems by tab and by level.
3. Click a problem. The sheet jumps to the cell.
4. Click "Show in the visualiser" to see that person in the tree.

The three levels:

- Error: the shape of the tree is broken. Fix these first.
- Warning: something is probably wrong.
- Info: worth a look. Often nothing needs fixing.

The common codes in plain words:

| Code | What it means | What to do |
|---|---|---|
| `LINK_STALE` | A marriage link points at rows where no person starts. Rows were inserted since you made it. | Re-link to a named range (section 3). |
| `LINK_RESCUED` | The link did not lead to a spouse, so the visualiser found the husband by name. It says which person it chose. | Check the choice. Re-link to a named range. |
| `COLOUR_NOT_IN_LEGEND` | The cell colour is a shade that is not in row 1 of this tab. The visualiser guessed from the shade. | Change it to a legend colour if you wish. |
| `NOTE_MISSING` | A person has no note. | Add a note with at least a `B` line if you know it. |
| `NAME_EMPTY` | A coloured cell has no name. | Nothing, if the name is unknown. Type it when you learn it. |
| `STRUCT_SKIP` | A person sits two columns or more to the right of the parent, with an empty column between. | Move the cell one column left, or check that it is really a person. |
| `CELL_SIDE_NOTE` | A cell with text and no colour sits beside a person. It shows as a side note. | Nothing, unless it is a person whose colour you forgot. Then colour it. |
| `MOTHER_INFERRED` | A man has several wives and children. The children go to the first wife. | Nothing. This list is for your information. |
| `DUP_SIBLING_NAME` | Two siblings have the same name. | Nothing, but avoid swapping their rows: links to them depend on their order. |
| `EMIGRATION_UNMAPPED` | The `E` line names no country the visualiser knows. | Nothing. The text shows as written. Tell the developer if a country is missing. |

Below the list, the panel also shows the colours outside the legend, the side notes, and the state of the `Names_AR` tab.

## 5. Refresh

The live site:

- It updates by itself once a day, early in the morning. Sometimes GitHub runs it later.
- Reload the page in your browser to see the new version.
- To update at once: open https://github.com/antcompile/barhalioun-tree, click "Actions", then "Publish visualiser", then "Run workflow", then the green "Run workflow" button. Wait a few minutes.

The version inside Google Sheets:

- It reads the sheet again each time someone opens the page.
- If a change does not show, open "Family tree", then "Refresh now".

## 6. What is public, and to whom

- Everything on the live site is public: names, dates, spouses, emigration and notes, for living people and children too. Anyone with the address can see it, and anyone can download the data behind the page.
- The same goes for the version inside Google Sheets: anyone with its address sees everything.
- The workbook link is readable by anyone who has it, without signing in. That person sees the whole workbook, including the `Read_ME` tab, the draft tabs and the register numbers.
- The visualiser never shows the `Read_ME` tab, the draft tabs `AN` and `T`, or the "Official R#" numbers of the Links tab.
- Copies that someone has already downloaded stay with them. Nobody can call them back.
- To remove a person, delete them from the sheet. The live site drops them at its next update.

## 7. Why the visualiser shows no link into the sheet

The workbook opens for anyone who has its link, and it holds more than the visualiser shows. If the page carried the workbook address or a cell reference, any visitor could open the whole workbook. So the page shows neither, and the data check stays inside the workbook, where only editors see it.

## 8. Review the `Names_AR` tab

This tab gives the Arabic spelling of each name. The visualiser uses it to show and search names in Arabic.

Make or update the tab (version inside Google Sheets):

1. Open "Family tree", then "Update the Arabic names tab".
2. The tab gets one row per spelling found in the workbook, with a proposed Arabic spelling. The proposals are rough guesses.

Review it:

1. Sort by the `count` column, largest first. The common names matter most.
2. Read the `arabic` column. Correct it if it is wrong.
3. Set `status`:
   - `ok`: you checked the row.
   - `draft`: nobody checked it yet. The visualiser still shows it, with "Arabic spelling not reviewed" in the person's panel.
   - `skip`: not a name, or keep it in Latin letters.
4. In `same_as`, write another Latin spelling of the same name, for example `Korvan` on the row for `Quorvan`. Search then finds both.

Good to know:

- If one word of a name has no Arabic spelling, or is `skip`, the whole name stays in Latin letters.
- The update never overwrites a row that already has an Arabic spelling. For a new proposal, empty the `arabic` cell and run the update again.
- You can sort and filter the tab freely. Do not delete rows.

## 9. When something breaks

### The live site does not update

1. Open https://github.com/antcompile/barhalioun-tree and click "Actions".
2. Look at the latest "Publish visualiser" run. A green tick means it worked. A red cross means it failed.
3. If it failed, open it and click the red step to read the message:
   - "Secret FAMILY_SHEET_ID is not set": the sheet id is missing from the repository settings. Ask the developer.
   - "Download is not an xlsx file": GitHub could not read the sheet. Check that the workbook sharing is still "Anyone with the link".
   - A test failed: ask the developer.
4. If you see "This scheduled workflow is disabled", click "Enable workflow". GitHub turns daily runs off after 60 days without changes to the repository.
5. Click "Run workflow" to try again.

If you ever restrict the workbook to named people, the live site stops updating. Ask the developer first.

### The wrong person is shown

- Wrong husband or wife: the marriage link is stale. Look for `LINK_STALE` or `LINK_RESCUED` and re-link to a named range (section 3).
- A child under the wrong parent: the child's row must lie inside the parent's merged block. Check the merge.
- Wrong sex: check the cell colour against the legend in row 1.
- Wrong mother: the visualiser puts all children under the first wife. It cannot change that yet.

Fix the sheet, then refresh (section 5).

### Take the site down

The live site:

1. On https://github.com/antcompile/barhalioun-tree, click "Actions", then "Publish visualiser". Click the "..." button, then "Disable workflow". This stops it from coming back at the next daily run.
2. Click "Settings", then "Pages", then "Unpublish site".

The version inside Google Sheets:

1. Open "Extensions", then "Apps Script".
2. Click "Deploy", then "Manage deployments".
3. Archive the deployment. The page stops at once. The "Family tree" menu keeps working.
