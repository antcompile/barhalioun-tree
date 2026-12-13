import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const NAMES = resolve(ROOT, 'names-ar');
const WORK = resolve(NAMES, 'work');
const OUT = NAMES;
const lex = JSON.parse(readFileSync(`${OUT}/lexicon.json`, 'utf8'));
const cacheFile = `${OUT}/engines-cache.json`;
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
const words = Object.keys(lex).filter((k) => lex[k].ar && /^[\p{L}']+$/u.test(k));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const engines = {
  inputtools: async (w) => {
    const r = await fetch(`https://inputtools.google.com/request?text=${encodeURIComponent(w)}&itc=ar-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8`);
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    if (j[0] !== 'SUCCESS') throw new Error(j[0]);
    return j[1][0][1];
  },
  translate: async (w) => {
    const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ar&dt=t&q=${encodeURIComponent(w)}`);
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    return [j[0].map((s) => s[0]).join('')];
  },
};
const fails = { inputtools: 0, translate: 0 };
let n = 0;
for (const w of words) {
  cache[w] ??= {};
  for (const [name, fn] of Object.entries(engines)) {
    if (cache[w][name] || fails[name] >= 5) continue;
    for (let attempt = 0; attempt < 2; attempt++) {
      await sleep(350);
      try { cache[w][name] = await fn(w); fails[name] = 0; break; }
      catch (e) { if (attempt === 1) { fails[name]++; console.log('fail', name, w, e.message); } }
    }
    if (++n % 100 === 0) { writeFileSync(cacheFile, JSON.stringify(cache)); console.log('progress', n); }
  }
}
writeFileSync(cacheFile, JSON.stringify(cache));
console.log('done', words.length, 'words', JSON.stringify(fails));
