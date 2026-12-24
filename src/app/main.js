// Browser entry point. Each page marks what it is with data-pg and carries its data in #pg-data.
import { drawGrid } from '../engine/render.js';
import { beadSheets, stitchSheets, runPrint } from './print.js';
import { t } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const AUTO = params.get('print') !== '1'; // ?print=1 renders the print sheets on screen (used by the scale test)
const count = (name) => { try { window.goatcounter?.count?.({ path: 'event-' + name, event: true }); } catch {} };
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const dec = (x) => (document.documentElement.lang === 'nb' ? String(x).replace('.', ',') : String(x));
const data = () => { const e = $('#pg-data'); return e ? JSON.parse(e.textContent) : null; };
const val = (id, d) => { const e = document.getElementById(id); return e ? e.value : d; };

// Remember print settings between pages.
function bindPrefs(ids) {
  for (const id of ids) {
    const e = document.getElementById(id); if (!e) continue;
    const saved = store.get('pg:' + id); if (saved && [...(e.options || [])].some((o) => o.value === saved)) e.value = saved;
    e.addEventListener('change', () => store.set('pg:' + id, e.value));
  }
  const q = params.get('pitch'); if (q && $('#pr-pitch')) $('#pr-pitch').value = q;
  const p = params.get('paper'); if (p && $('#pr-paper')) $('#pr-paper').value = p;
  const s = params.get('style'); if (s && $('#pr-style')) $('#pr-style').value = s;
}

// ---------- screen viewer (zoomable chart) ----------
function viewer(box, rows, colorOf, symbolOf, opts = {}) {
  const W = Math.max(...rows.map((r) => r.length)), H = rows.length;
  const c = document.createElement('canvas');
  const wrap = $('.viewer-canvas', box); wrap.replaceChildren(c);
  let cell = opts.cell || Math.max(8, Math.min(26, Math.floor((wrap.clientWidth || 600) / W)));
  const state = { focus: null, style: opts.style || 'both' };
  const draw = () => {
    const dpr = window.devicePixelRatio || 1;
    const m = opts.numbers ? 2 : 0;
    c.width = (W + m) * cell * dpr; c.height = (H + m) * cell * dpr;
    c.style.width = (W + m) * cell + 'px'; c.style.height = (H + m) * cell + 'px';
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    drawGrid(ctx, rows, { cell, colorOf, symbolOf, style: state.style, major: opts.major ?? 10, numbers: !!opts.numbers, ox: m * cell, oy: m * cell, focus: state.focus, done: opts.done });
  };
  $$('[data-zoom]', box).forEach((b) => b.addEventListener('click', () => { cell = Math.max(4, Math.min(40, cell + Number(b.dataset.zoom) * 3)); draw(); }));
  $('[data-style]', box)?.addEventListener('change', (e) => { state.style = e.target.value; draw(); });
  draw();
  return { canvas: c, draw, state, cellAt(ev) { const r = c.getBoundingClientRect(); const m = opts.numbers ? 2 : 0; return [Math.floor((ev.clientX - r.left) / cell) - m, Math.floor((ev.clientY - r.top) / cell) - m]; } };
}

// ---------- bead pattern pages (motifs, alphabets) ----------
function beadPage(d) {
  bindPrefs(['pr-pitch', 'pr-paper', 'pr-style', 'brand']);
  const brandSel = () => ($('input[name="brand"]:checked') || {}).value || d.defaultBrand;
  // keep brand choice
  const saved = store.get('pg:brand'); const r = saved && $(`input[name="brand"][value="${saved}"]`); if (r) r.checked = true;
  $$('input[name="brand"]').forEach((i) => i.addEventListener('change', () => { store.set('pg:brand', i.value); count('brand-' + i.value); syncPitch(); }));
  function syncPitch() { const b = d.brands.find((x) => x.id === brandSel()); if (b && $('#pr-pitch') && !params.get('pitch')) $('#pr-pitch').value = String(b.pitch); }
  if (!store.get('pg:pr-pitch')) syncPitch();
  const forBrand = () => {
    const list = d.lists[brandSel()] || d.lists[d.defaultBrand];
    const sym = {}, hex = {};
    for (const e of list) for (const l of e.letters) { sym[l] = e.symbol; hex[l] = e.hex; }
    return { list, symbolOf: (k) => sym[k] || '?', colorOf: (k) => hex[k] || d.colors[k] || '#f0f' };
  };
  const doPrint = (rows = d.rows, title = d.title) => {
    const b = forBrand();
    const pitch = Number(val('pr-pitch', 5));
    const brand = d.brands.find((x) => x.id === brandSel());
    const pegs = pitch >= 5 ? (pitch >= 10 ? 14 : 29) : (brand && brand.size === 'mini' ? brand.pegs : 57);
    const sheets = beadSheets({ ...d, title, rows, ...b, legend: b.list, pitch, paper: val('pr-paper', 'a4'), style: val('pr-style', 'beads-sym'), pegs, note: d.note });
    count('print-' + d.kind);
    runPrint(sheets, val('pr-paper', 'a4'), { auto: AUTO });
  };
  $('#btn-print')?.addEventListener('click', () => doPrint());
  const vbox = $('#viewer');
  if (vbox) {
    let v = null;
    $('#btn-chart')?.addEventListener('click', () => {
      vbox.hidden = !vbox.hidden;
      if (!vbox.hidden && !v) { const b = forBrand(); v = viewer(vbox, d.rows, b.colorOf, b.symbolOf, { major: 0 }); count('chart-' + d.kind); }
    });
  }
  if (!AUTO) doPrint();
}

