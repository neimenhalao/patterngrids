// Converts public-domain artworks into cross-stitch charts in DMC colours. The method is described
// publicly on /cross-stitch/how-we-make-the-charts/ – keep the two in step.
//  1. Downscale the image to the stitch count with area averaging (no dithering).
//  2. k-means in CIELAB picks the main colours; each centre is replaced by the nearest DMC floss (CIEDE2000),
//     duplicates are merged, and every stitch takes the nearest of the chosen flosses.
//  3. Colours used for fewer than MIN_SHARE of the stitches are folded into their nearest neighbour colour.
//  4. "Confetti" clean-up: a stitch with no neighbour of the same colour (8 directions) takes the most
//     common colour around it; repeated until stable. The share of stitches changed is recorded.
//  5. A light paper background that touches the edge is left unstitched (the fabric shows).
//  6. Quality gate: patterns are rejected when too many stitches had to be changed or too many
//     single-stitch islands were left. A person then reviews every survivor against the original.
// Usage: PG_DEPS=<dir> node tools/offline/art-to-stitch.mjs <manifest.json> <art dir> <out dir> [slug,...]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import DMC from '../../src/data/dmc.js';
import { hexToRgb, rgbToLab, deltaE } from '../../src/engine/color.js';

const require = createRequire(path.join(process.env.PG_DEPS || '.', 'x.js'));
const sharp = require('sharp');
const [manifestFile, artDir, outDir, only] = process.argv.slice(2);
const SETTINGS = JSON.parse(readFileSync(new URL('./stitch-settings.json', import.meta.url), 'utf8'));
const MIN_SHARE = 0.004;
const DMCL = DMC.map(([code, name, hex]) => ({ code, name, hex, lab: rgbToLab(hexToRgb(hex)) }));
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function kmeans(px, k, iters = 18) {
  const r = rng(12345);
  const cent = [px[Math.floor(r() * px.length)].slice()];
  while (cent.length < k) { // k-means++
    const ds = px.map((p) => Math.min(...cent.map((c) => d2(p, c))));
    const sum = ds.reduce((a, b) => a + b, 0); let t = r() * sum, i = 0;
    while (t > ds[i] && i < ds.length - 1) { t -= ds[i]; i++; }
    cent.push(px[i].slice());
  }
  const asg = new Int32Array(px.length);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < px.length; i++) { let b = 0, bd = Infinity; for (let j = 0; j < k; j++) { const d = d2(px[i], cent[j]); if (d < bd) { bd = d; b = j; } } asg[i] = b; }
    const s = cent.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < px.length; i++) { const a = s[asg[i]]; a[0] += px[i][0]; a[1] += px[i][1]; a[2] += px[i][2]; a[3]++; }
    s.forEach((a, j) => { if (a[3]) cent[j] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
  }
  return cent;
}
const nearestDMC = (lab, list = DMCL) => { let b = null, bd = Infinity; for (const c of list) { const d = deltaE(lab, c.lab); if (d < bd) { bd = d; b = c; } } return b; };

// Crop plates (birds, botany) to the subject: paper colour from the border, content = pixels that differ
// clearly from it; keep the largest run of rows/columns with content (drops captions and plate numbers).
async function autocrop(buf, thr) {
  const { data, info } = await sharp(buf).resize(400, 400, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const lab = (i) => rgbToLab([data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]);
  const border = []; for (let x = 0; x < w; x += 3) border.push(lab(x), lab((h - 1) * w + x)); for (let y = 0; y < h; y += 3) border.push(lab(y * w), lab(y * w + w - 1));
  const med = [0, 1, 2].map((k) => border.map((b) => b[k]).sort((a, b) => a - b)[Math.floor(border.length / 2)]);
  const mask = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) mask[i] = deltaE(lab(i), med) > thr ? 1 : 0;
  const m = 0.04; // ignore the outer 4 % (paper edges, plate marks)
  const run = (prof, n, min) => { let best = [0, n - 1], bl = 0, st = -1, gap = 0; for (let i = 0; i <= n; i++) { const on = i < n && i > n * m && i < n * (1 - m) && prof[i] > min; if (on) { if (st < 0) st = i; gap = 0; } else if (st >= 0) { gap++; if (gap > n * 0.04 || i === n) { const e = i - gap; if (e - st > bl) { bl = e - st; best = [st, e]; } st = -1; gap = 0; } } } return best; };
  const rows = Array.from({ length: h }, (_, y) => { let n = 0; for (let x = 0; x < w; x++) n += mask[y * w + x]; return n / w; });
  const [y0, y1] = run(rows, h, 0.006);
  const cols = Array.from({ length: w }, (_, x) => { let n = 0; for (let y = y0; y <= y1; y++) n += mask[y * w + x]; return n / (y1 - y0 + 1); });
  const [x0, x1] = run(cols, w, 0.006);
  const meta = await sharp(buf).metadata(); const sx = meta.width / w, sy = meta.height / h;
  const pad = 0.02 * Math.max(meta.width, meta.height);
  const left = Math.max(0, Math.round(x0 * sx - pad)), top = Math.max(0, Math.round(y0 * sy - pad));
  const width = Math.min(meta.width - left, Math.round((x1 - x0 + 1) * sx + 2 * pad)), height = Math.min(meta.height - top, Math.round((y1 - y0 + 1) * sy + 2 * pad));
  return sharp(buf).extract({ left, top, width, height }).toBuffer();
}

