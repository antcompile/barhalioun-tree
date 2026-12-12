import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DOMParser } from '@xmldom/xmldom';
import jpeg from 'jpeg-js';
import jsQR from 'jsqr';
import { sheetImages, type SheetImage } from '../src/xlsx/extractXlsx';
import type { Model } from '../src/shared/model';

const [xlsxArg, modelArg, outArg] = process.argv.slice(2);
if (!xlsxArg || !modelArg || !outArg) {
  console.error('Usage: tsx scripts/about-qr.ts <workbook.xlsx> <model.json> <output dir>');
  process.exit(2);
}

function decodeLink(img: SheetImage): string | undefined {
  if (img.ext !== 'jpg') return undefined;
  try {
    const raw = jpeg.decode(img.data, { useTArray: true, maxMemoryUsageInMB: 64 });
    const text = jsQR(new Uint8ClampedArray(raw.data), raw.width, raw.height)?.data?.trim();
    return text && /^https:\/\/[^\s"<>]+$/.test(text) ? text : undefined;
  } catch {
    return undefined;
  }
}

const parser = new DOMParser();
const images = sheetImages(new Uint8Array(readFileSync(resolve(xlsxArg))), 'Read_ME', (s) => parser.parseFromString(s, 'text/xml') as unknown as Document);
const modelPath = resolve(modelArg);
const model = JSON.parse(readFileSync(modelPath, 'utf8')) as Model;

if (!images.length || !model.about) {
  console.log(images.length ? 'No About section in the model; image not published.' : 'No image in Read_ME.');
  process.exit(0);
}

const img = images[0];
const src = `about-qr.${img.ext}`;
writeFileSync(join(resolve(outArg), src), img.data);
const link = decodeLink(img);
model.about.qr = link ? { src, link } : { src };
writeFileSync(modelPath, JSON.stringify(model));
console.log(`About image: ${src} (${img.data.length} bytes)${link ? `, link ${new URL(link).host}` : ', no link decoded'}`);
