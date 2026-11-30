// Tiny PNG writer and rasteriser for preview images (no dependencies, runs in GitHub Actions).
import { deflateSync } from 'node:zlib';
import { hexToRgb } from '../src/engine/color.js';

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// rows of keys -> PNG. style 'beads' draws fused-bead circles on a light board, 'stitch' draws squares.
export function gridPNG(rows, colorOf, { cell = 12, style = 'beads', pad = 1, bg = '#ffffff' } = {}) {
  const gw = Math.max(...rows.map((r) => r.length)), gh = rows.length;
  const W = (gw + pad * 2) * cell, H = (gh + pad * 2) * cell;
  const buf = Buffer.alloc(W * H * 4);
  const [br, bgc, bb] = hexToRgb(bg);
  for (let i = 0; i < W * H; i++) { buf[i * 4] = br; buf[i * 4 + 1] = bgc; buf[i * 4 + 2] = bb; buf[i * 4 + 3] = 255; }
  const put = (x, y, [r, g, b], a = 1) => { const i = (y * W + x) * 4; buf[i] = buf[i] * (1 - a) + r * a; buf[i + 1] = buf[i + 1] * (1 - a) + g * a; buf[i + 2] = buf[i + 2] * (1 - a) + b * a; };
  const cache = {};
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const k = rows[y][x];
    if (!k || k === '.') continue;
    const rgb = cache[k] || (cache[k] = hexToRgb(colorOf(k)));
    const ox = (x + pad) * cell, oy = (y + pad) * cell;
    if (style === 'stitch') { for (let py = 0; py < cell; py++) for (let px = 0; px < cell; px++) put(ox + px, oy + py, rgb); continue; }
    const c = cell / 2, R = cell * 0.5, r = cell * 0.17;
    const dark = rgb.map((v) => v * 0.7);
    for (let py = 0; py < cell; py++) for (let px = 0; px < cell; px++) {
      const d = Math.hypot(px + 0.5 - c, py + 0.5 - c);
      const aOut = Math.max(0, Math.min(1, R - d + 0.5));
      if (aOut <= 0) continue;
      const aIn = Math.max(0, Math.min(1, r - d + 0.5));
      put(ox + px, oy + py, rgb, aOut);
      if (aIn > 0) put(ox + px, oy + py, dark, aIn);
    }
  }
  return encodePNG(W, H, buf);
}
