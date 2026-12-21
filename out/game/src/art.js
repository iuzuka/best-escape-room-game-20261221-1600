// The Tide-Clock Room is painted entirely with Canvas 2D: one lighthouse
// keeper's room in a single frame — rain window, tide painting, pendulum
// clock, bookshelf, desk with a dial-locked drawer, sea chest, and the
// triple-locked door. No image files; every plank, book and raindrop is code.
export const W = 1280;
export const H = 720;

export function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
export function poly(c, pts) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}
export function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
export function text(c, str, x, y, size, color, align = 'left', weight = '600', font = 'Georgia, serif') {
  c.fillStyle = color;
  c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
}
export function wrapText(c, str, x, y, maxWidth, lineHeight, size, color, align = 'left') {
  c.font = `500 ${size}px Georgia, serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (c.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(c, l, x, y + i * lineHeight, size, color, align, '500'));
  return lines.length;
}
// Deterministic pseudo-random for wallpaper dots, book colours, rain streaks.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function drawShell(c, t, lampOn) {
  // Ceiling beams and the three walls of the single room.
  c.fillStyle = grad(c, 0, 54, 0, 470, [[0, lampOn ? '#3d4a63' : '#1c2438'], [1, lampOn ? '#5a6a86' : '#2a3350']]);
  c.fillRect(205, 54, 875, 416);
  c.fillStyle = grad(c, 0, 54, 205, 470, [[0, lampOn ? '#2e3a52' : '#141b2c'], [1, lampOn ? '#46536e' : '#232d47']]);
  poly(c, [[0, 54], [205, 54], [205, 470], [0, 640]]); c.fill();
  c.fillStyle = grad(c, 1080, 54, 1280, 470, [[0, lampOn ? '#46536e' : '#232d47'], [1, lampOn ? '#2e3a52' : '#141b2c']]);
  poly(c, [[1080, 54], [1280, 54], [1280, 640], [1080, 470]]); c.fill();
  // Wallpaper: tiny gilt anchors and dots, hidden in plain sight all along.
  const rnd = seeded(724);
  c.fillStyle = lampOn ? 'rgba(232,197,120,0.16)' : 'rgba(150,180,230,0.10)';
  for (let i = 0; i < 130; i++) {
    const x = 215 + rnd() * 855, y = 64 + rnd() * 395;
    c.beginPath(); c.arc(x, y, 1.6, 0, Math.PI * 2); c.fill();
  }
  c.strokeStyle = 'rgba(20,26,44,0.35)'; c.lineWidth = 1;
  for (let x = 275; x < 1080; x += 70) { c.beginPath(); c.moveTo(x, 54); c.lineTo(x, 470); c.stroke(); }
  // Wainscot rail and skirting.
  c.fillStyle = lampOn ? '#4a3421' : '#2b1f16';
  c.fillRect(205, 428, 875, 42);
  c.fillStyle = 'rgba(255,220,160,0.18)'; c.fillRect(205, 428, 875, 3);
  // Floorboards converging to the back wall.
  c.fillStyle = grad(c, 0, 470, 0, 645, [[0, lampOn ? '#6b4a2c' : '#3a2a1c'], [1, lampOn ? '#8a6238' : '#4c3824']]);
  poly(c, [[205, 470], [1080, 470], [1280, 645], [0, 645]]); c.fill();
  c.strokeStyle = 'rgba(40,24,12,0.45)'; c.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    c.beginPath(); c.moveTo(642 + i * 68, 470); c.lineTo(642 + i * 118, 645); c.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const y = 492 + i * i * 7 + i * 16;
    c.beginPath(); c.moveTo(205 - i * 42, y); c.lineTo(1080 + i * 42, y); c.stroke();
  }
  // Ceiling beam with hanging dried herbs and a ship's lantern (unlit).
  c.fillStyle = '#33241a'; c.fillRect(0, 54, 1280, 16);
  c.fillStyle = 'rgba(255,220,160,0.12)'; c.fillRect(0, 68, 1280, 2);
  const sway = Math.sin(t * 0.7) * 3;
  c.strokeStyle = '#20160f'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(790, 70); c.lineTo(790 + sway, 104); c.stroke();
  c.fillStyle = '#5a6e46';
  for (let i = 0; i < 7; i++) {
    c.beginPath();
    c.ellipse(790 + sway + Math.sin(i * 2.4) * 9, 112 + i * 5, 5, 11, Math.sin(i) * 0.5, 0, Math.PI * 2);
    c.fill();
  }
}

function drawWindow(c, t, lampOn, escaped) {
  const x = 248, y = 104, w = 176, h = 232;
  c.fillStyle = '#2c1e13'; rr(c, x - 10, y - 10, w + 20, h + 20, 8); c.fill();
  c.save();
  rr(c, x, y, w, h, 4); c.clip();
  const sky = escaped
    ? grad(c, 0, y, 0, y + h, [[0, '#f7c873'], [0.55, '#f2e3b6'], [1, '#9fc6c9']])
    : grad(c, 0, y, 0, y + h, [[0, '#101c3a'], [0.6, '#1d3358'], [1, '#27506b']]);
  c.fillStyle = sky; c.fillRect(x, y, w, h);
  if (!escaped) {
    // Moon and its glitter path on the rising tide.
    c.fillStyle = '#f4ecd2';
    c.beginPath(); c.arc(x + 128, y + 44, 19, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#16264a';
    c.beginPath(); c.arc(x + 120, y + 38, 16, 0, Math.PI * 2); c.fill();
    const rnd = seeded(3918);
    c.fillStyle = 'rgba(255,255,240,0.85)';
    for (let i = 0; i < 42; i++) c.fillRect(x + rnd() * w, y + rnd() * 110, 1.6, 1.6);
  } else {
    c.fillStyle = '#fff3cf';
    c.beginPath(); c.arc(x + 88, y + 128, 26, 0, Math.PI * 2); c.fill();
  }
  // Sea with moving wave crests; the tide visibly climbs the rocks.
  const seaY = y + (escaped ? 158 : 148 + Math.sin(t * 0.35) * 3);
  c.fillStyle = escaped ? '#4e8b96' : '#14334d';
  c.fillRect(x, seaY, w, y + h - seaY);
  c.strokeStyle = escaped ? 'rgba(255,244,200,0.75)' : 'rgba(190,220,255,0.55)';
  c.lineWidth = 2;
  for (let r = 0; r < 4; r++) {
    c.beginPath();
    for (let px = 0; px <= w; px += 8) {
      const py = seaY + 8 + r * 18 + Math.sin(px * 0.09 + t * (1.4 + r * 0.3)) * 2.6;
      if (px === 0) c.moveTo(x + px, py); else c.lineTo(x + px, py);
    }
    c.stroke();
  }
  // Rocks and the far lighthouse sweeping its beam.
  c.fillStyle = '#0d1526';
  poly(c, [[x, y + h], [x + 8, seaY + 26], [x + 44, seaY + 8], [x + 70, y + h]]); c.fill();
  const lx = x + 146, ly = seaY - 52;
  c.fillStyle = '#e8e2d2'; c.fillRect(lx - 6, ly, 12, 54);
  c.fillStyle = '#b8433a'; c.fillRect(lx - 6, ly + 14, 12, 10); c.fillRect(lx - 6, ly + 34, 12, 10);
  c.fillStyle = '#ffd977'; c.fillRect(lx - 4, ly - 8, 8, 8);
  if (!escaped) {
    const beam = 0.55 + Math.sin(t * 0.55) * 0.4;
    c.fillStyle = 'rgba(255,226,150,0.20)';
    poly(c, [[lx, ly - 4], [lx - 150, ly - 4 + Math.tan(beam) * 60], [lx - 150, ly + 26 + Math.tan(beam) * 60]]);
    c.fill();
  }
  if (!escaped) {
    // Rain streaks sliding down the glass.
    c.strokeStyle = 'rgba(200,224,255,0.5)'; c.lineWidth = 1.4;
    const rnd = seeded(88);
    for (let i = 0; i < 34; i++) {
      const rx = x + rnd() * w;
      const ry = y + ((rnd() * h + t * (46 + rnd() * 60)) % h);
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 2, ry + 11); c.stroke();
    }
  }
  c.restore();
  // Frame cross and sill with a tiny potted succulent.
  c.fillStyle = '#3a2818';
  c.fillRect(x + w / 2 - 4, y, 8, h); c.fillRect(x, y + h / 2 - 4, w, 8);
  c.fillStyle = '#4a3421'; c.fillRect(x - 16, y + h + 8, w + 32, 12);
  c.fillStyle = '#a85f3d'; poly(c, [[x + 18, y + h - 4], [x + 44, y + h - 4], [x + 40, y + h + 10], [x + 22, y + h + 10]]); c.fill();
  c.fillStyle = '#5f8a52';
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.ellipse(x + 31 + Math.cos(i * 1.05) * 8, y + h - 10 - Math.abs(Math.sin(i)) * 6, 4, 8, Math.cos(i) * 0.7, 0, Math.PI * 2);
    c.fill();
  }
  if (!lampOn && !escaped) { c.fillStyle = 'rgba(10,16,36,0.25)'; rr(c, x, y, w, h, 4); c.fill(); }
}

function drawPainting(c, t, lampOn) {
  const x = 452, y = 100, w = 178, h = 150;
  c.fillStyle = grad(c, x, y, x, y + h, [[0, '#8a6a2f'], [1, '#5e471c']]);
  rr(c, x - 9, y - 9, w + 18, h + 18, 6); c.fill();
  c.save(); rr(c, x, y, w, h, 3); c.clip();
  c.fillStyle = grad(c, 0, y, 0, y + h, [[0, '#274a72'], [0.62, '#7fa3b8'], [1, '#d9c9a3']]);
  c.fillRect(x, y, w, h);
  c.fillStyle = '#f6e7bd'; c.beginPath(); c.arc(x + 140, y + 34, 15, 0, Math.PI * 2); c.fill();
  // Painted lighthouse on its rock, gulls, and a little red boat.
  c.fillStyle = '#33404f';
  poly(c, [[x + 52, y + h], [x + 74, y + 96], [x + 112, y + 96], [x + 128, y + h]]); c.fill();
  c.fillStyle = '#efe8d8'; poly(c, [[x + 80, y + 98], [x + 85, y + 40], [x + 99, y + 40], [x + 104, y + 98]]); c.fill();
  c.fillStyle = '#b8433a';
  poly(c, [[x + 83, y + 76], [x + 101, y + 76], [x + 102, y + 90], [x + 82, y + 90]]); c.fill();
  poly(c, [[x + 85, y + 52], [x + 99, y + 52], [x + 100, y + 63], [x + 84, y + 63]]); c.fill();
  c.fillStyle = '#2c2c34'; c.fillRect(x + 84, y + 30, 16, 10);
  c.fillStyle = '#ffe9a8'; c.fillRect(x + 88, y + 32, 8, 6);
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const gx = x + 26 + i * 34, gy = y + 30 + (i % 2) * 14;
    c.beginPath(); c.arc(gx - 6, gy, 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.beginPath(); c.arc(gx + 6, gy, 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  }
  c.fillStyle = '#7a3b2e';
  poly(c, [[x + 118, y + 126], [x + 158, y + 126], [x + 148, y + 138], [x + 126, y + 138]]); c.fill();
  c.fillStyle = '#f2ead6';
  poly(c, [[x + 138, y + 124], [x + 138, y + 100], [x + 152, y + 124]]); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.65)';
  for (let r = 0; r < 3; r++) {
    c.beginPath();
    for (let px = 0; px <= w; px += 10) {
      const py = y + 122 + r * 9 + Math.sin(px * 0.12 + r) * 2;
      if (px === 0) c.moveTo(x + px, py); else c.lineTo(x + px, py);
    }
    c.stroke();
  }
  c.restore();
  // Brass caption plate: the first clue, in plain sight.
  c.fillStyle = '#c9a44e'; rr(c, x + 24, y + h + 14, w - 48, 22, 4); c.fill();
  text(c, '“When the light died, time stopped.”', x + w / 2, y + h + 25, 12.5, '#3a2a10', 'center', '700');
  if (!lampOn) { c.fillStyle = 'rgba(10,16,36,0.38)'; rr(c, x - 9, y - 9, w + 18, h + 45, 6); c.fill(); }
}

function drawClock(c, t, lampOn, panelOpen, crankFitted) {
  const x = 664, y = 92, w = 82, h = 252;
  c.fillStyle = 'rgba(0,0,0,0.28)'; rr(c, x + 6, y + 8, w, h, 10); c.fill();
  c.fillStyle = grad(c, x, y, x + w, y, [[0, '#5a3d22'], [0.5, '#7a5636'], [1, '#4a3018']]);
  rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = '#2e1e10'; c.lineWidth = 3; rr(c, x, y, w, h, 10); c.stroke();
  // Arched top with a painted moon phase.
  c.fillStyle = '#1d2c4e';
  c.beginPath(); c.arc(x + w / 2, y + 34, 27, Math.PI, 0); c.fill();
  c.fillStyle = '#f4ecd2'; c.beginPath(); c.arc(x + w / 2 + 8, y + 22, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.fillRect(x + 22, y + 18, 2, 2); c.fillRect(x + 52, y + 12, 2, 2);
  // Dial: the hands stopped at 7:24 — the drawer dial's secret.
  const cx = x + w / 2, cy = y + 78, r = 31;
  c.fillStyle = '#f2e8cf'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#8a6a2f'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.strokeStyle = '#4a3a20'; c.lineWidth = i % 3 === 0 ? 3 : 1.6;
    c.beginPath();
    c.moveTo(cx + Math.sin(a) * (r - 7), cy - Math.cos(a) * (r - 7));
    c.lineTo(cx + Math.sin(a) * (r - 2), cy - Math.cos(a) * (r - 2));
    c.stroke();
  }
  const hourA = ((7 + 24 / 60) / 12) * Math.PI * 2;
  const minA = (24 / 60) * Math.PI * 2;
  c.strokeStyle = '#22242c'; c.lineCap = 'round';
  c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy);
  c.lineTo(cx + Math.sin(hourA) * 17, cy - Math.cos(hourA) * 17); c.stroke();
  c.lineWidth = 3.4; c.beginPath(); c.moveTo(cx, cy);
  c.lineTo(cx + Math.sin(minA) * 25, cy - Math.cos(minA) * 25); c.stroke();
  c.fillStyle = '#8a6a2f'; c.beginPath(); c.arc(cx, cy, 4, 0, Math.PI * 2); c.fill();
  // Glass trunk, swinging pendulum, weights.
  c.fillStyle = 'rgba(16,22,38,0.72)'; rr(c, x + 13, y + 122, w - 26, 104, 6); c.fill();
  const swing = Math.sin(t * 2.2) * 0.34;
  const px = cx + Math.sin(swing) * 78, py = y + 128 + Math.cos(swing) * 78;
  c.strokeStyle = '#c9a44e'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(cx, y + 128); c.lineTo(px, py); c.stroke();
  c.fillStyle = grad(c, px - 13, py - 13, px + 13, py + 13, [[0, '#f0d488'], [1, '#a87f34']]);
  c.beginPath(); c.arc(px, py, 13, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6e5a34';
  rr(c, x + 18, y + 150, 9, 42, 4); c.fill();
  rr(c, x + w - 27, y + 142, 9, 42, 4); c.fill();
  c.strokeStyle = 'rgba(220,235,255,0.28)'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(x + 22, y + 220); c.lineTo(x + 44, y + 130); c.stroke();
  // Winding square: empty until the crank is fitted.
  c.fillStyle = '#20160f'; rr(c, cx - 7, y + h - 22, 14, 14, 2); c.fill();
  if (crankFitted) drawCrank(c, cx, y + h - 15, t);
  if (!lampOn) { c.fillStyle = 'rgba(10,16,36,0.34)'; rr(c, x, y, w, h, 10); c.fill(); }
}

export function drawCrank(c, x, y, t = 0) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.8) * 0.12 - 0.5);
  c.strokeStyle = '#3c3f47'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(26, 0); c.lineTo(26, 20); c.stroke();
  c.fillStyle = '#8a5636'; rr(c, 20, 18, 13, 24, 6); c.fill();
  c.fillStyle = '#c9a44e'; c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fill();
  c.restore();
}

export function drawKey(c, x, y, scale = 1, iron = false) {
  c.save(); c.translate(x, y); c.scale(scale, scale); c.rotate(-0.35);
  c.strokeStyle = iron ? '#9aa2ae' : '#e3bc5e'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.arc(-18, 0, 11, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(-7, 0); c.lineTo(30, 0); c.stroke();
  c.lineWidth = 5;
  c.beginPath(); c.moveTo(20, 0); c.lineTo(20, 12); c.stroke();
  c.beginPath(); c.moveTo(30, 0); c.lineTo(30, 16); c.stroke();
  c.restore();
}

function drawBookshelf(c, t, lampOn, panelOpen) {
  const x = 34, y = 132, w = 168, h = 408;
  c.fillStyle = 'rgba(0,0,0,0.3)'; poly(c, [[x + 8, y + h], [x + w + 26, y + h + 18], [x + w + 26, y + 30], [x + w, y]]); c.fill();
  c.fillStyle = grad(c, x, y, x + w, y, [[0, '#4a3018'], [1, '#6b4a2c']]);
  rr(c, x, y, w, h, 6); c.fill();
  c.fillStyle = '#2e1e10'; rr(c, x + 10, y + 12, w - 20, h - 24, 4); c.fill();
  const palette = ['#8a3b34', '#2e5a6b', '#c9a44e', '#4a6b46', '#5a4a7a', '#a85f3d', '#33506e', '#7a2e4a'];
  const rnd = seeded(1977);
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = y + 24 + shelf * 96;
    // The secret panel hides behind the third shelf's books.
    if (shelf === 2 && panelOpen) {
      c.fillStyle = '#14100c'; rr(c, x + 58, sy - 4, 66, 82, 4); c.fill();
      c.strokeStyle = '#c9a44e'; c.lineWidth = 2; rr(c, x + 58, sy - 4, 66, 82, 4); c.stroke();
      text(c, '✦', x + 91, sy + 16, 16, '#e3bc5e', 'center');
    }
    let bx = x + 16;
    while (bx < x + w - 30) {
      const bw = 11 + rnd() * 9;
      const bh = 58 + rnd() * 20;
      if (!(shelf === 2 && panelOpen && bx > x + 48 && bx < x + 122)) {
        c.fillStyle = palette[Math.floor(rnd() * palette.length)];
        rr(c, bx, sy + 78 - bh, bw, bh, 2); c.fill();
        c.fillStyle = 'rgba(255,236,190,0.75)';
        c.fillRect(bx + 2, sy + 78 - bh + 7, bw - 4, 2.4);
        c.fillRect(bx + 2, sy + 78 - bh + 13, bw - 4, 1.6);
      } else { rnd(); rnd(); }
      bx += bw + 2.5;
    }
    c.fillStyle = '#5a3d22'; c.fillRect(x + 10, sy + 78, w - 20, 9);
    c.fillStyle = 'rgba(255,220,160,0.16)'; c.fillRect(x + 10, sy + 78, w - 20, 2);
  }
  // A brass ship in a bottle on top, and a leaning ladder of rope.
  c.fillStyle = 'rgba(190,225,240,0.30)'; rr(c, x + 44, y - 34, 82, 30, 14); c.fill();
  c.strokeStyle = 'rgba(220,240,255,0.7)'; c.lineWidth = 2; rr(c, x + 44, y - 34, 82, 30, 14); c.stroke();
  c.fillStyle = '#7a4a2c'; poly(c, [[x + 62, y - 12], [x + 104, y - 12], [x + 96, y - 5], [x + 70, y - 5]]); c.fill();
  c.fillStyle = '#f2ead6'; poly(c, [[x + 82, y - 13], [x + 82, y - 30], [x + 96, y - 13]]); c.fill();
  if (!lampOn) { c.fillStyle = 'rgba(10,16,36,0.36)'; rr(c, x, y - 36, w, h + 36, 6); c.fill(); }
}

function drawDesk(c, t, lampOn, drawerOpen) {
  const x = 292, y = 408, w = 340, h = 150;
  c.fillStyle = 'rgba(0,0,0,0.30)';
  c.beginPath(); c.ellipse(x + w / 2, y + h + 16, w / 2 + 18, 20, 0, 0, Math.PI * 2); c.fill();
  // Legs and body.
  c.fillStyle = '#4a3018';
  c.fillRect(x + 14, y + 62, 20, h - 62); c.fillRect(x + w - 34, y + 62, 20, h - 62);
  c.fillStyle = grad(c, x, y, x, y + 78, [[0, '#7a5636'], [1, '#5a3d22']]);
  rr(c, x, y + 34, w, 66, 6); c.fill();
  // The dial-locked drawer, centre front.
  const dx = x + 96, dy = y + 44, dw = 148, dh = 46;
  if (drawerOpen) {
    c.fillStyle = '#1c130b'; rr(c, dx, dy, dw, dh, 4); c.fill();
    c.fillStyle = grad(c, dx, dy + dh, dx, dy + dh + 30, [[0, '#8a6238'], [1, '#6b4a2c']]);
    poly(c, [[dx - 8, dy + dh + 26], [dx + dw + 8, dy + dh + 26], [dx + dw - 4, dy + dh], [dx + 4, dy + dh]]);
    c.fill();
    c.strokeStyle = '#3a2818'; c.lineWidth = 2; c.stroke();
    text(c, 'drawer open', dx + dw / 2, dy + dh / 2, 13, '#cbb489', 'center', '600');
  } else {
    c.fillStyle = grad(c, dx, dy, dx, dy + dh, [[0, '#8a6238'], [1, '#6b4a2c']]);
    rr(c, dx, dy, dw, dh, 4); c.fill();
    c.strokeStyle = '#3a2818'; c.lineWidth = 2.4; rr(c, dx, dy, dw, dh, 4); c.stroke();
    // Three brass dial wheels showing on the drawer face.
    for (let i = 0; i < 3; i++) {
      const wx = dx + 38 + i * 36, wy = dy + dh / 2;
      c.fillStyle = '#2c2c34'; c.beginPath(); c.arc(wx, wy, 15, 0, Math.PI * 2); c.fill();
      c.fillStyle = grad(c, wx - 12, wy - 12, wx + 12, wy + 12, [[0, '#f0d488'], [1, '#a87f34']]);
      c.beginPath(); c.arc(wx, wy, 12, 0, Math.PI * 2); c.fill();
      text(c, '?', wx, wy + 1, 15, '#3a2a10', 'center', '800', 'Verdana, sans-serif');
    }
  }
  // Side cupboards with ring handles.
  for (const sx of [x + 18, x + w - 82]) {
    c.strokeStyle = 'rgba(40,24,12,0.65)'; c.lineWidth = 2.4;
    rr(c, sx, y + 44, 64, 46, 4); c.stroke();
    c.strokeStyle = '#c9a44e'; c.lineWidth = 3;
    c.beginPath(); c.arc(sx + 32, y + 70, 7, 0, Math.PI * 2); c.stroke();
  }
  // Desktop: tide charts, ink pot, quill, mug of cold tea, globe.
  c.fillStyle = grad(c, x - 12, y, x + w + 12, y + 40, [[0, '#966e42'], [1, '#75522e']]);
  poly(c, [[x - 14, y + 38], [x + 8, y + 4], [x + w - 8, y + 4], [x + w + 14, y + 38]]); c.fill();
  c.save();
  c.translate(x + 96, y + 22); c.rotate(-0.06);
  c.fillStyle = '#efe3c2'; rr(c, -62, -15, 124, 30, 2); c.fill();
  c.strokeStyle = '#7a9ab8'; c.lineWidth = 1.6;
  c.beginPath();
  for (let px = -54; px <= 54; px += 6) {
    const py = Math.sin(px * 0.09) * 6;
    if (px === -54) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.stroke();
  c.strokeStyle = 'rgba(90,70,40,0.55)';
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-54, -9 + i * 8); c.lineTo(20, -9 + i * 8); c.stroke(); }
  c.restore();
  c.fillStyle = '#22242c'; rr(c, x + 196, y + 12, 17, 20, 3); c.fill();
  c.strokeStyle = '#f2ead6'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(x + 204, y + 14); c.quadraticCurveTo(x + 224, y - 8, x + 238, y - 12); c.stroke();
  c.fillStyle = '#b8433a'; rr(c, x + 248, y + 14, 24, 20, 4); c.fill();
  c.strokeStyle = '#8a2e28'; c.lineWidth = 3;
  c.beginPath(); c.arc(x + 276, y + 24, 7, -1.2, 1.2); c.stroke();
  // Globe on a stand at the desk's left end.
  const gx = x + 34, gy = y - 26;
  c.fillStyle = '#4a3018'; poly(c, [[gx - 16, y + 8], [gx + 16, y + 8], [gx + 5, gy + 26], [gx - 5, gy + 26]]); c.fill();
  const globe = c.createRadialGradient(gx - 10, gy - 12, 6, gx, gy, 34);
  globe.addColorStop(0, '#9fc6d8'); globe.addColorStop(1, '#3d6b8a');
  c.fillStyle = globe; c.beginPath(); c.arc(gx, gy, 31, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#7a9a5e';
  c.beginPath(); c.ellipse(gx - 11, gy - 8, 12, 8, 0.5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(gx + 13, gy + 11, 10, 7, -0.4, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#c9a44e'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(gx, gy, 34, 0.4, 2.2); c.stroke();
  // Chair tucked in front, coat over its back.
  c.fillStyle = '#3d2816';
  rr(c, x + 128, y + 96, 92, 14, 5); c.fill();
  c.fillRect(x + 138, y + 110, 12, 52); c.fillRect(x + 198, y + 110, 12, 52);
  rr(c, x + 132, y + 52, 12, 52, 5); c.fill(); rr(c, x + 204, y + 52, 12, 52, 5); c.fill();
  c.fillStyle = '#37506b';
  poly(c, [[x + 140, y + 54], [x + 210, y + 54], [x + 218, y + 108], [x + 132, y + 108]]); c.fill();
  c.fillStyle = '#c9a44e';
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + 175, y + 68 + i * 14, 3, 0, Math.PI * 2); c.fill(); }
  if (!lampOn) { c.fillStyle = 'rgba(10,16,36,0.30)'; rr(c, x - 16, y - 62, w + 32, h + 66, 10); c.fill(); }
}

function drawLamp(c, t, lampOn) {
  const x = 592, y = 352;
  if (lampOn) {
    const flicker = 1 + Math.sin(t * 11) * 0.03 + Math.sin(t * 23.7) * 0.02;
    const glow = c.createRadialGradient(x, y - 26, 8, x, y - 26, 430 * flicker);
    glow.addColorStop(0, 'rgba(255,214,140,0.42)');
    glow.addColorStop(0.45, 'rgba(255,190,110,0.16)');
    glow.addColorStop(1, 'rgba(255,190,110,0)');
    c.fillStyle = glow;
    c.fillRect(x - 450, y - 470, 900, 900);
  }
  c.fillStyle = '#2c2c34'; rr(c, x - 17, y + 44, 34, 10, 4); c.fill();
  c.fillStyle = '#8a6a2f'; c.fillRect(x - 4, y + 16, 8, 30);
  c.fillStyle = 'rgba(255,224,160,0.30)';
  poly(c, [[x - 13, y + 18], [x - 8, y - 34], [x + 8, y - 34], [x + 13, y + 18]]); c.fill();
  c.strokeStyle = 'rgba(240,220,180,0.65)'; c.lineWidth = 1.6;
  poly(c, [[x - 13, y + 18], [x - 8, y - 34], [x + 8, y - 34], [x + 13, y + 18]]); c.stroke();
  if (lampOn) {
    const fh = 20 + Math.sin(t * 13) * 2.4;
    const flame = c.createRadialGradient(x, y - 8, 1, x, y - 8, 17);
    flame.addColorStop(0, '#fff6d8'); flame.addColorStop(0.45, '#ffd977'); flame.addColorStop(1, 'rgba(255,140,50,0)');
    c.fillStyle = flame;
    c.beginPath(); c.ellipse(x, y - 8, 8.5, fh / 2 + 5, Math.sin(t * 9) * 0.08, 0, Math.PI * 2); c.fill();
  } else {
    c.strokeStyle = 'rgba(200,210,230,0.5)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y - 12);
    c.quadraticCurveTo(x + 6 + Math.sin(t * 2) * 3, y - 30, x - 2, y - 48); c.stroke();
  }
  c.fillStyle = '#c9a44e'; rr(c, x - 15, y + 16, 30, 9, 3); c.fill();
}

function drawChest(c, t, lampOn, chestOpen, hasCrank) {
  const x = 648, y = 486, w = 196, h = 96;
  c.fillStyle = 'rgba(0,0,0,0.32)';
  c.beginPath(); c.ellipse(x + w / 2, y + h + 12, w / 2 + 14, 17, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = grad(c, x, y, x, y + h, [[0, '#6b4a2c'], [1, '#4a3018']]);
  rr(c, x, y + 22, w, h - 22, 8); c.fill();
  // Iron bands and rivets.
  c.fillStyle = '#33363f';
  c.fillRect(x + 22, y + 22, 13, h - 22); c.fillRect(x + w - 35, y + 22, 13, h - 22);
  c.fillStyle = '#9aa2ae';
  for (const bx of [x + 28, x + w - 29]) for (let i = 0; i < 4; i++) {
    c.beginPath(); c.arc(bx, y + 36 + i * 20, 2.6, 0, Math.PI * 2); c.fill();
  }
  c.strokeStyle = 'rgba(30,18,8,0.55)'; c.lineWidth = 2;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + 4, y + 22 + i * 19); c.lineTo(x + w - 4, y + 22 + i * 19); c.stroke(); }
  if (chestOpen) {
    // Lid thrown back; inside, folded sailcloth and (until taken) the crank.
    c.fillStyle = '#14100c'; rr(c, x + 6, y + 14, w - 12, 26, 6); c.fill();
    c.fillStyle = grad(c, x, y - 58, x, y + 24, [[0, '#7a5636'], [1, '#54381e']]);
    poly(c, [[x + 2, y + 24], [x + 16, y - 52], [x + w - 16, y - 52], [x + w - 2, y + 24]]); c.fill();
    c.strokeStyle = '#2e1e10'; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = '#e6dcc2'; rr(c, x + 26, y + 16, 74, 20, 8); c.fill();
    c.fillStyle = '#cbbfa2'; rr(c, x + 38, y + 10, 58, 16, 7); c.fill();
    if (!hasCrank) drawCrank(c, x + 138, y + 22, 0);
    text(c, 'sea chest — open', x + w / 2, y + h - 14, 13, '#e8d9b0', 'center', '600');
  } else {
    // Domed lid and the brass padlock: lock number two.
    c.fillStyle = grad(c, x, y - 8, x, y + 34, [[0, '#86603a'], [1, '#5f4126']]);
    c.beginPath();
    c.moveTo(x, y + 34); c.quadraticCurveTo(x + w / 2, y - 26, x + w, y + 34);
    c.closePath(); c.fill();
    c.strokeStyle = '#2e1e10'; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = '#33363f';
    c.fillRect(x + 22, y + 2, 13, 32); c.fillRect(x + w - 35, y + 2, 13, 32);
    const px = x + w / 2, py = y + 52;
    c.strokeStyle = '#9aa2ae'; c.lineWidth = 6;
    c.beginPath(); c.arc(px, py - 12, 13, Math.PI, 0); c.stroke();
    c.fillStyle = grad(c, px - 19, py - 14, px + 19, py + 24, [[0, '#f0d488'], [1, '#a87f34']]);
    rr(c, px - 19, py - 14, 38, 38, 7); c.fill();
    c.strokeStyle = '#6e521c'; c.lineWidth = 2; rr(c, px - 19, py - 14, 38, 38, 7); c.stroke();
    c.fillStyle = '#2c2110';
    c.beginPath(); c.arc(px, py + 2, 5, 0, Math.PI * 2); c.fill();
    c.fillRect(px - 2.4, py + 2, 4.8, 11);
  }
  if (!lampOn) { c.fillStyle = 'rgba(10,16,36,0.30)'; rr(c, x - 4, y - 58, w + 8, h + 62, 10); c.fill(); }
}

function drawDoor(c, t, lampOn, s) {
  const x = 902, y = 128, w = 152, h = 382;
  // Stone surround and the three lock badges above the door.
  c.fillStyle = '#39415a'; rr(c, x - 16, y - 34, w + 32, h + 40, 10); c.fill();
  c.fillStyle = '#2c3350'; rr(c, x - 16, y - 34, w + 32, 30, 10); c.fill();
  const locks = [
    { label: 'DIAL', done: s.drawerOpen },
    { label: 'PADLOCK', done: s.chestOpen },
    { label: 'KEYPAD', done: s.boltOpen },
  ];
  locks.forEach((lock, i) => {
    const bx = x + 8 + i * 50, by = y - 19;
    c.fillStyle = lock.done ? '#2e6b4a' : '#5a2e2e';
    rr(c, bx - 21, by - 11, 42, 22, 11); c.fill();
    text(c, lock.done ? '✓' : '✕', bx - 12, by + 1, 11, '#fff', 'center', '800', 'Verdana, sans-serif');
    text(c, lock.label, bx + 6, by + 1, 7.2, '#f2ead6', 'center', '800', 'Verdana, sans-serif');
  });
  if (s.escaped) {
    // Dawn pours in: the way out, over wet stone steps to the harbour.
    const dawn = grad(c, 0, y, 0, y + h, [[0, '#f7c873'], [0.5, '#f2e3b6'], [1, '#7fb2b5']]);
    c.fillStyle = dawn; rr(c, x, y, w, h, 6); c.fill();
    c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(x + w / 2, y + 150, 34, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#4e8b96'; c.fillRect(x, y + 238, w, h - 238);
    c.strokeStyle = 'rgba(255,244,200,0.8)'; c.lineWidth = 2.4;
    for (let r = 0; r < 4; r++) {
      c.beginPath();
      for (let px = 0; px <= w; px += 8) {
        const py = y + 252 + r * 26 + Math.sin(px * 0.1 + t * 1.6 + r) * 3;
        if (px === 0) c.moveTo(x + px, py); else c.lineTo(x + px, py);
      }
      c.stroke();
    }
    c.fillStyle = '#5a6a72';
    poly(c, [[x, y + h], [x + 26, y + h - 52], [x + w - 26, y + h - 52], [x + w, y + h]]); c.fill();
    // The door itself, swung wide against the wall.
    c.fillStyle = grad(c, x + w, y, x + w + 58, y, [[0, '#5a3d22'], [1, '#3d2816']]);
    poly(c, [[x + w, y + 6], [x + w + 54, y + 30], [x + w + 54, y + h - 16], [x + w, y + h]]); c.fill();
    c.strokeStyle = '#241708'; c.lineWidth = 2.4; c.stroke();
    const spill = c.createRadialGradient(x + w / 2, y + h / 2, 30, x + w / 2, y + h / 2, 460);
    spill.addColorStop(0, 'rgba(255,220,150,0.34)'); spill.addColorStop(1, 'rgba(255,220,150,0)');
    c.fillStyle = spill; c.fillRect(x - 460, y - 80, 920, 640);
    return;
  }
  // Closed door: heavy planks, iron straps, ring handle.
  c.fillStyle = grad(c, x, y, x + w, y, [[0, '#6b4a2c'], [0.5, '#7d5836'], [1, '#54381e']]);
  rr(c, x, y, w, h, 6); c.fill();
  c.strokeStyle = 'rgba(34,20,8,0.6)'; c.lineWidth = 2.4;
  for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x + i * (w / 5), y + 4); c.lineTo(x + i * (w / 5), y + h - 4); c.stroke(); }
  c.fillStyle = '#2c2f38';
  for (const sy of [y + 44, y + h / 2 - 8, y + h - 60]) {
    c.fillRect(x + 4, sy, w - 8, 17);
    c.fillStyle = '#9aa2ae';
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + 18 + i * 24, sy + 8.5, 3, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#2c2f38';
  }
  // Porthole with rain and the harbour light beyond.
  const px = x + w / 2, py = y + 104;
  c.fillStyle = '#c9a44e'; c.beginPath(); c.arc(px, py, 31, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#16264a'; c.beginPath(); c.arc(px, py, 25, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(px + 9, py - 6, 4, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(200,224,255,0.55)'; c.lineWidth = 1.4;
  for (let i = 0; i < 7; i++) {
    const rx = px - 18 + i * 6;
    c.beginPath(); c.moveTo(rx, py - 16 + (i % 3) * 8); c.lineTo(rx - 2, py - 4 + (i % 3) * 8); c.stroke();
  }
  c.strokeStyle = '#c9a44e'; c.lineWidth = 5;
  c.beginPath(); c.arc(x + w - 28, y + h / 2 + 34, 15, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#8a6a2f'; c.beginPath(); c.arc(x + w - 28, y + h / 2 + 18, 7, 0, Math.PI * 2); c.fill();
  // The chain and its iron padlock — the last thing between you and dawn.
  if (!s.chainOpen) {
    c.strokeStyle = '#565d6a'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 2, y + 196);
    c.quadraticCurveTo(x + w / 2, y + 238, x + w - 2, y + 196); c.stroke();
    c.strokeStyle = '#79828f'; c.lineWidth = 2.4;
    c.setLineDash([9, 7]);
    c.beginPath(); c.moveTo(x + 2, y + 196);
    c.quadraticCurveTo(x + w / 2, y + 238, x + w - 2, y + 196); c.stroke();
    c.setLineDash([]);
    const lx = x + w / 2, ly = y + 232;
    c.strokeStyle = '#9aa2ae'; c.lineWidth = 6;
    c.beginPath(); c.arc(lx, ly - 12, 12, Math.PI, 0); c.stroke();
    c.fillStyle = grad(c, lx - 18, ly - 14, lx + 18, ly + 24, [[0, '#7d8794'], [1, '#454c58']]);
    rr(c, lx - 18, ly - 14, 36, 38, 7); c.fill();
    c.fillStyle = '#14161c';
    c.beginPath(); c.arc(lx, ly + 2, 5, 0, Math.PI * 2); c.fill();
    c.fillRect(lx - 2.4, ly + 2, 4.8, 11);
  } else {
    text(c, 'chain open', x + w / 2, y + 226, 14, '#bfe6c8', 'center', '700');
  }
  // Keypad panel bolted to the wall beside the door.
  const kx = x - 52, ky = y + 168;
  c.fillStyle = '#22242e'; rr(c, kx, ky, 44, 96, 7); c.fill();
  c.strokeStyle = '#4a5064'; c.lineWidth = 2; rr(c, kx, ky, 44, 96, 7); c.stroke();
  c.fillStyle = s.boltOpen ? '#37d67a' : '#e5484d';
  c.beginPath(); c.arc(kx + 22, ky + 13, 5.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#101820'; rr(c, kx + 6, ky + 24, 32, 15, 3); c.fill();
  text(c, s.boltOpen ? 'OPEN' : '• • • •', kx + 22, ky + 32, 9.5, s.boltOpen ? '#37d67a' : '#8fd8ff', 'center', '800', 'Verdana, sans-serif');
  for (let r = 0; r < 4; r++) for (let col = 0; col < 3; col++) {
    c.fillStyle = '#39415a';
    rr(c, kx + 6 + col * 11.5, ky + 45 + r * 12.5, 9, 9.5, 2.4); c.fill();
  }
  // The clue hidden in plain sight: glow-paint numerals above the door,
  // invisible while the lamp burns, plain as stars once it is out.
  if (!lampOn) {
    c.save();
    c.shadowColor = '#7fe8c9'; c.shadowBlur = 16;
    text(c, '3   9   1   8', x + w / 2, y - 44, 32, '#a9f5dc', 'center', '800', 'Verdana, sans-serif');
    c.restore();
  }
  if (!lampOn) { c.fillStyle = 'rgba(10,16,36,0.26)'; rr(c, x - 56, y - 34, w + 92, h + 40, 10); c.fill(); }
}

function drawRugAndCat(c, t, lampOn) {
  // Woven rug with a compass rose.
  c.fillStyle = lampOn ? '#6e3440' : '#47222c';
  poly(c, [[420, 566], [880, 566], [962, 642], [338, 642]]); c.fill();
  c.strokeStyle = '#c9a44e'; c.lineWidth = 3;
  poly(c, [[442, 576], [858, 576], [926, 636], [374, 636]]); c.stroke();
  c.strokeStyle = 'rgba(232,197,120,0.55)'; c.lineWidth = 2;
  const cx = 650, cy = 606;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    c.beginPath(); c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 17); c.stroke();
  }
  c.beginPath(); c.ellipse(cx, cy, 30, 10, 0, 0, Math.PI * 2); c.stroke();
  // Biscuit the cat, asleep on the rug, breathing slowly.
  const breathe = Math.sin(t * 1.5) * 1.6;
  c.fillStyle = '#c97e3d';
  c.beginPath(); c.ellipse(768, 608 - breathe * 0.4, 44, 19 + breathe, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(728, 600 - breathe * 0.4, 17, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#a8622c';
  poly(c, [[716, 588], [722, 574], [730, 586]]); c.fill();
  poly(c, [[730, 586], [740, 574], [744, 588]]); c.fill();
  c.strokeStyle = '#8a4f22'; c.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.moveTo(756 + i * 16, 592); c.quadraticCurveTo(762 + i * 16, 606, 756 + i * 16, 620); c.stroke();
  }
  c.strokeStyle = '#c97e3d'; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(808, 614);
  c.quadraticCurveTo(838, 616 + Math.sin(t * 1.1) * 3, 834, 598); c.stroke();
  c.strokeStyle = '#5a3a1c'; c.lineWidth = 2.2;
  c.beginPath(); c.arc(722, 602, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.fillStyle = '#e8a0a8'; poly(c, [[714, 606], [719, 606], [716.5, 610]]); c.fill();
  text(c, 'z', 706, 578 + Math.sin(t * 1.5) * 2, 15, 'rgba(220,232,255,0.75)', 'center', '700');
  text(c, 'z', 694, 562 + Math.sin(t * 1.5 + 1) * 2, 19, 'rgba(220,232,255,0.5)', 'center', '700');
}

function drawForeground(c, t, lampOn) {
  // Telescope by the window, aimed at the harbour light.
  c.save(); c.translate(258, 452); c.rotate(-0.62);
  c.fillStyle = grad(c, 0, -11, 0, 11, [[0, '#c9a44e'], [0.5, '#8a6a2f'], [1, '#5e471c']]);
  rr(c, -72, -11, 144, 22, 9); c.fill();
  c.fillStyle = '#33363f'; rr(c, 58, -13, 18, 26, 5); c.fill();
  c.fillStyle = '#9fd8e8'; c.beginPath(); c.ellipse(76, 0, 4, 9, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  c.strokeStyle = '#4a3018'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(258, 458); c.lineTo(226, 540); c.stroke();
  c.beginPath(); c.moveTo(258, 458); c.lineTo(292, 540); c.stroke();
  c.beginPath(); c.moveTo(258, 458); c.lineTo(258, 544); c.stroke();
  // Tall plant in a brass pot, right foreground.
  const px = 1152, py = 556;
  c.fillStyle = grad(c, px - 42, py, px + 42, py + 84, [[0, '#a87f34'], [1, '#6e521c']]);
  poly(c, [[px - 44, py], [px + 44, py], [px + 32, py + 84], [px - 32, py + 84]]); c.fill();
  c.fillStyle = '#3a2818'; c.beginPath(); c.ellipse(px, py, 44, 10, 0, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI / 2 + (i - 5) * 0.24 + Math.sin(t * 0.9 + i) * 0.02;
    const len = 96 + (i % 4) * 26;
    const ex = px + Math.cos(a) * len, ey = py - 6 + Math.sin(a) * len;
    c.strokeStyle = i % 2 ? '#4a7a44' : '#5f8a52'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(px, py - 4);
    c.quadraticCurveTo(px + Math.cos(a) * len * 0.55, py - 6 + Math.sin(a) * len * 0.7, ex, ey);
    c.stroke();
    c.fillStyle = i % 2 ? '#5f9a52' : '#74b264';
    c.beginPath(); c.ellipse(ex, ey, 15, 7, a + 0.5, 0, Math.PI * 2); c.fill();
  }
  // Stack of charts and a coil of rope by the door.
  c.fillStyle = '#e6dcc2'; rr(c, 1078, 596, 86, 12, 3); c.fill();
  c.fillStyle = '#d9c9a3'; rr(c, 1086, 584, 72, 12, 3); c.fill();
  c.strokeStyle = '#a8895a'; c.lineWidth = 7;
  c.beginPath(); c.ellipse(1032, 616, 34, 13, 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(1032, 608, 26, 10, 0, 0, Math.PI * 2); c.stroke();
  if (!lampOn) { c.fillStyle = 'rgba(10,16,36,0.34)'; c.fillRect(0, 380, 1280, 265); }
}

export function drawRoom(c, t, s) {
  drawShell(c, t, s.lampOn);
  drawWindow(c, t, s.lampOn, s.escaped);
  drawPainting(c, t, s.lampOn);
  drawClock(c, t, s.lampOn, s.panelOpen, s.crankFitted);
  drawDoor(c, t, s.lampOn, s);
  drawBookshelf(c, t, s.lampOn, s.panelOpen);
  drawRugAndCat(c, t, s.lampOn);
  drawDesk(c, t, s.lampOn, s.drawerOpen);
  drawChest(c, t, s.lampOn, s.chestOpen, s.inv.includes('crank') || s.crankFitted);
  drawLamp(c, t, s.lampOn);
  drawForeground(c, t, s.lampOn);
  // Dust motes drifting in the lamplight.
  if (s.lampOn && !s.escaped) {
    const rnd = seeded(42);
    c.fillStyle = 'rgba(255,232,180,0.5)';
    for (let i = 0; i < 36; i++) {
      const mx = 240 + rnd() * 760;
      const my = 110 + ((rnd() * 430 + t * (4 + rnd() * 7)) % 430);
      c.beginPath(); c.arc(mx + Math.sin(t + i) * 5, my, 1.3, 0, Math.PI * 2); c.fill();
    }
  }
  if (!s.lampOn && !s.escaped) {
    // Moonlight pool from the window when the lamp is out.
    const pool = c.createRadialGradient(340, 300, 20, 420, 480, 420);
    pool.addColorStop(0, 'rgba(150,190,255,0.20)');
    pool.addColorStop(1, 'rgba(150,190,255,0)');
    c.fillStyle = pool; c.fillRect(0, 60, 900, 590);
  }
}
