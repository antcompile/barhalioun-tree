# Plan 03: Sign in with Google for barhalioun.com/families

Status: plan only. Nothing in this document has been implemented. Written 2026-12-13.

Scope: replace the email gate of the website (the uncommitted work of 2026-12-13 in `visualiser/src/shared/vault.ts`, `visualiser/src/shared/access.ts`, `visualiser/scripts/seal-site.ts` and `visualiser/src/client/gate/Gate.tsx`) with "Sign in with Google". Only a Google account whose email is in the workbook's access tab can open the family data. The site stays a static page on GitHub Pages. A small Cloudflare Worker checks Google's sign-in and hands back the visitor's unlock key. The Apps Script visualiser (plan 01, `visualiser/build-gas.mjs`) is out of scope: it does not use the gate.

How to read this plan: section 1 is the goal and the constraints. Section 2 is the design and the options that were rejected. Section 3 is what the owner does by hand, click by click. Section 4 is the code, file by file. Section 5 is the migration from the email gate. Section 6 is the test plan. Section 7 lists risks, gotchas and the rollback. Section 8 lists the sources.

Note for whoever executes this: the repository is public. This file, the code, `wrangler.toml` and the workflow must never hold a real email address, a person's name, the workbook id or a secret. Use `example.com` addresses in tests. The Google client id and the Worker address are public by nature and may appear in the built page, but keep them in repository variables, not in code.

---

## 1. Goal and constraints

1. Goal: only the people on the access list can read the family data. Knowing or guessing a listed email must no longer be enough, which is the weakness of the current email gate.
2. Cost: nothing. Free tiers only, and no credit card or billing account anywhere, so a surprise bill cannot happen.
3. Size: about 43 allowed people, light traffic. Most addresses are Gmail, a few are on other domains.
4. Hosting stays as it is: GitHub Pages, built by `.github/workflows/pages.yml`, at `https://barhalioun.com/families/`. DNS stays at Namecheap.
5. The access list stays in the workbook's access tab (spelled "Acess", columns `Name_Family | Email | Sharing type`). The daily workflow keeps reading it. No second list to maintain.
6. The family data stays encrypted in `families/vault.json`. Nothing readable is published.
7. Phones first. Older relatives must be able to sign in with one button.

## 2. Design

### 2.1 The chosen design: Google sign-in plus a key-release Worker

The parts:

- A random secret `K` of 32 bytes. It lives in exactly two places: a GitHub Actions secret named `VAULT_SECRET`, and a Cloudflare Worker secret with the same name. It is never in the repository or the page.
- At build, for every listed email `e`, the workflow computes an account key `A(e) = HMAC-SHA256(K, label + e)`. It encrypts the per-build data key once under each `A(e)`, exactly as today's vault does with the PBKDF2 key. The vault format keeps its shape: `keys` (wrapped data keys) and `data` (the gzipped, encrypted model).
- In the browser, the gate shows Google's "Sign in with Google" button. Google returns an ID token (a signed JWT) for the account the visitor picks.
- The page posts that token to the Worker. The Worker checks the token (signature, issuer, audience, expiry, verified email, calling origin) and answers with `A(email)` for the email inside the token. The Worker holds no list.
- The page tries `A(email)` on the vault. If the email is on the list, one of the wrapped keys opens and the tree starts. If not, nothing opens and the gate says which account was refused.
- The page saves `A(email)` on the device, like today's gate saves its key. Next visits open without the Worker and without Google.

Why it is safe: `A(e)` cannot be computed without `K`, and the Worker gives out `A(e)` only to someone holding a fresh Google token for `e`. Anyone can ask the Worker for their own key, but a key for an unlisted account opens nothing.

Why the Worker needs no list: the list is applied at build time, by which keys get a wrapped copy of the data key. Removing someone from the tab removes their wrapped key at the next daily build, and the new build uses a new data key, so their saved key stops working.

Why this costs nothing: the Workers Free plan allows 100,000 requests a day with no payment method. When the limit is reached, Cloudflare answers with error 1027 until midnight UTC. It does not bill. The Worker is only called at sign-in, so 43 people use a handful of requests a day. A Google OAuth client that asks only for name and email costs nothing and needs no billing account.

### 2.2 Options compared

Researched on 2026-12-13. Ranked for this site.

| # | Option | Cost / card | User limit | Setup | Upkeep | Security | Fit with GitHub Pages and the daily build |
|---|---|---|---|---|---|---|---|
| 1 | **Google sign-in + Cloudflare Worker that releases the key (chosen)** | $0, **no card**. 100k requests a day, then error 1027, never a bill | None | Medium: a Worker of about 60 lines, one Google client, one shared secret | Nearly none. The Worker holds no list | Strong: you must prove you own a listed Google account | Excellent. DNS stays at Namecheap, one workflow step gets a secret |
| 2 | Firebase Auth (Google) + Firestore rules that only let listed emails read the data key | $0 on Spark, **no card** | 50k monthly users, 50k reads a day | Medium to high: Firebase SDK, rules, a service-account key in GitHub secrets | The workflow must write the list and key to Firestore every day | Strong | Good but heavier: an extra SDK in the page and a daily write |
| 3 | Cloudflare Access (Zero Trust Free) with Google login in front of the domain | $0 up to 50 seats, but **payment details are asked even for Free** | 50 seats, hard cap. 43 is close | High: move DNS to Cloudflare, proxy GitHub Pages | Free seats by hand | **Weak here**: GitHub still serves the same files directly, so Access can be bypassed | Poor |
| 4 | Apps Script web app ("execute as me", anyone with a Google account) | $0, no card | Apps Script quotas | Medium | Low | Unreliable: the docs say the visitor's email is blank in a web app that runs as the owner | Poor: a second host on script.google.com |
| 5 | Share the Drive file and read it from the browser with the visitor's Drive access | $0, no card | 100 test users | Low | High | Strong | Poor: Drive read access is a restricted scope. Without Google's review the app stays in testing: a warning screen and sign-ins that expire every 7 days |
| - | Firebase Storage | **Needs the Blaze plan, so a card** (since September 2024) | - | - | - | - | Rejected |
| - | Google sign-in checked in the browser only | $0 | - | Low | - | **None** | - |

