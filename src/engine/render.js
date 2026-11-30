// Canvas drawing for every grid on the site (screen viewer, print sheets, tracker).
// opts: cell (px per peg/stitch), colorOf(key) -> hex, symbolOf(key) -> char,
//       style: 'beads' | 'color' | 'symbols' | 'both', region {x,y,w,h}, ox/oy offset,
//       major (thick line every n cells), numbers (axis numbers, needs ox/oy margin),
//       done(x,y) -> bool (tracker), focus key (others dimmed).
import { inkOn } from './color.js';
import { EMPTY } from './grid.js';

export function drawGrid(ctx, rows, o) {
  const { cell, colorOf, symbolOf = () => '', style = 'both', major = 10, ox = 0, oy = 0 } = o;
  const beadStyle = style.startsWith("beads");
  const R = o.region || { x: 0, y: 0, w: Math.max(...rows.map((r) => r.length)), h: rows.length };
  const W = R.w * cell, H = R.h * cell;
  ctx.save();
  ctx.fillStyle = beadStyle ? (o.board || '#f3f4f6') : '#ffffff';
  ctx.fillRect(ox, oy, W, H);
  const font = `${Math.max(6, Math.round(cell * 0.62))}px "Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",Arial,sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
  for (let y = 0; y < R.h; y++) {
    const row = rows[R.y + y] || '';
    for (let x = 0; x < R.w; x++) {
      const k = row[R.x + x];
      const px = ox + x * cell, py = oy + y * cell;
      if (beadStyle) {
        ctx.fillStyle = '#d9dce1';
        ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * 0.12, 0, Math.PI * 2); ctx.fill();
      }
      if (!k || k === EMPTY) continue;
      const hex = colorOf(k);
      const dim = o.focus && o.focus !== k;
      const done = o.done && o.done(R.x + x, R.y + y);
      ctx.globalAlpha = dim ? 0.18 : 1;
      if (beadStyle) {
        ctx.fillStyle = hex;
        ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * 0.47, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * 0.16, 0, Math.PI * 2); ctx.fill();
        if (style === 'beads-sym' && cell >= 7) { ctx.fillStyle = inkOn(hex); ctx.fillText(symbolOf(k), px + cell / 2, py + cell / 2 + cell * 0.04); }
      } else {
        if (style !== 'symbols') { ctx.fillStyle = hex; ctx.fillRect(px, py, cell, cell); }
        if (style !== 'color' && cell >= 7) {
          ctx.fillStyle = style === 'symbols' ? '#111' : inkOn(hex);
          ctx.fillText(symbolOf(k), px + cell / 2, py + cell / 2 + cell * 0.04);
        }
      }
      if (done) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.fillRect(px, py, cell, cell);
        ctx.strokeStyle = '#16a34a'; ctx.lineWidth = Math.max(1, cell * 0.12);
        ctx.beginPath(); ctx.moveTo(px + cell * 0.2, py + cell * 0.2); ctx.lineTo(px + cell * 0.8, py + cell * 0.8); ctx.moveTo(px + cell * 0.8, py + cell * 0.2); ctx.lineTo(px + cell * 0.2, py + cell * 0.8); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  if (!beadStyle || o.gridOnBeads) {
    // grid lines
    const thin = Math.max(0.5, cell / 22), thick = Math.max(1.2, cell / 8);
    for (let i = 0; i <= R.w; i++) {
      const gx = R.x + i, isMajor = major && gx % major === 0;
      ctx.strokeStyle = isMajor ? '#222' : '#9aa1a9'; ctx.lineWidth = isMajor ? thick : thin;
      ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + H); ctx.stroke();
    }
    for (let j = 0; j <= R.h; j++) {
      const gy = R.y + j, isMajor = major && gy % major === 0;
      ctx.strokeStyle = isMajor ? '#222' : '#9aa1a9'; ctx.lineWidth = isMajor ? thick : thin;
      ctx.beginPath(); ctx.moveTo(ox, oy + j * cell); ctx.lineTo(ox + W, oy + j * cell); ctx.stroke();
    }
    ctx.strokeStyle = '#111'; ctx.lineWidth = thick; ctx.strokeRect(ox, oy, W, H);
  }
  if (o.numbers) {
    ctx.fillStyle = '#333'; ctx.font = `${Math.max(7, Math.round(cell * 0.5))}px Arial,sans-serif`;
    const step = o.numberStep || major || 10;
    for (let i = 0; i <= R.w; i++) { const n = R.x + i; if (n % step === 0 && n > 0) ctx.fillText(String(n), ox + i * cell, oy - cell * 0.55); }
    ctx.textAlign = 'right';
    for (let j = 0; j <= R.h; j++) { const n = R.y + j; if (n % step === 0 && n > 0) ctx.fillText(String(n), ox - cell * 0.25, oy + j * cell); }
  }
  ctx.restore();
}
