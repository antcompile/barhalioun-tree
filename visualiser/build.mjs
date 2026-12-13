import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, watch, copyFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appUrl, describe, headTags, iconTags, normaliseSiteUrl, privateDescription, redirectHtml, robotsTxt, sitemapXml } from './seo.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src/client');
const dist = join(root, 'dist');
const args = new Set(process.argv.slice(2));

const TARGETS = {
  web: { entry: join(src, 'main.ts'), out: join(dist, 'index.html') },
  static: { entry: join(root, 'src/static/main.ts'), out: join(dist, 'static/index.html') },
};
const targetArg = [...args].find((a) => a.startsWith('--target='));
const target = targetArg ? targetArg.slice('--target='.length) : 'web';
if (!TARGETS[target]) {
  console.error(`Unknown target: ${target}`);
  process.exit(1);
}

export async function buildPage(name = target) {
  const { entry, out } = TARGETS[name];
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    minify: !args.has('--dev'),
    write: false,
    jsx: 'automatic',
    jsxImportSource: 'preact',
    legalComments: 'none',
    logLevel: 'warning',
  });
  const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = ['styles/tokens.css', 'styles/app.css'].map((f) => readFileSync(join(src, f), 'utf8')).join('\n');
  const shell = readFileSync(join(src, 'index.html'), 'utf8');
  const siteUrl = name === 'web' ? normaliseSiteUrl(process.env.SITE_URL) : null;
  const model = process.env.SITE_MODEL ? JSON.parse(readFileSync(resolve(process.env.SITE_MODEL), 'utf8')) : null;
  const svg = readFileSync(join(src, 'favicon.svg'), 'utf8');
  const pageUrl = siteUrl ? appUrl(siteUrl) : null;
  const description = name === 'web' ? privateDescription() : describe(model);
  const head = [headTags({ siteUrl: pageUrl, description }), iconTags({ siteUrl: pageUrl, svg })].join('\n    ');
  const html = shell
    .replace('<!--__HEAD__-->', () => head)
    .replace('/*__CSS__*/', () => css)
    .replace('/*__JS__*/', () => js);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  if (siteUrl) {
    writeFileSync(join(dirname(out), 'robots.txt'), robotsTxt(siteUrl));
    copyFileSync(join(src, 'favicon.svg'), join(dirname(out), 'favicon.svg'));
    copyFileSync(join(src, 'apple-touch-icon.png'), join(dirname(out), 'apple-touch-icon.png'));
    writeFileSync(join(dirname(out), 'sitemap.xml'), sitemapXml(pageUrl, (model?.generatedAt ?? new Date().toISOString()).slice(0, 10)));
    writeFileSync(join(dirname(out), 'redirect.html'), redirectHtml(pageUrl));
  }
  return html.length;
}

const size = await buildPage();
console.log(`${TARGETS[target].out.slice(root.length + 1)} ${(size / 1024).toFixed(0)} KB`);

if (args.has('--serve')) {
  const modelPath = process.env.REAL === '1' ? resolve(root, 'test/fixtures/real/model.json') : process.env.PSEUDO === '1' ? resolve(root, 'test/fixtures/pseudo/model.json') : resolve(root, 'test/fixtures/synthetic/demo-model.json');
  if (!existsSync(modelPath)) {
    console.error(`Model not found: ${modelPath}`);
    process.exit(1);
  }
  const sealed = join(dist, 'dev-vault');
  mkdirSync(sealed, { recursive: true });
  const snapshotPath = resolve(root, 'test/fixtures/real/snapshot.json');
  const sealWith = (how) => execFileSync('npx', ['tsx', 'scripts/seal-site.ts', modelPath, sealed, how], { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
  if (process.env.ACCESS_EMAILS) sealWith(`--emails=${process.env.ACCESS_EMAILS}`);
  else {
    try {
      if (process.env.REAL !== '1' || !existsSync(snapshotPath)) throw new Error('no access tab to read');
      sealWith(`--snapshot=${snapshotPath}`);
      console.log('Open it with an email from the "Acess" tab.');
    } catch {
      sealWith('--emails=demo@example.com');
      console.log('Open it with demo@example.com (or set ACCESS_EMAILS=a@x.com,b@y.com).');
    }
  }
  let rebuilding = false;
  watch(src, { recursive: true }, async () => {
    if (rebuilding) return;
    rebuilding = true;
    setTimeout(async () => {
      try {
        await buildPage();
        console.log('rebuilt');
      } catch (e) {
        console.error(e.message);
      }
      rebuilding = false;
    }, 100);
  });
  const port = Number(process.env.PORT || 5173);
  createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/stamp.json') {
      const { sourceStamp } = JSON.parse(readFileSync(modelPath, 'utf8'));
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify({ sourceStamp }));
      return;
    }
    if (url.pathname === '/vault.json') {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(readFileSync(join(sealed, 'vault.json')));
      return;
    }
    const qr = /^\/(about-qr\.(?:jpg|png|gif|webp))$/.exec(url.pathname);
    if (qr && existsSync(join(dirname(modelPath), qr[1]))) {
      res.writeHead(200, { 'content-type': `image/${qr[1].endsWith('jpg') ? 'jpeg' : qr[1].split('.').pop()}`, 'cache-control': 'no-store' });
      res.end(readFileSync(join(dirname(modelPath), qr[1])));
      return;
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(readFileSync(join(dist, 'index.html')));
      return;
    }
    res.writeHead(404);
    res.end();
  }).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/ (${process.env.REAL === '1' ? 'real' : process.env.PSEUDO === '1' ? 'pseudo' : 'demo'} model)`));
}
