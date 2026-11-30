// Review sheet: original artwork next to the converted chart, for the visual quality check.
// Usage: PG_DEPS=<dir> node tools/offline/stitch-sheet.mjs <manifest.json> <art dir> <stitch dir> <out.png> [slug,...]
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import DMC from '../../src/data/dmc.js';
import { hexToRgb } from '../../src/engine/color.js';

const require = createRequire(path.join(process.env.PG_DEPS || '.', 'x.js'));
const sharp = require('sharp');
const [mf, artDir, stDir, out, only] = process.argv.slice(2);
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const hexOf = Object.fromEntries(DMC.map(([c, n, h]) => [c, h]));
const list = JSON.parse(readFileSync(mf, 'utf8')).filter((o) => existsSync(path.join(stDir, o.slug + '.json')) && (!only || only.split(',').includes(o.slug)));
const BOX = 300, PER = 3;
const tiles = [];
for (const o of list) {
  const p = JSON.parse(readFileSync(path.join(stDir, o.slug + '.json'), 'utf8'));
  const cell = Math.max(1, Math.floor(BOX / Math.max(p.w, p.h)));
  const W = p.w * cell, H = p.h * cell;
  const buf = Buffer.alloc(W * H * 3, 0xf4);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const ch = p.cells[y * p.w + x]; if (ch === '.') continue;
    const [r, g, b] = hexToRgb(hexOf[p.dmc[CHARS.indexOf(ch)]]);
    for (let yy = 0; yy < cell; yy++) for (let xx = 0; xx < cell; xx++) { const i = ((y * cell + yy) * W + x * cell + xx) * 3; buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; }
  }
  const chart = await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
  const orig = await sharp(path.join(artDir, o.file)).resize(BOX, BOX, { fit: 'inside' }).png().toBuffer();
  tiles.push({ slug: o.slug, chart, orig, p });
}
const TW = BOX * 2 + 30, TH = BOX + 40;
const rows = Math.ceil(tiles.length / PER);
const comp = [];
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PER * TW}" height="${rows * TH}"><rect width="100%" height="100%" fill="#fff"/>`;
tiles.forEach((t, i) => {
  const ox = (i % PER) * TW, oy = Math.floor(i / PER) * TH;
  comp.push({ input: t.orig, left: ox + 5, top: oy + 5 }, { input: t.chart, left: ox + BOX + 15, top: oy + 5 });
  svg += `<text x="${ox + 5}" y="${oy + BOX + 25}" font-family="Arial" font-size="13">${t.slug} ${t.p.w}x${t.p.h} c${t.p.stats.colors} iso${(t.p.stats.isolatedBefore * 100).toFixed(1)}%</text>`;
});
svg += '</svg>';
await sharp(Buffer.from(svg)).composite(comp).png().toFile(out);
console.log('sheet', tiles.length);