// ---------- name maker ----------
async function nameMaker(d) {
  const [{ textRows, beadList, counts }, { FONTS }, B] = await Promise.all([import('../engine/grid.js'), import('../data/fonts.js'), import('../engine/brands.js')]);
  bindPrefs(['pr-pitch', 'pr-paper', 'pr-style']);
  const f = (id) => document.getElementById(id);
  const fromUrl = { t: params.get('t'), f: params.get('f'), c: params.get('c'), b: params.get('b'), e: params.get('e'), g: params.get('g'), u: params.get('u') };
  if (fromUrl.t) { f('nm-text').value = fromUrl.t.slice(0, 120); const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.append(m); }
  if (fromUrl.f && FONTS[fromUrl.f]) f('nm-font').value = fromUrl.f;
  for (const [k, id] of [['c', 'nm-fill'], ['b', 'nm-border'], ['e', 'nm-edge'], ['g', 'nm-back']]) if (fromUrl[k] && [...f(id).options].some((o) => o.value === fromUrl[k])) f(id).value = fromUrl[k];
  if (fromUrl.u === '1') f('nm-upper').checked = true;
  const brand = () => f('nm-brand').value;
  const opts = () => ({ fill: f('nm-fill').value, border: f('nm-border').value, edge: f('nm-edge').value, back: f('nm-back').value, upper: f('nm-upper').checked, spacing: 1 });
  const build = (text) => textRows(text, FONTS[f('nm-font').value], opts());
  const colorOf = (k) => B.brandColor(brand(), k).hex;
  const legendFor = (rows) => {
    const list = beadList(rows, brand());
    const SY = ['●', '■', '▲', '◆', '★', '✚', '✖', '○'];
    return list.map((e, i) => ({ ...e, symbol: SY[i % SY.length] }));
  };
  const symbolFor = (legend) => { const m = {}; legend.forEach((e) => e.letters.forEach((l) => (m[l] = e.symbol))); return (k) => m[k] || '?'; };
  let rows = [];
  const render = () => {
    rows = build(f('nm-text').value);
    const box = f('nm-preview');
    if (!rows.length) { box.innerHTML = `<p class="muted">${t('empty')}</p>`; f('nm-info').textContent = ''; f('nm-list').innerHTML = ''; return; }
    const W = rows[0].length, H = rows.length;
    const c = document.createElement('canvas');
    const cell = Math.max(5, Math.min(22, Math.floor((box.clientWidth || 600) / W)));
    const dpr = window.devicePixelRatio || 1;
    c.width = W * cell * dpr; c.height = H * cell * dpr; c.style.width = W * cell + 'px'; c.style.height = H * cell + 'px';
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    drawGrid(ctx, rows, { cell, colorOf, style: 'beads' });
    box.replaceChildren(c);
    const pitch = Number(val('pr-pitch', 5));
    const n = [...counts(rows).values()].reduce((a, b) => a + b, 0);
    const pegs = pitch >= 5 ? 29 : 57;
    const boards = Math.ceil(W / pegs) * Math.ceil(H / pegs);
    f('nm-info').textContent = `${W} × ${H} · ${n} ${t('beads')} · ${dec(Math.round(W * pitch / 10 * 10) / 10)} × ${dec(Math.round(H * pitch / 10 * 10) / 10)} cm · ${boards} ${t('boards')}${boards > 1 ? ' – ' + t('tooLong') : ''}`;
    const leg = legendFor(rows);
    f('nm-list').innerHTML = leg.map((e) => `<tr><td><span class="sw" style="background:${e.hex}"></span></td><td>${e.label}</td><td>${e.name}</td><td class="num">${e.count}</td></tr>`).join('');
    const q = new URLSearchParams({ t: f('nm-text').value, f: f('nm-font').value, c: f('nm-fill').value, b: f('nm-border').value, e: f('nm-edge').value, g: f('nm-back').value, u: f('nm-upper').checked ? '1' : '0' });
    history.replaceState(null, '', '?' + q.toString());
  };
  $$('#nm-form input, #nm-form select, #nm-form textarea').forEach((e) => e.addEventListener('input', render));
  f('btn-heart')?.addEventListener('click', () => { const a = f('nm-text'); a.setRangeText('♥', a.selectionStart, a.selectionEnd, 'end'); a.focus(); render(); });
  f('pr-pitch')?.addEventListener('change', render);
  const printRows = (list) => {
    const sheets = [];
    for (const [title, rws] of list) {
      if (!rws.length) continue;
      const legend = legendFor(rws);
      const pitch = Number(val('pr-pitch', 5));
      sheets.push(...beadSheets({ ...d, title, rows: rws, colorOf, symbolOf: symbolFor(legend), legend, pitch, paper: val('pr-paper', 'a4'), style: val('pr-style', 'beads-sym'), pegs: pitch >= 5 ? (pitch >= 10 ? 14 : 29) : 57, subtitle: d.subtitle }));
    }
    if (sheets.length) runPrint(sheets, val('pr-paper', 'a4'), { auto: AUTO });
  };
  f('btn-print').addEventListener('click', () => { count('print-name'); printRows([[f('nm-text').value.replace(/\n/g, ' / '), rows]]); });
  f('btn-class')?.addEventListener('click', () => {
    const names = f('nm-class').value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 40);
    count('print-class');
    printRows(names.map((n) => [n, build(n)]));
  });
  f('btn-link')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); f('btn-link').textContent = t('copied'); } catch {} });
  render();
  if (!AUTO) f('btn-print').click();
}

