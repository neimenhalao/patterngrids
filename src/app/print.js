// Print sheets. Bead charts are drawn at true size: one peg = `pitch` mm on paper, so the sheet can lie
// under a clear pegboard. The canvas is drawn at 12 px per mm and sized in CSS millimetres.
import { drawGrid } from '../engine/render.js';
import { tiles } from '../engine/grid.js';
import { t } from './i18n.js';

export const PAPERS = { a4: { w: 210, h: 297, css: 'A4' }, letter: { w: 215.9, h: 279.4, css: 'letter' } };
const MARGIN = 10, PXMM = 12;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

function canvasMM(wmm, hmm) {
  const c = document.createElement('canvas');
  c.width = Math.round(wmm * PXMM); c.height = Math.round(hmm * PXMM);
  c.style.width = wmm + 'mm'; c.style.height = hmm + 'mm';
  c.className = 'mm';
  return c;
}
const ruler = () => `<div class="ruler"><div class="bar" style="width:50mm"></div><span>${t('ruler50')}</span><div class="bar in" style="width:50.8mm"></div><span>${t('ruler2in')}</span></div>`;
const footer = (o) => `<footer class="sheet-foot"><span>${esc(o.url)}</span><span>${esc(o.id || '')}</span>${o.credit ? `<span class="credit">${esc(o.credit)}</span>` : ''}</footer>`;

function legendTable(legend, { full = true } = {}) {
  return `<table class="legend"><thead><tr><th>${t('symbol')}</th><th></th><th>${t('code')}</th>${full ? `<th>${t('colour')}</th>` : ''}<th>${t('count')}</th></tr></thead><tbody>${legend.map((l) => `<tr><td class="sym">${esc(l.symbol)}</td><td><span class="sw" style="background:${l.hex}"></span></td><td>${esc(l.label)}</td>${full ? `<td>${esc(l.name)}</td>` : ''}<td>${l.count}</td></tr>`).join('')}</tbody></table>`;
}

// o: {title, subtitle, id, url, credit, rows, colorOf, symbolOf, legend, pitch, paper, style, pegs, note}
export function beadSheets(o) {
  const P = PAPERS[o.paper] || PAPERS.a4;
  const availW = P.w - 2 * MARGIN, availH = P.h - 2 * MARGIN - 40;
  const tw = Math.min(o.pegs || 29, Math.floor(availW / o.pitch)), th = Math.min(o.pegs || 29, Math.floor(availH / o.pitch));
  const W = Math.max(...o.rows.map((r) => r.length)), H = o.rows.length;
  const parts = tiles(W, H, tw, th);
  const sheets = [];
  // overview
  const ov = el('section', 'sheet');
  ov.innerHTML = `<header class="sheet-head"><h1>${esc(o.title)}</h1><p>${esc(o.subtitle || '')}</p></header>
<div class="ov-grid"><div class="ov-prev"></div><div>${legendTable(o.legend)}<p class="small">${esc(o.note || '')}</p></div></div>
<div class="howto"><h2>${t('printCheck')}</h2><p>${t('printCheckText', { pitch: o.pitch })}</p>${ruler()}
${parts.length > 1 ? `<p>${t('boardsNeeded', { n: parts.length, w: tw, h: th })}</p>` : ''}</div>${footer(o)}`;
  const pc = canvasMM(Math.min(110, W * 4), Math.min(110, W * 4) * (H / W));
  drawGrid(pc.getContext('2d'), o.rows, { cell: pc.width / W, colorOf: o.colorOf, style: 'beads', board: '#ffffff' });
  ov.querySelector('.ov-prev').append(pc);
  sheets.push(ov);
  parts.forEach((p, i) => {
    const s = el('section', 'sheet');
    const label = parts.length > 1 ? t('boardOf', { i: i + 1, n: parts.length, r: p.row + 1, c: p.col + 1 }) : t('wholePattern');
    s.innerHTML = `<header class="sheet-head"><h2>${esc(o.title)} · ${label}</h2><p>${t('scaleLine', { pitch: o.pitch, w: p.w, h: p.h })}</p></header><div class="grid-wrap"></div>
<div class="legend-line">${o.legend.map((l) => `<span><b>${esc(l.symbol)}</b><i class="sw" style="background:${l.hex}"></i>${esc(l.label)}</span>`).join('')}</div>${ruler()}${footer(o)}`;
    const c = canvasMM(p.w * o.pitch, p.h * o.pitch);
    c.dataset.cols = p.w; c.dataset.pitch = o.pitch;
    const cell = o.pitch * PXMM;
    drawGrid(c.getContext('2d'), o.rows, { cell, colorOf: o.colorOf, symbolOf: o.symbolOf, style: o.style || 'beads-sym', region: p, major: 0, gridOnBeads: o.style !== 'beads' });
    s.querySelector('.grid-wrap').append(c);
    sheets.push(s);
  });
  return sheets;
}

