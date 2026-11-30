// Copies the reviewed cross-stitch charts into the site: src/data/stitch/<slug>.json (chart + provenance)
// and a small JPEG of the original artwork in site/img/art/<slug>.jpg.
// Only works that are not marked "skip" in stitch-settings.json are imported.
// Usage: PG_DEPS=<dir> node tools/offline/import-stitch.mjs <manifest.json> <art dir> <stitch dir>
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(path.join(process.env.PG_DEPS || '.', 'x.js'));
const sharp = require('sharp');
const [mf, artDir, stDir] = process.argv.slice(2);
const settings = JSON.parse(readFileSync('tools/offline/stitch-settings.json', 'utf8'));
mkdirSync('src/data/stitch', { recursive: true });
mkdirSync('site/img/art', { recursive: true });
const keep = new Set();
for (const o of JSON.parse(readFileSync(mf, 'utf8'))) {
  if (settings[o.slug]?.skip) continue;
  const f = path.join(stDir, o.slug + '.json');
  if (!existsSync(f)) { console.log('no chart', o.slug); continue; }
  if (!(o.endYear < 1900) && !/CC0|Public Domain/i.test(o.licence)) throw new Error('licence gate: ' + o.slug);
  const chart = JSON.parse(readFileSync(f, 'utf8'));
  const meta = {
    title: o.shortTitle, fullTitle: o.title, artist: o.artistClean, date: o.date, endYear: o.endYear, medium: o.medium || '',
    museum: o.museum, museumId: o.museumId, objectId: o.objectId, objectUrl: o.objectUrl, imageUrl: o.imageUrl,
    licence: o.licence, licenceUrl: o.licenceUrl, proof: o.proof, theme: o.theme,
  };
  writeFileSync(path.join('src/data/stitch', o.slug + '.json'), JSON.stringify({ ...meta, ...chart }));
  await sharp(path.join(artDir, o.file)).resize(360, 360, { fit: 'inside' }).jpeg({ quality: 76, mozjpeg: true }).toFile(path.join('site/img/art', o.slug + '.jpg'));
  keep.add(o.slug);
}
for (const f of readdirSync('src/data/stitch')) if (!keep.has(f.replace(/\.json$/, ''))) { unlinkSync(path.join('src/data/stitch', f)); console.log('removed', f); }
console.log('imported', keep.size);