Why each rejected option was rejected:

- Firebase (2) works and is free, but it adds a large SDK to the page, a service-account key to GitHub, and a daily write of the list and key. Option 1 does the same job with one secret and no daily sync. Firebase is the fallback if Cloudflare ever stops being free.
- Cloudflare Access (3) asks for payment details, needs the DNS moved, and is close to its 50-seat cap. Worse, it only guards the Cloudflare path to the site. GitHub Pages still answers anyone who connects to it directly with the right host name, so Access alone protects nothing unless hosting also moves to Cloudflare.
- Apps Script (4) cannot reliably tell who the visitor is when the script runs as the owner. Running it as the visitor instead means every relative authorises a script, and the page lives on script.google.com with Google's banner.
- Drive sharing (5) needs a restricted scope. That means Google's security review, or living with test mode: a warning screen and a fresh consent every week.
- Checking the Google sign-in only in the browser protects nothing. The page and `vault.json` are public. Anyone can read the JavaScript, skip the check, or fake Google's answer. A static page cannot keep a secret, so the data has to stay encrypted until a server that holds a secret has checked Google's token. That server is the Worker.

### 2.3 What stays the same

- `vault.json` and `stamp.json` under `families/`, the daily build at 03:17 UTC, the fallback that republishes the live vault when the workbook cannot be downloaded, and the "plain data found in the site" checks.
- The access tab parser `visualiser/src/shared/access.ts`. It already returns lower-cased, de-duplicated emails.
- The saved device key and the `vaultAdapter` that reloads the vault when `stamp.json` changes.

## 3. Owner setup, click by click

Do these once, in this order. None of them asks for a card. If any screen asks for payment details, stop: something was picked by mistake.

### 3.1 The shared secret

1. On your own computer, run `openssl rand -base64 32`. The output is `K`, a 44-character string.
2. Save it in your password manager as "barhalioun VAULT_SECRET". You will paste it twice (3.3 and 3.4). Never paste it into a chat, an issue, a commit or the workflow file.

### 3.2 Google Cloud: an OAuth web client for sign-in only

Use a new project, separate from the one that holds the Drive refresh token used by the workflow. That keeps the sign-in client free of Drive scopes (see 7.3).

1. Open `https://console.cloud.google.com/`. Sign in with the owner's Google account.
2. Click the project picker at the top, then **New project**. Name it `barhalioun-signin`. Leave the organisation empty. Click **Create**, then select the new project.
3. Do not link a billing account. Sign-in does not need one.
4. Open the menu, then **Google Auth Platform** (the old "OAuth consent screen" entry leads there). Click **Get started**.
5. App information: app name `Barhalioun families`, user support email: the owner's address. **Next**.
6. Audience: **External**. **Next**.
7. Contact information: the owner's address. **Next**. Tick the user data policy box. **Create**.
8. **Branding**: application home page `https://barhalioun.com/families/`. Under authorised domains, add `barhalioun.com`. Leave the logo empty: a logo triggers Google's brand review. **Save**.
9. **Data access**: add no scopes. The sign-in button only uses `openid`, `email` and `profile`, which need no review.
10. **Audience**: click **Publish app** and confirm, so the status is "In production". With only those basic scopes, Google asks for no verification. Test mode would also work for these scopes, but production avoids the test-user list.
11. **Clients**, then **Create client**. Application type: **Web application**. Name: `families site`.
12. Authorised JavaScript origins, one per line: `https://barhalioun.com`, `http://localhost`, `http://localhost:5173`. Add no redirect URIs: the button returns the token to a JavaScript callback.
13. Click **Create**. Copy the **Client ID** (it ends in `.apps.googleusercontent.com`). It is public by nature. The client secret is not used; leave it.

### 3.3 Cloudflare: a free account and the Worker

1. Open `https://dash.cloudflare.com/sign-up`. Sign up with an email and a password and confirm the email. Do not add a domain. Do not open Zero Trust: it asks for payment details.
2. In the dashboard, open **Workers & Pages**. The first time, Cloudflare asks for a `workers.dev` subdomain. Pick a neutral word that is not a person's name: it becomes part of a public address.
3. On your computer, after the code of section 4 is merged: `cd worker && npm ci && npx wrangler login`. A browser window asks you to allow Wrangler. Allow it.
4. In `worker/wrangler.toml`, check that `GOOGLE_CLIENT_ID` is the client id of 3.2 and `ALLOWED_ORIGINS` is `https://barhalioun.com`. Both are public values.
5. Run `npx wrangler secret put VAULT_SECRET` and paste `K` when asked.
6. Run `npx wrangler deploy`. Wrangler prints the address, of the form `https://barhalioun-key.<your-subdomain>.workers.dev`. The key address is that plus `/key`.
7. In the dashboard, open the Worker, then **Settings**. Under **Domains & Routes**, keep `workers.dev` on and turn **Preview URLs** off. Leave logs off; the Worker never logs emails anyway.
8. Smoke test from a terminal: `curl -i -X POST https://barhalioun-key.<sub>.workers.dev/key` must answer 403 (no allowed origin). `curl -i -X POST -H 'Origin: https://barhalioun.com' -H 'content-type: application/json' -d '{"credential":"x"}' .../key` must answer 401.

