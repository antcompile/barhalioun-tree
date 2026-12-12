# Deploying the visualiser (Apps Script)

This is the procedure for plan 01 phase 7. Nothing here has been run yet. Points marked "phase 0" are assumptions that phase 0 of the plan must confirm on a test workbook before the real workbook is touched.

## What gets deployed

`node build.mjs && node build-gas.mjs` writes `dist/gas/`:

| File | What it is |
|---|---|
| `Code.js` | The server bundle. Top-level functions: `doGet`, `getStamp`, `getModel` (the only ones meant for the page), the menu and sidebar functions (each starts with the editor guard), and the two trigger handlers (each checks the trigger event). |
| `index.html` | The visualiser page, everything inlined. |
| `sidebar.html` | The data-check sidebar. |
| `appsscript.json` | Manifest: V8, scopes, Sheets v4 and Drive v3 advanced services, web app that runs as the owner and is open to anyone. |

`test/access.test.ts` checks the list of top-level functions and the guards. Run `npx vitest run` before every push.

## One-time setup on the developer machine

1. `npm i -g @google/clasp` (or use `npx @google/clasp`).
2. `clasp login` with the owner's Google account. This opens a browser; only the owner can do it.
3. In https://script.google.com/home/usersettings switch on "Google Apps Script API".

## First deployment, on a copy of the workbook

1. The owner makes a copy of the workbook in Drive ("File", "Make a copy"). Keep its sharing as the original (anyone with the link can view).
2. In the copy: "Extensions", "Apps Script". This creates the bound script project. Copy its script id from "Project settings".
3. In `visualiser/`: create `.clasp.json` (it is gitignored):

   ```json
   { "scriptId": "<script id of the copy>", "rootDir": "dist/gas" }
   ```

4. `node build.mjs && node build-gas.mjs && clasp push -f`.
5. Reload the copy in the browser. The "Family tree" menu appears. Use "Refresh now" once: this asks the owner to authorise the scopes and stores the workbook id in the Script Property `VIZ_SPREADSHEET_ID`.
6. In the Apps Script editor, run `installTriggers` once (it is also guarded: run it from the editor, which counts as the editor context; if phase 0 shows the guard refuses the editor's Run button, run it from a temporary menu item instead).
7. `clasp deploy --description "v1"`. Note the deployment id it prints. Open "Deploy", "Manage deployments" and check: execute as "Me", access "Anyone".
8. Open the web app address in a private window, signed out. Run the checks of plan 01 section 9.9 (verification list) and section 9.10.

## Script Properties

Set in "Project settings", "Script properties":

| Property | Value | Default |
|---|---|---|
| `VIZ_VISITOR_FIELDS` | `all` or `names` | empty, which means `all` |
| `VIZ_SHEET_LINKS` | `off` | `off`. Leave it off while the workbook is readable by link. |
| `VIZ_SITE_BASE_URL` | the website address, for example `https://<user>.github.io/<repo>` | empty: no link to the website is shown |
| `VIZ_SPREADSHEET_ID` | written by the script | |
| `VIZ_REFRESH`, `VIZ_REG_*` | written by the script | do not edit |

## Updating

1. `node build.mjs && node build-gas.mjs && npx vitest run`.
2. `clasp push -f`.
3. `clasp deploy -i <deployment id> --description "<what changed>"`. Reusing the deployment id keeps the web app address the same.

## On the real workbook

Repeat "First deployment" on the real workbook with the owner present, because the owner must authorise the scopes. Use a new `.clasp.json` with the real script id. Do it only after every check passed on the copy.

## Rollback

- To go back to the previous version: "Deploy", "Manage deployments", edit the deployment, choose the earlier version. The address stays the same.
- To stop the web app at once: "Manage deployments", archive the deployment. The menu in the workbook keeps working.
- To remove everything: delete the triggers ("Triggers" page), then delete the script project. The workbook tabs are never changed by the visualiser, except the `Names_AR` tab it creates on request.
- To reset the cache: "Family tree", "Refresh now".
- To reset person ids (only if the registry is damaged): delete the `VIZ_REG_*` properties. Every id is minted again from the path key, so old deep links may stop working.

## Assumptions to confirm in phase 0

- `Sheets.Spreadsheets.get(id, { includeGridData: true, fields })` accepts the field mask, and in-sheet links come back in `hyperlink` or in `textFormatRuns` as `#rangeid=` or `#gid=&range=` (plan 01 section 6.2). Whether `namedRangeId` equals the number after `#rangeid=` is not known. If it does not, links resolve through the parser's name rescue only, which is weaker.
- `Drive.Files.get(id, { fields: 'modifiedTime' })` changes soon after a note edit or a colour change. If not, the stamp needs the 5-minute bucket of section 6.9.
- `SpreadsheetApp.getUi()` throws when a function is called from the web app page and works from the menu, the sidebar and the editor's Run button. The access test simulates this; only phase 0 proves it.
- `SpreadsheetApp.getActiveSpreadsheet()` may return nothing in the web app context. The id is therefore stored in `VIZ_SPREADSHEET_ID` the first time the owner uses the menu.
- `google.script.run` cannot call functions whose names end with an underscore. The sidebar therefore calls `getCheckReport` and `sidebarSelectCell`, which are public and guarded.
- `Utilities.gzip` output can be inflated in the browser with `DecompressionStream('gzip')`.
- A forged trigger event sent from the page cannot carry a real `source` object, because `google.script.run` passes only plain values. The trigger guard relies on this.
- The 9 KB limit per Script Property value and the 500 KB total: the registry is stored gzipped in 8,000-character pieces.
