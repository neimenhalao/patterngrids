// Makes site/og.png (1200×630) for social sharing. Run locally: PG_DEPS=<dir> node tools/offline/make-og.mjs <built dist dir>
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(path.join(process.env.PG_DEPS || '.', 'x.js'));
const sharp = require('sharp');
const dist = process.argv[2];
const pick = ['cat', 'strawberry', 'christmas-tree', 'unicorn', 'heart', 'pumpkin'];
const tiles = await Promise.all(pick.map((s) => sharp(path.join(dist, 'img/beads', s + '.png')).resize(170, 170, { kernel: 'nearest', fit: 'contain', background: '#faf8f3' }).png().toBuffer()));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#faf8f3"/>
<text x="70" y="140" font-family="Segoe UI, Arial" font-size="74" font-weight="700" fill="#1f2a44">Pattern<tspan fill="#c8553d">Grids</tspan></text>
<text x="70" y="205" font-family="Segoe UI, Arial" font-size="36" fill="#44506b">Bead patterns that print at the size of your pegboard</text>
<text x="70" y="252" font-family="Segoe UI, Arial" font-size="30" fill="#44506b">Hama · Perler · Artkal bead lists · cross stitch from public-domain art</text></svg>`;
await sharp(Buffer.from(svg)).composite(tiles.map((t, i) => ({ input: t, left: 70 + i * 180, top: 330 }))).png().toFile('site/og.png');
console.log('site/og.png');
