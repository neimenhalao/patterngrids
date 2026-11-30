# PatternGrids

Free grid patterns that are useful on paper: fuse-bead patterns that print at the true size of the pegboard
(with a bead list for Hama, Perler and Artkal), letters and names in beads, and cross-stitch charts from
public-domain art with DMC keys and a progress tracker. Static site on GitHub Pages; no server, no paid APIs.

## Structure
- `src/engine/` – the shared grid engine: colour maths (CIELAB/CIEDE2000), brands and bead mapping, grid/tiles/text, canvas drawing
- `src/app/` – browser code: pattern pages, 1:1 print sheets, name maker, cross-stitch viewer and tracker
- `src/data/` – motifs (hand-checked grids), palette, bead colours, DMC list, pixel-font bitmaps, cross-stitch charts (`stitch/*.json`)
- `src/content/` – site structure, page text and the licence matrix (`sources.js`; the build refuses unapproved sources)
- `tools/build.mjs` – builds `dist/` (or `OUT`); `tools/serve.mjs` – local server; `tools/printtest.mjs` – 1:1 scale test; `tools/indexnow.mjs`
- `tools/offline/` – one-off content tools (need `sharp`/`opentype.js` in a folder given by `PG_DEPS`): emoji → grid drafts, contact sheets, font extraction, art → cross stitch, colour import

## Commands
- `npm test` – engine and content tests (also run in GitHub Actions before every deploy)
- `OUT=<folder outside OneDrive> npm run build`, then `node tools/serve.mjs 4360 <that folder>` → http://localhost:4360/patterngrids/
- `node tools/printtest.mjs` – prints pages to PDF with headless Chrome and measures every board image (needs the server)

## Settings (GitHub → Settings → Variables)
- `SITE_DOMAIN` – not set = https://neimenhalao.github.io/patterngrids/, later `patterngrids.com`
- `NOINDEX` – `1` until the domain is connected
- `GOATCOUNTER` – cookie-free counter code, not set yet

Credits and licences: see `/licenses/` on the site and `src/content/sources.js`.
