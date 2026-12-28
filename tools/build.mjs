// Builds the static site into OUT (default dist/).
// Env: SITE_DOMAIN (empty = neimenhalao.github.io/patterngrids), BASE_PATH, NOINDEX=1, GOATCOUNTER=<code>, OUT=<dir>
import { readFile, writeFile, mkdir, cp, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import { MOTIFS } from '../src/data/motifs.js';
import { FONTS } from '../src/data/fonts.js';
import DMC from '../src/data/dmc.js';
import { BRANDS, brandColor, refHex, PITCHES } from '../src/engine/brands.js';
import { beadList, total, size, SYMBOLS, textRows } from '../src/engine/grid.js';
import { gridPNG } from './png.mjs';
import { SITE, BEAD_CATS, BEAD_RELATED, COLOUR_NO, STITCH_COLLECTIONS, FONT_INFO, FONT_ORDER } from '../src/content/site.js';
import { SOURCES, checkLicence, checkMotif } from '../src/content/sources.js';
import * as TX from '../src/content/text.js';

const DOMAIN = process.env.SITE_DOMAIN || 'neimenhalao.github.io';
const BP = (process.env.BASE_PATH || (process.env.SITE_DOMAIN ? '' : '/patterngrids')).replace(/\/$/, '');
const NOINDEX = process.env.NOINDEX === '1';
const GOAT = process.env.GOATCOUNTER || '';
const BASE = `https://${DOMAIN}${BP}`;
const SHOWN = (DOMAIN + BP).replace(/^www\./, '');
const OUT = process.env.OUT || 'dist';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fmt = (n) => n.toLocaleString('en-US');
const fmtNo = (n) => n.toLocaleString('nb-NO');
const lowerFirst = (s) => s.replace(/^\p{Lu}(?=\p{Ll})/u, (c, i, all) => (/^(Christmas|Easter|Santa|Halloween|Valentine)/.test(all) ? c : c.toLowerCase())); // keeps “I love you” and “LOVE” intact
const cm = (mm) => (Math.round(mm / 10 * 10) / 10).toString();
const cmNo = (mm) => cm(mm).replace('.', ',');
const inch = (mm) => (Math.round((mm / 25.4) * 10) / 10).toString();

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp('site', OUT, { recursive: true });
for (const d of ['engine', 'app']) await cp(path.join('src', d), path.join(OUT, 'js', d), { recursive: true });
await mkdir(path.join(OUT, 'js/data'), { recursive: true });
for (const f of ['palette.js', 'beadcolors.js', 'fonts.js']) await cp(`src/data/${f}`, path.join(OUT, 'js/data', f));
const V = Date.now().toString(36);

// ---------------------------------------------------------------- page writer
const pages = [];
async function write(rel, html, { sitemap = true, alt = null } = {}) {
  const f = path.join(OUT, rel);
  await mkdir(path.dirname(f), { recursive: true });
  if (rel.endsWith('.html') && BP) html = html.replace(/(href|src|action|content)="\/(?!\/)/g, `$1="${BP}/`);
  if (rel.endsWith('.html') && sitemap) pages.push({ url: ('/' + rel.split(path.sep).join('/')).replace(/index\.html$/, ''), alt });
  await writeFile(f, html);
}
async function writeBin(rel, buf) { const f = path.join(OUT, rel); await mkdir(path.dirname(f), { recursive: true }); await writeFile(f, buf); }
const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const crumbsLd = (list) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: BASE + u })) });
const crumbsHTML = (list, lang) => `<nav class="crumbs" aria-label="${lang === 'nb' ? 'Brødsmuler' : 'Breadcrumbs'}">${list.map(([n, u], i) => (i < list.length - 1 ? `<a href="${u}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`)).join('<span aria-hidden="true">/</span>')}</nav>`;

const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true" class="logo-mark"><rect x="2" y="2" width="28" height="28" rx="5" fill="var(--ink)"/><g fill="var(--paper)"><circle cx="10" cy="10" r="3.2"/><circle cx="16" cy="10" r="3.2" fill="var(--accent)"/><circle cx="22" cy="10" r="3.2"/><circle cx="10" cy="16" r="3.2" fill="var(--accent)"/><circle cx="16" cy="16" r="3.2"/><circle cx="22" cy="16" r="3.2" fill="var(--accent)"/><circle cx="10" cy="22" r="3.2"/><circle cx="16" cy="22" r="3.2" fill="var(--accent)"/><circle cx="22" cy="22" r="3.2"/></g></svg>';
const NAV = {
  en: [['/bead-patterns/', 'Bead patterns'], ['/alphabet/', 'Alphabet'], ['/name-maker/', 'Name maker'], ['/cross-stitch/', 'Cross stitch'], ['/pegboards/', 'Pegboards']],
  nb: [['/no/perlemonstre/', 'Perlemønstre'], ['/no/bokstaver/', 'Bokstaver'], ['/no/navn/', 'Navn i perler'], ['/no/perlebrett/', 'Perlebrett'], ['/no/korssting/', 'Korssting']],
};

function layout({ lang = 'en', title, description, path: p, body, ld = [], pg = '', data = null, alt = null, noindex = false, image = null }) {
  const nb = lang === 'nb';
  const altLinks = alt ? `<link rel="alternate" hreflang="${nb ? 'en' : 'nb'}" href="${BASE}${alt}">\n<link rel="alternate" hreflang="${nb ? 'nb' : 'en'}" href="${BASE}${p}">\n` : '';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${BASE}${p}">
${altLinks}${noindex || NOINDEX ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${BASE}${p}">
<meta property="og:image" content="${BASE}${image || '/og.png'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1f2a44">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/style.css?v=${V}">
${ld.map(jsonld).join('\n')}
${GOAT ? `<script data-goatcounter="https://${GOAT}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>` : ''}
</head>
<body${pg ? ` data-pg="${pg}"` : ''}>
<a class="skip" href="#main">${nb ? 'Hopp til innholdet' : 'Skip to content'}</a>
<header class="top"><div class="wrap">
<a class="logo" href="${nb ? '/no/' : '/'}">${LOGO}<span>Pattern<b>Grids</b></span></a>
<nav class="mainnav" aria-label="${nb ? 'Hovedmeny' : 'Main'}">${NAV[nb ? 'nb' : 'en'].map(([u, n]) => `<a href="${u}">${n}</a>`).join('')}</nav>
</div></header>
<main id="main" class="wrap">
${body}
</main>
<footer class="bottom"><div class="wrap">
<div><p class="logo small">${LOGO}<span>Pattern<b>Grids</b></span></p><p>${nb ? 'Gratis perlemønstre i riktig målestokk og korssting fra kunst i det fri. For lærere, SFO og alle som perler og broderer.' : 'Free bead patterns that print at the true size of your pegboard, and cross-stitch charts from public-domain art. For teachers, after-school clubs and crafters.'}</p></div>
<div><h2>${nb ? 'Perler' : 'Beads'}</h2><ul>${nb ? '<li><a href="/no/perlemonstre/">Perlemønstre</a></li><li><a href="/no/bokstaver/">Bokstaver</a></li><li><a href="/no/navn/">Navn i perler</a></li><li><a href="/no/perlebrett/">Perlebrett og størrelser</a></li>' : '<li><a href="/bead-patterns/">Bead patterns</a></li><li><a href="/alphabet/">Alphabet</a></li><li><a href="/name-maker/">Name maker</a></li><li><a href="/pegboards/">Pegboard sizes</a></li>'}</ul></div>
<div><h2>${nb ? 'Korssting' : 'Cross stitch'}</h2><ul><li><a href="/cross-stitch/">${nb ? 'Korssting fra kunst' : 'Charts from art'}</a></li><li><a href="/cross-stitch/how-we-make-the-charts/">${nb ? 'Slik lager vi diagrammene' : 'How we make the charts'}</a></li><li><a href="/cross-stitch/fabric-calculator/">${nb ? 'Stoffkalkulator' : 'Fabric calculator'}</a></li></ul></div>
<div><h2>${nb ? 'Om' : 'About'}</h2><ul><li><a href="/about/">${nb ? 'Om PatternGrids' : 'About PatternGrids'}</a></li><li><a href="/licenses/">${nb ? 'Lisenser og kreditering' : 'Licences and credits'}</a></li><li><a href="/privacy/">${nb ? 'Personvern' : 'Privacy'}</a></li><li><a href="${nb ? '/' : '/no/'}" hreflang="${nb ? 'en' : 'nb'}">${nb ? 'English' : 'Norsk'}</a></li></ul></div>
</div><p class="wrap fine">${nb ? 'Hama, Perler, Artkal og DMC er varemerker for sine eiere. Navnene brukes bare for å beskrive hvilke perler og garn mønstrene passer til. PatternGrids har ingen tilknytning til dem.' : 'Hama, Perler, Artkal and DMC are trademarks of their owners. The names are used only to say which beads and threads the patterns work with. PatternGrids is not affiliated with them.'}</p></footer>
${data ? `<script type="application/json" id="pg-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}
${pg ? `<script type="module" src="/js/app/main.js?v=${V}"></script>` : ''}
</body>
</html>`;
}

// ---------------------------------------------------------------- shared bead helpers
const MOTIF_BY = Object.fromEntries(MOTIFS.map((m, i) => [m.slug, { ...m, id: 'PG-B' + String(i + 1).padStart(3, '0') }]));
const noSlug = (m) => slugify(m.no);
const symbolMap = (rows) => { const c = {}; for (const r of rows) for (const ch of r) if (ch !== '.') c[ch] = (c[ch] || 0) + 1; return Object.fromEntries(Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k], i) => [k, SYMBOLS[i]])); };
function brandLists(rows) {
  const sym = symbolMap(rows);
  return Object.fromEntries(BRANDS.map((b) => [b.id, beadList(rows, b.id).map((e) => ({ letters: e.letters, symbol: sym[e.letters[0]], hex: e.hex, label: e.label, name: e.name, count: e.count, de: e.de }))]));
}
const brandsLite = BRANDS.map(({ id, name, pitch, pegs, size }) => ({ id, name, pitch, pegs, size }));
function brandTabs(lists, lang) {
  const nb = lang === 'nb';
  return `<div class="brands" role="radiogroup" aria-label="${nb ? 'Perlemerke' : 'Bead brand'}">${BRANDS.map((b, i) => `<input type="radio" name="brand" id="b-${b.id}" value="${b.id}"${i === 0 ? ' checked' : ''}><label for="b-${b.id}">${esc(b.name)}</label>`).join('')}
${BRANDS.map((b) => `<div class="beadlist" data-brand="${b.id}"><table><thead><tr><th></th><th>${nb ? 'Kode' : 'Code'}</th><th>${nb ? 'Farge' : 'Colour'}</th><th class="num">${nb ? 'Antall' : 'Beads'}</th></tr></thead><tbody>${lists[b.id].map((e) => `<tr><td><span class="sw" style="background:${e.hex}"></span> <span class="sym">${e.symbol}</span></td><td>${esc(e.label)}</td><td>${esc(e.name)}${e.de > 12 ? ` <span class="approx" title="${nb ? 'Nærmeste farge i serien, avviker noe' : 'Closest colour in this range, not an exact match'}">≈</span>` : ''}</td><td class="num">${e.count}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">${nb ? 'Totalt' : 'Total'}</td><td class="num">${lists[b.id].reduce((a, e) => a + e.count, 0)}</td></tr></tfoot></table></div>`).join('')}</div>
<p class="small muted">${nb ? 'Fargekoder er produsentenes egne. Fargene på skjermen er anslag. Kjøp gjerne 10 % ekstra av hver farge.' : 'Colour codes are the makers’ own; the swatches on screen are estimates. Buy about 10 % extra of each colour.'}</p>`;
}
function printPanel(lang, { name = false } = {}) {
  const nb = lang === 'nb';
  return `<div class="printpanel">
<label>${nb ? 'Perlestørrelse (avstand mellom pinnene)' : 'Bead size (peg spacing)'} <select id="pr-pitch">${PITCHES.map((p) => `<option value="${p.mm}">${esc(nb ? p.label.replace('mm –', 'mm –') : p.label)}</option>`).join('')}</select></label>
<label>${nb ? 'Papir' : 'Paper'} <select id="pr-paper"><option value="a4">A4</option><option value="letter">US Letter</option></select></label>
<label>${nb ? 'Utskrift' : 'Print style'} <select id="pr-style"><option value="beads-sym">${nb ? 'Fargeperler med symboler' : 'Colour beads with symbols'}</option><option value="beads">${nb ? 'Bare fargeperler' : 'Colour beads only'}</option><option value="symbols">${nb ? 'Bare symboler (sparer blekk)' : 'Symbols only (saves ink)'}</option></select></label>
<div class="buttons"><button type="button" class="btn primary" id="btn-print">${nb ? 'Skriv ut i 1:1' : 'Print at 1:1 scale'}</button>${name ? '' : `<button type="button" class="btn" id="btn-chart">${nb ? 'Vis hele rutenettet' : 'Show full chart'}</button>`}</div>
<p class="small muted">${nb ? 'Velg 100 % / «Faktisk størrelse» i utskriftsvinduet. Arket kan ligge under et gjennomsiktig perlebrett. Velg «Lagre som PDF» for å få en PDF.' : 'Choose 100 % / “Actual size” in the print dialog. The sheet can go under a clear pegboard. Choose “Save as PDF” to keep a PDF.'}</p>
</div>`;
}
const viewerBox = (lang) => `<div id="viewer" class="viewer" hidden><div class="viewer-tools"><button type="button" class="btn small" data-zoom="-1" aria-label="Zoom out">−</button><button type="button" class="btn small" data-zoom="1" aria-label="Zoom in">+</button><select data-style aria-label="Style"><option value="both">${lang === 'nb' ? 'Farge og symbol' : 'Colour and symbols'}</option><option value="beads">${lang === 'nb' ? 'Perler' : 'Beads'}</option><option value="symbols">${lang === 'nb' ? 'Symboler' : 'Symbols'}</option></select></div><div class="viewer-canvas"></div></div>`;

const twemojiCredit = (cp) => `Based on Twemoji ${cp.toUpperCase()} by Twitter, Inc. and other contributors (CC BY 4.0), redrawn as a bead grid and changed by PatternGrids.`;
const creditFor = (m) => (m.src.startsWith('twemoji:') ? twemojiCredit(m.src.slice(8)) : 'Original design by PatternGrids.');
const creditHTML = (m, lang) => (m.src.startsWith('twemoji:')
  ? (lang === 'nb' ? `Bygger på Twemoji ${esc(m.src.slice(8).toUpperCase())} av Twitter, Inc. og andre bidragsytere, <a href="https://creativecommons.org/licenses/by/4.0/" rel="license">CC BY 4.0</a>. Tegnet om til perlerutenett og endret av PatternGrids. <a href="/licenses/">Lisenser</a>.` : `Based on <a href="https://github.com/jdecked/twemoji">Twemoji</a> ${esc(m.src.slice(8).toUpperCase())} by Twitter, Inc. and other contributors, licensed <a href="https://creativecommons.org/licenses/by/4.0/" rel="license">CC BY 4.0</a>. Redrawn as a bead grid and changed by PatternGrids. <a href="/licenses/">Licences</a>.`)
  : (lang === 'nb' ? 'Tegnet perle for perle av PatternGrids.' : 'Drawn bead by bead by PatternGrids.'));

const beadCard = (m, lang) => { const { w, h } = size(m.rows); const href = lang === 'nb' ? `/no/perlemonstre/${noSlug(m)}/` : `/bead-patterns/${m.slug}/`; return `<a class="card" href="${href}"><img src="/img/beads/${m.slug}.png" alt="" width="${(w + 2) * 12}" height="${(h + 2) * 12}" loading="lazy"><b>${esc(lang === 'nb' ? m.no : m.name)}</b><span>${w} × ${h} · ${total(m.rows)} ${lang === 'nb' ? 'perler' : 'beads'}</span></a>`; };
// {{slug}} in category texts becomes the real size, bead count and colour count of that motif.
const fillFacts = (html, lang) => html.replace(/\{\{([\w-]+)\}\}/g, (_, slug) => { const { rows } = MOTIF_BY[slug]; const { w, h } = size(rows); const c = beadList(rows, 'hama-midi').length; return lang === 'nb' ? `${w} × ${h}, ${total(rows)} perler i ${c} farger` : `${w} × ${h}, ${total(rows)} beads in ${c} colours`; });

for (const m of MOTIFS) checkMotif(m);
// ---------------------------------------------------------------- bead previews
for (const m of MOTIFS) await writeBin(`img/beads/${m.slug}.png`, gridPNG(m.rows, refHex, { cell: 12 }));

// ---------------------------------------------------------------- bead pattern pages
const catOf = (id) => BEAD_CATS.find((c) => c.id === id);
for (const lang of ['en', 'nb']) {
  const nb = lang === 'nb';
  for (const m0 of MOTIFS) {
    const m = MOTIF_BY[m0.slug];
    const { w, h } = size(m.rows);
    const n = total(m.rows);
    const lists = brandLists(m.rows);
    const colours = lists['hama-midi'].length;
    const cat = catOf(m.cats[0]);
    const siblings = MOTIFS.filter((x) => x.cats.includes(cat.id));
    const idx = siblings.findIndex((x) => x.slug === m.slug);
    const prev = siblings[(idx - 1 + siblings.length) % siblings.length], next = siblings[(idx + 1) % siblings.length];
    const similar = [...new Set([...(BEAD_RELATED[m.slug] || []).map((s) => MOTIF_BY[s]), ...siblings.slice(idx + 1), ...siblings.slice(0, idx)].map((x) => x.slug))].slice(0, 6).map((s) => MOTIF_BY[s]);
    const pEn = `/bead-patterns/${m.slug}/`, pNo = `/no/perlemonstre/${noSlug(m)}/`;
    const p = nb ? pNo : pEn;
    const name = nb ? m.no : m.name;
    const catUrl = nb ? `/no/perlemonstre/${cat.no}/` : `/bead-patterns/${cat.id}/`;
    const crumbs = nb ? [['PatternGrids', '/no/'], ['Perlemønstre', '/no/perlemonstre/'], [cat.noName, catUrl], [name, p]] : [['PatternGrids', '/'], ['Bead patterns', '/bead-patterns/'], [cat.name, catUrl], [name, p]];
    const title = nb ? `${name} – perlemønster i 1:1 med perleliste (${w}×${h})` : `${name} Perler Bead Pattern – Free 1:1 Printable (${w}×${h})`;
    const desc = nb ? `Gratis perlemønster: ${lowerFirst(name)}, ${w} × ${h} perler, ${n} perler i ${colours} farger. Skriv ut i 1:1 eller lagre som PDF, med fargekoder og antall for Hama, Perler og Artkal.`
      : `Free ${lowerFirst(name)} Perler bead pattern, ${w} × ${h}: ${n} beads in ${colours} colours. Print the chart at 1:1 or save it as a PDF, with colour counts for Hama, Perler and Artkal.`;
    const sizes = nb
      ? `<ul class="facts"><li>Ferdig størrelse med midiperler (5 mm): <b>${cmNo(w * 5)} × ${cmNo(h * 5)} cm</b></li><li>Med miniperler (2,6 mm): <b>${cmNo(w * 2.6)} × ${cmNo(h * 2.6)} cm</b></li><li>Får plass på ett stort firkantet brett (29 × 29)</li></ul>`
      : `<ul class="facts"><li>Finished size with 5 mm beads: <b>${cm(w * 5)} × ${cm(h * 5)} cm</b> (${inch(w * 5)} × ${inch(h * 5)} in)</li><li>With 2.6 mm mini beads: <b>${cm(w * 2.6)} × ${cm(h * 2.6)} cm</b> (${inch(w * 2.6)} × ${inch(h * 2.6)} in)</li><li>Fits one large square pegboard (29 × 29)</li></ul>`;
    const body = `${crumbsHTML(crumbs, lang)}
<article class="pattern">
<header class="pattern-head"><h1>${esc(nb ? `${name} – perlemønster` : `${name} bead pattern`)}</h1><p class="lead">${esc(nb ? `${w} × ${h} perler · ${n} perler · ${colours} farger · mønster ${m.id}` : `${w} × ${h} beads · ${n} beads · ${colours} colours · pattern ${m.id}`)}</p>
<p class="free">${nb ? '<b>Gratis:</b> skriv ut i 1:1 eller lagre som PDF. Ingen registrering.' : '<b>Free chart:</b> print at 1:1 or save as a PDF. No sign-up.'}</p>
<ul class="counts" aria-label="${nb ? 'Perler per farge (Hama Midi)' : 'Beads per colour (Hama Midi)'}">${lists['hama-midi'].map((e) => `<li><span class="sw" style="background:${e.hex}"></span> ${esc(nb ? COLOUR_NO[e.name] || e.name : e.name)} <b>${e.count}</b></li>`).join('')}</ul></header>
<div class="pattern-grid">
<figure class="preview"><img src="/img/beads/${m.slug}.png" width="${(w + 2) * 12}" height="${(h + 2) * 12}" alt="${esc(nb ? `${name}: perlemønster, forhåndsvisning` : `${name} perler bead pattern preview`)}"><figcaption>${nb ? 'Forhåndsvisning. Hele rutenettet med symboler kommer i utskriften.' : 'Preview. The full chart with symbols is in the print.'}</figcaption></figure>
<div>${sizes}${printPanel(lang)}</div>
</div>
${viewerBox(lang)}
<section><h2>${nb ? 'Perleliste per merke' : 'Bead list by brand'}</h2>${brandTabs(lists, lang)}</section>
<section class="prose"><h2>${nb ? 'Tips' : 'Tips for this pattern'}</h2><p>${esc(nb ? TX.noTip(m) : m.tip)}</p>${nb ? TX.howToNo : TX.howToEn}</section>
<nav class="series" aria-label="${nb ? 'Flere i serien' : 'Series'}"><a href="${nb ? `/no/perlemonstre/${noSlug(prev)}/` : `/bead-patterns/${prev.slug}/`}">← ${esc(nb ? prev.no : prev.name)}</a><a href="${catUrl}">${esc(nb ? `Alle i ${cat.noName.toLowerCase()}` : `All ${cat.name.toLowerCase()}`)}</a><a href="${nb ? `/no/perlemonstre/${noSlug(next)}/` : `/bead-patterns/${next.slug}/`}">${esc(nb ? next.no : next.name)} →</a></nav>
<section><h2>${nb ? 'Lignende mønstre' : 'Similar patterns'}</h2><div class="cards">${similar.map((x) => beadCard(x, lang)).join('')}</div></section>
<p class="credit">${creditHTML(m, lang)}</p>
</article>`;
    const data = { kind: 'bead', id: m.id, title: nb ? `${name} – perlemønster` : `${name} bead pattern`, subtitle: `${w} × ${h} · ${n} ${nb ? 'perler' : 'beads'}`, url: SHOWN + p, credit: creditFor(m), rows: m.rows, colors: Object.fromEntries([...new Set(m.rows.join('').replace(/\./g, ''))].map((k) => [k, refHex(k)])), lists, brands: brandsLite, defaultBrand: 'hama-midi' };
    const ld = [crumbsLd(crumbs), { '@context': 'https://schema.org', '@type': 'ImageObject', contentUrl: `${BASE}/img/beads/${m.slug}.png`, name: title, description: desc, creditText: m.src.startsWith('twemoji:') ? 'PatternGrids, based on Twemoji (CC BY 4.0)' : 'PatternGrids', creator: { '@type': 'Organization', name: 'PatternGrids' }, license: `${BASE}/licenses/`, acquireLicensePage: `${BASE}/licenses/`, copyrightNotice: m.src.startsWith('twemoji:') ? 'Twemoji © Twitter, Inc. and other contributors, CC BY 4.0' : 'PatternGrids' }];
    await write(path.join(p.slice(1), 'index.html'), layout({ lang, title, description: desc, path: p, body, ld, pg: 'bead', data, alt: nb ? pEn : pNo, image: `/img/beads/${m.slug}.png` }), { alt: nb ? pEn : pNo });
  }
  // categories
  for (const c of BEAD_CATS) {
    const list = MOTIFS.filter((m) => m.cats.includes(c.id));
    const pEn = `/bead-patterns/${c.id}/`, pNo = `/no/perlemonstre/${c.no}/`, p = nb ? pNo : pEn;
    const crumbs = nb ? [['PatternGrids', '/no/'], ['Perlemønstre', '/no/perlemonstre/'], [c.noName, p]] : [['PatternGrids', '/'], ['Bead patterns', '/bead-patterns/'], [c.name, p]];
    const tn = c.titleCount?.[nb ? 'no' : 'en'] ?? list.length; // titleCount keeps an indexed title unchanged when motifs are added
    const title = nb ? `${c.noName}: ${tn} gratis perlemønstre i 1:1` : `${c.name} Perler Bead Patterns – ${tn} Free 1:1 Printables`;
    const desc = c.desc ? c.desc[nb ? 'no' : 'en'](list.length) : nb ? `${list.length} gratis perlemønstre (${c.noName.toLowerCase()}) som skrives ut i riktig størrelse for perlebrettet, med perleliste for Hama, Perler og Artkal.` : `${list.length} free ${c.name.toLowerCase()} fuse bead patterns that print at the true size of your pegboard, each with a bead list for Hama, Perler and Artkal.`;
    const body = `${crumbsHTML(crumbs, lang)}<header class="page-head"><h1>${esc(nb ? `Perlemønstre: ${c.noName.toLowerCase()}` : `${c.name} bead patterns`)}</h1><p class="lead">${esc(nb ? c.noIntro : c.intro)}</p></header>
<div class="cards">${list.map((m) => beadCard(m, lang)).join('')}</div>
${c.more ? `<section class="prose">${fillFacts(nb ? c.more.no : c.more.en, lang)}</section>` : ''}<section class="prose">${nb ? TX.catFootNo : TX.catFootEn}</section>`;
    await write(path.join(p.slice(1), 'index.html'), layout({ lang, title, description: desc, path: p, body, ld: [crumbsLd(crumbs), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, numberOfItems: list.length }], alt: nb ? pEn : pNo }), { alt: nb ? pEn : pNo });
  }
  // bead hub
  {
    const pEn = '/bead-patterns/', pNo = '/no/perlemonstre/', p = nb ? pNo : pEn;
    const crumbs = nb ? [['PatternGrids', '/no/'], ['Perlemønstre', p]] : [['PatternGrids', '/'], ['Bead patterns', p]];
    const body = `${crumbsHTML(crumbs, lang)}<header class="page-head"><h1>${nb ? 'Perlemønstre som skrives ut i riktig størrelse' : 'Bead patterns that print at the size of your pegboard'}</h1><p class="lead">${nb ? `${MOTIFS.length} gratis mønstre for Hama, Perler og Artkal. Hvert mønster skrives ut i 1:1, så arket kan ligge rett under et gjennomsiktig perlebrett, og har perleliste for hvert merke.` : `${MOTIFS.length} free patterns for Hama, Perler and Artkal beads. Every pattern prints at 1:1, so the sheet can sit right under a clear pegboard, and comes with a bead list for each brand.`}</p></header>
${BEAD_CATS.map((c) => { const list = MOTIFS.filter((m) => m.cats.includes(c.id)); return `<section><h2><a href="${nb ? `/no/perlemonstre/${c.no}/` : `/bead-patterns/${c.id}/`}">${esc(nb ? c.noName : c.name)}</a> <small>${list.length}</small></h2><div class="cards">${list.slice(0, 6).map((m) => beadCard(m, lang)).join('')}</div></section>`; }).join('')}
<section class="prose">${nb ? TX.hubNo : TX.hubEn}</section>`;
    const hubN = 98; // kept as indexed; the lead text shows the live count
    await write(path.join(p.slice(1), 'index.html'), layout({ lang, title: nb ? `Perlemønstre – ${hubN} gratis mønstre i 1:1 med perleliste` : `Free Perler Bead Patterns – ${hubN} Printables at True 1:1 Scale`, description: nb ? 'Gratis perlemønstre for Hama, Perler og Artkal som skrives ut i riktig størrelse, med perleliste per merke: dyr, mat, jul, påske og halloween.' : 'Free fuse bead patterns for Hama, Perler and Artkal that print at the true size of your pegboard, with a bead list per brand: animals, food, Christmas, Easter and Halloween.', path: p, body, ld: [crumbsLd(crumbs)], alt: nb ? pEn : pNo }), { alt: nb ? pEn : pNo });
  }
}

// ---------------------------------------------------------------- alphabet
const ALPHA_FILL = 'R';
const alphaRows = (font, text) => textRows(text, FONTS[font], { fill: ALPHA_FILL, border: 'none', spacing: 2, lineGap: 2 });
const upperText = 'ABCDEFG\nHIJKLMN\nOPQRSTU\nVWXYZ';
const lowerText = 'abcdefg\nhijklmn\nopqrstu\nvwxyz';
const numText = '01234\n56789';
const hasLower = (f) => FONTS[f].glyphs.a && FONTS[f].glyphs.a[1] !== FONTS[f].glyphs.A[1];
function letterData(rows, title, p, lang) {
  const lists = brandLists(rows);
  return { kind: 'alphabet', id: 'PG-A', title, subtitle: `${size(rows).w} × ${size(rows).h}`, url: SHOWN + p, credit: 'Letters drawn from pixel fonts under the SIL Open Font License; see /licenses/.', rows, colors: { [ALPHA_FILL]: refHex(ALPHA_FILL) }, lists, brands: brandsLite, defaultBrand: 'hama-midi' };
}
async function alphaPage({ lang, p, alt, title, h1, lead, rows, img, crumbs, extra = '', desc }) {
  await writeBin(img.slice(1), gridPNG(rows, refHex, { cell: 8 }));
  const { w, h } = size(rows);
  const lists = brandLists(rows);
  const body = `${crumbsHTML(crumbs, lang)}<article class="pattern"><header class="pattern-head"><h1>${esc(h1)}</h1><p class="lead">${esc(lead)}</p></header>
<div class="pattern-grid"><figure class="preview"><img src="${img}" alt="${esc(h1)}" width="${(w + 2) * 8}" height="${(h + 2) * 8}"></figure><div>${printPanel(lang)}</div></div>${viewerBox(lang)}
<section><h2>${lang === 'nb' ? 'Perleliste' : 'Bead list'}</h2>${brandTabs(lists, lang)}</section>${extra}</article>`;
  await write(path.join(p.slice(1), 'index.html'), layout({ lang, title, description: desc, path: p, body, ld: [crumbsLd(crumbs)], pg: 'alphabet', data: letterData(rows, h1, p, lang), alt, image: img }), { alt });
}
for (const f of FONT_ORDER) {
  const fi = FONT_INFO[f];
  await alphaPage({ lang: 'en', p: `/alphabet/${f}/`, title: `${fi.name} Alphabet in Perler Beads – Free A–Z Pattern, 1:1 Printable`, desc: `The whole alphabet A–Z in ${fi.name.toLowerCase()} as a fuse bead pattern. ${fi.desc}`, h1: `${fi.name}: A–Z in beads`, lead: fi.desc, rows: alphaRows(f, upperText), img: `/img/alphabet/${f}-upper.png`, crumbs: [['PatternGrids', '/'], ['Alphabet', '/alphabet/'], [fi.name, `/alphabet/${f}/`]], extra: TX.alphaFootEn(f, hasLower(f)) });
  if (hasLower(f)) await alphaPage({ lang: 'en', p: `/alphabet/${f}/lowercase/`, title: `${fi.name} Lower-case Alphabet in Perler Beads – Free Pattern`, desc: `Lower-case letters a–z in ${fi.name.toLowerCase()} as a fuse bead pattern that prints at 1:1.`, h1: `${fi.name}: a–z in beads`, lead: `Lower-case letters to go with the capitals. ${fi.desc}`, rows: alphaRows(f, lowerText), img: `/img/alphabet/${f}-lower.png`, crumbs: [['PatternGrids', '/'], ['Alphabet', '/alphabet/'], [fi.name, `/alphabet/${f}/`], ['Lower case', `/alphabet/${f}/lowercase/`]] });
}
await alphaPage({ lang: 'en', p: '/alphabet/numbers/', title: 'Numbers 0–9 in Perler Beads – Free Printable Number Patterns', desc: 'Numbers 0 to 9 as fuse bead patterns in five pixel styles, printable at 1:1 for Hama, Perler and Artkal pegboards.', h1: 'Numbers 0–9 in beads', lead: 'Digits for ages, house numbers, scores and dates, in block style. The other styles are on the alphabet pages.', rows: alphaRows('block', numText), img: '/img/alphabet/numbers.png', crumbs: [['PatternGrids', '/'], ['Alphabet', '/alphabet/'], ['Numbers', '/alphabet/numbers/']], extra: TX.numbersFootEn });
// letter pages
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
for (const L of LETTERS) {
  const p = `/alphabet/letter-${L.toLowerCase()}/`;
  const rows = textRows(FONT_ORDER.filter((f) => FONTS[f].glyphs[L]).map((f) => L + (hasLower(f) ? ' ' + L.toLowerCase() : '')).join('\n'), FONTS.block, { fill: ALPHA_FILL, border: 'none' });
  // one row per font, each in its own font
  const blocks = []; for (const f of FONT_ORDER) { const r = textRows(L + (hasLower(f) ? ' ' + L.toLowerCase() : ''), FONTS[f], { fill: ALPHA_FILL, border: 'none', spacing: 2 }); if (r.length) blocks.push([f, r]); }
  const W = Math.max(...blocks.map(([, r]) => r[0].length));
  const all = []; blocks.forEach(([, r], i) => { if (i) all.push('.'.repeat(W), '.'.repeat(W)); for (const row of r) all.push(row.padEnd(W, '.')); });
  void rows;
  const starts = MOTIFS.filter((m) => m.name.toUpperCase().startsWith(L)).slice(0, 6);
  const extra = `<section class="prose"><h2>The letter ${L} in five styles</h2><table class="facts-table"><thead><tr><th>Style</th><th>Capital ${L}</th>${'<th>Lower case</th>'}</tr></thead><tbody>${blocks.map(([f]) => { const cap = textRows(L, FONTS[f], { fill: 'R', border: 'none' }); const low = hasLower(f) ? textRows(L.toLowerCase(), FONTS[f], { fill: 'R', border: 'none' }) : []; const sz = (r) => (r.length ? `${r[0].length} × ${r.length}, ${total(r)} beads` : '–'); return `<tr><td><a href="/alphabet/${f}/">${FONT_INFO[f].name}</a></td><td>${sz(cap)}</td><td>${sz(low)}</td></tr>`; }).join('')}</tbody></table>
<p>Print the sheet and lay it under a clear pegboard, or make a whole word in the <a href="/name-maker/">name maker</a>. ${starts.length ? `Patterns that start with ${L}: ${starts.map((m) => `<a href="/bead-patterns/${m.slug}/">${esc(m.name.toLowerCase())}</a>`).join(', ')}.` : ''}</p></section>
<nav class="series"><a href="/alphabet/letter-${(LETTERS[(LETTERS.indexOf(L) + 25) % 26]).toLowerCase()}/">← ${LETTERS[(LETTERS.indexOf(L) + 25) % 26]}</a><a href="/alphabet/">Alphabet</a><a href="/alphabet/letter-${(LETTERS[(LETTERS.indexOf(L) + 1) % 26]).toLowerCase()}/">${LETTERS[(LETTERS.indexOf(L) + 1) % 26]} →</a></nav>`;
  await alphaPage({ lang: 'en', p, title: `Letter ${L} Perler Bead Pattern – ${L} in 5 Pixel Fonts, 1:1 Printable`, desc: `The letter ${L} as a fuse bead pattern in five pixel styles, capital and lower case, with bead counts. Prints at the true size of Hama, Perler and Artkal pegboards.`, h1: `Letter ${L} in beads`, lead: `Capital and lower-case ${L} in five styles, from 5 to 15 beads high.`, rows: all, img: `/img/alphabet/letter-${L.toLowerCase()}.png`, crumbs: [['PatternGrids', '/'], ['Alphabet', '/alphabet/'], [`Letter ${L}`, p]], extra });
}
// alphabet hub (en + no)
for (const lang of ['en', 'nb']) {
  const nb = lang === 'nb';
  const p = nb ? '/no/bokstaver/' : '/alphabet/', alt = nb ? '/alphabet/' : '/no/bokstaver/';
  const crumbs = nb ? [['PatternGrids', '/no/'], ['Bokstaver', p]] : [['PatternGrids', '/'], ['Alphabet', p]];
  for (const f of FONT_ORDER) await writeBin(`img/alphabet/${f}-sample.png`, gridPNG(textRows(f === 'small' ? 'ABC 123' : 'Abc 123', FONTS[f], { fill: 'R', border: 'none', spacing: 1 }), refHex, { cell: 8 }));
  const body = `${crumbsHTML(crumbs, lang)}<header class="page-head"><h1>${nb ? 'Bokstaver og tall i perler' : 'Alphabet and numbers in beads'}</h1><p class="lead">${nb ? 'Hele alfabetet i fem pikselskrifter, fra 5 til 15 perler høye. Alle skrives ut i 1:1 for perlebrettet, med perleliste. Vil du lage et navn? Bruk <a href="/no/navn/">navnemakeren</a>.' : 'The whole alphabet in five pixel fonts, from 5 to 15 beads high. Everything prints at 1:1 for your pegboard, with a bead list. Making a name? Use the <a href="/name-maker/">name maker</a>.'}</p></header>
<div class="fonts">${FONT_ORDER.map((f) => `<a class="fontcard" href="/alphabet/${f}/"><img src="/img/alphabet/${f}-sample.png" alt="" loading="lazy"><b>${esc(nb ? FONT_INFO[f].no : FONT_INFO[f].name)}</b><span>${esc(FONT_INFO[f].desc)}</span></a>`).join('')}</div>
<section><h2>${nb ? 'Enkeltbokstaver' : 'Single letters'}</h2><p class="letters">${[...LETTERS].map((L) => `<a href="/alphabet/letter-${L.toLowerCase()}/">${L}</a>`).join('')}<a href="/alphabet/numbers/">0–9</a></p></section>
<section class="prose">${nb ? TX.alphaHubNo : TX.alphaHubEn}</section>`;
  await write(path.join(p.slice(1), 'index.html'), layout({ lang, title: nb ? 'Bokstaver i perler – alfabet og tall som perlemønster i 1:1' : 'Perler Bead Alphabet – Free Letter and Number Patterns in 5 Fonts', description: nb ? 'Gratis perlemønstre for hele alfabetet og tallene 0–9 i fem pikselskrifter, med ÆØÅ i navnemakeren. Skrives ut i riktig størrelse.' : 'Free fuse bead alphabet patterns: A–Z, a–z and 0–9 in five pixel fonts, printable at the true size of your pegboard with bead counts.', path: p, body, ld: [crumbsLd(crumbs)], alt }), { alt });
}

// ---------------------------------------------------------------- name maker (en + no)
for (const lang of ['en', 'nb']) {
  const nb = lang === 'nb';
  const p = nb ? '/no/navn/' : '/name-maker/', alt = nb ? '/name-maker/' : '/no/navn/';
  const crumbs = nb ? [['PatternGrids', '/no/'], ['Navn i perler', p]] : [['PatternGrids', '/'], ['Name maker', p]];
  const COLS = [['R', nb ? 'Rød' : 'Red'], ['B', nb ? 'Blå' : 'Blue'], ['K', nb ? 'Svart' : 'Black'], ['P', nb ? 'Rosa' : 'Pink'], ['V', nb ? 'Lilla' : 'Purple'], ['G', nb ? 'Grønn' : 'Green'], ['Y', nb ? 'Gul' : 'Yellow'], ['O', nb ? 'Oransje' : 'Orange'], ['T', nb ? 'Turkis' : 'Turquoise'], ['N', nb ? 'Brun' : 'Brown'], ['W', nb ? 'Hvit' : 'White'], ['A', nb ? 'Grå' : 'Grey']];
  const opt = (sel) => COLS.map(([k, n]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${n}</option>`).join('');
  const body = `${crumbsHTML(crumbs, lang)}<header class="page-head"><h1>${nb ? 'Navn i perler' : 'Name maker: any name in beads'}</h1><p class="lead">${nb ? 'Skriv et navn eller et ord og få et perlemønster som skrives ut i riktig størrelse, med perleliste. Æ, Ø og Å er med.' : 'Type a name or a word and get a bead pattern that prints at the true size of your pegboard, with a bead list for your brand.'}</p></header>
<div class="maker">
<form id="nm-form" class="maker-form" onsubmit="return false">
<label>${nb ? 'Tekst (opptil 6 linjer)' : 'Text (up to 6 lines)'}<textarea id="nm-text" rows="2" maxlength="120">${nb ? 'Ida' : 'Emma'}</textarea></label>
<p><button type="button" class="btn small" id="btn-heart">${nb ? 'Sett inn ♥' : 'Add ♥'}</button></p>
<label>${nb ? 'Skrift' : 'Letters'}<select id="nm-font">${FONT_ORDER.map((f) => `<option value="${f}">${esc(nb ? FONT_INFO[f].no : FONT_INFO[f].name)}</option>`).join('')}</select></label>
<label class="check"><input type="checkbox" id="nm-upper"> ${nb ? 'Bare store bokstaver' : 'Capitals only'}</label>
<label>${nb ? 'Bokstavfarge' : 'Letter colour'}<select id="nm-fill">${opt('R')}</select></label>
<label>${nb ? 'Kant' : 'Border'}<select id="nm-border"><option value="outline">${nb ? 'Kontur rundt bokstavene (holder dem sammen)' : 'Outline around the letters (keeps them in one piece)'}</option><option value="box">${nb ? 'Skilt med bakgrunn' : 'Sign with background'}</option><option value="none">${nb ? 'Ingen (løse bokstaver)' : 'None (loose letters)'}</option></select></label>
<label>${nb ? 'Kantfarge' : 'Border colour'}<select id="nm-edge">${opt('K')}</select></label>
<label>${nb ? 'Bakgrunn (for skilt)' : 'Background (for a sign)'}<select id="nm-back">${opt('W')}</select></label>
<label>${nb ? 'Perlemerke for perlelisten' : 'Brand for the bead list'}<select id="nm-brand">${BRANDS.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></label>
</form>
<div class="maker-out"><div id="nm-preview" class="nm-preview"></div><p id="nm-info" class="small"></p>
<table class="nm-list"><tbody id="nm-list"></tbody></table>
${printPanel(lang, { name: true })}
<p><button type="button" class="btn" id="btn-link">${nb ? 'Kopier lenke til mønsteret' : 'Copy link to this pattern'}</button></p>
<details class="classpack"><summary>${nb ? 'Til hele klassen: ett ark per elev' : 'For the whole class: one sheet per pupil'}</summary><label>${nb ? 'Ett navn per linje (maks 40)' : 'One name per line (max 40)'}<textarea id="nm-class" rows="6" placeholder="${nb ? 'Ida\nNoah\nSofie' : 'Emma\nLiam\nOlivia'}"></textarea></label><button type="button" class="btn" id="btn-class">${nb ? 'Skriv ut alle navnene' : 'Print all names'}</button><p class="small muted">${nb ? 'Navnene blir bare i nettleseren din og sendes ikke noe sted.' : 'The names stay in your browser and are not sent anywhere.'}</p></details>
</div></div>
<section class="prose">${nb ? TX.nameNo : TX.nameEn}</section>`;
  const data = { kind: 'name', id: 'PG-N', subtitle: nb ? 'Navn i perler' : 'Name in beads', url: SHOWN + p, credit: 'Letters from SIL OFL pixel fonts (Press Start 2P, Silkscreen, Jersey 10/15, Micro 5).' };
  await write(path.join(p.slice(1), 'index.html'), layout({ lang, title: nb ? 'Navn i perler – lag perlemønster med navn (gratis, 1:1)' : 'Perler Bead Name Maker – Free Name Patterns at 1:1 Scale', description: nb ? 'Lag et perlemønster med navnet ditt: velg skrift og farger, få perleliste for Hama, Perler eller Artkal og skriv ut i riktig størrelse. Ett ark per elev for hele klassen.' : 'Make a fuse bead pattern of any name: choose letters and colours, get a bead list for Hama, Perler or Artkal and print it at the true size of your pegboard. One sheet per pupil for the whole class.', path: p, body, ld: [crumbsLd(crumbs), { '@context': 'https://schema.org', '@type': 'WebApplication', name: nb ? 'Navn i perler' : 'Bead name maker', applicationCategory: 'DesignApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }], pg: 'name', data, alt }), { alt });
}

// ---------------------------------------------------------------- cross stitch
const STITCH = [];
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const dmcBy = Object.fromEntries(DMC.map(([c, n, h]) => [c, { code: c, name: n, hex: h }]));
const manifestOrder = JSON.parse(await readFile('tools/offline/art-manifest.json', 'utf8')).map((o) => o.slug);
for (const f of (await readdir('src/data/stitch')).sort((a, b) => manifestOrder.indexOf(a.replace('.json', '')) - manifestOrder.indexOf(b.replace('.json', '')))) {
  const s = JSON.parse(await readFile(path.join('src/data/stitch', f), 'utf8'));
  checkLicence(s); // build refuses works without an approved licence
  STITCH.push(s);
}
STITCH.forEach((s, i) => { s.id = 'PG-X' + String(i + 1).padStart(3, '0'); });
const SKEIN_STITCHES = 1800; // rule of thumb: one 8 m skein ≈ 1,800 full crosses on 14-count with 2 strands
const stitchCard = (s) => `<a class="card art" href="/cross-stitch/${s.slug}/"><img src="/img/stitch/${s.slug}.png" alt="" loading="lazy"><b>${esc(s.title)}</b><span>${esc(s.artist)} · ${s.w} × ${s.h}</span></a>`;
for (const s of STITCH) {
  const rows = []; for (let y = 0; y < s.h; y++) rows.push(s.cells.slice(y * s.w, (y + 1) * s.w));
  const cnt = {}; for (const ch of s.cells) if (ch !== '.') cnt[ch] = (cnt[ch] || 0) + 1;
  const key = s.dmc.map((code, i) => ({ ch: CHARS[i], code, name: dmcBy[code].name, hex: dmcBy[code].hex, count: cnt[CHARS[i]] || 0 })).filter((k) => k.count).sort((a, b) => b.count - a.count).map((k, i) => ({ ...k, symbol: SYMBOLS[i] }));
  const colorOf = (ch) => key.find((k) => k.ch === ch)?.hex || '#ffffff';
  await writeBin(`img/stitch/${s.slug}.png`, gridPNG(rows, colorOf, { cell: Math.max(2, Math.floor(360 / Math.max(s.w, s.h))), style: 'stitch', pad: 0, bg: '#f6f3ea' }));
  await writeBin(`data/stitch/${s.slug}.json`, Buffer.from(JSON.stringify({ w: s.w, h: s.h, cells: s.cells, key })));
  const stitches = key.reduce((a, k) => a + k.count, 0);
  const p = `/cross-stitch/${s.slug}/`;
  const crumbs = [['PatternGrids', '/'], ['Cross stitch', '/cross-stitch/'], [s.title, p]];
  const title = `${s.title} Cross Stitch Pattern – ${s.w}×${s.h}, ${key.length} DMC Colours, Free Chart`;
  const desc = `Free cross-stitch chart after ${s.artist}’s ${s.title} (${s.date}): ${s.w} × ${s.h} stitches, ${key.length} DMC colours, printable chart with symbols and a stitch-by-stitch progress tracker. Public-domain image from the ${s.museum}.`;
  const fabric = `<table class="facts-table" id="fabric-table"><thead><tr><th>Fabric</th><th>Design size</th><th>Cut size (+3 in each side)</th></tr></thead><tbody>${[[11, 'Aida 11'], [14, 'Aida 14'], [16, 'Aida 16'], [18, 'Aida 18'], [14, 'Evenweave 28 over 2']].map(([c, n]) => { const wi = s.w / c, hi = s.h / c; return `<tr><td>${n}</td><td>${(Math.round(wi * 10) / 10)} × ${(Math.round(hi * 10) / 10)} in (${Math.round(wi * 25.4) / 10} × ${Math.round(hi * 25.4) / 10} cm)</td><td>${Math.round((wi + 6) * 10) / 10} × ${Math.round((hi + 6) * 10) / 10} in</td></tr>`; }).join('')}</tbody></table>`;
  const related = STITCH.filter((x) => x.slug !== s.slug && (x.artist === s.artist || x.theme === s.theme)).slice(0, 6);
  const coll = STITCH_COLLECTIONS.filter((c) => c.match(s));
  const body = `${crumbsHTML(crumbs, 'en')}<article class="pattern">
<header class="pattern-head"><h1>${esc(s.title)} cross stitch pattern</h1><p class="lead">After ${esc(s.artist)}, ${esc(s.date)} · ${s.w} × ${s.h} stitches · ${key.length} DMC colours · ${fmt(stitches)} full crosses · chart ${s.id}</p></header>
<div class="compare"><figure><img src="/img/stitch/${s.slug}.png" alt="${esc(s.title)} cross stitch chart preview"><figcaption>Chart preview (${s.w} × ${s.h})</figcaption></figure><figure><img src="/img/art/${s.slug}.jpg" alt="${esc(s.title)} by ${esc(s.artist)}, the original" loading="lazy"><figcaption>The original, ${esc(s.museum)}</figcaption></figure></div>
<div class="printpanel stitch">
<label>Paper <select id="pr-paper"><option value="a4">A4</option><option value="letter">US Letter</option></select></label>
<label>Chart style <select id="pr-sstyle"><option value="symbols">Black-and-white symbols</option><option value="both">Colour with symbols</option></select></label>
<div class="buttons"><button type="button" class="btn primary" id="btn-print">Print the chart</button><button type="button" class="btn" id="btn-chart">Open chart and progress tracker</button></div>
<p class="small muted">The printed chart has 4 mm squares, a thick line every 10 stitches and numbered edges, with the colour key first. <span id="trk-resume" hidden><b>You have saved progress on this chart.</b></span></p>
</div>
<div id="viewer" class="viewer" hidden><div class="viewer-tools"><button type="button" class="btn small" data-zoom="-1" aria-label="Zoom out">−</button><button type="button" class="btn small" data-zoom="1" aria-label="Zoom in">+</button><select data-style aria-label="Style"><option value="both">Colour and symbols</option><option value="symbols">Symbols</option><option value="color">Colour</option></select><label class="check"><input type="checkbox" id="trk-on" checked> Tick off stitches (click or drag)</label><span id="trk-progress" class="small"></span><button type="button" class="btn small" id="trk-reset">Reset progress</button></div><p class="small muted">Click a colour in the key to show only that colour. Your progress is saved in this browser only.</p><div class="viewer-canvas"></div></div>
<section><h2>DMC colour key</h2><table class="key" id="key-table"><thead><tr><th>Symbol</th><th></th><th>DMC</th><th>Name</th><th class="num">Stitches</th><th class="num">Skeins*</th></tr></thead><tbody>${key.map((k) => `<tr data-ch="${k.ch}"><td class="sym">${k.symbol}</td><td><span class="sw" style="background:${k.hex}"></span></td><td>${k.code}</td><td>${esc(k.name)}</td><td class="num">${fmt(k.count)}</td><td class="num">${Math.max(1, Math.ceil(k.count / SKEIN_STITCHES))}</td></tr>`).join('')}</tbody></table>
<p class="small muted">* Estimate for 14-count Aida with two strands (about ${fmt(SKEIN_STITCHES)} full crosses per 8 m skein). DMC numbers are DMC’s own; the colours on screen are approximations.</p></section>
<section><h2>Fabric size</h2>${fabric}<p class="small"><a href="/cross-stitch/fabric-calculator/">Fabric calculator</a> for other counts and margins.</p></section>
<section class="prose"><h2>About the artwork</h2><p><b>${esc(s.fullTitle)}</b>, ${esc(s.artist)}, ${esc(s.date)}${s.medium ? `, ${esc(s.medium.toLowerCase())}` : ''}. ${esc(s.museum)}, <a href="${esc(s.objectUrl)}" rel="nofollow">object ${esc(s.objectId)}</a>.</p>
<p>The museum has released this image as public domain (${esc(s.licence)}). This chart is our own conversion; the museum is not involved in it. ${TX.stitchNote(s)}</p>
<p><a href="/cross-stitch/how-we-make-the-charts/">How we make the charts</a> – and why we publish only about half of the works we try.</p></section>
${coll.length ? `<p class="tags">${coll.map((c) => `<a href="/cross-stitch/${c.id}/">${esc(c.name)}</a>`).join('')}</p>` : ''}
<section><h2>More charts</h2><div class="cards">${related.map(stitchCard).join('')}</div></section>
</article>`;
  const data = { kind: 'stitch', id: s.id, slug: s.slug, title: `${s.title} – cross stitch`, subtitle: `After ${s.artist}, ${s.date} · ${s.w} × ${s.h} stitches · ${key.length} DMC colours`, url: SHOWN + p, credit: `Artwork: ${s.museum}, public domain. Chart: PatternGrids.`, json: `${BP}/data/stitch/${s.slug}.json` };
  const ld = [crumbsLd(crumbs), { '@context': 'https://schema.org', '@type': 'ImageObject', contentUrl: `${BASE}/img/stitch/${s.slug}.png`, name: `${s.title} cross stitch chart`, creditText: `PatternGrids, after ${s.artist} (${s.museum}, public domain)`, creator: { '@type': 'Organization', name: 'PatternGrids' }, license: `${BASE}/licenses/`, acquireLicensePage: `${BASE}/licenses/` }];
  await write(path.join(p.slice(1), 'index.html'), layout({ title, description: desc, path: p, body, ld, pg: 'stitch', data, image: `/img/stitch/${s.slug}.png` }));
}
// collections
for (const c of STITCH_COLLECTIONS) {
  const list = STITCH.filter(c.match);
  if (!list.length) continue;
  const p = `/cross-stitch/${c.id}/`;
  const crumbs = [['PatternGrids', '/'], ['Cross stitch', '/cross-stitch/'], [c.name, p]];
  const body = `${crumbsHTML(crumbs, 'en')}<header class="page-head"><h1>${esc(c.title)}</h1><p class="lead">${esc(c.intro)}</p></header><div class="cards">${list.map(stitchCard).join('')}</div><section class="prose">${TX.stitchFootEn}</section>`;
  await write(path.join(p.slice(1), 'index.html'), layout({ title: `${c.title.replace(/^./, (x) => x.toUpperCase())} – ${list.length} Free Charts with DMC Lists`, description: `${list.length} free ${c.title} from public-domain museum images, with DMC colour keys, printable charts and a progress tracker.`, path: p, body, ld: [crumbsLd(crumbs)] }));
}
// cross stitch hub
{
  const p = '/cross-stitch/';
  const crumbs = [['PatternGrids', '/'], ['Cross stitch', p]];
  const body = `${crumbsHTML(crumbs, 'en')}<header class="page-head"><h1>Free cross stitch patterns from public-domain art</h1><p class="lead">${STITCH.length} charts after Van Gogh, Monet, Hokusai, Hiroshige, Audubon, Redouté and others, from images the museums have released into the public domain. Each chart has a DMC key, fabric sizes, a printable chart and a progress tracker that remembers where you stopped.</p></header>
<p class="tags">${STITCH_COLLECTIONS.map((c) => `<a href="/cross-stitch/${c.id}/">${esc(c.name)} (${STITCH.filter(c.match).length})</a>`).join('')}</p>
<div class="cards">${STITCH.map(stitchCard).join('')}</div>
<section class="prose">${TX.stitchHubEn(STITCH.length)}</section>`;
  await write('cross-stitch/index.html', layout({ title: `Free Cross Stitch Patterns from Famous Art – ${STITCH.length} Charts with DMC Keys`, description: `${STITCH.length} free cross-stitch charts after Van Gogh, Monet, Hokusai, Audubon and more, from public-domain museum images, with DMC colour keys and a progress tracker.`, path: p, body, ld: [crumbsLd(crumbs)] }));
}
// method page
{
  const p = '/cross-stitch/how-we-make-the-charts/';
  const crumbs = [['PatternGrids', '/'], ['Cross stitch', '/cross-stitch/'], ['How we make the charts', p]];
  const settings = JSON.parse(await readFile('tools/offline/stitch-settings.json', 'utf8'));
  const tried = manifestOrder.length, rejected = Object.values(settings).filter((v) => v && v.skip).length;
  await write(path.join(p.slice(1), 'index.html'), layout({ title: 'How We Make Our Cross Stitch Charts from Public-Domain Art', description: 'The method behind our cross-stitch charts: colour reduction to DMC, removal of single “confetti” stitches, and a visual check of every chart. We publish only the ones that look good.', path: p, body: `${crumbsHTML(crumbs, 'en')}<article class="prose narrow">${TX.methodEn({ tried, rejected, published: STITCH.length })}</article>`, ld: [crumbsLd(crumbs)] }));
}
// fabric calculator
{
  const p = '/cross-stitch/fabric-calculator/';
  const crumbs = [['PatternGrids', '/'], ['Cross stitch', '/cross-stitch/'], ['Fabric calculator', p]];
  const body = `${crumbsHTML(crumbs, 'en')}<header class="page-head"><h1>Cross stitch fabric calculator</h1><p class="lead">How big will the finished piece be, and how much fabric should you cut? Enter the stitch count of your chart.</p></header>
<form id="fc-form" class="calc" onsubmit="return false"><label>Width (stitches)<input id="fc-w" type="number" min="1" value="120" inputmode="numeric"></label><label>Height (stitches)<input id="fc-h" type="number" min="1" value="90" inputmode="numeric"></label>
<label>Fabric count<select id="fc-count"><option value="11">11-count Aida</option><option value="14" selected>14-count Aida</option><option value="16">16-count Aida</option><option value="18">18-count Aida</option><option value="25">25-count evenweave</option><option value="28">28-count evenweave / linen</option><option value="32">32-count linen</option></select></label>
<label>Stitch over<select id="fc-over"><option value="1">1 thread (Aida)</option><option value="2">2 threads (evenweave, linen)</option></select></label>
<label>Margin per side (in)<input id="fc-margin" type="number" min="0" step="0.5" value="3"></label></form>
<div id="fc-out" class="calc-out" aria-live="polite"></div>
<section class="prose">${TX.fabricEn}</section>`;
  await write(path.join(p.slice(1), 'index.html'), layout({ title: 'Cross Stitch Fabric Calculator – Finished Size and Cut Size', description: 'Free cross-stitch fabric calculator: finished design size and cut size in inches and centimetres for Aida 11, 14, 16, 18 and evenweave or linen over two.', path: p, body, ld: [crumbsLd(crumbs)], pg: 'fabric' }));
}

// ---------------------------------------------------------------- pegboards guide (en + no)
for (const lang of ['en', 'nb']) {
  const nb = lang === 'nb';
  const p = nb ? '/no/perlebrett/' : '/pegboards/', alt = nb ? '/pegboards/' : '/no/perlebrett/';
  const crumbs = nb ? [['PatternGrids', '/no/'], ['Perlebrett', p]] : [['PatternGrids', '/'], ['Pegboards', p]];
  const body = `${crumbsHTML(crumbs, lang)}<article class="prose">${nb ? TX.pegNo(BRANDS) : TX.pegEn(BRANDS)}
<div class="printpanel"><label>${nb ? 'Perlestørrelse' : 'Bead size'} <select id="pr-pitch">${PITCHES.map((x) => `<option value="${x.mm}">${esc(x.label)}</option>`).join('')}</select></label><label>${nb ? 'Papir' : 'Paper'} <select id="pr-paper"><option value="a4">A4</option><option value="letter">US Letter</option></select></label><div class="buttons"><button type="button" class="btn primary" id="btn-print">${nb ? 'Skriv ut prøvestrimmel' : 'Print a test strip'}</button></div></div>
</article>`;
  await write(path.join(p.slice(1), 'index.html'), layout({ lang, title: nb ? 'Perlebrett: størrelser og perlemål for Hama, Perler og Artkal' : 'Pegboard Sizes and Bead Sizes: Hama, Perler and Artkal Compared', description: nb ? 'Hvor stor er en perle og et perlebrett? Perlemål, avstand mellom pinnene og antall pinner for Hama, Perler og Artkal, og hvordan du sjekker at utskriften er i 1:1.' : 'How big are fuse beads and pegboards? Bead diameter, peg spacing and peg counts for Hama, Perler and Artkal, and how to check that a printed pattern is at true 1:1 scale.', path: p, body, ld: [crumbsLd(crumbs)], pg: 'calib', data: { kind: 'calib', id: 'PG-T', title: nb ? 'Prøvestrimmel for perlebrett' : 'Pegboard test strip', subtitle: nb ? 'Svart perle for hver 10. pinne' : 'Black bead every 10th peg', url: SHOWN + p, credit: '' }, alt }), { alt });
}

// ---------------------------------------------------------------- home pages, about, licences, privacy, no hub
const popular = ['cat', 'unicorn', 'heart', 'strawberry', 'christmas-tree', 'pumpkin', 'panda', 'rainbow', 'dog', 'donut', 'penguin', 'snowflake'].map((s) => MOTIF_BY[s]).filter(Boolean);
// Seasonal block on the home pages, chosen by the build date: Christmas 1 Nov–23 Dec, Valentine’s Day 24 Dec–14 Feb.
const mmdd = (new Date().getMonth() + 1) * 100 + new Date().getDate();
const xmasOn = mmdd >= 1101 && mmdd <= 1223, valOn = mmdd >= 1224 || mmdd <= 214;
const xmasPick = ['woven-heart', 'christmas-bauble', 'gingerbread-house', 'santa-hat', 'wreath', 'christmas-tree', 'gingerbread', 'mitten'].map((s) => MOTIF_BY[s]).filter(Boolean);
const xmasN = MOTIFS.filter((m) => m.cats.includes('christmas')).length;
const xmasEn = xmasOn ? `<section><h2>Christmas bead patterns</h2><div class="cards">${xmasPick.map((m) => beadCard(m, 'en')).join('')}</div><p><a href="/bead-patterns/christmas/">All ${xmasN} Christmas patterns →</a> · <a href="/name-maker/?t=MERRY%20XMAS">Christmas greeting in beads →</a></p></section>` : '';
const xmasNo = xmasOn ? `<section><h2>Perlemønstre til jul</h2><div class="cards">${xmasPick.map((m) => beadCard(m, 'nb')).join('')}</div><p><a href="/no/perlemonstre/jul/">Alle ${xmasN} julemønstrene →</a> · <a href="/no/navn/?t=GOD%20JUL">God jul i perler →</a></p></section>` : '';
const valPick = ['i-love-you', 'teddy-with-heart', 'heart-with-arrow', 'rainbow-heart', 'candy-heart', 'heart-lock', 'small-hearts', 'rose'].map((s) => MOTIF_BY[s]).filter(Boolean);
const valN = MOTIFS.filter((m) => m.cats.includes('valentines')).length;
const valEn = valOn ? `<section><h2>Valentine’s Day bead patterns</h2><div class="cards">${valPick.map((m) => beadCard(m, 'en')).join('')}</div><p><a href="/bead-patterns/valentines/">All ${valN} Valentine’s Day patterns →</a> · <a href="/name-maker/?t=I%20%E2%99%A5%20YOU">I ♥ YOU in beads →</a></p></section>` : '';
const valNo = valOn ? `<section><h2>Perlemønstre til valentinsdagen</h2><div class="cards">${valPick.map((m) => beadCard(m, 'nb')).join('')}</div><p><a href="/no/perlemonstre/valentin/">Alle ${valN} hjerte- og valentinsmønstrene →</a> · <a href="/no/navn/?t=I%20%E2%99%A5%20YOU">I ♥ YOU i perler →</a></p></section>` : '';
{
  const body = `<section class="hero"><h1>Bead and cross-stitch patterns that print at the size you actually make them</h1><p class="lead">Every bead pattern prints at 1:1, so the sheet fits under your pegboard, and comes with a bead list for Hama, Perler and Artkal. The cross-stitch charts are made from public-domain paintings and prints, with DMC keys and a tracker that remembers your progress. Free, with no sign-up.</p>
<p class="buttons"><a class="btn primary" href="/bead-patterns/">Bead patterns</a><a class="btn" href="/name-maker/">Name maker</a><a class="btn" href="/cross-stitch/">Cross stitch from art</a></p></section>
${xmasEn}${valEn}<section><h2>Popular bead patterns</h2><div class="cards">${popular.map((m) => beadCard(m, 'en')).join('')}</div><p><a href="/bead-patterns/">All ${MOTIFS.length} bead patterns →</a></p></section>
<section class="split"><div><h2>Names and letters in beads</h2><p>Five pixel alphabets, from tiny 5-bead letters to 15-bead capitals. Type a name, choose colours and print one sheet per pupil for the whole class.</p><p><a href="/name-maker/">Name maker →</a> · <a href="/alphabet/">Alphabets →</a></p></div><div><img src="/img/alphabet/block-sample.png" alt="Block letters in beads" loading="lazy"></div></section>
<section><h2>Cross stitch after the great masters</h2><div class="cards">${STITCH.slice(0, 8).map(stitchCard).join('')}</div><p><a href="/cross-stitch/">All ${STITCH.length} charts →</a></p></section>
<section class="prose">${TX.homeEn}</section>`;
  await write('index.html', layout({ title: 'PatternGrids – Free Perler Bead Patterns at 1:1 Scale and Cross Stitch from Art', description: `Free fuse bead patterns that print at the true size of your pegboard, with bead lists for Hama, Perler and Artkal, a name maker, and ${STITCH.length} cross-stitch charts from public-domain art with DMC keys.`, path: '/', body, ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: BASE + '/', inLanguage: 'en' }], alt: '/no/' }), { alt: '/no/' });
}
{
  const body = `<section class="hero"><h1>Perlemønstre som skrives ut i riktig størrelse</h1><p class="lead">Alle perlemønstrene skrives ut i 1:1, så arket passer under perlebrettet, og har perleliste for Hama, Perler og Artkal. Gratis, uten innlogging. Passer for SFO, skolen og perlekvelden hjemme.</p>
<p class="buttons"><a class="btn primary" href="/no/perlemonstre/">Perlemønstre</a><a class="btn" href="/no/navn/">Navn i perler</a><a class="btn" href="/no/bokstaver/">Bokstaver</a></p></section>
${xmasNo}${valNo}<section><h2>Populære mønstre</h2><div class="cards">${popular.map((m) => beadCard(m, 'nb')).join('')}</div></section>
<section><h2>Temaer</h2><p class="tags">${BEAD_CATS.map((c) => `<a href="/no/perlemonstre/${c.no}/">${esc(c.noName)}</a>`).join('')}</p></section>
<section class="prose">${TX.homeNo(STITCH.length)}</section>`;
  await write('no/index.html', layout({ lang: 'nb', title: 'Perlemønstre i 1:1 med perleliste – gratis til utskrift | PatternGrids', description: `Gratis perlemønstre for Hama, Perler og Artkal som skrives ut i riktig størrelse for perlebrettet, med perleliste. ${MOTIFS.length} motiver, bokstaver og navn i perler.`, path: '/no/', body, ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: BASE + '/no/', inLanguage: 'nb' }], alt: '/' }), { alt: '/' });
  const kb = `${crumbsHTML([['PatternGrids', '/no/'], ['Korssting', '/no/korssting/']], 'nb')}<header class="page-head"><h1>Korssting fra kunst i det fri</h1><p class="lead">${STITCH.length} gratis korsstingsdiagrammer etter Van Gogh, Monet, Hokusai, Audubon og andre, laget fra bilder museene har frigitt. Diagrammene og fargelistene (DMC) er på engelsk.</p></header><div class="cards">${STITCH.map(stitchCard).join('')}</div><section class="prose">${TX.stitchNo}</section>`;
  await write('no/korssting/index.html', layout({ lang: 'nb', title: 'Korssting mønster gratis – diagrammer fra kjente malerier med DMC-garn', description: `${STITCH.length} gratis korsstingsmønstre etter Van Gogh, Monet, Hokusai og Audubon, med DMC-fargeliste, utskrift og avkrysning av sting.`, path: '/no/korssting/', body: kb, ld: [crumbsLd([['PatternGrids', '/no/'], ['Korssting', '/no/korssting/']])], alt: '/cross-stitch/' }), { alt: '/cross-stitch/' });
}
await write('about/index.html', layout({ title: 'About PatternGrids', description: 'Who makes PatternGrids, how the patterns are made, and why everything prints at 1:1.', path: '/about/', body: `<article class="prose narrow">${TX.aboutEn}</article>` }));
await write('privacy/index.html', layout({ title: 'Privacy – PatternGrids', description: 'PatternGrids uses no cookies and no accounts. What is stored in your browser and what is counted.', path: '/privacy/', body: `<article class="prose narrow">${TX.privacyEn(!!GOAT)}</article>` }));
{
  const twemojiUsed = MOTIFS.filter((m) => m.src.startsWith('twemoji:'));
  const body = `<article class="prose">${TX.licensesEn({ SOURCES, twemojiUsed, original: MOTIFS.length - twemojiUsed.length, FONTS, STITCH })}</article>`;
  await write('licenses/index.html', layout({ title: 'Licences and Credits – PatternGrids', description: 'Sources and licences for every bead motif, pixel font, colour list and public-domain artwork used on PatternGrids.', path: '/licenses/', body }));
}