// ---------- cross-stitch pages ----------
async function stitchPage(d) {
  bindPrefs(['pr-paper', 'pr-sstyle']);
  const res = await fetch(d.json); const p = await res.json();
  const rows = []; for (let y = 0; y < p.h; y++) rows.push(p.cells.slice(y * p.w, (y + 1) * p.w));
  const key = Object.fromEntries(p.key.map((k) => [k.ch, k]));
  const colorOf = (ch) => key[ch]?.hex || '#f0f';
  const symbolOf = (ch) => key[ch]?.symbol || '?';
  const LS = 'pg:track:' + d.slug;
  const done = new Uint8Array(Math.ceil((p.w * p.h) / 8));
  try { const s = store.get(LS); if (s) { const b = atob(s); for (let i = 0; i < b.length && i < done.length; i++) done[i] = b.charCodeAt(i); } } catch {}
  const isDone = (x, y) => (done[(y * p.w + x) >> 3] >> ((y * p.w + x) & 7)) & 1;
  const setDone = (x, y, v) => { const i = y * p.w + x; if (v) done[i >> 3] |= 1 << (i & 7); else done[i >> 3] &= ~(1 << (i & 7)); };
  const save = () => { let s = ''; for (const b of done) s += String.fromCharCode(b); store.set(LS, btoa(s)); };
  const total = p.cells.replace(/\./g, '').length;
  const progress = () => { let n = 0; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (rows[y][x] !== '.' && isDone(x, y)) n++; const e = $('#trk-progress'); if (e) e.textContent = `${n} / ${total} ${t('stitches')} ${t('done')} (${Math.round((n / total) * 1000) / 10} %)`; };
  const vbox = $('#viewer');
  let v = null;
  const open = () => {
    vbox.hidden = false;
    if (v) return;
    v = viewer(vbox, rows, colorOf, symbolOf, { numbers: true, major: 10, done: isDone, style: 'both', cell: 14 });
    progress();
    let painting = null;
    const hit = (ev) => { const [x, y] = v.cellAt(ev); if (x < 0 || y < 0 || x >= p.w || y >= p.h || rows[y][x] === '.') return; if (v.state.focus && rows[y][x] !== v.state.focus) return; if (painting === null) painting = !isDone(x, y); setDone(x, y, painting); v.draw(); };
    v.canvas.addEventListener('pointerdown', (ev) => { if (!$('#trk-on')?.checked) return; ev.preventDefault(); painting = null; hit(ev); v.canvas.setPointerCapture(ev.pointerId); });
    v.canvas.addEventListener('pointermove', (ev) => { if (painting !== null && ev.buttons) hit(ev); });
    v.canvas.addEventListener('pointerup', () => { if (painting !== null) { save(); progress(); count('track'); } painting = null; });
    $$('#key-table tbody tr').forEach((tr) => tr.addEventListener('click', () => { const ch = tr.dataset.ch; v.state.focus = v.state.focus === ch ? null : ch; $$('#key-table tr').forEach((r) => r.classList.toggle('focus', r.dataset.ch === v.state.focus)); v.draw(); }));
    $('#trk-reset')?.addEventListener('click', () => { if (confirm(t('confirmReset'))) { done.fill(0); store.del(LS); v.draw(); progress(); } });
    count('chart-stitch');
  };
  $('#btn-chart')?.addEventListener('click', open);
  if (store.get(LS)) { const e = $('#trk-resume'); if (e) e.hidden = false; }
  $('#btn-print')?.addEventListener('click', () => {
    const legend = p.key.map((k) => ({ symbol: k.symbol, hex: k.hex, label: 'DMC ' + k.code, name: k.name, count: k.count }));
    const sheets = stitchSheets({ ...d, w: p.w, h: p.h, rows, colorOf, symbolOf, legend, paper: val('pr-paper', 'a4'), style: val('pr-sstyle', 'symbols'), fabricHTML: $('#fabric-table')?.outerHTML });
    count('print-stitch');
    runPrint(sheets, val('pr-paper', 'a4'), { auto: AUTO });
  });
  if (!AUTO) $('#btn-print').click();
}

