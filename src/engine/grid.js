// The shared grid engine: patterns as rows of colour keys, counts, board tiles, text in pixel fonts.
// Used by the browser (pattern pages, name maker, print) and by the build (previews, bead lists, tests).
import { brandColor } from './brands.js';

export const EMPTY = '.';
export const size = (rows) => ({ w: Math.max(...rows.map((r) => r.length)), h: rows.length });

// Symbols used on charts (one per colour), chosen to be distinct in black-and-white print.
export const SYMBOLS = ['●', '■', '▲', '◆', '★', '✚', '✖', '○', '□', '△', '◇', '☆', '♥', '♣', '♠', '▼', '◀', '▶', '⬟', '✱', '◐', '◑', '▣', '▤', '▥', '▦', '▧', '▨', '⊕', '⊗', '⊙', '⊞', 'Ж', 'Ш', 'Ф', 'Ω', 'Σ', 'Δ', 'Ψ', 'λ', 'π', 'μ', '¥', '£', '§', '¤', '#', '%', '&', '@'];

export function counts(rows) {
  const m = new Map();
  for (const r of rows) for (const c of r) if (c !== EMPTY) m.set(c, (m.get(c) || 0) + 1);
  return m;
}
export const total = (rows) => [...counts(rows).values()].reduce((a, b) => a + b, 0);

// Bead list for one brand. Two palette letters can map to the same bead; their counts are merged.
export function beadList(rows, brandId) {
  const byCode = new Map();
  for (const [letter, n] of counts(rows)) {
    const c = brandColor(brandId, letter);
    const e = byCode.get(c.code) || { ...c, letters: [], count: 0 };
    e.letters.push(letter); e.count += n; byCode.set(c.code, e);
  }
  return [...byCode.values()].sort((a, b) => b.count - a.count);
}

// Split a w×h pattern into board-sized tiles of at most tw×th pegs.
export function tiles(w, h, tw, th = tw) {
  const out = [];
  const nx = Math.ceil(w / tw), ny = Math.ceil(h / th);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out.push({ x: i * tw, y: j * th, w: Math.min(tw, w - i * tw), h: Math.min(th, h - j * th), col: i, row: j, nx, ny });
  return out;
}

// Pad rows to a rectangle.
export const rect = (rows) => { const { w } = size(rows); return rows.map((r) => r.padEnd(w, EMPTY)); };

// Mirror (for ironing from the back or symmetric edits).
export const mirror = (rows) => rows.map((r) => [...r].reverse().join(''));

// Text -> rows in a pixel font. font = FONTS[id]; returns rows using `fill` as the bead letter.
// border: 'none' | 'outline' | 'box'.  Unknown characters are skipped.
// ♥ is not in the pixel fonts, so we draw our own in each capital height (5, 7, 10 and 15 beads).
const HEARTS = {
  5: '.#.#./#####/#####/.###./..#..',
  7: '.##.##./#######/#######/#######/.#####./..###../...#...',
  10: '..##...##../.####.####./###########/###########/###########/.#########./..#######../...#####.../....###..../.....#.....',
  15: '..####...####../.######.######./###############/###############/###############/###############/###############/###############/.#############./..###########../...#########.../....#######..../.....#####...../......###....../.......#.......',
};
const heartGlyph = (font) => { const [top, rows] = font.glyphs.H; return [top, HEARTS[rows.split('/').length]]; };
export function textRows(text, font, { fill = 'R', border = 'outline', edge = 'K', back = 'W', spacing = 1, lineGap = 1, upper = false } = {}) {
  const lines = String(text).replace(/\r/g, '').split('\n').map((l) => (upper ? l.toUpperCase() : l)).slice(0, 6);
  const H = font.ascent + font.descent;
  const spaceW = Math.max(2, Math.round(font.ascent / 2.5));
  const blocks = lines.map((line) => {
    const cols = [];
    let first = true;
    for (const ch of line) {
      let g = font.glyphs[ch];
      if (!g && font.glyphs[ch.toUpperCase()]) g = font.glyphs[ch.toUpperCase()];
      if (ch === '♥' || ch === '❤') g = heartGlyph(font);
      if (ch === ' ') { for (let i = 0; i < spaceW; i++) cols.push(Array(H).fill(EMPTY)); continue; }
      if (!g) continue;
      if (!first) for (let i = 0; i < spacing; i++) cols.push(Array(H).fill(EMPTY));
      first = false;
      const rows = g[1].split('/');
      const top = font.ascent - g[0];
      for (let x = 0; x < rows[0].length; x++) {
        const col = Array(H).fill(EMPTY);
        for (let y = 0; y < rows.length; y++) if (rows[y][x] === '#' && top + y >= 0 && top + y < H) col[top + y] = fill;
        cols.push(col);
      }
    }
    // trim empty rows at top/bottom of the line later (keep baseline consistent per line)
    return Array.from({ length: H }, (_, y) => cols.map((c) => c[y]).join(''));
  });
  // drop rows that are empty in every line block (keeps descenders only when used)
  const used = (b, y) => b[y].includes(fill);
  let top = 0, bot = H - 1;
  while (top < bot && blocks.every((b) => !used(b, top))) top++;
  while (bot > top && blocks.every((b) => !used(b, bot))) bot--;
  const W = Math.max(1, ...blocks.map((b) => b[0].length));
  let out = [];
  blocks.forEach((b, i) => {
    if (i) for (let k = 0; k < lineGap; k++) out.push(EMPTY.repeat(W));
    for (let y = top; y <= bot; y++) { const r = b[y] || ''; const pad = Math.floor((W - r.length) / 2); out.push(EMPTY.repeat(pad) + r + EMPTY.repeat(W - r.length - pad)); }
  });
  if (!out.length || !out.some((r) => r.includes(fill))) return [];
  if (border === 'outline') out = outline(out, edge);
  if (border === 'box') out = box(out, edge, back);
  return out;
}

// 8-neighbour outline around every filled bead (joins letters into one piece when spacing is 1).
export function outline(rows, edge = 'K') {
  const H = rows.length + 2, W = rows[0].length + 2;
  const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => rows[y - 1]?.[x - 1] ?? EMPTY));
  const filled = (y, x) => rows[y - 1]?.[x - 1] && rows[y - 1][x - 1] !== EMPTY;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== EMPTY) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && filled(y + dy, x + dx)) g[y][x] = edge;
  }
  return g.map((r) => r.join(''));
}
// Solid background with a one-bead frame.
export function box(rows, edge = 'K', back = 'W') {
  const W = rows[0].length + 4, H = rows.length + 4;
  return Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => {
    if (y === 0 || x === 0 || y === H - 1 || x === W - 1) return edge;
    const c = rows[y - 2]?.[x - 2];
    return c && c !== EMPTY ? c : back;
  }).join(''));
}

// Finished size of a w×h piece in mm at a pitch.
export const finished = (n, pitch) => Math.round(n * pitch);
export const inches = (mm) => Math.round((mm / 25.4) * 10) / 10;
