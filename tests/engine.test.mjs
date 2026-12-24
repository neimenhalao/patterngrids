// Run with: node --test tests/   (also runs in GitHub Actions before every deploy)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { MOTIFS } from '../src/data/motifs.js';
import { PALETTE } from '../src/data/palette.js';
import { FONTS } from '../src/data/fonts.js';
import { BRANDS, brandColor } from '../src/engine/brands.js';
import { beadList, total, tiles, textRows, size } from '../src/engine/grid.js';
import { checkLicence, checkMotif } from '../src/content/sources.js';
import DMC from '../src/data/dmc.js';

test('motifs: 50–250, unique slugs, rectangular, fit one 29 × 29 board, known colours', () => {
  assert.ok(MOTIFS.length >= 50 && MOTIFS.length <= 250, `count ${MOTIFS.length}`);
  assert.equal(new Set(MOTIFS.map((m) => m.slug)).size, MOTIFS.length);
  for (const m of MOTIFS) {
    const { w, h } = size(m.rows);
    assert.ok(m.rows.every((r) => r.length === w), `${m.slug} rows differ in length`);
    assert.ok(w <= 29 && h <= 29, `${m.slug} is ${w}×${h}`);
    for (const ch of m.rows.join('')) assert.ok(ch === '.' || PALETTE[ch], `${m.slug}: unknown colour ${ch}`);
    assert.ok(m.name && m.no && m.tip && m.cats.length, `${m.slug} metadata`);
    checkMotif(m);
  }
});

test('bead lists: every brand covers every bead, counts add up', () => {
  for (const m of MOTIFS) {
    const n = total(m.rows);
    for (const b of BRANDS) {
      const list = beadList(m.rows, b.id);
      assert.equal(list.reduce((a, e) => a + e.count, 0), n, `${m.slug} ${b.id}`);
      for (const e of list) assert.match(e.code, /\S/);
    }
  }
  for (const ch of Object.keys(PALETTE)) for (const b of BRANDS) assert.ok(brandColor(b.id, ch).hex.startsWith('#'));
});

test('tiles cover a pattern exactly once', () => {
  for (const [w, h, t] of [[25, 25, 29], [60, 31, 29], [13, 25, 14], [120, 90, 40]]) {
    const seen = new Uint8Array(w * h);
    for (const p of tiles(w, h, t)) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) seen[y * w + x]++;
    assert.ok(seen.every((v) => v === 1), `${w}×${h}/${t}`);
  }
});

test('fonts: A–Z, 0–9 and ÆØÅ in every style; names render', () => {
  for (const [id, f] of Object.entries(FONTS)) {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÆØÅ') assert.ok(f.glyphs[ch], `${id} lacks ${ch}`);
    const r = textRows('Åse Ødegård', f, { fill: 'R', border: 'outline' });
    assert.ok(r.length > 5 && r.every((x) => x.length === r[0].length), id);
  }
  assert.deepEqual(textRows('', FONTS.block), []);
  for (const f of Object.values(FONTS)) assert.ok(textRows('A♥', f)[0].length > textRows('A', f)[0].length + 4, 'heart glyph');
});

test('cross-stitch charts: licence gate, size, colours are real DMC numbers', () => {
  const dmc = new Set(DMC.map((d) => d[0]));
  const files = readdirSync('src/data/stitch');
  assert.ok(files.length >= 25);
  for (const f of files) {
    const s = JSON.parse(readFileSync('src/data/stitch/' + f, 'utf8'));
    checkLicence(s);
    assert.equal(s.cells.length, s.w * s.h, f);
    assert.ok(s.dmc.length >= 5 && s.dmc.length <= 40, `${f} has ${s.dmc.length} colours`);
    for (const c of s.dmc) assert.ok(dmc.has(c), `${f}: unknown DMC ${c}`);
    assert.equal(s.stats.isolatedAfter, 0, `${f} still has confetti`);
  }
});