### 3.4 GitHub: one secret and two variables

1. Open the repository, then **Settings**, **Secrets and variables**, **Actions**.
2. **Secrets** tab, **New repository secret**: name `VAULT_SECRET`, value `K`.
3. **Variables** tab, **New repository variable**: `SIGNIN_CLIENT_ID` = the client id of 3.2.
4. **Variables** tab, **New repository variable**: `KEY_URL` = the Worker address of 3.3 with `/key`.
5. Do not reuse the existing `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REFRESH_TOKEN` secrets. They belong to the Drive download and must keep working as they are.

## 4. Code changes, file by file

All code follows the current style: TypeScript, WebCrypto through `globalThis.crypto.subtle`, `fflate` for gzip, small named functions, English and Arabic strings side by side, no dashes in displayed text.

### 4.1 `visualiser/src/shared/vault.ts`

Replace the email-derived key with the account key. The file is shared by the build script, the page and the Worker, so it must keep working in Node, browsers and Workers (WebCrypto only).

Remove: `KDF_ITERATIONS`, `FIXED_SALT_SO_DEVICES_KEEP_THEIR_KEY`, `emailKey` and `vaultKey`. The page no longer derives keys.

Change the version and the header:

```ts
export const VAULT_VERSION = 2;
export const ACCOUNT_KEY_LABEL = 'barhalioun.com/families account key v2';

export interface Vault {
  v: typeof VAULT_VERSION;
  sourceStamp: string;
  kdf: { name: 'HMAC-SHA256'; label: string };
  keys: Sealed[];
  data: Sealed;
}
```

Add the account email rule. Gmail ignores dots and anything after `+` in the local part, and `googlemail.com` is the same mailbox. The access list may spell an address one way and Google's token another, so both sides fold Gmail addresses the same way. Other domains are left as they are, because dots matter there.

```ts
const GMAIL_DOMAIN = /^(gmail|googlemail)\.com$/;

export function accountEmail(email: string): string {
  const e = normaliseEmail(email);
  const at = e.lastIndexOf('@');
  const local = e.slice(0, at);
  const domain = e.slice(at + 1);
  if (!GMAIL_DOMAIN.test(domain)) return e;
  return `${local.split('+')[0].replaceAll('.', '')}@gmail.com`;
}
```

Add the secret reader and the HMAC step:

```ts
export function vaultSecret(b64: string | undefined): Uint8Array {
  const bytes = b64 ? fromB64(b64.trim()) : new Uint8Array();
  if (bytes.length < 32) throw new Error('VAULT_SECRET must be at least 32 random bytes, in base64.');
  return bytes;
}

export async function accountKey(secret: Uint8Array, email: string): Promise<Uint8Array> {
  const hmac = await subtle().importKey('raw', own(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const message = strToU8(`${ACCOUNT_KEY_LABEL}\n${accountEmail(email)}`);
  return new Uint8Array(await subtle().sign('HMAC', hmac, own(message)));
}
```

The HMAC output is 32 bytes, so it is used directly as the AES-GCM key, like the PBKDF2 output today.

Change `seal` to take the secret and to de-duplicate on the account email:

```ts
export async function seal(json: string, emails: string[], opts: { sourceStamp: string; secret: Uint8Array }): Promise<Vault> {
  const accounts = [...new Set(allowedEmails(emails).map(accountEmail))];
  if (!accounts.length) throw new Error('No allowed email: the site would open for nobody.');
  const dataKey = random(32);
  const keys: Sealed[] = [];
  for (const email of accounts) keys.push(await encrypt(await accountKey(opts.secret, email), dataKey));
  return {
    v: VAULT_VERSION,
    sourceStamp: opts.sourceStamp,
    kdf: { name: 'HMAC-SHA256', label: ACCOUNT_KEY_LABEL },
    keys: shuffle(keys),
    data: await encrypt(dataKey, gzipSync(strToU8(json))),
  };
}
```

`openVaultOrNull`, `encrypt`, `decrypt`, `shuffle`, `toB64`, `fromB64`, `normaliseEmail`, `looksLikeEmail` and `allowedEmails` stay as they are. Keep `allowedEmails` returning normalised addresses (not folded), because `access.ts` and its tests rely on that.

### 4.2 `visualiser/scripts/seal-site.ts`

1. Read the secret from the environment, after the email checks and before reading the model:

   ```ts
   let secret: Uint8Array;
   try {
     secret = vaultSecret(process.env.VAULT_SECRET);
   } catch (e) {
     console.error(`${(e as Error).message} Nothing written.`);
     process.exit(1);
   }
   ```

2. Call `seal(json, emails, { sourceStamp: model.sourceStamp, secret })`.
3. Extend the leak check: refuse to write if the output contains the secret in base64 (`process.env.VAULT_SECRET.trim()`), on top of the current markers.
4. Keep the usage line and the `--snapshot` and `--emails` options. Add one line to the usage text: `VAULT_SECRET must be set (base64, 32 bytes).`
5. Keep the final log line. It prints a count, never an address.

### 4.3 `visualiser/src/client/gate/Gate.tsx`

The form with an email field becomes a Google button. The saved-key path and `vaultAdapter` stay.

Build-time constants (set by `build.mjs`, see 4.4):

```ts
declare const __SIGNIN_CLIENT_ID__: string;
declare const __KEY_URL__: string;

const KEY_STORAGE = 'viz.accessKey.v2';
const OLD_KEY_STORAGE = 'viz.accessKey';
const GIS_SCRIPT = 'https://accounts.google.com/gsi/client';
const IN_APP_BROWSER = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|; wv\)/i;
```

