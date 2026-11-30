// Bead brands, bead sizes and pegboards, and how the motif palette maps to each brand.
// Brand names are used descriptively only (which beads a pattern works with). Colour codes are facts;
// RGB values are community estimates (maxcleme/beadcolors, MIT).
import BEADS from '../data/beadcolors.js';
import { PALETTE } from '../data/palette.js';
import { hexToRgb, rgbToLab, nearest } from './color.js';

// pitch = distance between peg centres in mm (what 1:1 printing uses).
// pegs  = pegs per side on the brand's large square pegboard.
// See /pegboards/ for sources and the measuring method. Values marked "measure" are the least certain.
export const BRANDS = [
  { id: 'hama-midi', name: 'Hama Midi', short: 'Hama', size: 'midi', bead: 5, pitch: 5, pegs: 29, board: 'Large square pegboard (no. 234), 29 × 29 pegs, about 14.5 cm' },
  { id: 'perler', name: 'Perler', short: 'Perler', size: 'midi', bead: 5, pitch: 5, pegs: 29, board: 'Large square pegboard, 29 × 29 pegs, 5.7 in (14.5 cm)' },
  { id: 'artkal-s', name: 'Artkal S (5 mm)', short: 'Artkal S', size: 'midi', bead: 5, pitch: 5, pegs: 29, board: 'Large square pegboard for 5 mm beads, 29 × 29 pegs' },
  { id: 'hama-mini', name: 'Hama Mini', short: 'Hama Mini', size: 'mini', bead: 2.5, pitch: 2.5, pegs: 57, board: 'Mini large square pegboard (no. 593), 57 × 57 pegs, 14 × 14 cm' },
  { id: 'perler-mini', name: 'Perler Mini', short: 'Perler Mini', size: 'mini', bead: 2.6, pitch: 2.6, pegs: 57, board: 'Mini Beads large pegboard, 5.875 in (14.9 cm); measure the peg spacing before a large project' },
  { id: 'artkal-c', name: 'Artkal C (2.6 mm)', short: 'Artkal C', size: 'mini', bead: 2.6, pitch: 2.6, pegs: 57, board: 'Mini bead pegboard for 2.6 mm beads; measure the peg spacing before a large project' },
];
export const brandById = Object.fromEntries(BRANDS.map((b) => [b.id, b]));

// Print pitches offered in the print dialog (mm between peg centres).
export const PITCHES = [
  { id: '5', mm: 5, label: '5 mm – Hama Midi, Perler, Artkal S/R, Nabbi' },
  { id: '2.6', mm: 2.6, label: '2.6 mm – Perler Mini, Artkal C/A' },
  { id: '2.5', mm: 2.5, label: '2.5 mm – Hama Mini' },
  { id: '10', mm: 10, label: '10 mm – Hama Maxi, Perler Biggie' },
];

// Manual choices where the nearest colour by RGB estimate is not the bead people would use.
export const OVERRIDES = {
  perler: { H01: '80-19001', H18: '80-19018', H05: '80-19005', H03: '80-19003', H04: '80-19004', H08: '80-19008', H10: '80-19010', H12: '80-19012', H17: '80-19017', H02: '80-19002', H20: '80-19020', H21: '80-19021', H60: '80-19057', H48: '80-19079', H07: '80-19007' },
  'artkal-s': { H01: 'S01', H18: 'S13', H20: 'S15', H21: 'S17', H12: 'S16', H22: 'S85', H30: 'S38' },
  'perler-mini': { H01: '80-19001', H18: '80-19018', H05: '80-19005', H03: '80-19003', H20: '80-19021', H21: '80-19021', H12: '80-19012', H101: '80-19061', H48: '80-19079', H07: '80-19007', H04: '80-19004', H60: '80-19057' },
  'artkal-c': { H01: 'C01', H02: 'C47', H18: 'C02', H20: 'C30', H21: 'C31', H22: 'C78', H12: 'C32' },
};

const labOf = (h) => rgbToLab(hexToRgb(h));
export const COLORS = Object.fromEntries(Object.entries(BEADS).map(([id, list]) => [id, list.map(([code, name, hex]) => ({ code, name, hex, lab: labOf(hex) }))]));
const hamaByCode = Object.fromEntries(COLORS['hama-midi'].map((c) => [c.code, c]));

// Display code: Hama "H01" -> "01"; Perler "80-19001" -> "P01"; others unchanged.
export function displayCode(brand, code) {
  if (brand.startsWith('hama')) return code.replace(/^H/, '');
  const m = /^80-190(\d\d)$/.exec(code);
  if (brand.startsWith('perler') && m) return 'P' + m[1];
  return code;
}

// palette letter -> {code,name,hex,de} for a brand
const cache = {};
export function brandColor(brandId, letter) {
  const key = brandId + letter;
  if (cache[key]) return cache[key];
  const ref = hamaByCode[PALETTE[letter]];
  if (!ref) throw new Error('unknown palette letter ' + letter);
  const list = COLORS[brandId];
  let pick, de = 0;
  if (brandId === 'hama-midi') pick = ref;
  else {
    const forced = OVERRIDES[brandId]?.[ref.code];
    pick = forced && list.find((c) => c.code === forced);
    if (!pick && brandId === 'hama-mini') pick = list.find((c) => c.code === ref.code);
    if (!pick) [pick, de] = nearest(ref.lab, list);
  }
  return (cache[key] = { code: pick.code, label: displayCode(brandId, pick.code), name: pick.name, hex: pick.hex, de: Math.round(de * 10) / 10 });
}
// The colour used to draw the motif on screen (Hama reference colour).
export const refHex = (letter) => hamaByCode[PALETTE[letter]].hex;
export const refName = (letter) => hamaByCode[PALETTE[letter]].name;
