// First draft of a bead grid from an SVG (Twemoji / Fluent Emoji). The result is only a starting
// point: every motif is then checked on a contact sheet and corrected by hand in src/data/motifs.js.
// Usage: PG_DEPS=<dir with node_modules/sharp> node tools/offline/emoji-to-grid.mjs <candidates.json> <svgdir> <out.json> [size] [only-slug,...]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { PALETTE } from '../../src/data/palette.js';
import BEADS from '../../src/data/beadcolors.js';
import { hexToRgb, rgbToLab, nearest } from '../../src/engine/color.js';

const require = createRequire(path.join(process.env.PG_DEPS || '.', 'x.js'));
const sharp = require('sharp');
const [candFile, svgDir, outFile, sizeArg, only] = process.argv.slice(2);
const SIZE = Number(sizeArg || 23);
const hama = Object.fromEntries(BEADS['hama-midi'].map(([c, n, h]) => [c, h]));
const pal = Object.entries(PALETTE).map(([k, code]) => ({ k, lab: rgbToLab(hexToRgb(hama[code])) }));
const cache = new Map();
const nearestKey = (r, g, b) => { const id = (r << 16) | (g << 8) | b; if (!cache.has(id)) cache.set(id, nearest(rgbToLab([r, g, b]), pal)[0].k); return cache.get(id); };

async function convert(file, size, outline = true) {
  const SS = 12;
  const svg = readFileSync(file);
  // render big, trim transparent border
  const big = await sharp(svg, { density: 72 * (size * SS) / 36 * 1.0 }).ensureAlpha().trim({ threshold: 1 }).raw().toBuffer({ resolveWithObject: true });
  const { width: w0, height: h0 } = big.info;
  const scale = Math.max(w0, h0) / size;
  const W = Math.max(1, Math.round(w0 / scale)), H = Math.max(1, Math.round(h0 / scale));
  const rs = await sharp(big.data, { raw: big.info }).resize(W * SS, H * SS, { fit: 'fill', kernel: 'nearest' }).raw().toBuffer();
  const grid = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const counts = {}; let cov = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const i = ((y * SS + sy) * W * SS + (x * SS + sx)) * 4;
        if (rs[i + 3] < 128) continue;
        cov++;
        const k = nearestKey(rs[i], rs[i + 1], rs[i + 2]);
        counts[k] = (counts[k] || 0) + 1;
      }
      if (cov / (SS * SS) < 0.42) { row.push('.'); continue; }
      row.push(Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]);
    }
    grid.push(row);
  }
  let g = grid;
  if (outline) {
    const H2 = H + 2, W2 = W + 2;
    g = Array.from({ length: H2 }, (_, y) => Array.from({ length: W2 }, (_, x) => (grid[y - 1]?.[x - 1]) || '.'));
    const filled = (y, x) => g[y]?.[x] && g[y][x] !== '.' && g[y][x] !== '#';
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      if (g[y][x] !== '.') continue;
      let n = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dy || dx) && filled(y + dy, x + dx)) n = true;
      if (n) g[y][x] = '#';
    }
    g = g.map((r) => r.map((c) => (c === '#' ? 'K' : c)));
  }
  return g.map((r) => r.join(''));
}

const cands = JSON.parse(readFileSync(candFile, 'utf8'));
const prev = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : {};
const onlySet = only ? new Set(only.split(',')) : null;
for (const [slug, cp] of cands) {
  if (onlySet && !onlySet.has(slug)) continue;
  const f = path.join(svgDir, cp + '.svg');
  if (!existsSync(f)) { console.log('missing', slug); continue; }
  prev[slug] = await convert(f, SIZE);
}
writeFileSync(outFile, JSON.stringify(prev, null, 1));
console.log('wrote', Object.keys(prev).length);