Phases: `'checking' | 'signin' | 'opening' | 'refused' | 'offline' | 'unavailable'`. The refused phase keeps the email the Worker saw, so the message can name it.

Text, added to the existing `TEXT` table (no dashes, through the display-text rules of plan 01 section 7.7):

```ts
en: {
  lead: 'This family tree is private. Sign in with the Google account the family has on its list.',
  refused: (email: string) => `${email} is not on the list. Try another Google account, or ask the family to add this one.`,
  other: 'Use another Google account',
  inApp: 'Open this page in Chrome or Safari to sign in. Google sign-in does not work inside this app.',
  copy: 'Copy the link',
  copied: 'Link copied',
  unavailable: 'Google sign-in could not load. Check your connection or your ad blocker, and try again.',
  offline: 'The site could not be reached. Check your connection and try again.',
},
ar: {
  lead: 'شجرة العائلة هذه خاصة. سجّل الدخول بحساب Google المسجّل لدى العائلة.',
  refused: (email: string) => `الحساب ${email} غير موجود في القائمة. جرّب حساب Google آخر أو اطلب من العائلة إضافته.`,
  other: 'استخدم حساب Google آخر',
  inApp: 'افتح هذه الصفحة في Chrome أو Safari لتسجيل الدخول. تسجيل الدخول عبر Google لا يعمل داخل هذا التطبيق.',
  copy: 'انسخ الرابط',
  copied: 'تم نسخ الرابط',
  unavailable: 'تعذّر تحميل تسجيل الدخول عبر Google. تحقّق من الاتصال أو من مانع الإعلانات وحاول مجدداً.',
  offline: 'تعذّر الوصول إلى الموقع. تحقّق من الاتصال وحاول مجدداً.',
},
```

Have a native Arabic reader check the Arabic before release. Wrap the email in the Arabic message in a `<bdi>` so it renders left to right inside the right-to-left sentence.

New helpers:

```ts
function loadGis(): Promise<void> {
  if ((window as any).google?.accounts?.id) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = GIS_SCRIPT;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => fail(new Error('gsi'));
    document.head.append(s);
  });
}

class NotAllowed extends Error {}

async function keyFor(credential: string): Promise<{ key: Uint8Array; email: string }> {
  const res = await fetch(__KEY_URL__, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ credential }),
  });
  if (res.status === 401 || res.status === 403) throw new NotAllowed();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = (await res.json()) as { key: string; email: string };
  return { key: fromB64(body.key), email: body.email };
}
```

Flow inside `Gate`:

1. On mount, delete `OLD_KEY_STORAGE` (keys from the email gate cannot open a version 2 vault; see section 5). Then, as today, if `KEY_STORAGE` holds a key, try it on the vault. If it opens, `start`. If not, clear it and go to `signin`.
2. In `signin`, if `IN_APP_BROWSER` matches `navigator.userAgent`, show the `inApp` text and a copy-link button (`navigator.clipboard.writeText(location.href)`) above the Google button. Still show the button: some in-app browsers work.
3. Load the script with `loadGis()`. On failure, go to `unavailable` with a retry button.
4. Call `google.accounts.id.initialize({ client_id: __SIGNIN_CLIENT_ID__, callback, auto_select: false, use_fedcm_for_button: true })`. Then `google.accounts.id.renderButton(div, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: lang, width: <card width> })`. Use the button Google renders: its look is set by Google's branding rules.
5. In `callback(response)`: set `opening`; `const { key, email } = await keyFor(response.credential)`; fetch the vault (reuse `vault.current`); `tryKey(key, vault)`. If it opens, `start(key, model)`. If not, go to `refused` with `email`. On `NotAllowed`, go to `refused` with an empty email (the token was rejected, usually an unverified address). On any other error, go to `offline`.
6. In `refused`, show the `other` link. It calls `google.accounts.id.disableAutoSelect()`, clears `KEY_STORAGE`, and shows the button again so the visitor can pick a different account.
7. `start` saves the key under `KEY_STORAGE` instead of `viz.accessKey`.
8. Remove the email `<input>`, `vaultKey` and the `submit` handler. Keep the `gate`, `gate-card`, `gate-lead`, `gate-message` classes so `app.css` needs only a rule for the button holder (`.gate-google`, centred, minimum height 44 px for the touch-target test).

Optional, later: a "Sign out on this device" item in the settings panel that clears `KEY_STORAGE` and reloads. Useful on a shared computer.

### 4.4 `visualiser/build.mjs`

1. In `buildPage`, pass two constants to esbuild:

   ```js
   const signin = { clientId: process.env.SIGNIN_CLIENT_ID ?? '', keyUrl: process.env.KEY_URL ?? '' };
   if (name === 'web' && process.env.SITE_URL && (!signin.clientId || !signin.keyUrl)) {
     throw new Error('SIGNIN_CLIENT_ID and KEY_URL must be set to build the published site.');
   }
   // in the build({...}) options:
   define: {
     __SIGNIN_CLIENT_ID__: JSON.stringify(signin.clientId),
     __KEY_URL__: JSON.stringify(signin.keyUrl),
   },
   ```

   The check fires only in CI, where `SITE_URL` is set. A local build without them still works and shows `unavailable` at the gate.