// Cross-stitch chart pages: 4 mm squares, 10-stitch lines, numbered edges, then the key.
export function stitchSheets(o) {
  const P = PAPERS[o.paper] || PAPERS.a4;
  const CELL = 4, COLS = 40, ROWS = o.paper === 'letter' ? 50 : 60;
  const parts = tiles(o.w, o.h, COLS, ROWS);
  const sheets = [];
  const ov = el('section', 'sheet');
  ov.innerHTML = `<header class="sheet-head"><h1>${esc(o.title)}</h1><p>${esc(o.subtitle)}</p></header>
<div class="ov-grid"><div class="ov-prev"></div><div>${o.fabricHTML || ''}</div></div>${legendTable(o.legend)}
<p class="small">${t('pagesMap', { n: parts.length, cols: Math.ceil(o.w / COLS), rows: Math.ceil(o.h / ROWS) })}</p>${footer(o)}`;
  const pw = 90, ph = Math.min(120, pw * (o.h / o.w));
  const pc = canvasMM(ph === 120 ? 120 * (o.w / o.h) : pw, ph);
  drawGrid(pc.getContext('2d'), o.rows, { cell: pc.width / o.w, colorOf: o.colorOf, style: 'color', major: 0 });
  ov.querySelector('.ov-prev').append(pc);
  sheets.push(ov);
  parts.forEach((p, i) => {
    const s = el('section', 'sheet');
    s.innerHTML = `<header class="sheet-head"><h2>${esc(o.title)} · ${t('pageOf', { i: i + 1, n: parts.length })}</h2><p>${t('chartPos', { x1: p.x + 1, x2: p.x + p.w, y1: p.y + 1, y2: p.y + p.h })}</p></header><div class="grid-wrap"></div>${footer(o)}`;
    const m = 2; // margin cells for numbers
    const c = canvasMM((p.w + m) * CELL, (p.h + m) * CELL);
    const cell = CELL * PXMM;
    drawGrid(c.getContext('2d'), o.rows, { cell, colorOf: o.colorOf, symbolOf: o.symbolOf, style: o.style || 'symbols', region: p, major: 10, numbers: true, ox: m * cell, oy: m * cell });
    s.querySelector('.grid-wrap').append(c);
    sheets.push(s);
  });
  return sheets;
}

export function runPrint(sheets, paper, { auto = true } = {}) {
  let root = document.getElementById('print-root');
  if (!root) { root = el('div'); root.id = 'print-root'; document.body.append(root); }
  root.replaceChildren(...sheets);
  let st = document.getElementById('page-size');
  if (!st) { st = el('style'); st.id = 'page-size'; document.head.append(st); }
  st.textContent = `@page { size: ${(PAPERS[paper] || PAPERS.a4).css} portrait; margin: ${MARGIN}mm; }`;
  if (auto) {
    window.addEventListener('afterprint', () => root.replaceChildren(), { once: true });
    setTimeout(() => window.print(), 50);
  } else document.documentElement.classList.add('print-preview');
}
