// Hand corrections: sets single beads in src/data/motifs.js.
// Usage: node tools/offline/set-beads.mjs <slug> <row>,<col>,<letter> [<row>,<col>,<letter> ...]
//        node tools/offline/set-beads.mjs <slug> show
import { readFileSync, writeFileSync } from 'node:fs';
const [slug, ...edits] = process.argv.slice(2);
const file = 'src/data/motifs.js';
let src = readFileSync(file, 'utf8');
const start = src.indexOf(`slug: ${JSON.stringify(slug)},`);
if (start < 0) throw new Error('no motif ' + slug);
const rs = src.indexOf('rows: [', start), re = src.indexOf('],', rs);
const block = src.slice(rs, re);
const rows = [...block.matchAll(/'([^']*)'/g)].map((m) => m[1]);
if (edits[0] === 'show') { rows.forEach((r, i) => console.log(String(i).padStart(2), r)); process.exit(0); }
for (const e of edits) {
  const [y, x, ch] = e.split(',');
  const r = [...rows[+y]]; if (+x >= r.length) throw new Error('col out of range ' + e); r[+x] = ch; rows[+y] = r.join('');
}
const nb = 'rows: [\n' + rows.map((r) => `      '${r}',`).join('\n') + '\n    ';
src = src.slice(0, rs) + nb + src.slice(re);
writeFileSync(file, src);
rows.forEach((r, i) => console.log(String(i).padStart(2), r));
