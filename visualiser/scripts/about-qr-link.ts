import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import QRCode from 'qrcode';
import type { Model } from '../src/shared/model';

const [modelArg, outArg, linkArg] = process.argv.slice(2);
if (!modelArg || !outArg) {
  console.error('Usage: tsx scripts/about-qr-link.ts <model.json> <output dir> <https link>');
  process.exit(2);
}

const link = (linkArg ?? '').trim();
const modelPath = resolve(modelArg);
const model = JSON.parse(readFileSync(modelPath, 'utf8')) as Model;

if (!model.about) {
  console.log('No About section in the model; no code made.');
} else if (model.about.qr) {
  console.log('The model already has a payment code; nothing to do.');
} else if (!/^https:\/\/[^\s"<>]+$/.test(link)) {
  console.log('No payment link given; no code made.');
} else {
  const src = 'about-qr.png';
  const png = await QRCode.toBuffer(link, { type: 'png', errorCorrectionLevel: 'M', margin: 4, width: 480 });
  writeFileSync(join(resolve(outArg), src), png);
  model.about.qr = { src, link };
  writeFileSync(modelPath, JSON.stringify(model));
  console.log(`Payment code made from the link (${png.length} bytes).`);
}
