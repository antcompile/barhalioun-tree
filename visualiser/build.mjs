import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src/client');
const dist = join(root, 'dist');
const args = new Set(process.argv.slice(2));

export async function buildPage() {
  const result = await build({
    entryPoints: [join(src, 'main.ts')],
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
  const html = shell.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, 'index.html'), html);
  return html.length;
}

const size = await buildPage();
console.log(`dist/index.html ${(size / 1024).toFixed(0)} KB`);

if (args.has('--serve')) {
  const modelPath = process.env.REAL === '1' ? resolve(root, 'test/fixtures/real/model.json') : process.env.PSEUDO === '1' ? resolve(root, 'test/fixtures/pseudo/model.json') : resolve(root, 'test/fixtures/synthetic/demo-model.json');
  if (!existsSync(modelPath)) {
    console.error(`Model not found: ${modelPath}`);
    process.exit(1);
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
    if (url.pathname === '/model.json') {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(readFileSync(modelPath));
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