async function convert(o, s) {
  const file = path.join(artDir, o.file);
  let img = sharp(file).removeAlpha();
  if (s.crop) { const m = await sharp(file).metadata(); const [l, t, r, b] = s.crop; img = img.extract({ left: Math.round(m.width * l), top: Math.round(m.height * t), width: Math.round(m.width * (r - l)), height: Math.round(m.height * (b - t)) }); }
  let buf0 = await img.toBuffer();
  if (s.autocrop) buf0 = await autocrop(buf0, s.autocrop === true ? 12 : s.autocrop);
  let base = sharp(buf0);
  if (s.trim) base = base.trim({ threshold: s.trim });
  const meta = await sharp(await base.toBuffer()).metadata();
  const W = s.width, H = Math.round((meta.height / meta.width) * W * (s.squash || 1));
  const pre = await (s.median > 1 ? base.median(s.median) : base).resize(W, H, { fit: 'fill', kernel: 'lanczos3' }).modulate({ saturation: s.saturation || 1.08 }).raw().toBuffer();
  const labs = []; for (let i = 0; i < W * H; i++) labs.push(rgbToLab([pre[i * 3], pre[i * 3 + 1], pre[i * 3 + 2]]));
  const cent = kmeans(labs, s.colors);
  let chosen = [...new Map(cent.map((c) => nearestDMC(c)).map((c) => [c.code, c])).values()];
  let idx = labs.map((l) => { let b = 0, bd = Infinity; chosen.forEach((c, j) => { const d = deltaE(l, c.lab); if (d < bd) { bd = d; b = j; } }); return b; });
  // fold rare colours
  for (let pass = 0; pass < 5; pass++) {
    const cnt = chosen.map(() => 0); idx.forEach((i) => cnt[i]++);
    const rare = cnt.map((n, j) => (n < MIN_SHARE * W * H ? j : -1)).filter((j) => j >= 0);
    if (!rare.length) break;
    const keep = chosen.map((_, j) => j).filter((j) => !rare.includes(j));
    const remap = chosen.map((c, j) => (keep.includes(j) ? keep.indexOf(j) : keep.indexOf(keep.reduce((b, k) => (deltaE(c.lab, chosen[k].lab) < deltaE(c.lab, chosen[b].lab) ? k : b), keep[0]))));
    chosen = keep.map((j) => chosen[j]); idx = idx.map((i) => remap[i]);
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : idx[y * W + x]);
  const isolated = () => { let n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y); let same = false; for (let dy = -1; dy <= 1 && !same; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && at(x + dx, y + dy) === c) { same = true; break; } if (!same) n++; } return n; };
  const before = isolated();
  const orig = idx.slice();
  for (let pass = 0; pass < 6; pass++) {
    let changed = 0; const nx = idx.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = at(x, y); const tally = new Map(); let same = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const n = at(x + dx, y + dy); if (n < 0) continue; if (n === c) same++; tally.set(n, (tally.get(n) || 0) + (dx && dy ? 1 : 2)); }
      if (same === 0 || (s.strict && same === 1)) { const best = [...tally].sort((a, b) => b[1] - a[1])[0]; if (best && best[0] !== c) { nx[y * W + x] = best[0]; changed++; } }
    }
    idx = nx; if (!changed) break;
  }
  const changedShare = idx.reduce((n, v, i) => n + (v !== orig[i] ? 1 : 0), 0) / (W * H);
  const after = isolated();
  // unstitched background
  let empty = new Uint8Array(W * H);
  if (s.background !== false) {
    const border = new Map();
    for (let x = 0; x < W; x++) for (const y of [0, H - 1]) border.set(at(x, y), (border.get(at(x, y)) || 0) + 1);
    for (let y = 0; y < H; y++) for (const x of [0, W - 1]) border.set(at(x, y), (border.get(at(x, y)) || 0) + 1);
    const [bg, bn] = [...border].sort((a, b) => b[1] - a[1])[0];
    const bgLight = chosen[bg].lab[0] > (s.bgL || 80);
    if (bgLight && bn > (2 * (W + H)) * 0.5) {
      const st = []; for (let x = 0; x < W; x++) st.push([x, 0], [x, H - 1]); for (let y = 0; y < H; y++) st.push([0, y], [W - 1, y]);
      while (st.length) { const [x, y] = st.pop(); if (x < 0 || y < 0 || x >= W || y >= H) continue; const i = y * W + x; if (empty[i] || idx[i] !== bg) continue; empty[i] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
    }
  }
  // drop colours no longer used
  const used = [...new Set(idx.filter((_, i) => !empty[i]))].sort((a, b) => a - b);
  const final = used.map((j) => chosen[j]);
  const map = new Map(used.map((j, k) => [j, k]));
  const cells = idx.map((v, i) => (empty[i] ? '.' : CHARS[map.get(v)])).join('');
  const stitches = cells.replace(/\./g, '').length;
  return { w: W, h: H, dmc: final.map((c) => c.code), cells, stats: { isolatedBefore: +(before / (W * H)).toFixed(4), isolatedAfter: +(after / (W * H)).toFixed(4), changed: +changedShare.toFixed(4), colors: final.length, stitches } };
}

const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
mkdirSync(outDir, { recursive: true });
const onlySet = only ? new Set(only.split(',')) : null;
const report = [];
for (const o of manifest) {
  if (onlySet && !onlySet.has(o.slug)) continue;
  const s = { width: 90, colors: 20, ...(SETTINGS.defaults || {}), ...(SETTINGS[o.theme] || {}), ...(SETTINGS[o.slug] || {}) };
  if (s.skip) continue;
  const r = await convert(o, s);
  writeFileSync(path.join(outDir, o.slug + '.json'), JSON.stringify({ slug: o.slug, ...r }));
  report.push([o.slug, r.w + 'x' + r.h, r.stats.colors, r.stats.isolatedBefore, r.stats.changed, r.stats.isolatedAfter, r.stats.stitches].join('\t'));
  console.log(report.at(-1));
}