2. In the `--serve` block, seal with a secret. Use `process.env.VAULT_SECRET` if set. Otherwise use a fixed development secret, written in `worker/.dev.vars.example` too, and print `Sealed with the development secret.` Pass it to `seal-site.ts` through `env: { ...process.env, VAULT_SECRET }` in `execFileSync`. The development secret must never be used by CI: the workflow always sets `VAULT_SECRET` from secrets, and the seal step fails if it is missing.
3. In `--serve`, `demo@example.com` cannot sign in with Google. Replace that hint with: `Set ACCESS_EMAILS to your own Google address to test sign-in.`
4. In the dev server, send the header `Referrer-Policy: no-referrer-when-downgrade`, which Google asks for when testing over plain `http://localhost`. Print the address as `http://localhost:${port}/` rather than `127.0.0.1`, because the Google client only lists `localhost`.
5. Add `visualiser/src/client/gate/constants.d.ts` (or a line in an existing `.d.ts`) with the two `declare const` lines, so `npm run typecheck` passes.

There is no Content-Security-Policy in `src/client/index.html` or `seo.mjs` today, so nothing has to allow `accounts.google.com` or the Worker. If a CSP is added later, it must allow `script-src https://accounts.google.com/gsi/client`, `frame-src https://accounts.google.com/gsi/`, `connect-src https://accounts.google.com/gsi/ <KEY_URL origin>` and `style-src https://accounts.google.com/gsi/style`. The page has no referrer meta tag, so the browser default (`strict-origin-when-cross-origin`) applies, which is what Google recommends.

### 4.5 `.github/workflows/pages.yml`

1. "Build the page" step: add to `env`:

   ```yaml
   SIGNIN_CLIENT_ID: ${{ vars.SIGNIN_CLIENT_ID }}
   KEY_URL: ${{ vars.KEY_URL }}
   ```

2. Move the seal into its own step, so the secret is only in the environment of the one command that needs it. In "Build the page", stop before `seal-site.ts` and do not delete `../work` yet. Then add:

   ```yaml
   - name: Seal the family data
     if: steps.workbook.outputs.fresh == 'true'
     env:
       VAULT_SECRET: ${{ secrets.VAULT_SECRET }}
     run: |
       npx tsx scripts/seal-site.ts ../work/model.json ../site/families --snapshot=test/fixtures/real/snapshot.json
       rm -rf ../work
       if grep -rqF "$VAULT_SECRET" ../site; then echo "::error::The vault secret is in the site"; exit 1; fi
   ```

   Then a last step, with no secret, that runs `rm -rf ../work` (for the non-fresh path) and the existing checks (`model*.json`, workbook id).

3. Fallback path ("Download the workbook" step): the check of the live vault becomes

   ```sh
   node -e "const v=require('./test/fixtures/real/published/vault.json');if(v.v!==2||!v.keys||!v.keys.length||!v.data)process.exit(1)" \
     || { echo "::error::The live vault.json is missing or in the old format."; exit 1; }
   ```

   This stops a run from republishing a version 1 vault next to a version 2 page.

4. Optional: a separate workflow `.github/workflows/worker.yml`, triggered on pushes that touch `worker/**` or `visualiser/src/shared/vault.ts`. It runs `npm ci` and `npx vitest run` in `worker/`. Deploying the Worker from CI would need a Cloudflare API token as one more secret. The Worker rarely changes, so deploy by hand (3.3 step 6) and keep CI to tests.

### 4.6 New folder `worker/`

Files:

- `worker/package.json`: private, `"type": "module"`, dependency `jose`, dev dependencies `wrangler`, `vitest`, `typescript`. Scripts `dev` (`wrangler dev`), `deploy` (`wrangler deploy`), `test` (`vitest run`).
- `worker/wrangler.toml`:

  ```toml
  name = "barhalioun-key"
  main = "src/index.ts"
  compatibility_date = "2026-12-01"
  workers_dev = true
  preview_urls = false

  [vars]
  GOOGLE_CLIENT_ID = "<client id from 3.2>.apps.googleusercontent.com"
  ALLOWED_ORIGINS = "https://barhalioun.com"
  ```

  No secret goes here. `VAULT_SECRET` is set with `wrangler secret put`.

- `worker/.dev.vars.example`: `VAULT_SECRET=<development secret>`, `ALLOWED_ORIGINS=http://localhost:5173`. Copy it to `.dev.vars` for `wrangler dev`. Add `worker/.dev.vars` to the root `.gitignore`.
- `worker/src/handler.ts`: the logic, with Google's key set passed in so tests can use their own keys.
- `worker/src/index.ts`: wires the handler to Google's real key set.

`worker/src/handler.ts`:

```ts
import { jwtVerify, type JWTVerifyGetKey } from 'jose';
import { accountEmail, accountKey, looksLikeEmail, toB64, vaultSecret } from '../../visualiser/src/shared/vault';

export interface Env {
  VAULT_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  ALLOWED_ORIGINS: string;
}

const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const MAX_BODY = 4096;

function reply(status: number, body: unknown, origin: string | null): Response {
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin' });
  if (origin) {
    headers.set('access-control-allow-origin', origin);
    headers.set('access-control-allow-methods', 'POST');
    headers.set('access-control-allow-headers', 'content-type');
    headers.set('access-control-max-age', '86400');
  }
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

export function keyHandler(googleKeys: JWTVerifyGetKey) {
  return async (req: Request, env: Env): Promise<Response> => {
    const origin = req.headers.get('origin');
    const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
    if (!origin || !allowed.includes(origin)) return reply(403, { error: 'origin' }, null);
    if (new URL(req.url).pathname !== '/key') return reply(404, { error: 'path' }, origin);
    if (req.method === 'OPTIONS') return reply(204, null, origin);
    if (req.method !== 'POST') return reply(405, { error: 'method' }, origin);

    const text = await req.text();
    if (text.length > MAX_BODY) return reply(413, { error: 'size' }, origin);
    let credential: unknown = null;
    try {
      credential = (JSON.parse(text) as { credential?: unknown }).credential;
    } catch {
      credential = null;
    }
    if (typeof credential !== 'string') return reply(400, { error: 'credential' }, origin);

    const secret = vaultSecret(env.VAULT_SECRET);
    let email: string;
    try {
      const { payload } = await jwtVerify(credential, googleKeys, {
        issuer: GOOGLE_ISSUERS,
        audience: env.GOOGLE_CLIENT_ID,
        algorithms: ['RS256'],
        clockTolerance: 60,
        maxTokenAge: '1h',
      });
      if (payload.email_verified !== true || typeof payload.email !== 'string' || !looksLikeEmail(payload.email)) {
        return reply(403, { error: 'email' }, origin);
      }
      email = payload.email;
    } catch {
      return reply(401, { error: 'token' }, origin);
    }
    const key = await accountKey(secret, email);
    return reply(200, { key: toB64(key), email: accountEmail(email) }, origin);
  };
}
```