// ---------------------------------------------------------------- 404, sitemap, robots
await write('404.html', layout({ title: 'Page not found – PatternGrids', description: 'Page not found.', path: '/404.html', body: '<article class="prose narrow"><h1>Page not found</h1><p>The page may have moved. Try the <a href="/bead-patterns/">bead patterns</a>, the <a href="/name-maker/">name maker</a> or the <a href="/cross-stitch/">cross-stitch charts</a>.</p></article>', noindex: true }), { sitemap: false });
const today = new Date().toISOString().slice(0, 10);
await writeFile(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.map((pg) => `<url><loc>${BASE}${pg.url}</loc><lastmod>${today}</lastmod>${pg.alt ? `<xhtml:link rel="alternate" hreflang="${pg.url.startsWith('/no/') ? 'en' : 'nb'}" href="${BASE}${pg.alt}"/><xhtml:link rel="alternate" hreflang="${pg.url.startsWith('/no/') ? 'nb' : 'en'}" href="${BASE}${pg.url}"/>` : ''}</url>`).join('\n')}\n</urlset>\n`);
await writeFile(path.join(OUT, 'robots.txt'), NOINDEX ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
await writeFile(path.join(OUT, 'indexnow.json'), JSON.stringify(pages.map((pg) => BASE + pg.url)));
if (!BP && process.env.SITE_DOMAIN) await writeFile(path.join(OUT, 'CNAME'), process.env.SITE_DOMAIN + '\n');
await writeFile(path.join(OUT, '.nojekyll'), '');
const byPart = (re) => pages.filter((x) => re.test(x.url)).length;
console.log(`Built ${pages.length} pages to ${OUT} (${BASE}) – bead patterns ${byPart(/^\/bead-patterns\/[^/]+\/$/) - BEAD_CATS.length}, alphabet ${byPart(/^\/alphabet\//)}, cross stitch ${byPart(/^\/cross-stitch\//)}, no ${byPart(/^\/no\//)}`);
