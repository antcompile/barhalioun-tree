# Barhalioun family tree

## What is here

- `plans/01-sheets-visualiser-plan.md`: the visualiser plan (being built now).
- `plans/02-self-hosted-website-plan.md`: the website plan (not started).
- `visualiser/`: the code.
- `Barhalioun_Families.xlsx`: your copy of the workbook. Never committed.

## Live site

- Address: https://barhalioun.com/families/ (https://barhalioun.com sends visitors there). Before the domain is set up: https://antcompile.github.io/barhalioun-tree/families/
- Private: the page asks for an email first. Only emails listed in the `Acess` tab of the workbook (column `Email`, any sharing type) open the tree. Upper or lower case and spaces do not matter.
- How it works: the family data is published only encrypted (`families/vault.json`). Each listed email unlocks it; anything else gets nothing, even in the browser's developer tools. No email is stored on the site or in this repository. After a correct email, the device remembers a key made from it, not the email itself.
- Add or remove someone: edit the `Acess` tab. The change applies at the next update (daily, or "Update now" below). A removed email stops working on every device at that update.
- Limit: an email is not a password. Anyone who knows or guesses a listed email can open the tree.
- If the `Acess` tab is missing or empty, the update fails and the site keeps its previous version.
- Search engines see only the email page. The description no longer names the families. To change the address, set the repository variable `SITE_URL` (the site root, without `families/`).
- The "About this family tree" page shows the thanks and the project note from the `Read_ME` tab. The legend and the instructions for the sheet are not shown.
- Updates by itself once a day (03:17 UTC, 05:17 in Lebanon in winter, 06:17 in summer) from the Google Sheet. To see a change sooner, use "Update now" below.
- Update now: run `visualiser/scripts/refresh-site.sh` (waits until the site is updated; add `--no-wait` to return at once). Or on GitHub: "Actions", "Publish visualiser", "Run workflow".
- The sheet id is a repository secret (`FAMILY_SHEET_ID`), never in the code.
- Only the built page and the model are published. The workbook file itself is never committed.
- Take the site down: GitHub repo, "Settings", "Pages", unpublish (or disable the workflow under "Actions").
- Repository: https://github.com/antcompile/barhalioun-tree

## Status

- Done and tested locally: reading the workbook, parser, tree view, whole-village view, search, browse lists (statistics, countries, generations, branches), overview map, tree filters, export and print, person panel, About page, English and Arabic, server code, emergency page (`node build.mjs --target=static`).
- Owner guide: `visualiser/docs/owner-guide.md` (English) and `visualiser/docs/owner-guide.ar.md` (Arabic).
- Not done yet: phone checks on real devices.
- Not done: the Apps Script version inside Google Sheets (section 3).

## Reading the private workbook (Google login)

The workflow downloads the workbook with your Gmail login when these repository secrets exist: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` (plus the existing `FAMILY_SHEET_ID`). Without them, or if Google refuses, it tries the public link, then republishes the data already on the site.

- Set up or renew the login: `node visualiser/scripts/google-login.mjs` (opens Google in your browser, then saves the three secrets; nothing is printed).
- The login can read your whole Google Drive (read only). Revoke it at https://myaccount.google.com/permissions.

## Custom domain (barhalioun.com)

1. Namecheap, Domain List, Manage, Advanced DNS: delete the parking records, then add four `A` records for `@` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153), four `AAAA` records for `@` (2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153) and a `CNAME` for `www` to `antcompile.github.io.`
2. GitHub account settings, Pages: add and verify `barhalioun.com` (a `TXT` record at Namecheap).
3. Repository settings, Pages, Custom domain: `barhalioun.com`. Then tick "Enforce HTTPS" when offered.
4. Google Search Console: add a Domain property for `barhalioun.com` (another `TXT` record), then submit `https://barhalioun.com/sitemap.xml`.

## 1. Run it on your computer

Quickest way, with the real family data, one command (from `visualiser/`):

- Mac or Linux: `scripts/run-real.sh`
- Windows (PowerShell): `powershell -ExecutionPolicy Bypass -File scripts/run-real.ps1`
- By default it downloads the current workbook from its Google Sheets link, rebuilds the data, runs all tests, builds the page, starts it and opens the browser.
- The sheet id is read from `visualiser/test/fixtures/real/sheet-id.txt` (not committed) or the `FAMILY_SHEET_ID` variable.
- Use the file on disk instead of downloading: `--local` (PowerShell: `-Local`). It reads `../Barhalioun_Families.xlsx`.
- Another workbook file: `scripts/run-real.sh --local path/to/file.xlsx` (PowerShell: `-Local -Xlsx path\to\file.xlsx`).
- Skip the tests: `--skip-tests` (PowerShell: `-SkipTests`).
- Only check it starts, then stop: `--check` (PowerShell: `-Check`).
- Other port: `PORT=5180 scripts/run-real.sh` (PowerShell: `-Port 5180`).
- Stop it with Ctrl+C.

