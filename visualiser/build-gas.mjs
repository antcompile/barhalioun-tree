import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, 'dist/gas');
mkdirSync(out, { recursive: true });

const result = await build({
  entryPoints: [join(root, 'src/server/main.ts')],
  bundle: true,
  format: 'iife',
  globalName: '__viz',
  platform: 'neutral',
  target: ['es2020'],
  mainFields: ['module', 'main'],
  minify: false,
  write: false,
  metafile: true,
  legalComments: 'none',
  logLevel: 'warning',
});

const esmProbe = await build({
  entryPoints: [join(root, 'src/server/main.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  write: false,
  metafile: true,
  logLevel: 'silent',
});
const exportsOf = Object.values(esmProbe.metafile.outputs).find((o) => o.exports?.length)?.exports ?? [];
const entryNames = exportsOf.filter((name) => !name.endsWith('_') && /^[A-Za-z]\w*$/.test(name) && !/^[A-Z]/.test(name));
const wrappers = entryNames.map((name) => `function ${name}() { return __viz.${name}.apply(this, arguments); }`).join('\n');
writeFileSync(join(out, 'Code.js'), `${result.outputFiles[0].text}\n${wrappers}\n`);

const page = join(root, 'dist/index.html');
if (!existsSync(page)) {
  console.error('dist/index.html is missing. Run node build.mjs first.');
  process.exit(1);
}
copyFileSync(page, join(out, 'index.html'));

const tokens = readFileSync(join(root, 'src/client/styles/tokens.css'), 'utf8');
const sidebar = readFileSync(join(root, 'src/server/sidebar.html'), 'utf8').replace('/*__TOKENS__*/', () => tokens);
writeFileSync(join(out, 'sidebar.html'), sidebar);
copyFileSync(join(root, 'appsscript.json'), join(out, 'appsscript.json'));

console.log(`dist/gas: Code.js ${(readFileSync(join(out, 'Code.js')).length / 1024).toFixed(0)} KB, top-level functions: ${entryNames.join(', ')}`);