`worker/src/index.ts`:

```ts
import { createRemoteJWKSet } from 'jose';
import { keyHandler, type Env } from './handler';

const handle = keyHandler(createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')));

export default { fetch: (req: Request, env: Env) => handle(req, env) };
```

What each check does:

- Signature: `jwtVerify` checks the token against Google's published keys. `createRemoteJWKSet` fetches and caches them and picks up Google's key rotation.
- `iss`: must be `https://accounts.google.com` or `accounts.google.com`, as Google documents.
- `aud`: must be our client id, so a token Google issued to another site cannot be replayed here.
- `exp`: checked by `jwtVerify`, with 60 seconds of clock tolerance. `maxTokenAge: '1h'` also rejects tokens whose `iat` is older than an hour.
- `email_verified`: must be `true`. Without it, an account could claim an address it does not own.
- Origin: only `https://barhalioun.com` (and `http://localhost:5173` in development) may call it from a browser. This blocks other web pages from using the Worker. It is not the security boundary: a script outside a browser can forge an origin, but it still needs a valid Google token for a listed account.
- Algorithms: only `RS256`, which is what Google signs with.
- The Worker never logs the token or the email, and sets `cache-control: no-store`.

The Worker imports `vault.ts` from the visualiser so the build and the Worker share one `accountKey` and one `accountEmail`. Wrangler bundles across folders with esbuild. Tree-shaking drops `fflate`'s gzip code, which the Worker does not call. If bundling across folders ever causes trouble, move `accountKey`, `accountEmail`, `vaultSecret`, `normaliseEmail`, `looksLikeEmail` and the base64 helpers to `visualiser/src/shared/accountKey.ts` with no imports, and import that from both sides.

CPU: one RS256 check and one HMAC take well under the free plan's 10 ms of CPU per request. Fetching Google's keys is network time, which is not counted.

### 4.7 Tests

`visualiser/test/vault.test.ts`, rewritten for version 2. The access-tab tests and the `/families` tests stay as they are. Use a fixed 32-byte test secret and `example.com` addresses.

1. Opens with the account key of a listed email, whatever its case or spaces.
2. Gmail folding: a list entry `first.last+x@gmail.com` opens with a key derived from `firstlast@googlemail.com`, and the reverse.
3. No folding elsewhere: `first.last@example.com` and `firstlast@example.com` are different accounts.
4. Stays closed for an unlisted email.
5. Stays closed with the right email but a different secret.
6. Holds no email, no family text and no secret in plain.
7. New data key each build, same account key, so a saved device key keeps working across builds.
8. Removing an email from the list locks out its saved key at the next build.
9. Two list entries that fold to the same Gmail account give one wrapped key, not two.
10. `vaultSecret` refuses a missing, short or non-base64 value.
11. Refuses to seal for nobody (existing test, updated call).

`worker/test/handler.test.ts`, with vitest. Generate an RS256 key pair with `jose.generateKeyPair`, build a local key set with `createLocalJWKSet`, sign test tokens with `SignJWT`, and call `keyHandler(localKeys)` directly with a `Request`. No network.

1. A good token from an allowed origin gives 200, and the key equals `accountKey(secret, email)`.
2. Wrong `aud` gives 401. Wrong `iss` gives 401. Expired gives 401. `iat` older than an hour gives 401. Signed by another key gives 401. `alg` other than RS256 gives 401.
3. `email_verified` false or missing gives 403.
4. No origin, or an origin not on the list, gives 403 with no CORS headers.
5. `OPTIONS` gives 204 with CORS headers. `GET` gives 405. Another path gives 404.
6. A body over 4 KB gives 413. A body that is not JSON, or has no `credential`, gives 400.
7. The returned email is folded (`First.Last@GoogleMail.com` comes back as `firstlast@gmail.com`).

Page tests:

- In the existing static or bundle tests, check that a production build (with `SIGNIN_CLIENT_ID` and `KEY_URL` set) contains both values and no longer contains `PBKDF2` or `gate-email`.
- `touchTargets.test.ts` must still pass with the new button holder.
- `npm run typecheck` and `npx vitest run` in `visualiser/`, and `npx vitest run` in `worker/`.

## 5. Migration from the email gate

### 5.1 Where things stand

On 2026-12-13 the email gate is built but not committed. If it has not been deployed when this plan starts, skip the email gate entirely and ship version 2 directly: no device holds an old key and there is nothing to migrate.

If the email gate has been deployed, some devices hold a PBKDF2 key under `viz.accessKey`. That key can only open a version 1 vault.

### 5.2 Keep the email form as a fallback?