Step by step instead:

- Open a terminal in `visualiser/`.
- First time only: `npm install`.
- Run the tests: `npm test`.
- Start the page with fake demo data: `npm run serve`.
- Start the page with fake names but the real tree shape: `PSEUDO=1 npm run serve`.
- Start the page with the real family data: `REAL=1 npm run serve` (in nushell: `with-env {REAL: '1'} { npm run serve }`).
- The page asks for an email. With demo or fake data, use `demo@example.com`. With the real data, use an email from the `Acess` tab. To choose the emails yourself: `ACCESS_EMAILS=a@x.com,b@y.com npm run serve`.
- Open http://127.0.0.1:5173 in your browser.
- Stop it with Ctrl+C.

## 2. Load a newer version of the workbook

- In Google Sheets: "File", "Download", "Microsoft Excel (.xlsx)".
- Save it as `visualiser/test/fixtures/real/Barhalioun_Families.xlsx` (replace the old one).
- In `visualiser/`, run these three in order:
  - `npx tsx scripts/snapshot-from-xlsx.ts`
  - `npx tsx scripts/pseudonymise.ts`
  - `npx tsx scripts/build-model.ts`
- Run `npm test`. If a count test fails, the sheet changed: read the failure, it names the count.
- Start the page again (step 1).

## 3. Put it on Google (only when you decide)

Do this first on a copy of the workbook, never on the real one first.

- One-time setup:
  - `npm i -g @google/clasp`
  - `clasp login` (opens a browser; use the workbook owner's Google account).
  - Go to https://script.google.com/home/usersettings and switch on "Google Apps Script API".
- Make the test copy:
  - Open the workbook, "File", "Make a copy".
  - In the copy: "Extensions", "Apps Script".
  - In the Apps Script page: "Project settings", copy the "Script ID".
- Connect the code to the copy:
  - Create `visualiser/.clasp.json` with: `{ "scriptId": "<the script id>", "rootDir": "dist/gas" }`
- Send the code:
  - `node build.mjs && node build-gas.mjs && npx vitest run && clasp push -f`
- Turn it on:
  - Reload the copy in the browser. A "Family tree" menu appears.
  - Click "Family tree", "Refresh now". Accept the permissions Google asks for.
  - In the Apps Script page, choose the function `installTriggers` and press "Run".
  - In the terminal: `clasp deploy --description "v1"`. Write down the deployment id it prints.
  - In the Apps Script page: "Deploy", "Manage deployments". Check "Execute as: Me" and "Who has access: Anyone".
- Check it:
  - Open the web app address in a private browser window, not signed in.
  - The family list shows. Open a family. Search a name. Open a person.
- Only when all of that works on the copy: repeat this whole section on the real workbook, with a new `.clasp.json` holding the real script id.

## 4. Use it every day (after step 3)

- Edit the workbook as usual. The visualiser picks up the change on the next page load.
- To force fresh data now: "Family tree", "Refresh now".
- To see mistakes in the sheet: "Family tree", "Check the sheet". Click a row to jump to the cell.
- To create or update Arabic names: "Family tree", "Update the Arabic names tab". Then correct the `Names_AR` tab by hand. Set `status` to `ok` on rows you checked.
- To share the visualiser: "Family tree", "Open the visualiser", then copy the address.

## 5. Update the code later

- `node build.mjs && node build-gas.mjs && npx vitest run`
- `clasp push -f`
- `clasp deploy -i <deployment id> --description "what changed"` (same id keeps the same address).

## 6. If something goes wrong

- Go back to the old version: Apps Script, "Deploy", "Manage deployments", edit, pick the earlier version.
- Switch the web app off at once: "Manage deployments", archive the deployment.
- Stale data: "Family tree", "Refresh now".
- More detail: `visualiser/docs/deploy.md`.

## Rules to keep

- Everything shown in the web app is visible to anyone who has its address: names, dates, notes, living people included.
- Never commit or upload `visualiser/test/fixtures/real/` or any `.xlsx`. They hold the real family data.
- `visualiser/test/fixtures/pseudo/` has fake names and is safe to share.
- The visualiser never changes your family tabs. It only writes the `Names_AR` tab, and only when you click that menu item.
