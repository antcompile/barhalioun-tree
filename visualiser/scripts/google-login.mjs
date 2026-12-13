#!/usr/bin/env node
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = 'antcompile/barhalioun-tree';
const SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const noSave = process.argv.includes('--no-save');

function ask(question, hidden = false) {
  return new Promise((resolveAnswer) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolveAnswer(answer.trim());
    });
  });
}

function openBrowser(url) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).unref();
}

async function postForm(url, form) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${url} answered ${res.status}: ${body.error_description || body.error || 'no detail'}`);
  return body;
}

function sheetId() {
  if (process.env.FAMILY_SHEET_ID) return process.env.FAMILY_SHEET_ID.trim();
  const file = join(root, 'test/fixtures/real/sheet-id.txt');
  return existsSync(file) ? readFileSync(file, 'utf8').trim() : '';
}

function saveSecret(name, value, ghToken) {
  execFileSync('gh', ['secret', 'set', name, '-R', REPO], { input: value, env: { ...process.env, GH_TOKEN: ghToken }, stdio: ['pipe', 'ignore', 'inherit'] });
  console.log(`  saved ${name}`);
}

const clientId = process.env.GOOGLE_CLIENT_ID || (await ask('OAuth client ID: '));
const clientSecret = process.env.GOOGLE_CLIENT_SECRET || (await ask('OAuth client secret (hidden): ', true));
if (!clientId || !clientSecret) {
  console.error('A client ID and a client secret are both needed.');
  process.exit(1);
}

const verifier = randomBytes(48).toString('base64url');
const challenge = createHash('sha256').update(verifier).digest('base64url');
const state = randomBytes(16).toString('hex');

const code = await new Promise((resolveCode, reject) => {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/') {
      res.writeHead(404).end();
      return;
    }
    const ok = url.searchParams.get('state') === state && url.searchParams.get('code');
    res.writeHead(ok ? 200 : 400, { 'content-type': 'text/html; charset=utf-8' });
    res.end(ok ? '<p>Done. You can close this tab and go back to the terminal.</p>' : `<p>Login failed: ${url.searchParams.get('error') ?? 'unknown error'}.</p>`);
    server.close();
    if (ok) resolveCode({ code: url.searchParams.get('code'), redirect: `http://127.0.0.1:${server.address()?.port ?? port}` });
    else reject(new Error(url.searchParams.get('error') ?? 'login failed'));
  });
  let port = 0;
  server.listen(0, '127.0.0.1', () => {
    port = server.address().port;
    const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    auth.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: `http://127.0.0.1:${port}`,
      response_type: 'code',
      scope: SCOPE,
      access_type: 'offline',
      prompt: 'consent',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state,
    }).toString();
    console.log('\nOpening Google in your browser. Sign in with the Gmail account the sheet is shared with.');
    console.log(`If nothing opens, paste this address into your browser:\n${auth}\n`);
    openBrowser(auth.toString());
  });
});

const tokens = await postForm('https://oauth2.googleapis.com/token', {
  client_id: clientId,
  client_secret: clientSecret,
  code: code.code,
  code_verifier: verifier,
  grant_type: 'authorization_code',
  redirect_uri: code.redirect,
});
if (!tokens.refresh_token) {
  console.error('Google gave no refresh token. Remove the app at https://myaccount.google.com/permissions and run this again.');
  process.exit(1);
}
console.log('Login done.');

const id = sheetId();
if (!id) {
  console.log('No workbook id found locally (test/fixtures/real/sheet-id.txt or FAMILY_SHEET_ID), so access was not tested.');
} else {
  const auth = { authorization: `Bearer ${tokens.access_token}` };
  const meta = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?fields=name,capabilities(canDownload)&supportsAllDrives=true`, { headers: auth });
  if (!meta.ok) {
    console.log(`Warning: this account cannot open the workbook (Google answered ${meta.status}). Check that it is shared with this Gmail.`);
  } else {
    const info = await meta.json();
    const xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}/export?mimeType=${encodeURIComponent(xlsx)}`, { headers: auth });
    const bytes = res.ok ? new Uint8Array(await res.arrayBuffer()) : new Uint8Array();
    if (res.ok && bytes[0] === 0x50 && bytes[1] === 0x4b) {
      console.log(`This account can download the workbook "${info.name}" (${Math.round(bytes.length / 1024)} KB).`);
    } else if (info.capabilities?.canDownload === false) {
      console.log(`Warning: this account can open "${info.name}" but the owner has turned off downloading for viewers and commenters.`);
      console.log('Ask the owner to allow downloads in the sharing settings, or the site keeps using its fallback.');
    } else {
      console.log(`Warning: "${info.name}" could not be downloaded (Google answered ${res.status}).`);
    }
  }
}

if (noSave) {
  console.log('Not saved (--no-save). Nothing was printed; run again without --no-save to store it.');
  process.exit(0);
}

let ghToken = '';
try {
  ghToken = execFileSync('gh', ['auth', 'token', '--user', 'antcompile'], { encoding: 'utf8' }).trim();
} catch {
  console.error('Could not get the antcompile GitHub login. Run: gh auth login, then this script again.');
  process.exit(1);
}
console.log(`Saving the secrets in ${REPO}:`);
saveSecret('GOOGLE_CLIENT_ID', clientId, ghToken);
saveSecret('GOOGLE_CLIENT_SECRET', clientSecret, ghToken);
saveSecret('GOOGLE_REFRESH_TOKEN', tokens.refresh_token, ghToken);
console.log('All set. The next run of "Publish visualiser" downloads the workbook with this login.');
