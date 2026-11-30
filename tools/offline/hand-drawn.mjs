// Motifs drawn directly in code (no emoji source). Returns {slug: rows}.
// Procedural shapes (candy cane, candy corn, Easter egg) are drawn from simple geometry and outlined in black.
const outline = (g) => {
  const H = g.length + 2, W = g[0].length + 2;
  const p = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => g[y - 1]?.[x - 1] || '.'));
  const f = (y, x) => p[y]?.[x] && p[y][x] !== '.' && p[y][x] !== '#';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (p[y][x] !== '.') continue;
    let n = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dy || dx) && f(y + dy, x + dx)) n = true;
    if (n) p[y][x] = '#';
  }
  return p.map((r) => r.join('').replace(/#/g, 'K'));
};
const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill('.'));

function candyCane() {
  const W = 11, H = 23, g = blank(W, H);
  const seg = [];
  for (let y = 22; y >= 5; y -= 0.25) seg.push([2, y]);
  for (let a = 180; a >= 0; a -= 3) seg.push([5 + 3 * Math.cos((a * Math.PI) / 180), 5 - 3 * Math.sin((a * Math.PI) / 180)]);
  for (let y = 5; y <= 8; y += 0.25) seg.push([8, y]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (seg.some(([px, py]) => Math.hypot(px - x, py - y) <= 1.25)) g[y][x] = ((x + y) % 4 < 2) ? 'R' : 'W';
  }
  return outline(g);
}
function candyCorn() {
  const W = 15, H = 17, g = blank(W, H);
  for (let y = 0; y < H; y++) {
    const hw = 0.6 + y * 0.42 - (y > 14 ? (y - 14) * 0.9 : 0);
    for (let x = 0; x < W; x++) if (Math.abs(x - 7) <= hw) g[y][x] = y < 5 ? 'W' : y < 11 ? 'O' : 'Y';
  }
  return outline(g);
}
function easterEgg() {
  const W = 17, H = 21, g = blank(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ty = (y + 0.5 - 10.5) / 10.5;
    const rx = 8.2 * (0.86 + 0.14 * ((y + 0.5) / H));
    if (((x + 0.5 - 8.5) / rx) ** 2 + ty ** 2 > 1) continue;
    let c = 'Q';
    const zig = Math.abs(((x % 4) - 2));
    if (y >= 5 + zig && y <= 6 + zig) c = 'P';
    if (y >= 10 && y <= 11) c = 'y';
    if (y >= 14 + zig && y <= 15 + zig) c = 'P';
    if (y === 8 && x % 4 === 1) c = 'W';
    if (y === 13 && x % 4 === 3) c = 'W';
    g[y][x] = c;
  }
  return outline(g);
}
const gingerbread = [
  '......KKKKKKKKK......',
  '.....KLLLLLLLLLK.....',
  '....KLLLLLLLLLLLK....',
  '....KLLLKLLLKLLLK....',
  '....KLLLLLLLLLLLK....',
  '....KLLWLLLLLWLLK....',
  '.....KLLWWWWWLLK.....',
  '......KKLLLLLKK......',
  '..KKKKLLLLLLLLLKKKK..',
  '.KLLLLLLLLRLLLLLLLLK.',
  'KLWLLLLLLLLLLLLLLLWLK',
  'KLWLLLLLLLRLLLLLLLWLK',
  '.KKKKKLLLLLLLLLKKKKK.',
  '.....KLLLLRLLLLK.....',
  '.....KLLLLLLLLLK.....',
  '....KLLLLLLLLLLLK....',
  '....KLLLLLKLLLLLK....',
  '...KLLLLLK.KLLLLLK...',
  '...KLWWWLK.KLWWWLK...',
  '...KLLLLLK.KLLLLLK...',
  '....KKKKK...KKKKK....',
];
const stocking = [
  'KKKKKKKKKKK.....',
  'KWWWWWWWWWK.....',
  'KWWWWWWWWWK.....',
  'KWWWWWWWWWK.....',
  'KKKKKKKKKKK.....',
  '.KRRRRRRRK......',
  '.KRRRRRRRK......',
  '.KRRRRRRRK......',
  '.KGGGGGGGK......',
  '.KRRRRRRRK......',
  '.KWWWWWWWK......',
  '.KRRRRRRRK......',
  '.KRRRRRRRRK.....',
  '.KRRRRRRRRRK....',
  '.KRRRRRRRRRRK...',
  '.KRRRRRRRRRRRK..',
  '.KRRRRRRRRRRRRK.',
  '.KRRRRRRRRRRRRK.',
  '..KRRRRRRRRRRRK.',
  '...KKRRRRRRRRK..',
  '.....KKKKKKKK...',
];
const witchHat = [
  '...........K...........',
  '..........KVK..........',
  '..........KVK..........',
  '.........KVVVK.........',
  '.........KVVVK.........',
  '........KVVVVVK........',
  '........KVVVVVK........',
  '.......KVVVVVVVK.......',
  '.......KVVVVVVVK.......',
  '......KOOOOOOOOOK......',
  '......KOOOYYYOOOK......',
  '.....KVVVVVVVVVVVK.....',
  'KKKKKKVVVVVVVVVVVKKKKKK',
  'KVVVVVVVVVVVVVVVVVVVVVK',
  'KKKKKKKKKKKKKKKKKKKKKKK',
];
export function handDrawn() {
  return { 'candy-cane': candyCane(), 'candy-corn': candyCorn(), 'easter-egg': easterEgg(), gingerbread, stocking, 'witch-hat': witchHat };
}