No. As long as the email form opens the data, anyone who guesses a listed email still gets in, so the Google button would add nothing. A visitor uses whichever door is weakest. The vault is version 2 only, with no PBKDF2 entries.

For relatives who cannot use the Google button:

- A relative whose listed address is not Gmail creates a Google account on that same address ("Use my current email address instead" on Google's sign-up page). No Gmail inbox is created; Google sends a code to their address to verify it.
- Or the owner adds the relative's Gmail address to the access tab instead.
- A relative stuck in an in-app browser follows the copy-link hint and opens the page in Chrome or Safari.

### 5.3 What happens to keys devices already saved

- At the first load of the new page, the gate deletes `viz.accessKey`. The old key could not open the version 2 vault anyway.
- The visitor sees the Google button once. After sign-in the new key is saved under `viz.accessKey.v2`, and later visits open without signing in.
- Tell the family before the switch, in the family group: "From tomorrow, open the tree with the Google button. Use the Google account of the email you gave us."

### 5.4 Order of the switch

1. Owner setup 3.1 to 3.4. The Worker is deployed and its smoke test passes.
2. Merge the code of section 4 on a branch, test it locally (6.1), then merge to `main`.
3. Run the workflow by hand ("Run workflow") at a time when the workbook download works, so the first version 2 vault is fresh. The fallback guard of 4.5 step 3 refuses to republish a version 1 vault, so a failed download on the first run fails the run instead of breaking the site.
4. Open `https://barhalioun.com/families/` on a phone and a computer and sign in (6.3).
5. Send the message of 5.3 to the family.

## 6. Test plan

### 6.1 Local

1. `cd worker && cp .dev.vars.example .dev.vars && npx wrangler dev`. The Worker runs at `http://localhost:8787` with the development secret and `ALLOWED_ORIGINS=http://localhost:5173`.
2. In another terminal: `cd visualiser && ACCESS_EMAILS=<your own Google address> SIGNIN_CLIENT_ID=<client id> KEY_URL=http://localhost:8787/key npm run serve`.
3. Open `http://localhost:5173/` (not `127.0.0.1`). Sign in with the listed account: the tree opens. Reload: it opens without signing in.
4. Sign out of the page (clear site data), sign in with a second Google account that is not in `ACCESS_EMAILS`: the refused message names that account. "Use another Google account" brings the button back.
5. Stop `wrangler dev` and sign in: the gate shows the offline message, not a blank page.
6. Block `accounts.google.com` in the browser's dev tools: the gate shows the unavailable message with a retry.
7. Run all unit tests (4.7).

### 6.2 Staging on workers.dev

Before the switch, test the real Worker without touching the live site:

1. Deploy the Worker (3.3). Temporarily set `ALLOWED_ORIGINS` to `https://barhalioun.com,http://localhost:5173` and redeploy.
2. Run the local page of 6.1 with `KEY_URL` set to the `workers.dev` address and `VAULT_SECRET` set in the shell to the real `K` (read from the password manager into the shell, never into a file). Sign in: it must open the locally sealed vault, which proves the Worker and the build agree on `K`.
3. Repeat the curl smoke tests of 3.3 step 8.
4. Remove `http://localhost:5173` from `ALLOWED_ORIGINS` and redeploy.

### 6.3 Phones and in-app browsers

After the switch, with at least one listed Gmail account and one listed non-Gmail Google account. Record pass or fail for each row.

| Device and browser | Expected |
|---|---|
| iPhone, Safari | Button works, tree opens, reopens next day without sign-in |
| iPhone, Chrome | Same |
| iPhone, page added to the home screen | Same, sign-in survives a week |
| Android, Chrome | Same, with the FedCM account picker |
| Android, Samsung Internet | Same |
| Desktop Chrome, Firefox, Safari, Edge | Same |
| Link opened from WhatsApp (iOS and Android) | Opens in the system browser or WhatsApp's own: sign-in works or the in-app hint shows |
| Link opened from Facebook, Instagram, Messenger | In-app hint shows. Copy link, open in Chrome or Safari, sign-in works |
| Private or incognito window | Sign-in works, nothing is remembered after closing |
| Account signed in to several Google accounts | The account picker shows all of them. Picking an unlisted one gives the refused message, then "Use another account" works |
| Unlisted Google account | Refused message names the account, nothing opens |
| Arabic interface | Button and messages in Arabic, email shown left to right |

## 7. Risks, gotchas and rollback

### 7.1 Accounts and addresses

- Gmail spelling: Google's token may spell a Gmail address with or without dots, as the account was created. Both sides fold Gmail addresses (4.1), so a list entry with different dots still matches.
- Non-Gmail addresses: the relative needs a Google account on exactly that address, with the address verified (5.2). Google is only fully authoritative for `@gmail.com` and Google Workspace addresses. For other addresses Google checked ownership at sign-up, which is enough for a family site.
- Aliases: a Workspace user whose list entry is an alias, not their primary address, gets refused, because the token carries the primary address. Put the primary address in the tab.
- Wrong account picked: a relative signed in to several accounts may pick the wrong one. The refused message names it and offers another account.

### 7.2 Google's sign-in client

- Only `openid`, `email` and `profile`. These scopes are exempt from the 100-test-user cap, the unverified-app warning and the 7-day expiry of test mode. Adding any other scope (Drive, Sheets) to this client would bring all three back. Never add one.
- Keep the sign-in client in its own project (3.2). If it shared the Drive download's project and someone added a Drive scope there, sign-in would change too.
- Adding a logo or changing the app name may start Google's brand review. Keep the branding plain.

### 7.3 The Drive download (existing, not changed)

- If the project that holds `GOOGLE_REFRESH_TOKEN` is still in test mode and uses a Drive scope, its refresh token expires after 7 days and the daily download falls back to the live vault. Check that project's publishing status. This is a separate problem from sign-in, noticed while researching.

### 7.4 Phones and browsers

- In-app browsers: Google blocks its sign-in inside embedded browsers such as Facebook's and Instagram's, with a "disallowed_useragent" error. The gate detects the common ones and shows the copy-link hint (4.3).
- Safari may delete a site's saved data after 7 days without a visit. The relative then signs in again, which is one tap. A page added to the home screen keeps its data.
- Ad blockers and strict privacy settings can block `accounts.google.com`. The gate shows the unavailable message instead of a blank page.
- Chrome uses FedCM for the button. The GIS library handles it. Keep `use_fedcm_for_button: true` and follow Google's migration notes if the API changes.

### 7.5 Cloudflare

- Free quota: 100,000 requests a day. The Worker is only called at sign-in. If someone floods it, new sign-ins fail until midnight UTC, but devices with a saved key keep working. No bill is possible: the account has no payment method and stays on the Free plan.
- The `workers.dev` address is public, in the page and in the repository variables. Choose a neutral subdomain (3.3 step 2).
- If Cloudflare ends the free plan, move the same `keyHandler` to another free runtime with a secret store (Deno Deploy, Netlify or Vercel functions), or switch to Firebase (option 2). The page only needs a new `KEY_URL`.

### 7.6 The secret

- `K` opens everything. It lives in the password manager, the GitHub secret and the Worker secret only.
- Rotation (if `K` leaks, or to log every device out): generate a new `K`, `wrangler secret put VAULT_SECRET`, update the GitHub secret, run the workflow by hand. Every relative signs in once more.
- Lost `K`: nobody is locked out for long. Generate a new one and rotate as above.
- GitHub masks secrets in logs. The seal step never echoes it, and the build fails if it appears in the site.

### 7.7 What this design does not protect against

- A saved key on a device gives access until that email is removed from the tab. A shared computer keeps access. The optional "Sign out on this device" (4.3) helps.
- A relative can copy the tree or screenshot it. No access control stops that.
- A stolen Google ID token (it lives one hour) gives that relative's key, which is no worse than stealing their saved key.
- Google sees who signs in to the site. Cloudflare sees the email inside the token while the Worker runs. Neither stores family data.

### 7.8 Rollback

- Code: revert the merge commit on `main` and run the workflow by hand. The email gate (or no gate) comes back with its own vault format. Devices keep `viz.accessKey.v2`, which the old gate ignores.
- Worker down or misbehaving: devices with a saved key keep working, because the Worker is only used at sign-in. To stop it entirely: `npx wrangler delete` in `worker/`, or set `ALLOWED_ORIGINS` to an empty string and redeploy. New sign-ins then fail with the offline message until it is back.
- Bad vault published: the next manual run publishes a fresh one. The fallback guard (4.5 step 3) stops a version 1 vault from being republished.

## 8. Sources

All read on 2026-12-13 unless another date is given.

- Cloudflare Workers pricing (Free plan: 100,000 requests a day, 10 ms CPU per request): https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare Workers limits (daily limit, error 1027, fail open or closed on routes): https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Zero Trust setup (payment details asked even on the Free plan): https://developers.cloudflare.com/cloudflare-one/setup/
- Cloudflare Access self-hosted application (domain must be on Cloudflare): https://developers.cloudflare.com/cloudflare-one/applications/configure-apps/self-hosted-public-app/
- Cloudflare Access with Google as identity provider: https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/google/
- Cloudflare Zero Trust pricing (free up to 50 users): https://www.cloudflare.com/teams-pricing/
- Cloudflare Community thread on the 50-seat cap (user reports, not official): https://community.cloudflare.com/t/zero-trust-free-hard-0-cap-or-blocked-at-50-seats/976840
- Firebase pricing (Spark plan, no payment method; Auth and Firestore free limits): https://firebase.google.com/pricing
- Cloud Storage for Firebase needs the Blaze plan since September 2024: https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024
- Google, verify the ID token on the server (signature, `aud`, `iss`, `exp`, `email_verified`, `hd`; page last updated 2025-12-22): https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
- Google, Sign in with Google setup (client id, JavaScript origins, `localhost` and Referrer-Policy notes): https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
- Google, Sign in with Google JavaScript API reference (`initialize`, `renderButton`, `disableAutoSelect`): https://developers.google.com/identity/gsi/web/reference/js-reference
- Google, FedCM migration for Sign in with Google: https://developers.google.com/identity/gsi/web/guides/fedcm-migration
- Google Cloud, manage app audience (test mode: 100 test users, 7-day expiry, basic scopes exempt): https://support.google.com/cloud/answer/15549945
- Apps Script `Session.getActiveUser()` (email blank in a web app that runs as the owner): https://developers.google.com/apps-script/reference/base/session
- Google, sign-in blocked in embedded webviews (2021 announcement, cited from memory, not read again on 2026-12-13): https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint-in-embedded-webviews.html
- jose, `jwtVerify` and `createRemoteJWKSet`: https://github.com/panva/jose/blob/main/docs/jwt/verify/functions/jwtVerify.md
- Repository files read on 2026-12-13: `visualiser/src/shared/vault.ts`, `visualiser/src/shared/access.ts`, `visualiser/scripts/seal-site.ts`, `visualiser/src/client/gate/Gate.tsx`, `visualiser/src/client/main.ts`, `visualiser/src/client/index.html`, `visualiser/build.mjs`, `visualiser/test/vault.test.ts`, `.github/workflows/pages.yml`.
