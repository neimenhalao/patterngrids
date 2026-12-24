// Licence matrix. The build refuses content whose source is not listed here as approved
// (commercial use allowed, no share-alike, no non-commercial clause).
export const SOURCES = [
  { id: 'twemoji', name: 'Twemoji (graphics)', url: 'https://github.com/jdecked/twemoji', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', attribution: true, commercial: true, approved: true,
    proof: 'LICENSE-GRAPHICS in jdecked/twemoji (CC BY 4.0), read 2026-11-30. Credit, licence link and a note that the work was changed are shown on each derived pattern page and printed on the sheet.', used: 'First drafts of most bead motifs (converted, then corrected bead by bead).' },
  { id: 'patterngrids', name: 'PatternGrids original drawings', url: '/', licence: 'Own work', licenceUrl: '/licenses/', attribution: false, commercial: true, approved: true, proof: 'Drawn by us bead by bead or from simple shapes in code (marked src: original in src/data/motifs.js).', used: 'Candy cane, candy corn, Easter egg, gingerbread man, stocking, witch hat, and the newer Christmas and Valentine’s motifs.' },
  { id: 'fonts', name: 'Pixel fonts: Press Start 2P, Silkscreen, Jersey 10, Jersey 15, Micro 5', url: 'https://github.com/google/fonts/tree/main/ofl', licence: 'SIL Open Font License 1.1', licenceUrl: 'https://openfontlicense.org/', attribution: true, commercial: true, approved: true,
    proof: 'OFL.txt in google/fonts for each font, read 2026-11-30. The fonts are not shipped; only bead bitmaps sampled from the glyph outlines are used.', used: 'Alphabets, numbers and the name maker.' },
  { id: 'beadcolors', name: 'BeadColors (bead colour codes and estimated RGB)', url: 'https://github.com/maxcleme/beadcolors', licence: 'MIT', licenceUrl: 'https://github.com/maxcleme/beadcolors/blob/master/LICENSE', attribution: true, commercial: true, approved: true, proof: 'LICENSE (MIT, © 2020 maxcleme), read 2026-11-30.', used: 'Hama, Perler and Artkal colour codes, names and screen colours.' },
  { id: 'craft-color-codes', name: 'craft-color-codes by MakeBead (DMC floss list)', url: 'https://makebead.com/', licence: 'CC BY 4.0 (data)', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', attribution: true, commercial: true, approved: true, proof: 'LICENSE-DATA.md in makebead/craft-color-codes, read 2026-11-30.', used: 'DMC floss numbers, names and estimated screen colours.' },
  { id: 'met', name: 'The Metropolitan Museum of Art, Open Access', url: 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', attribution: false, commercial: true, approved: true, proof: 'isPublicDomain = true per object in the Met Collection API, checked 2026-11-30.', used: 'Cross-stitch charts.' },
  { id: 'nga', name: 'National Gallery of Art, Washington, Open Access', url: 'https://www.nga.gov/artworks/free-images-and-open-access', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', attribution: false, commercial: true, approved: true, proof: 'openaccess = 1 per image in published_images.csv (github.com/NationalGalleryOfArt/opendata, CC0), checked 2026-11-30.', used: 'Cross-stitch charts.' },
  { id: 'rijks', name: 'Rijksmuseum, Amsterdam', url: 'https://www.rijksmuseum.nl/en/research/conduct-research/data', licence: 'Public Domain Mark 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/mark/1.0/', attribution: false, commercial: true, approved: true, proof: 'Rights statement on each object in the Rijksmuseum Linked Art data (data.rijksmuseum.nl), checked 2026-11-30. All works are dated before 1900.', used: 'Cross-stitch charts.' },
  { id: 'aic', name: 'Art Institute of Chicago', url: 'https://www.artic.edu/open-access/open-access-images', licence: 'CC0 1.0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', attribution: false, commercial: true, approved: false, proof: 'Licence is fine, but the image server refused automated downloads (HTTP 403) on 2026-11-30, so nothing from AIC is used yet.', used: 'Not used.' },
  { id: 'openmoji', name: 'OpenMoji', url: 'https://openmoji.org/', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', attribution: true, commercial: true, approved: false, proof: 'Share-alike would bind the whole site; excluded by policy.', used: 'Not used.' },
];
const OK = { met: 'met', nga: 'nga', rijks: 'rijks' };
export function checkLicence(s) {
  const src = SOURCES.find((x) => x.id === OK[s.museumId]);
  if (!src || !src.approved) throw new Error(`Licence gate: ${s.slug} comes from an unapproved source (${s.museumId})`);
  if (!(s.endYear < 1900) && !/CC0|Public Domain/i.test(s.licence)) throw new Error(`Licence gate: ${s.slug} is not pre-1900 and not marked CC0/PD`);
  if (!s.proof || !s.objectUrl) throw new Error(`Licence gate: ${s.slug} lacks proof or object URL`);
}
export function checkMotif(m) {
  if (m.src === 'original') return;
  if (!m.src.startsWith('twemoji:')) throw new Error(`Licence gate: motif ${m.slug} has unknown source ${m.src}`);
}
