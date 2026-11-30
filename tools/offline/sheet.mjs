// Contact sheet for visual review of bead motifs: one PNG with every motif and its name.
// Usage: PG_DEPS=<dir> node tools/offline/sheet.mjs <grids.json | motifs> <out.png> [cell px] [per row] [filter regex]
// "motifs" reads src/data/motifs.js instead of a JSON file.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { PALETTE } from '../../src/data/palette.js';
import BEADS from '../../src/data/beadcolors.js';

const require = createRequire(path.join(process.env.PG_DEPS || '.', 'x.js'));
const sharp = require('sharp');
const [src, out, cellArg, perArg, filt] = process.argv.slice(2);
const CELL = Number(cellArg || 8), PER = Number(perArg || 8);
const hama = Object.fromEntries(BEADS['hama-midi'].map(([c, n, h]) => [c, h]));
let grids;
if (src === 'motifs') { const m = (await import('../../src/data/motifs.js')).MOTIFS; grids = Object.fromEntries(m.map((x) => [x.slug, x.rows])); }
else grids = JSON.parse(readFileSync(src, 'utf8'));
let entries = Object.entries(grids);
if (filt) entries = entries.filter(([k]) => new RegExp(filt).test(k));
const box = 31 * CELL + 10;
const rows = Math.ceil(entries.length / PER);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PER * box}" height="${rows * (box + 16)}"><rect width="100%" height="100%" fill="#ffffff"/>`;
entries.forEach(([slug, g], i) => {
  const ox = (i % PER) * box + 5, oy = Math.floor(i / PER) * (box + 16) + 5;
  svg += `<rect x="${ox}" y="${oy}" width="${31 * CELL}" height="${31 * CELL}" fill="#eef0f2"/>`;
  g.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const col = hama[PALETTE[ch]] || '#ff00ff';
    svg += `<rect x="${ox + x * CELL}" y="${oy + y * CELL}" width="${CELL - 0.5}" height="${CELL - 0.5}" fill="${col}"/>`;
  }));
  svg += `<text x="${ox}" y="${oy + 31 * CELL + 13}" font-family="Arial" font-size="12">${slug} ${g[0].length}x${g.length}</text>`;
});
svg += '</svg>';
await sharp(Buffer.from(svg)).png().toFile(out);
console.log('sheet', out, entries.length);