// ---------- fabric calculator ----------
function fabricCalc() {
  const f = (id) => document.getElementById(id);
  const run = () => {
    const w = Number(f('fc-w').value) || 0, h = Number(f('fc-h').value) || 0, ct = Number(f('fc-count').value) || 14, over = Number(f('fc-over').value) || 1, m = Number(f('fc-margin').value) || 0;
    const wi = (w * over) / ct, hi = (h * over) / ct;
    const inch = (x) => Math.round(x * 10) / 10, cm = (x) => Math.round(x * 25.4) / 10;
    f('fc-out').innerHTML = `<p><b>Design:</b> ${inch(wi)} × ${inch(hi)} in (${cm(wi)} × ${cm(hi)} cm)</p><p><b>Cut fabric:</b> ${inch(wi + 2 * m)} × ${inch(hi + 2 * m)} in (${cm(wi + 2 * m)} × ${cm(hi + 2 * m)} cm) with ${m} in on every side</p>`;
  };
  $$('#fc-form input, #fc-form select').forEach((e) => e.addEventListener('input', run));
  run();
}

// ---------- pegboard test strip ----------
function calib(d) {
  bindPrefs(['pr-pitch', 'pr-paper']);
  $('#btn-print')?.addEventListener('click', () => {
    const pitch = Number(val('pr-pitch', 5));
    const n = pitch >= 10 ? 14 : pitch >= 5 ? 29 : 57;
    const rows = [];
    for (let y = 0; y < 3; y++) rows.push(Array.from({ length: n }, (_, x) => ((x % 10 === 0) ? 'K' : (x + y) % 2 ? 'W' : 'b')).join(''));
    const legend = [{ letters: ['K'], symbol: '■', hex: '#141315', label: '1, 11, 21…', name: '', count: 3 * Math.ceil(n / 10) }, { letters: ['b'], symbol: '●', hex: '#4a8fd8', label: '', name: '', count: 0 }, { letters: ['W'], symbol: '○', hex: '#f4f6f8', label: '', name: '', count: 0 }];
    const colorOf = (k) => ({ K: '#141315', b: '#4a8fd8', W: '#f4f6f8' }[k]);
    const symbolOf = (k) => ({ K: '■', b: '●', W: '○' }[k]);
    runPrint(beadSheets({ ...d, rows, colorOf, symbolOf, legend, pitch, paper: val('pr-paper', 'a4'), style: 'beads-sym', pegs: n }), val('pr-paper', 'a4'), { auto: AUTO });
  });
  if (!AUTO) $('#btn-print').click();
}

const page = document.body.dataset.pg;
const d = data();
if (page === 'bead' || page === 'alphabet') beadPage(d);
else if (page === 'name') nameMaker(d);
else if (page === 'stitch') stitchPage(d);
else if (page === 'fabric') fabricCalc();
else if (page === 'calib') calib(d);
