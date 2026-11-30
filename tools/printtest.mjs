// 1:1 scale test. Prints pattern pages to PDF with headless Chrome (?print=1 renders the print sheets
// without a dialog), then reads the PDF drawing commands and measures every chart image.
// A board image must be exactly (pegs × pitch) mm wide and tall, within ±0.3 mm over the whole board (Chrome snaps images to whole CSS pixels, max 0.26 mm), and the page must be A4/Letter.
// Requires the local server: npm run serve (port 4360).  Usage: node tools/printtest.mjs [--quick]
import { execFile } from 'node:child_process';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import path from 'node:path';
import os from 'node:os';

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const BASE = process.env.TEST_URL || 'http://localhost:4360/patterngrids';
const out = path.join(os.tmpdir(), 'patterngrids-printtest'); mkdirSync(out, { recursive: true });
const PT = 72 / 25.4;

// ---- minimal PDF reader: objects, Flate streams, page content with Form XObjects, CTM tracking
function readPDF(buf) {
  const s = buf.toString('latin1');
  const objs = new Map();
  const re = /(\d+) 0 obj([\s\S]*?)endobj/g; let m;
  while ((m = re.exec(s))) {
    const body = m[2]; const si = body.indexOf('stream');
    let dict = body, stream = null;
    if (si >= 0) {
      dict = body.slice(0, si);
      let start = m.index + m[0].indexOf('stream') + 6; if (s[start] === '\r') start++; if (s[start] === '\n') start++;
      const lenM = /\/Length (\d+)(?! 0 R)/.exec(dict);
      const end = lenM ? start + Number(lenM[1]) : s.indexOf('endstream', start);
      let raw = buf.subarray(start, end);
      if (/FlateDecode/.test(dict)) { try { raw = inflateSync(raw); } catch { raw = Buffer.alloc(0); } }
      stream = raw.toString('latin1');
    }
    objs.set(Number(m[1]), { dict, stream });
  }
  return objs;
}
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
function xobjects(objs, resDict) {
  let d = resDict; const r = /\/Resources (\d+) 0 R/.exec(d); if (r) d = objs.get(Number(r[1])).dict;
  const x = /\/XObject\s*(?:(\d+) 0 R|<<([\s\S]*?)>>)/.exec(d); if (!x) return {};
  const body = x[1] ? objs.get(Number(x[1])).dict : x[2];
  return Object.fromEntries([...body.matchAll(/\/(\S+?) (\d+) 0 R/g)].map((y) => [y[1], Number(y[2])]));
}
function run(objs, content, resDict, ctm, found) {
  const xo = xobjects(objs, resDict);
  const stack = []; let cur = ctm; const nums = [];
  for (const tok of content.match(/\/[^\s/<>\[\]()]+|-?\d*\.?\d+|[A-Za-z'"*]+/g) || []) {
    if (/^-?\d*\.?\d+$/.test(tok)) { nums.push(Number(tok)); continue; }
    if (tok === 'q') stack.push(cur);
    else if (tok === 'Q') cur = stack.pop() || ctm;
    else if (tok === 'cm') cur = mul(nums.slice(-6), cur);
    else if (tok.startsWith('/')) { nums.push(tok); continue; }
    else if (tok === 'Do') {
      const name = String(nums.at(-1)).slice(1); const o = objs.get(xo[name]);
      if (o && /\/Subtype\s*\/Image/.test(o.dict)) found.push({ w: Math.hypot(cur[0], cur[1]) / PT, h: Math.hypot(cur[2], cur[3]) / PT, px: Number(/\/Width (\d+)/.exec(o.dict)?.[1]) });
      else if (o && /\/Subtype\s*\/Form/.test(o.dict)) { const fm = /\/Matrix\s*\[([^\]]+)\]/.exec(o.dict); run(objs, o.stream || '', o.dict, fm ? mul(fm[1].trim().split(/\s+/).map(Number), cur) : cur, found); }
    }
    nums.length = 0;
  }
}
function measure(file) {
  const objs = readPDF(readFileSync(file));
  const pages = [...objs.values()].filter((o) => /\/Type\s*\/Page(?!s)/.test(o.dict));
  return pages.map((pg) => {
    const mb = /\/MediaBox\s*\[([^\]]+)\]/.exec(pg.dict)[1].trim().split(/\s+/).map(Number);
    const refs = (/\/Contents\s*(?:\[([^\]]*)\]|(\d+) 0 R)/.exec(pg.dict)); const ids = refs[1] ? [...refs[1].matchAll(/(\d+) 0 R/g)].map((x) => Number(x[1])) : [Number(refs[2])];
    const found = []; for (const id of ids) run(objs, objs.get(id).stream || '', pg.dict, [1, 0, 0, 1, 0, 0], found);
    return { w: (mb[2] - mb[0]) / PT, h: (mb[3] - mb[1]) / PT, images: found };
  });
}
const pdf = (url, file) => new Promise((ok) => execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=10000', `--user-data-dir=${path.join(out, 'profile')}`, `--print-to-pdf=${file}`, url], { timeout: 120000 }, () => ok()));

const quick = process.argv.includes('--quick');
const jobs = [];
for (const [slug, w, h] of [['cat', 25, 25], ['candy-cane', 13, 25], ['turtle', 25, 15]]) for (const pitch of quick ? [5] : [5, 2.6, 2.5, 10]) for (const paper of quick ? ['a4'] : ['a4', 'letter']) jobs.push({ name: `${slug} ${pitch}mm ${paper}`, url: `${BASE}/bead-patterns/${slug}/?print=1&pitch=${pitch}&paper=${paper}`, pitch, paper, w, h });
jobs.push({ name: 'alphabet block 5mm a4 (several boards)', url: `${BASE}/alphabet/block/?print=1&pitch=5&paper=a4`, pitch: 5, paper: 'a4' });
jobs.push({ name: 'name maker 5mm a4', url: `${BASE}/name-maker/?print=1&pitch=5&paper=a4&t=Alexandra`, pitch: 5, paper: 'a4' });
const PAPER = { a4: [210, 297], letter: [215.9, 279.4] };
let fail = 0, worst = 0;
for (const [i, j] of jobs.entries()) {
  const file = path.join(out, `${i}.pdf`);
  await pdf(j.url, file);
  if (!existsSync(file)) { console.log('FAIL no pdf', j.name); fail++; continue; }
  const pages = measure(file);
  const errs = [];
  for (const p of pages) if (Math.abs(p.w - PAPER[j.paper][0]) > 0.5 || Math.abs(p.h - PAPER[j.paper][1]) > 0.5) errs.push(`page ${p.w.toFixed(1)}×${p.h.toFixed(1)} mm`);
  // board images: every image after the first page; width must be an exact multiple of the pitch
  const boards = pages.slice(1).flatMap((p) => p.images.filter((im) => im.w > 20));
  if (!boards.length) errs.push('no board image found');
  for (const b of boards) {
    const cols = Math.round(b.w / j.pitch), rows = Math.round(b.h / j.pitch);
    if (Math.abs(b.w - cols * j.pitch) > 0.3 || Math.abs(b.h - rows * j.pitch) > 0.3) errs.push(`board ${b.w.toFixed(2)}×${b.h.toFixed(2)} mm is not a whole number of ${j.pitch} mm pegs`);
    if (j.w && pages.length === 2 && (cols !== j.w || rows !== j.h)) errs.push(`expected ${j.w}×${j.h} pegs, got ${cols}×${rows}`);
  }
  let dev = 0; for (const b of boards) dev = Math.max(dev, Math.abs(b.w - Math.round(b.w / j.pitch) * j.pitch), Math.abs(b.h - Math.round(b.h / j.pitch) * j.pitch)); worst = Math.max(worst, dev);
  const summary = `max dev ${dev.toFixed(2)} mm: ` + boards.map((b) => `${b.w.toFixed(2)}×${b.h.toFixed(2)}mm (=${(b.w / j.pitch).toFixed(3)}×${(b.h / j.pitch).toFixed(3)} pegs)`).join(', ');
  if (errs.length) { fail++; console.log('FAIL', j.name, errs.join('; '), summary); } else console.log('ok  ', j.name.padEnd(40), `${pages.length} pages`, summary);
}
console.log(fail ? `\n${fail} of ${jobs.length} print tests failed` : `\nAll ${jobs.length} print tests are at true 1:1 scale (largest deviation ${worst.toFixed(2)} mm over a whole board).`);
process.exitCode = fail ? 1 : 0;
