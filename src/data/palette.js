// The bead palette used to draw the motifs. Each letter in a motif grid is one bead colour.
// Motifs are drawn in Hama Midi colours (the reference set). Other brands get the closest colour
// by CIEDE2000 on the estimated RGB values, unless a manual choice is listed in brands.js (OVERRIDES).
// '.' is an empty peg.
export const PALETTE = {
  W: 'H01', C: 'H02', Y: 'H03', O: 'H04', R: 'H05', P: 'H06', V: 'H07', B: 'H08', b: 'H09', G: 'H10',
  g: 'H11', N: 'H12', A: 'H17', K: 'H18', n: 'H20', L: 'H21', r: 'H22', S: 'H26', E: 'H27', D: 'H28',
  c: 'H29', U: 'H30', T: 'H31', s: 'H33', y: 'H43', p: 'H44', v: 'H45', Q: 'H46', m: 'H47', k: 'H48',
  Z: 'H49', H: 'H60', a: 'H70', d: 'H71', t: 'H75', u: 'H76', w: 'H77', e: 'H78', o: 'H79', X: 'H82',
  q: 'H83', l: 'H84', x: 'H101', f: 'H102', j: 'H103', i: 'H104', h: 'H107', F: 'H114', M: 'H116',
  z: 'H95', I: 'H97', J: 'H98', '2': 'H106', '3': 'H105', '4': 'H109', '5': 'H111', '6': 'H113', '7': 'H115', '8': 'H119',
};
export const EMPTY = '.';
