// The Tide-Clock Room — the whole room painted in Canvas 2D, one frame.
// A lighthouse keeper's study at night: rain on the window, a stopped
// pendulum clock, a sleeping cat, and a door held by three locks.

export const W = 1280;
export const H = 720;

export function rr(c, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.lineTo(x + w - rad, y);
  c.arcTo(x + w, y, x + w, y + rad, rad);
  c.lineTo(x + w, y + h - rad);
  c.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  c.lineTo(x + rad, y + h);
  c.arcTo(x, y + h, x, y + h - rad, rad);
  c.lineTo(x, y + rad);
  c.arcTo(x, y, x + rad, y, rad);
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
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}

export function text(c, str, x, y, { font = '16px Georgia, serif', color = '#f3e9d2', align = 'center', baseline = 'middle' } = {}) {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = baseline;
  c.fillText(str, x, y);
}

export function wrapText(c, str, x, y, maxWidth, lineHeight, opts = {}) {
  const words = String(str).split(/\s+/);
  const lines = [];
  let line = '';
  c.font = opts.font || '16px Georgia, serif';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (c.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(c, l, x, y + i * lineHeight, opts));
  return lines.length;
}

// Deterministic pseudo-random so books, rain and dust stay put frame to frame.
export function seeded(n) {
  let s = (n * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function shadow(c, x, y, rx, ry, alpha = 0.35) {
  c.save();
  c.fillStyle = `rgba(8,6,14,${alpha})`;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function woodPlanks(c, x, y, w, h, base, dark, rows) {
  c.fillStyle = base;
  c.fillRect(x, y, w, h);
  const rh = h / rows;
  for (let i = 0; i < rows; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,220,170,0.05)' : 'rgba(0,0,0,0.08)';
    c.fillRect(x, y + i * rh, w, rh);
    c.fillStyle = dark;
    c.fillRect(x, y + i * rh, w, 2);
    const rnd = seeded(40 + i);
    c.strokeStyle = 'rgba(40,22,10,0.25)';
    c.lineWidth = 1;
    for (let gLine = 0; gLine < 3; gLine++) {
      const gy = y + i * rh + 4 + rnd() * (rh - 8);
      c.beginPath();
      c.moveTo(x + 4, gy);
      c.bezierCurveTo(x + w * 0.3, gy + rnd() * 4 - 2, x + w * 0.7, gy + rnd() * 4 - 2, x + w - 4, gy);
      c.stroke();
    }
  }
}

// --- small props reused by the HUD inventory --------------------------------

export function drawKey(c, x, y, scale, color = '#d9a441') {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 3.4;
  c.beginPath(); c.arc(-13, 0, 7.5, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(-13, 0, 3, 0, Math.PI * 2); c.stroke();
  c.fillRect(-7, -2.2, 30, 4.4);
  c.fillRect(14, 2, 4.5, 8);
  c.fillRect(21, 2, 4.5, 11);
  c.restore();
}

export function drawCrank(c, x, y, scale, angle = -0.5) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  c.strokeStyle = '#8a8f98';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-16, 0); c.lineTo(2, 0); c.lineTo(2, -14); c.lineTo(18, -14);
  c.stroke();
  c.strokeStyle = '#5d6169';
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(-16, 2); c.lineTo(2, 2); c.stroke();
  // wooden grip
  c.fillStyle = '#7a4a26';
  rr(c, 10, -19, 17, 10, 5); c.fill();
  c.fillStyle = 'rgba(255,220,170,0.35)';
  rr(c, 12, -18, 13, 3, 2); c.fill();
  // square socket end
  c.fillStyle = '#6b7078';
  c.fillRect(-22, -5, 9, 10);
  c.fillStyle = '#2c2f36';
  c.fillRect(-20, -3, 5, 6);
  c.restore();
}

// --- the room shell ----------------------------------------------------------

function drawShell(c, s) {
  // back wall
  c.fillStyle = grad(c, 0, 54, 0, 560, [[0, '#3d4a5c'], [0.55, '#33404f'], [1, '#27313e']]);
  c.fillRect(0, 54, W, 506);
  // wallpaper stripes, faint
  c.fillStyle = 'rgba(255,240,210,0.035)';
  for (let x = 24; x < W; x += 48) c.fillRect(x, 54, 14, 486);
  // side walls in perspective
  c.fillStyle = grad(c, 0, 0, 150, 0, [[0, '#232d39'], [1, '#2e3a49']]);
  poly(c, [[0, 54], [118, 92], [118, 540], [0, 644]]); c.fill();
  c.fillStyle = grad(c, W, 0, W - 150, 0, [[0, '#202935'], [1, '#2b3644']]);
  poly(c, [[W, 54], [1162, 92], [1162, 540], [W, 644]]); c.fill();
  // wainscot + skirting
  c.fillStyle = '#4a3421';
  c.fillRect(118, 496, 1044, 44);
  c.fillStyle = '#5d422a';
  c.fillRect(118, 496, 1044, 6);
  c.strokeStyle = 'rgba(20,12,6,0.5)';
  c.lineWidth = 2;
  for (let x = 170; x < 1160; x += 92) c.strokeRect(x, 506, 72, 28);
  // floor boards running away from the viewer
  c.fillStyle = grad(c, 0, 540, 0, 644, [[0, '#5a3d24'], [1, '#3c2817']]);
  poly(c, [[0, 644], [118, 540], [1162, 540], [W, 644]]); c.fill();
  c.strokeStyle = 'rgba(24,14,7,0.55)';
  c.lineWidth = 2;
  for (let i = 0; i <= 14; i++) {
    const bx = 118 + (1044 / 14) * i;
    const fx = (W / 14) * i;
    c.beginPath(); c.moveTo(bx, 540); c.lineTo(fx, 644); c.stroke();
  }
  [562, 590, 620].forEach((y) => {
    c.beginPath(); c.moveTo(0, y + (y - 540) * 0.4); c.lineTo(W, y + (y - 540) * 0.4); c.stroke();
  });
  // compass-rose rug
  shadow(c, 640, 618, 330, 30, 0.3);
  c.save();
  c.translate(640, 606);
  c.scale(1, 0.24);
  const rugGrad = c.createRadialGradient(0, 0, 30, 0, 0, 330);
  rugGrad.addColorStop(0, '#7c3b3b');
  rugGrad.addColorStop(0.75, '#6b3038');
  rugGrad.addColorStop(1, '#4e2430');
  c.fillStyle = rugGrad;
  c.beginPath(); c.arc(0, 0, 330, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#c9a45c'; c.lineWidth = 5;
  c.beginPath(); c.arc(0, 0, 306, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, 250, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const long = i % 2 === 0;
    c.fillStyle = long ? '#d8b96e' : '#9d7f4a';
    poly(c, [
      [Math.cos(a) * (long ? 240 : 165), Math.sin(a) * (long ? 240 : 165)],
      [Math.cos(a + 0.16) * 52, Math.sin(a + 0.16) * 52],
      [Math.cos(a - 0.16) * 52, Math.sin(a - 0.16) * 52],
    ]);
    c.fill();
  }
  c.fillStyle = '#e8d5a0';
  c.beginPath(); c.arc(0, 0, 30, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6b3038';
  c.beginPath(); c.arc(0, 0, 17, 0, Math.PI * 2); c.fill();
  c.restore();
  text(c, 'N', 640, 540, { font: 'bold 15px Georgia, serif', color: 'rgba(232,213,160,0.8)' });
}

function drawWindow(c, t, s) {
  const x = 238, y = 94, w = 196, h = 252;
  shadow(c, x + w / 2, y + h + 14, w / 2, 10, 0.3);
  // frame + sill
  c.fillStyle = '#4c3520';
  rr(c, x - 8, y - 8, w + 16, h + 16, 6); c.fill();
  c.fillStyle = '#5f4429';
  rr(c, x - 14, y + h + 6, w + 28, 14, 4); c.fill();
  // night sky and the risen tide
  c.save();
  rr(c, x, y, w, h, 3); c.clip();
  c.fillStyle = grad(c, 0, y, 0, y + h, [[0, '#101c33'], [0.5, '#1b2c47'], [0.62, '#274058'], [1, '#16303f']]);
  c.fillRect(x, y, w, h);
  // moon + halo
  const halo = c.createRadialGradient(x + 148, y + 46, 4, x + 148, y + 46, 58);
  halo.addColorStop(0, 'rgba(240,244,220,0.55)');
  halo.addColorStop(1, 'rgba(240,244,220,0)');
  c.fillStyle = halo;
  c.fillRect(x + 84, y - 16, 128, 128);
  c.fillStyle = '#eef0da';
  c.beginPath(); c.arc(x + 148, y + 46, 19, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(180,186,170,0.6)';
  [[-6, -4, 4], [7, 6, 3], [2, -11, 2.4]].forEach(([dx, dy, r]) => {
    c.beginPath(); c.arc(x + 148 + dx, y + 46 + dy, r, 0, Math.PI * 2); c.fill();
  });
  // clouds drifting past
  c.fillStyle = 'rgba(24,36,56,0.75)';
  for (let i = 0; i < 3; i++) {
    const cx = x + ((i * 83 + t * (4 + i * 2)) % (w + 90)) - 45;
    const cy = y + 26 + i * 30;
    c.beginPath();
    c.ellipse(cx, cy, 44, 11, 0, 0, Math.PI * 2);
    c.ellipse(cx + 26, cy + 4, 32, 9, 0, 0, Math.PI * 2);
    c.fill();
  }
  // distant lighthouse, beam sweeping the water
  const lx = x + 40, ly = y + 150;
  c.fillStyle = '#0d1626';
  poly(c, [[x, y + 168], [lx - 18, y + 152], [lx + 26, y + 160], [x + 92, y + 172], [x, y + 178]]); c.fill();
  c.fillStyle = '#d8d3c4';
  poly(c, [[lx - 6, ly], [lx + 6, ly], [lx + 4, ly - 44], [lx - 4, ly - 44]]); c.fill();
  c.fillStyle = '#a63d3d';
  poly(c, [[lx - 5.4, ly - 14], [lx + 5.4, ly - 14], [lx + 4.8, ly - 26], [lx - 4.8, ly - 26]]); c.fill();
  c.fillStyle = '#22304a';
  c.fillRect(lx - 6, ly - 52, 12, 9);
  const beamA = Math.sin(t * 0.55) * 0.5 + 0.25;
  const beam = c.createLinearGradient(lx, ly - 48, lx + Math.cos(beamA) * 190, ly - 48 + Math.sin(beamA) * 190);
  beam.addColorStop(0, 'rgba(255,240,180,0.5)');
  beam.addColorStop(1, 'rgba(255,240,180,0)');
  c.fillStyle = beam;
  poly(c, [[lx, ly - 48],
    [lx + Math.cos(beamA - 0.09) * 200, ly - 48 + Math.sin(beamA - 0.09) * 200],
    [lx + Math.cos(beamA + 0.09) * 200, ly - 48 + Math.sin(beamA + 0.09) * 200]]);
  c.fill();
  c.fillStyle = '#ffeeb0';
  c.beginPath(); c.arc(lx, ly - 48, 4, 0, Math.PI * 2); c.fill();
  // the tide, high and restless
  for (let row = 0; row < 5; row++) {
    const wy = y + 178 + row * 16;
    c.strokeStyle = `rgba(150,200,225,${0.5 - row * 0.07})`;
    c.lineWidth = 2;
    c.beginPath();
    for (let px = 0; px <= w; px += 8) {
      const yy = wy + Math.sin(px * 0.09 + t * 2.2 + row * 1.7) * 2.6;
      if (px === 0) c.moveTo(x + px, yy); else c.lineTo(x + px, yy);
    }
    c.stroke();
  }
  // moon glitter path
  c.fillStyle = 'rgba(238,240,218,0.35)';
  const rnd = seeded(7);
  for (let i = 0; i < 26; i++) {
    const gy = y + 176 + rnd() * 68;
    const gx = x + 148 + (rnd() - 0.5) * (14 + (gy - y - 176) * 0.5) + Math.sin(t * 3 + i) * 2;
    c.fillRect(gx, gy, 5 + rnd() * 9, 1.6);
  }
  // rain streaking the glass
  c.strokeStyle = 'rgba(190,220,245,0.5)';
  c.lineWidth = 1.4;
  const rain = seeded(99);
  for (let i = 0; i < 46; i++) {
    const rx = x + rain() * w;
    const speed = 130 + rain() * 160;
    const ry = y + ((rain() * h + t * speed) % (h + 24)) - 12;
    c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 13); c.stroke();
  }
  c.restore();
  // muntins
  c.fillStyle = '#4c3520';
  c.fillRect(x + w / 2 - 4, y, 8, h);
  c.fillRect(x, y + h / 3 - 4, w, 8);
  c.fillRect(x, y + (2 * h) / 3 - 4, w, 8);
  c.strokeStyle = 'rgba(255,225,180,0.18)';
  c.lineWidth = 1.5;
  c.strokeRect(x - 8, y - 8, w + 16, h + 16);
  // curtains, tied back
  c.fillStyle = grad(c, x - 6, 0, x + 34, 0, [[0, '#5e2f3a'], [1, '#7c4050']]);
  poly(c, [[x - 8, y - 10], [x + 30, y - 10], [x + 16, y + 120], [x + 26, y + h + 4], [x - 8, y + h + 4]]); c.fill();
  c.fillStyle = grad(c, x + w + 6, 0, x + w - 34, 0, [[0, '#5e2f3a'], [1, '#7c4050']]);
  poly(c, [[x + w + 8, y - 10], [x + w - 30, y - 10], [x + w - 16, y + 120], [x + w - 26, y + h + 4], [x + w + 8, y + h + 4]]); c.fill();
  c.fillStyle = '#c9a45c';
  c.fillRect(x - 12, y - 16, w + 24, 5);
  c.beginPath(); c.arc(x - 14, y - 13, 6, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + w + 14, y - 13, 6, 0, Math.PI * 2); c.fill();
}

function drawPainting(c, t) {
  const x = 443, y = 91, w = 196, h = 196;
  shadow(c, x + w / 2, y + h + 10, w / 2, 8, 0.3);
  // gilt frame
  c.fillStyle = grad(c, x, y, x + w, y + h, [[0, '#a87f35'], [0.5, '#d9b45f'], [1, '#8a6527']]);
  rr(c, x, y, w, h, 4); c.fill();
  c.fillStyle = '#6e4f1e';
  rr(c, x + 9, y + 9, w - 18, h - 18, 3); c.fill();
  const ix = x + 15, iy = y + 15, iw = w - 30, ih = h - 52;
  c.save();
  rr(c, ix, iy, iw, ih, 2); c.clip();
  // storm sky over a black sea
  c.fillStyle = grad(c, 0, iy, 0, iy + ih, [[0, '#2b3a55'], [0.55, '#43506b'], [0.62, '#5b6678'], [1, '#1d3040']]);
  c.fillRect(ix, iy, iw, ih);
  c.fillStyle = 'rgba(230,232,220,0.85)';
  c.beginPath(); c.arc(ix + iw - 30, iy + 26, 12, 0, Math.PI * 2); c.fill();
  // rocks
  c.fillStyle = '#141c28';
  poly(c, [[ix, iy + ih], [ix + 18, iy + ih - 34], [ix + 58, iy + ih - 46], [ix + 96, iy + ih - 30], [ix + iw, iy + ih - 14], [ix + iw, iy + ih]]); c.fill();
  // the lighthouse, lamp dark — the painting remembers the night it died
  const lx = ix + 66, base = iy + ih - 40;
  c.fillStyle = '#e4ddca';
  poly(c, [[lx - 15, base], [lx + 15, base], [lx + 10, base - 92], [lx - 10, base - 92]]); c.fill();
  c.fillStyle = '#9c3a3a';
  poly(c, [[lx - 13.6, base - 26], [lx + 13.6, base - 26], [lx + 12.2, base - 48], [lx - 12.2, base - 48]]); c.fill();
  poly(c, [[lx - 11.4, base - 68], [lx + 11.4, base - 68], [lx + 10.4, base - 86], [lx - 10.4, base - 86]]); c.fill();
  c.fillStyle = '#1c2636';
  c.fillRect(lx - 12, base - 106, 24, 15);
  c.fillStyle = '#39465c';
  c.fillRect(lx - 8, base - 103, 16, 9); // dead lamp glass
  poly(c, [[lx - 14, base - 106], [lx + 14, base - 106], [lx, base - 122]]); c.fillStyle = '#141c28'; c.fill();
  c.fillStyle = '#141c28';
  c.fillRect(lx - 4, base - 18, 8, 18);
  // waves worrying the rocks
  c.strokeStyle = 'rgba(200,225,240,0.65)';
  c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const wy = iy + ih - 12 - i * 9;
    c.beginPath();
    for (let px = 0; px <= iw; px += 7) {
      const yy = wy + Math.sin(px * 0.14 + i * 2.1) * 2.4;
      if (px === 0) c.moveTo(ix + px, yy); else c.lineTo(ix + px, yy);
    }
    c.stroke();
  }
  // a small boat, rowing for the light that isn't there
  c.fillStyle = '#0f1622';
  poly(c, [[ix + 118, iy + ih - 26], [ix + 146, iy + ih - 26], [ix + 139, iy + ih - 17], [ix + 124, iy + ih - 17]]); c.fill();
  c.fillRect(ix + 130, iy + ih - 38, 3, 13);
  c.restore();
  // caption plate
  c.fillStyle = grad(c, 0, y + h - 34, 0, y + h - 6, [[0, '#caa452'], [1, '#9a7a33']]);
  rr(c, x + 10, y + h - 34, w - 20, 27, 3); c.fill();
  c.strokeStyle = 'rgba(70,50,16,0.7)'; c.lineWidth = 1;
  rr(c, x + 13, y + h - 31, w - 26, 21, 2); c.stroke();
  text(c, 'When the light died, time stopped.', x + w / 2, y + h - 20, {
    font: 'italic 11.5px Georgia, serif', color: '#3a2a0e',
  });
}

function drawClock(c, t, s) {
  const x = 660, y = 88, w = 90, h = 260;
  const cx = x + w / 2;
  shadow(c, cx, y + h + 8, w / 2 + 6, 8, 0.3);
  // tall case
  c.fillStyle = grad(c, x, 0, x + w, 0, [[0, '#4a3018'], [0.5, '#654321'], [1, '#3e2812']]);
  rr(c, x, y, w, h, 8); c.fill();
  c.strokeStyle = 'rgba(255,220,170,0.22)';
  c.lineWidth = 1.5;
  rr(c, x + 4, y + 4, w - 8, h - 8, 6); c.stroke();
  // pediment + finials
  c.fillStyle = '#54371c';
  poly(c, [[x - 4, y + 6], [x + w + 4, y + 6], [cx, y - 18]]); c.fill();
  [-1, 0, 1].forEach((i) => {
    c.fillStyle = '#c9a45c';
    c.beginPath(); c.arc(cx + i * 34, y - (i === 0 ? 22 : 8), 5, 0, Math.PI * 2); c.fill();
  });
  // dial
  const dy = y + 58, dr = 36;
  c.fillStyle = '#c9a45c';
  c.beginPath(); c.arc(cx, dy, dr + 4, 0, Math.PI * 2); c.fill();
  c.fillStyle = grad(c, cx, dy - dr, cx, dy + dr, [[0, '#f6ecd2'], [1, '#e3d3ab']]);
  c.beginPath(); c.arc(cx, dy, dr, 0, Math.PI * 2); c.fill();
  const numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  numerals.forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    text(c, n, cx + Math.cos(a) * (dr - 10), dy + Math.sin(a) * (dr - 10), {
      font: 'bold 9px Georgia, serif', color: '#3c2c14',
    });
  });
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r1 = dr - (i % 5 === 0 ? 5 : 3);
    c.strokeStyle = 'rgba(60,44,20,0.6)';
    c.lineWidth = i % 5 === 0 ? 1.6 : 0.8;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r1, dy + Math.sin(a) * r1);
    c.lineTo(cx + Math.cos(a) * (dr - 1), dy + Math.sin(a) * (dr - 1));
    c.stroke();
  }
  // hands stopped at 7:24 — the minute the light went out
  const hourA = ((7 + 24 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (24 / 60) * Math.PI * 2 - Math.PI / 2;
  c.strokeStyle = '#2c1e0c';
  c.lineCap = 'round';
  c.lineWidth = 4.5;
  c.beginPath(); c.moveTo(cx, dy); c.lineTo(cx + Math.cos(hourA) * 19, dy + Math.sin(hourA) * 19); c.stroke();
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(cx, dy); c.lineTo(cx + Math.cos(minA) * 28, dy + Math.sin(minA) * 28); c.stroke();
  c.fillStyle = '#8a6527';
  c.beginPath(); c.arc(cx, dy, 4, 0, Math.PI * 2); c.fill();
  // square winding hole below the dial
  c.fillStyle = '#1d1206';
  c.fillRect(cx - 6, dy + dr + 12, 12, 12);
  c.strokeStyle = '#c9a45c'; c.lineWidth = 1.5;
  c.strokeRect(cx - 6, dy + dr + 12, 12, 12);
  if (s.crankFitted) drawCrank(c, cx + 4, dy + dr + 18, 1.05, -0.6 + Math.sin(t * 0.8) * 0.04);
  // glazed pendulum door
  const px = x + 14, py = y + 150, pw = w - 28, ph = 96;
  c.fillStyle = '#2a1a0c';
  rr(c, px - 3, py - 3, pw + 6, ph + 6, 5); c.fill();
  c.fillStyle = grad(c, 0, py, 0, py + ph, [[0, '#1c2733'], [1, '#121a24']]);
  rr(c, px, py, pw, ph, 4); c.fill();
  // weights on chains
  c.strokeStyle = 'rgba(200,170,110,0.55)';
  c.lineWidth = 1.4;
  [-16, 16].forEach((dx) => {
    c.beginPath(); c.moveTo(cx + dx, py); c.lineTo(cx + dx, py + 52); c.stroke();
    c.fillStyle = '#8a6527';
    rr(c, cx + dx - 5, py + 52, 10, 26, 4); c.fill();
  });
  // pendulum, still swinging though the hands gave up years ago
  const swing = Math.sin(t * 2.4) * 0.32;
  const rodLen = 74;
  const bobX = cx + Math.sin(swing) * rodLen;
  const bobY = py + 6 + Math.cos(swing) * rodLen;
  c.strokeStyle = '#c9a45c';
  c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(cx, py + 4); c.lineTo(bobX, bobY); c.stroke();
  const bob = c.createRadialGradient(bobX - 4, bobY - 4, 2, bobX, bobY, 14);
  bob.addColorStop(0, '#f0d488');
  bob.addColorStop(1, '#9a7a33');
  c.fillStyle = bob;
  c.beginPath(); c.arc(bobX, bobY, 13, 0, Math.PI * 2); c.fill();
  // glass glare
  c.fillStyle = 'rgba(220,238,250,0.10)';
  poly(c, [[px + 6, py + ph], [px + 26, py], [px + 40, py], [px + 20, py + ph]]); c.fill();
}

const BOOK_COLORS = ['#7c3b3b', '#33506b', '#3f5d45', '#8a6527', '#5d3a5e', '#274058', '#94422e', '#44606b', '#6b3038', '#37503a'];

function drawShelf(c, t, s) {
  const x = 30, y = 96, w = 176, h = 448;
  shadow(c, x + w / 2, y + h + 8, w / 2, 9, 0.35);
  c.fillStyle = grad(c, x, 0, x + w, 0, [[0, '#3e2812'], [0.5, '#54371c'], [1, '#33200e']]);
  rr(c, x, y, w, h, 5); c.fill();
  c.fillStyle = '#241708';
  c.fillRect(x + 10, y + 12, w - 20, h - 24);
  const shelfYs = [y + 118, y + 228, y + 338, y + h - 14];
  shelfYs.forEach((sy, shelfIdx) => {
    const top = shelfIdx === 0 ? y + 12 : shelfYs[shelfIdx - 1] + 8;
    const rnd = seeded(300 + shelfIdx * 17);
    let bx = x + 16;
    while (bx < x + w - 30) {
      // the secret panel hides behind the third shelf's books
      if (shelfIdx === 2 && s.panelOpen && bx > x + 62 && bx < x + 128) { bx = x + 128; continue; }
      const bw = 11 + rnd() * 9;
      const bh = 62 + rnd() * 30;
      const lean = rnd() > 0.88 ? 0.1 : 0;
      c.save();
      c.translate(bx + bw / 2, sy);
      c.rotate(lean);
      c.fillStyle = BOOK_COLORS[Math.floor(rnd() * BOOK_COLORS.length)];
      c.fillRect(-bw / 2, -bh, bw, bh);
      c.fillStyle = 'rgba(232,213,160,0.75)';
      c.fillRect(-bw / 2 + 2, -bh + 8, bw - 4, 2);
      c.fillRect(-bw / 2 + 2, -bh + 14, bw - 4, 1.4);
      c.fillRect(-bw / 2 + 2, -12, bw - 4, 2);
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.fillRect(bw / 2 - 2.5, -bh, 2.5, bh);
      c.restore();
      bx += bw + 2.5;
    }
    // a leaning gap with a small brass astrolabe on the top shelf
    if (shelfIdx === 0) {
      c.strokeStyle = '#c9a45c'; c.lineWidth = 2.5;
      c.beginPath(); c.arc(x + w - 34, sy - 26, 20, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(x + w - 34, sy - 26, 12, 0, Math.PI * 2); c.stroke();
      c.beginPath();
      c.moveTo(x + w - 54, sy - 26); c.lineTo(x + w - 14, sy - 26);
      c.moveTo(x + w - 34, sy - 46); c.lineTo(x + w - 34, sy - 6);
      c.stroke();
    }
    if (shelfIdx === 2 && s.panelOpen) {
      // panel swung open: dark niche, iron key waiting (until taken)
      const nx = x + 64, ny = top + 14, nw = 62, nh = sy - top - 22;
      c.fillStyle = '#0c0906';
      rr(c, nx, ny, nw, nh, 3); c.fill();
      c.strokeStyle = 'rgba(201,164,92,0.5)'; c.lineWidth = 1.5;
      rr(c, nx, ny, nw, nh, 3); c.stroke();
      // the false book-front, hinged open at an angle
      c.save();
      c.translate(nx + nw, ny);
      c.transform(0.42, 0.1, 0, 1, 0, 0);
      c.fillStyle = '#33506b';
      c.fillRect(0, 0, nw, nh);
      c.fillStyle = 'rgba(232,213,160,0.7)';
      c.fillRect(6, 10, nw - 12, 2.5);
      c.fillRect(6, nh - 14, nw - 12, 2.5);
      c.restore();
      if (!s.inv.includes('ironKey')) {
        const glow = c.createRadialGradient(nx + nw / 2, ny + nh / 2, 2, nx + nw / 2, ny + nh / 2, 34);
        glow.addColorStop(0, 'rgba(255,226,160,0.35)');
        glow.addColorStop(1, 'rgba(255,226,160,0)');
        c.fillStyle = glow;
        c.fillRect(nx - 8, ny - 8, nw + 16, nh + 16);
        drawKey(c, nx + nw / 2, ny + nh / 2, 1.15, '#9aa1ab');
      }
    }
    // shelf board
    c.fillStyle = '#5d422a';
    c.fillRect(x + 8, sy, w - 16, 8);
    c.fillStyle = 'rgba(255,220,170,0.16)';
    c.fillRect(x + 8, sy, w - 16, 2);
  });
  c.strokeStyle = 'rgba(255,220,170,0.2)';
  c.lineWidth = 1.5;
  rr(c, x + 3, y + 3, w - 6, h - 6, 4); c.stroke();
}

function drawLamp(c, t, s) {
  const x = 592, baseY = 468;
  // oil lamp on the desk's right end; flame centre ~ (592, 352)
  if (s.lampOn) {
    const flicker = 1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 23 + 1.3) * 0.04;
    const glow = c.createRadialGradient(x, 352, 6, x, 352, 300 * flicker);
    glow.addColorStop(0, 'rgba(255,205,120,0.42)');
    glow.addColorStop(0.4, 'rgba(255,180,90,0.16)');
    glow.addColorStop(1, 'rgba(255,170,80,0)');
    c.fillStyle = glow;
    c.fillRect(x - 320, 40, 640, 620);
  }
  // brass font + stem
  c.fillStyle = grad(c, x - 24, 0, x + 24, 0, [[0, '#8a6527'], [0.5, '#d9b45f'], [1, '#7a5a22']]);
  c.beginPath();
  c.ellipse(x, baseY - 8, 25, 10, 0, 0, Math.PI * 2); c.fill();
  c.fillRect(x - 20, baseY - 4, 40, 5);
  c.beginPath();
  c.ellipse(x, baseY - 30, 17, 15, 0, 0, Math.PI * 2); c.fill();
  c.fillRect(x - 4, baseY - 62, 8, 20);
  // glass chimney
  c.fillStyle = 'rgba(215,235,248,0.16)';
  poly(c, [[x - 11, baseY - 60], [x - 8, 330], [x - 12, 316], [x + 12, 316], [x + 8, 330], [x + 11, baseY - 60]]);
  c.fill();
  c.strokeStyle = 'rgba(220,240,252,0.45)';
  c.lineWidth = 1.4;
  poly(c, [[x - 11, baseY - 60], [x - 8, 330], [x - 12, 316], [x + 12, 316], [x + 8, 330], [x + 11, baseY - 60]]);
  c.stroke();
  if (s.lampOn) {
    const sway = Math.sin(t * 9) * 1.6 + Math.sin(t * 17) * 0.8;
    const fh = 34 + Math.sin(t * 13) * 3;
    const flame = c.createRadialGradient(x + sway, 356, 1, x + sway, 352, 22);
    flame.addColorStop(0, 'rgba(255,252,230,0.98)');
    flame.addColorStop(0.35, 'rgba(255,214,120,0.95)');
    flame.addColorStop(0.75, 'rgba(245,140,50,0.75)');
    flame.addColorStop(1, 'rgba(220,90,30,0)');
    c.fillStyle = flame;
    c.beginPath();
    c.moveTo(x - 8, 372);
    c.quadraticCurveTo(x - 9, 352, x + sway, 372 - fh);
    c.quadraticCurveTo(x + 9, 352, x + 8, 372);
    c.closePath(); c.fill();
    c.fillStyle = '#fff8e0';
    c.beginPath(); c.ellipse(x + sway * 0.6, 362, 3.4, 7, 0, 0, Math.PI * 2); c.fill();
  } else {
    // cold wick, a thread of smoke still curling
    c.fillStyle = '#2c2118';
    c.fillRect(x - 2, 362, 4, 10);
    c.strokeStyle = 'rgba(200,205,215,0.4)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(x, 360);
    c.bezierCurveTo(x + 6 + Math.sin(t * 2) * 3, 340, x - 7, 326, x + 3 + Math.sin(t * 1.6) * 4, 306);
    c.stroke();
  }
  // carrying handle
  c.strokeStyle = '#8a6527';
  c.lineWidth = 3;
  c.beginPath(); c.arc(x + 20, baseY - 34, 11, -1.2, 1.2); c.stroke();
}

function drawDesk(c, t, s) {
  const x = 292, topY = 466, w = 340;
  shadow(c, x + w / 2, 574, w / 2 + 14, 13, 0.38);
  // legs + side panels
  c.fillStyle = '#3e2812';
  c.fillRect(x + 12, topY + 16, 16, 88);
  c.fillRect(x + w - 28, topY + 16, 16, 88);
  c.fillStyle = '#4a3018';
  c.fillRect(x + 12, topY + 16, 120, 66);
  c.fillRect(x + w - 132, topY + 16, 120, 66);
  c.strokeStyle = 'rgba(255,220,170,0.14)';
  c.lineWidth = 1.5;
  c.strokeRect(x + 22, topY + 26, 100, 46);
  c.strokeRect(x + w - 122, topY + 26, 100, 46);
  // desktop
  c.fillStyle = grad(c, 0, topY - 10, 0, topY + 16, [[0, '#7a5230'], [1, '#54371c']]);
  rr(c, x - 6, topY - 10, w + 12, 24, 5); c.fill();
  c.fillStyle = 'rgba(255,226,180,0.22)';
  c.fillRect(x - 2, topY - 9, w + 4, 3);
  // centre drawer with the three brass dial wheels
  const dx = x + 128, dy = topY + 20, dw = 96, dh = 56;
  if (s.drawerOpen) {
    // drawer pulled toward the viewer, dark cavity behind
    c.fillStyle = '#170e05';
    c.fillRect(dx - 4, dy - 4, dw + 8, dh + 8);
    c.fillStyle = '#6b4a2a';
    poly(c, [[dx - 12, dy + 26], [dx + dw + 12, dy + 26], [dx + dw + 4, dy + dh + 22], [dx - 4, dy + dh + 22]]); c.fill();
    c.fillStyle = '#54371c';
    c.fillRect(dx - 12, dy + 26, dw + 24, 14);
    c.fillStyle = '#2a1a0c';
    c.fillRect(dx - 4, dy + 34, dw + 8, 8);
    if (!s.inv.includes('brassKey')) drawKey(c, dx + dw / 2 - 14, dy + 38, 0.85, '#e3b34e');
    if (!s.inv.includes('note')) {
      c.save();
      c.translate(dx + dw / 2 + 24, dy + 38); c.rotate(0.18);
      c.fillStyle = '#efe3c2'; c.fillRect(-13, -8, 26, 16);
      c.strokeStyle = 'rgba(90,70,40,0.7)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-9, -3); c.lineTo(9, -3); c.moveTo(-9, 2); c.lineTo(6, 2); c.stroke();
      c.restore();
    }
  } else {
    c.fillStyle = grad(c, 0, dy, 0, dy + dh, [[0, '#654321'], [1, '#4a3018']]);
    rr(c, dx, dy, dw, dh, 4); c.fill();
    c.strokeStyle = 'rgba(255,220,170,0.25)'; c.lineWidth = 1.5;
    rr(c, dx + 5, dy + 5, dw - 10, dh - 10, 3); c.stroke();
    // three dial wheels peeking through slots
    for (let i = 0; i < 3; i++) {
      const wx = dx + 22 + i * 26, wy = dy + dh / 2;
      c.fillStyle = '#170e05';
      rr(c, wx - 10, wy - 17, 20, 34, 4); c.fill();
      c.fillStyle = grad(c, wx - 9, 0, wx + 9, 0, [[0, '#8a6527'], [0.5, '#e8c877'], [1, '#7a5a22']]);
      rr(c, wx - 8, wy - 15, 16, 30, 4); c.fill();
      c.strokeStyle = 'rgba(70,50,16,0.65)'; c.lineWidth = 1.2;
      [-9, -3, 3, 9].forEach((off) => {
        c.beginPath(); c.moveTo(wx - 8, wy + off); c.lineTo(wx + 8, wy + off); c.stroke();
      });
      text(c, String((s.dial && s.dial[i]) ?? 0), wx, wy, { font: 'bold 15px Georgia, serif', color: '#33240c' });
    }
  }
  // globe on a stand, left of the desk
  const gx = x + 66, gy = topY - 52;
  c.strokeStyle = '#8a6527'; c.lineWidth = 3;
  c.beginPath(); c.arc(gx, gy, 40, 0.5, Math.PI - 0.5); c.stroke();
  c.fillStyle = '#54371c';
  c.fillRect(gx - 4, gy + 34, 8, 16);
  c.beginPath(); c.ellipse(gx, topY - 4, 26, 6, 0, 0, Math.PI * 2); c.fill();
  const ocean = c.createRadialGradient(gx - 14, gy - 16, 6, gx, gy, 42);
  ocean.addColorStop(0, '#7fb0c4');
  ocean.addColorStop(1, '#2e5a74');
  c.fillStyle = ocean;
  c.beginPath(); c.arc(gx, gy, 38, 0, Math.PI * 2); c.fill();
  c.save();
  c.beginPath(); c.arc(gx, gy, 38, 0, Math.PI * 2); c.clip();
  c.fillStyle = '#c9b078';
  poly(c, [[gx - 30, gy - 18], [gx - 8, gy - 26], [gx + 2, gy - 10], [gx - 12, gy + 4], [gx - 26, gy - 2]]); c.fill();
  poly(c, [[gx + 8, gy + 6], [gx + 28, gy - 2], [gx + 32, gy + 16], [gx + 14, gy + 24]]); c.fill();
  poly(c, [[gx - 16, gy + 18], [gx + 2, gy + 14], [gx + 4, gy + 30], [gx - 10, gy + 32]]); c.fill();
  c.strokeStyle = 'rgba(240,250,255,0.35)'; c.lineWidth = 1;
  [-24, -12, 0, 12, 24].forEach((off) => {
    c.beginPath(); c.ellipse(gx, gy, Math.max(4, 38 - Math.abs(off)), 38, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(gx - 38, gy + off); c.lineTo(gx + 38, gy + off); c.stroke();
  });
  c.restore();
  // tide chart paper, curling at one corner
  c.save();
  c.translate(x + 196, topY - 24);
  c.rotate(-0.05);
  shadow(c, 0, 16, 62, 7, 0.3);
  c.fillStyle = '#efe3c2';
  rr(c, -62, -30, 124, 52, 2); c.fill();
  c.strokeStyle = 'rgba(90,120,150,0.55)'; c.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    for (let px = -54; px <= 54; px += 6) {
      const yy = -16 + i * 11 + Math.sin(px * 0.08 + i * 1.9) * 3.4;
      if (px === -54) c.moveTo(px, yy); else c.lineTo(px, yy);
    }
    c.stroke();
  }
  c.strokeStyle = 'rgba(150,60,50,0.8)';
  c.beginPath(); c.moveTo(-54, 14); c.bezierCurveTo(-20, -6, 24, 16, 54, -12); c.stroke();
  c.fillStyle = '#94422e';
  c.beginPath(); c.arc(38, -14, 3, 0, Math.PI * 2); c.fill();
  text(c, 'TIDES', -38, -22, { font: 'bold 9px Georgia, serif', color: '#5d4a26', align: 'left' });
  c.fillStyle = '#e0d0a8';
  poly(c, [[62, 22], [44, 22], [62, 6]]); c.fill();
  c.restore();
  // ink pot + quill, spectacles
  c.fillStyle = '#1c2636';
  rr(c, x + 272, topY - 22, 18, 16, 3); c.fill();
  c.strokeStyle = '#e8e2d2'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(x + 281, topY - 20); c.quadraticCurveTo(x + 296, topY - 44, x + 306, topY - 52); c.stroke();
  c.fillStyle = 'rgba(240,244,250,0.85)';
  poly(c, [[x + 306, topY - 52], [x + 292, topY - 40], [x + 300, topY - 34]]); c.fill();
  c.strokeStyle = 'rgba(201,164,92,0.9)'; c.lineWidth = 1.6;
  c.beginPath(); c.arc(x + 150, topY - 14, 10, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(x + 174, topY - 14, 10, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(x + 160, topY - 14); c.lineTo(x + 164, topY - 14); c.stroke();
  // chair with the keeper's coat over its back, front-left of the desk
  const chx = x + 6, chy = 512;
  shadow(c, chx + 42, 624, 52, 9, 0.35);
  c.fillStyle = '#3e2812';
  c.fillRect(chx, chy - 26, 9, 134);
  c.fillRect(chx + 76, chy - 26, 9, 134);
  c.fillStyle = '#54371c';
  rr(c, chx - 4, chy - 30, 93, 13, 5); c.fill();
  c.fillRect(chx - 2, chy + 52, 90, 10);
  c.fillStyle = '#54371c';
  c.fillRect(chx - 2, chy, 90, 12);
  c.fillRect(chx - 2, chy + 26, 90, 8);
  // coat: heavy oilskin, collar up, one sleeve hanging
  c.fillStyle = grad(c, chx, chy, chx + 90, chy + 130, [[0, '#4c5548'], [1, '#333b32']]);
  poly(c, [[chx + 8, chy - 6], [chx + 78, chy - 6], [chx + 88, chy + 96], [chx + 66, chy + 104], [chx + 58, chy + 40], [chx + 30, chy + 44], [chx + 24, chy + 100], [chx + 2, chy + 92]]); c.fill();
  c.fillStyle = '#3a423a';
  poly(c, [[chx + 26, chy - 14], [chx + 60, chy - 14], [chx + 52, chy + 4], [chx + 34, chy + 4]]); c.fill();
  c.strokeStyle = 'rgba(15,18,15,0.6)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(chx + 44, chy + 2); c.lineTo(chx + 44, chy + 92); c.stroke();
  c.fillStyle = '#c9a45c';
  [22, 44, 66].forEach((off) => { c.beginPath(); c.arc(chx + 44, chy + off, 2.6, 0, Math.PI * 2); c.fill(); });
  c.fillStyle = '#414b40';
  poly(c, [[chx + 76, chy + 6], [chx + 94, chy + 18], [chx + 90, chy + 78], [chx + 76, chy + 72]]); c.fill();
}

function drawChest(c, t, s) {
  const x = 644, y = 430, w = 204, h = 158;
  shadow(c, x + w / 2, y + h + 10, w / 2 + 8, 12, 0.4);
  if (s.chestOpen) {
    // lid thrown back
    c.fillStyle = grad(c, 0, y - 66, 0, y + 10, [[0, '#654321'], [1, '#4a3018']]);
    poly(c, [[x + 6, y + 26], [x + 22, y - 58], [x + w - 22, y - 58], [x + w - 6, y + 26]]); c.fill();
    c.strokeStyle = 'rgba(255,220,170,0.2)'; c.lineWidth = 1.5;
    poly(c, [[x + 22, y - 58], [x + w - 22, y - 58], [x + w - 14, y + 10], [x + 14, y + 10]]); c.stroke();
    c.fillStyle = '#2c2f36';
    c.fillRect(x + 30, y - 52, 10, 62);
    c.fillRect(x + w - 40, y - 52, 10, 62);
    // dark interior with folded sailcloth
    c.fillStyle = '#170e05';
    c.fillRect(x + 8, y + 22, w - 16, 34);
    c.fillStyle = grad(c, 0, y + 8, 0, y + 56, [[0, '#e8e0cc'], [1, '#c4b694']]);
    c.beginPath();
    c.ellipse(x + w / 2 - 26, y + 40, 62, 22, 0, Math.PI, 0);
    c.fill();
    c.beginPath();
    c.ellipse(x + w / 2 + 38, y + 44, 44, 17, 0, Math.PI, 0);
    c.fill();
    c.strokeStyle = 'rgba(120,105,75,0.6)'; c.lineWidth = 1.6;
    [-44, -18, 12, 40].forEach((dx) => {
      c.beginPath();
      c.moveTo(x + w / 2 + dx, y + 22);
      c.quadraticCurveTo(x + w / 2 + dx + 8, y + 40, x + w / 2 + dx + 2, y + 54);
      c.stroke();
    });
    if (!s.inv.includes('crank') && !s.crankFitted) {
      drawCrank(c, x + w / 2 + 34, y + 30, 1.25, -0.25);
    }
  } else {
    // domed lid
    c.fillStyle = grad(c, 0, y, 0, y + 62, [[0, '#7a5230'], [1, '#54371c']]);
    c.beginPath();
    c.moveTo(x, y + 62);
    c.quadraticCurveTo(x + w / 2, y - 34, x + w, y + 62);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(30,18,8,0.45)'; c.lineWidth = 2;
    [0.25, 0.5, 0.75].forEach((f) => {
      c.beginPath();
      c.moveTo(x + w * f, y + 62);
      c.quadraticCurveTo(x + w * f, y + 6, x + w / 2 + (f - 0.5) * 60, y + 2);
      c.stroke();
    });
  }
  // body
  woodPlanks(c, x, y + 58, w, h - 58, '#5d422a', 'rgba(24,14,7,0.6)', 3);
  c.strokeStyle = 'rgba(20,12,6,0.7)'; c.lineWidth = 2;
  c.strokeRect(x, y + 58, w, h - 58);
  // iron bands + corner plates + rope handles
  c.fillStyle = '#2c2f36';
  c.fillRect(x + 26, y + (s.chestOpen ? 58 : 18), 13, h - (s.chestOpen ? 58 : 18));
  c.fillRect(x + w - 39, y + (s.chestOpen ? 58 : 18), 13, h - (s.chestOpen ? 58 : 18));
  c.fillStyle = 'rgba(220,230,240,0.25)';
  [x + 32, x + w - 32].forEach((bx) => {
    for (let ry = y + 72; ry < y + h - 8; ry += 26) {
      c.beginPath(); c.arc(bx, ry, 2.2, 0, Math.PI * 2); c.fill();
    }
  });
  c.strokeStyle = '#a8895a'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.arc(x - 2, y + 96, 17, Math.PI * 0.55, Math.PI * 1.45); c.stroke();
  c.beginPath(); c.arc(x + w + 2, y + 96, 17, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
  // hasp + brass padlock (or the open shackle, hanging)
  const px = x + w / 2, py = y + 58;
  c.fillStyle = '#3a3e46';
  rr(c, px - 11, py - 16, 22, 30, 3); c.fill();
  if (!s.chestOpen) {
    c.strokeStyle = '#9aa1ab'; c.lineWidth = 6;
    c.beginPath(); c.arc(px, py + 22, 14, Math.PI, 0); c.stroke();
    c.fillStyle = grad(c, px - 20, 0, px + 20, 0, [[0, '#a87f35'], [0.5, '#e8c877'], [1, '#8a6527']]);
    rr(c, px - 20, py + 20, 40, 38, 7); c.fill();
    c.strokeStyle = 'rgba(70,50,16,0.6)'; c.lineWidth = 1.5;
    rr(c, px - 20, py + 20, 40, 38, 7); c.stroke();
    c.fillStyle = '#33240c';
    c.beginPath(); c.arc(px, py + 36, 5, 0, Math.PI * 2); c.fill();
    c.fillRect(px - 2.4, py + 38, 4.8, 10);
  } else {
    c.save();
    c.translate(px + 26, py + 26); c.rotate(0.5);
    c.strokeStyle = '#9aa1ab'; c.lineWidth = 5;
    c.beginPath(); c.arc(0, -8, 12, Math.PI * 0.9, Math.PI * 2.15); c.stroke();
    c.fillStyle = '#c9a45c';
    rr(c, -16, -8, 32, 30, 6); c.fill();
    c.fillStyle = '#33240c';
    c.beginPath(); c.arc(0, 5, 4, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  text(c, 'S.S. MERIDIAN', px, y + h - 18, { font: 'bold 12px Georgia, serif', color: 'rgba(232,213,160,0.55)' });
}

function drawDoor(c, t, s) {
  const x = 902, y = 128, w = 152, h = 382;
  // badges above the door: the three locks, green as they fall
  const badges = [
    ['DIAL', s.drawerOpen],
    ['PADLOCK', s.chestOpen],
    ['KEYPAD', s.boltOpen],
  ];
  badges.forEach(([label, done], i) => {
    const bx = x - 4 + i * 54, by = 66;
    c.fillStyle = done ? 'rgba(46,110,64,0.92)' : 'rgba(24,30,42,0.88)';
    rr(c, bx, by, 51, 24, 12); c.fill();
    c.strokeStyle = done ? '#7fd79a' : 'rgba(201,164,92,0.55)';
    c.lineWidth = 1.4;
    rr(c, bx, by, 51, 24, 12); c.stroke();
    text(c, (done ? '✓' : '') + label, bx + 25.5, by + 12.5, {
      font: 'bold 8px Georgia, serif', color: done ? '#e6ffe9' : '#cbbd97',
    });
  });
  // glow-paint numbers: only readable once the lamp dies
  if (!s.lampOn && !s.escaped) {
    c.save();
    c.shadowColor = 'rgba(90,230,255,0.95)';
    c.shadowBlur = 18 + Math.sin(t * 2.2) * 4;
    text(c, '3 9 1 8', x + w / 2, 110, {
      font: 'bold 31px Georgia, serif', color: '#a8f2ff',
    });
    c.shadowBlur = 6;
    text(c, '3 9 1 8', x + w / 2, 110, {
      font: 'bold 31px Georgia, serif', color: '#e8feff',
    });
    c.restore();
  }
  // stone frame
  c.fillStyle = '#39424f';
  rr(c, x - 12, y - 12, w + 24, h + 18, 8); c.fill();
  c.fillStyle = '#454f5e';
  rr(c, x - 12, y - 12, w + 24, 14, 6); c.fill();
  if (s.escaped) {
    // dawn beyond the open door
    c.save();
    rr(c, x, y, w, h, 4); c.clip();
    c.fillStyle = grad(c, 0, y, 0, y + h, [[0, '#f7c873'], [0.45, '#f2a56b'], [0.72, '#c96f5e'], [1, '#5e4a5e']]);
    c.fillRect(x, y, w, h);
    const sun = c.createRadialGradient(x + w / 2, y + 210, 4, x + w / 2, y + 210, 110);
    sun.addColorStop(0, 'rgba(255,250,220,0.95)');
    sun.addColorStop(0.25, 'rgba(255,220,150,0.65)');
    sun.addColorStop(1, 'rgba(255,200,130,0)');
    c.fillStyle = sun;
    c.fillRect(x, y, w, h);
    c.fillStyle = '#fff6da';
    c.beginPath(); c.arc(x + w / 2, y + 210, 26, 0, Math.PI * 2); c.fill();
    // headland + calm sea + gulls
    c.fillStyle = '#4a3d52';
    poly(c, [[x, y + 252], [x + 44, y + 228], [x + 84, y + 246], [x + w, y + 238], [x + w, y + 268], [x, y + 268]]); c.fill();
    c.fillStyle = '#7a5a68';
    c.fillRect(x, y + 268, w, h - 268);
    c.strokeStyle = 'rgba(255,230,190,0.7)'; c.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const wy = y + 282 + i * 15;
      c.beginPath();
      c.moveTo(x + w / 2 - 26 + Math.sin(t * 1.6 + i * 2) * 6, wy);
      c.lineTo(x + w / 2 + 26 + Math.cos(t * 1.4 + i) * 6, wy);
      c.stroke();
    }
    c.strokeStyle = 'rgba(60,44,60,0.85)'; c.lineWidth = 2; c.lineCap = 'round';
    [[x + 34, y + 84], [x + 104, y + 62], [x + 76, y + 118]].forEach(([gx, gy], i) => {
      const flap = Math.sin(t * 5 + i * 2.2) * 4;
      c.beginPath();
      c.moveTo(gx - 11, gy - flap);
      c.quadraticCurveTo(gx - 4, gy + 3, gx, gy);
      c.quadraticCurveTo(gx + 4, gy + 3, gx + 11, gy - flap);
      c.stroke();
    });
    // light spilling onto the floor
    c.restore();
    c.fillStyle = 'rgba(255,205,130,0.20)';
    poly(c, [[x + 4, y + h], [x + w - 4, y + h], [x + w + 60, 644], [x - 90, 644]]); c.fill();
    // the door itself, swung inward against the right wall
    c.save();
    c.translate(x + w, y);
    c.transform(0.34, 0.06, 0, 1, 0, 0);
    woodPlanks(c, 0, 0, w, h, '#54371c', 'rgba(24,14,7,0.6)', 1);
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2c2f36';
    c.fillRect(0, 44, w, 16);
    c.fillRect(0, h - 70, w, 16);
    c.restore();
    return;
  }
  // plank door
  c.save();
  rr(c, x, y, w, h, 4); c.clip();
  const plankW = w / 5;
  for (let i = 0; i < 5; i++) {
    c.fillStyle = grad(c, x + i * plankW, 0, x + (i + 1) * plankW, 0,
      [[0, '#4a3018'], [0.5, '#654321'], [1, '#3e2812']]);
    c.fillRect(x + i * plankW, y, plankW, h);
    const rnd = seeded(500 + i);
    c.strokeStyle = 'rgba(28,17,8,0.4)'; c.lineWidth = 1;
    for (let gLine = 0; gLine < 4; gLine++) {
      const gx = x + i * plankW + 4 + rnd() * (plankW - 8);
      c.beginPath(); c.moveTo(gx, y + 6);
      c.bezierCurveTo(gx + rnd() * 5 - 2.5, y + h * 0.35, gx + rnd() * 5 - 2.5, y + h * 0.7, gx, y + h - 6);
      c.stroke();
    }
    c.fillStyle = 'rgba(10,6,3,0.8)';
    c.fillRect(x + i * plankW - 1, y, 2, h);
  }
  // iron straps with rivets
  [y + 52, y + h - 78].forEach((sy) => {
    c.fillStyle = grad(c, 0, sy, 0, sy + 20, [[0, '#454a54'], [1, '#262a31']]);
    c.fillRect(x, sy, w, 20);
    c.fillStyle = 'rgba(225,235,245,0.35)';
    for (let rx = x + 14; rx < x + w - 6; rx += 26) {
      c.beginPath(); c.arc(rx, sy + 10, 2.6, 0, Math.PI * 2); c.fill();
    }
  });
  // porthole with rain running down it
  const pcx = x + w / 2, pcy = y + 118;
  c.fillStyle = '#8a6527';
  c.beginPath(); c.arc(pcx, pcy, 37, 0, Math.PI * 2); c.fill();
  c.fillStyle = grad(c, pcx, pcy - 31, pcx, pcy + 31, [[0, '#22364e'], [1, '#101e30']]);
  c.beginPath(); c.arc(pcx, pcy, 31, 0, Math.PI * 2); c.fill();
  c.save();
  c.beginPath(); c.arc(pcx, pcy, 31, 0, Math.PI * 2); c.clip();
  c.fillStyle = 'rgba(238,240,218,0.9)';
  c.beginPath(); c.arc(pcx + 14, pcy - 14, 8, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(190,220,245,0.65)'; c.lineWidth = 1.5;
  const pr = seeded(31);
  for (let i = 0; i < 16; i++) {
    const rx = pcx - 28 + pr() * 56;
    const ry = pcy - 34 + ((pr() * 70 + t * (46 + pr() * 60)) % 76);
    c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 1.5, ry + 8); c.stroke();
  }
  c.restore();
  c.strokeStyle = '#5d4420'; c.lineWidth = 2;
  c.beginPath(); c.arc(pcx, pcy, 34, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    c.fillStyle = '#e8c877';
    c.beginPath(); c.arc(pcx + Math.cos(a) * 34, pcy + Math.sin(a) * 34, 2.2, 0, Math.PI * 2); c.fill();
  }
  // ring handle
  c.fillStyle = '#2c2f36';
  c.beginPath(); c.arc(x + w - 26, y + 216, 11, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#454a54'; c.lineWidth = 5;
  c.beginPath(); c.arc(x + w - 26, y + 234, 15, 0, Math.PI * 2); c.stroke();
  // sliding bolt (keypad lock): thrown until the code lands
  const boltY = y + 268;
  c.fillStyle = '#33373f';
  rr(c, x + 8, boltY - 13, 58, 26, 4); c.fill();
  if (!s.boltOpen) {
    c.fillStyle = grad(c, 0, boltY - 7, 0, boltY + 7, [[0, '#9aa1ab'], [1, '#5d6169']]);
    rr(c, x + 40, boltY - 7, 86, 14, 4); c.fill();
    c.fillStyle = '#2c2f36';
    rr(c, x + w - 34, boltY - 13, 26, 26, 4); c.fill();
  } else {
    c.fillStyle = grad(c, 0, boltY - 7, 0, boltY + 7, [[0, '#9aa1ab'], [1, '#5d6169']]);
    rr(c, x + 14, boltY - 7, 52, 14, 4); c.fill();
    c.fillStyle = '#2c2f36';
    rr(c, x + w - 34, boltY - 13, 26, 26, 4); c.fill();
    c.fillStyle = 'rgba(127,215,154,0.9)';
    c.beginPath(); c.arc(x + w - 21, boltY, 3.4, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  // chain + iron padlock across the door until the iron key turns
  if (!s.chainOpen) {
    const cy1 = y + 196;
    c.strokeStyle = '#565c66'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 14, cy1 - 26);
    c.quadraticCurveTo(x + w / 2, cy1 + 34, x + w + 14, cy1 - 26);
    c.stroke();
    c.strokeStyle = '#79808c'; c.lineWidth = 2.4;
    for (let i = 0; i <= 12; i++) {
      const f = i / 12;
      const lx = (1 - f) * (1 - f) * (x - 14) + 2 * (1 - f) * f * (x + w / 2) + f * f * (x + w + 14);
      const ly = (1 - f) * (1 - f) * (cy1 - 26) + 2 * (1 - f) * f * (cy1 + 34) + f * f * (cy1 - 26);
      c.beginPath(); c.ellipse(lx, ly, 7, 4.6, f * 1.4 - 0.7, 0, Math.PI * 2); c.stroke();
    }
    const px = x + w / 2, py = cy1 + 22;
    c.strokeStyle = '#9aa1ab'; c.lineWidth = 7;
    c.beginPath(); c.arc(px, py, 16, Math.PI, 0); c.stroke();
    c.fillStyle = grad(c, px - 24, 0, px + 24, 0, [[0, '#3a3e46'], [0.5, '#5d6169'], [1, '#2c2f36']]);
    rr(c, px - 24, py, 48, 44, 8); c.fill();
    c.strokeStyle = 'rgba(220,230,240,0.3)'; c.lineWidth = 1.5;
    rr(c, px - 24, py, 48, 44, 8); c.stroke();
    c.fillStyle = '#14161a';
    c.beginPath(); c.arc(px, py + 18, 6, 0, Math.PI * 2); c.fill();
    c.fillRect(px - 3, py + 20, 6, 12);
  } else {
    // fallen chain pooled at the door's foot
    c.strokeStyle = '#565c66'; c.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.ellipse(x + 34 + i * 22, y + h - 8 - (i % 2) * 5, 13, 5, 0.2 * i, 0, Math.PI * 2);
      c.stroke();
    }
  }
}

function drawKeypad(c, t, s) {
  const x = 850, y = 296, w = 48, h = 100;
  shadow(c, x + w / 2, y + h + 6, w / 2, 6, 0.35);
  c.fillStyle = grad(c, x, 0, x + w, 0, [[0, '#2c333e'], [0.5, '#3d4654'], [1, '#232a34']]);
  rr(c, x, y, w, h, 7); c.fill();
  c.strokeStyle = 'rgba(201,164,92,0.5)'; c.lineWidth = 1.4;
  rr(c, x + 2, y + 2, w - 4, h - 4, 6); c.stroke();
  // status lamp: red while the bolt is thrown, green once it slides
  const lampCol = s.boltOpen ? '#51e07c' : '#ff5a4e';
  c.save();
  c.shadowColor = lampCol;
  c.shadowBlur = 12;
  c.fillStyle = lampCol;
  c.beginPath(); c.arc(x + w / 2, y + 14, 5.5, 0, Math.PI * 2); c.fill();
  c.restore();
  // little display
  c.fillStyle = '#0d1a14';
  rr(c, x + 7, y + 26, w - 14, 17, 3); c.fill();
  const shown = s.boltOpen ? 'OPEN' : (s.keypadEntry ? s.keypadEntry.padEnd(4, '·') : '····');
  text(c, shown, x + w / 2, y + 35, {
    font: 'bold 11px "Courier New", monospace',
    color: s.boltOpen ? '#7dffab' : '#ffb37d',
  });
  // button grid
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 3; col++) {
      const bx = x + 8 + col * 12, by = y + 50 + r * 12;
      c.fillStyle = '#1a2029';
      rr(c, bx, by, 9, 9, 2); c.fill();
      c.fillStyle = 'rgba(230,238,248,0.75)';
      c.beginPath(); c.arc(bx + 4.5, by + 4.5, 1.3, 0, Math.PI * 2); c.fill();
    }
  }
  // cable down to the bolt
  c.strokeStyle = '#1a2029'; c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x + w, y + 62);
  c.quadraticCurveTo(x + w + 12, y + 84, x + w + 16, y + 100);
  c.stroke();
}

function drawCat(c, t, s) {
  const x = 700, y = 566;
  const breathe = Math.sin(t * 1.7) * 0.02;
  shadow(c, x + 71, y + 60, 74, 10, 0.35);
  c.save();
  c.translate(x + 66, y + 44);
  c.scale(1, 1 + breathe);
  // curled body
  const fur = c.createRadialGradient(-16, -20, 8, 0, 0, 78);
  fur.addColorStop(0, '#f0a04e');
  fur.addColorStop(1, '#c96f2a');
  c.fillStyle = fur;
  c.beginPath(); c.ellipse(0, 0, 66, 30, 0, 0, Math.PI * 2); c.fill();
  // tabby stripes
  c.strokeStyle = 'rgba(140,70,20,0.55)';
  c.lineWidth = 4; c.lineCap = 'round';
  [-38, -16, 8, 32].forEach((dx, i) => {
    c.beginPath();
    c.moveTo(dx, -26 + Math.abs(i - 1.5) * 4);
    c.quadraticCurveTo(dx + 5, -8, dx + 1, 8);
    c.stroke();
  });
  // tail wrapped around, tip twitching in a dream
  const twitch = Math.max(0, Math.sin(t * 0.9)) ** 6 * Math.sin(t * 14) * 4;
  c.strokeStyle = '#d9822e'; c.lineWidth = 11;
  c.beginPath();
  c.moveTo(52, 12);
  c.quadraticCurveTo(30, 32, -26, 28);
  c.quadraticCurveTo(-58, 26, -62 + twitch, 10 + twitch * 0.5);
  c.stroke();
  c.strokeStyle = 'rgba(140,70,20,0.6)'; c.lineWidth = 3.4;
  [-40, -16, 10, 34].forEach((dx) => {
    c.beginPath(); c.moveTo(dx, 20); c.lineTo(dx + 3, 31); c.stroke();
  });
  // head resting on paws
  c.fillStyle = fur;
  c.beginPath(); c.arc(-52, -8, 25, 0, Math.PI * 2); c.fill();
  // ears
  poly(c, [[-72, -24], [-68, -42], [-54, -30]]); c.fill();
  poly(c, [[-44, -30], [-34, -44], [-28, -26]]); c.fill();
  c.fillStyle = '#f2b8a0';
  poly(c, [[-68, -27], [-66, -37], [-57, -29]]); c.fill();
  poly(c, [[-41, -31], [-35, -39], [-31, -28]]); c.fill();
  // closed, contented eyes + nose + whiskers
  c.strokeStyle = '#7a4416'; c.lineWidth = 2.2;
  c.beginPath(); c.arc(-62, -10, 6, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
  c.beginPath(); c.arc(-42, -10, 6, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
  c.fillStyle = '#c96a6a';
  poly(c, [[-55, -2], [-49, -2], [-52, 2]]); c.fill();
  c.strokeStyle = 'rgba(255,246,230,0.75)'; c.lineWidth = 1.2;
  [[-70, 0, -88, -4], [-70, 4, -87, 6], [-34, 0, -18, -5], [-34, 4, -19, 7]].forEach(([x1, y1, x2, y2]) => {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  });
  // front paws tucked out
  c.fillStyle = '#e8933f';
  c.beginPath(); c.ellipse(-38, 22, 17, 8, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(-8, 25, 16, 7.5, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(140,70,20,0.6)'; c.lineWidth = 1.6;
  [-46, -38, -30].forEach((dx) => { c.beginPath(); c.moveTo(dx, 17); c.lineTo(dx, 27); c.stroke(); });
  c.restore();
  // rising "z"s
  c.fillStyle = 'rgba(220,235,250,0.75)';
  for (let i = 0; i < 3; i++) {
    const f = ((t * 0.32 + i / 3) % 1);
    text(c, 'z', x + 18 + f * 16, y + 6 - f * 34, {
      font: `bold ${11 + f * 9}px Georgia, serif`,
      color: `rgba(220,235,250,${0.8 - f * 0.65})`,
    });
  }
}

function drawTelescope(c, t) {
  const x = 196, y = 380;
  shadow(c, x + 70, y + 162, 62, 9, 0.35);
  // tripod
  c.strokeStyle = '#4a3018'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + 66, y + 74); c.lineTo(x + 26, y + 164); c.stroke();
  c.beginPath(); c.moveTo(x + 66, y + 74); c.lineTo(x + 108, y + 164); c.stroke();
  c.beginPath(); c.moveTo(x + 66, y + 74); c.lineTo(x + 66, y + 168); c.stroke();
  c.strokeStyle = '#654321'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x + 40, y + 130); c.lineTo(x + 94, y + 130); c.stroke();
  // brass tube angled up at the window
  c.save();
  c.translate(x + 66, y + 70);
  c.rotate(-0.62);
  const tube = c.createLinearGradient(0, -13, 0, 13);
  tube.addColorStop(0, '#e8c877');
  tube.addColorStop(0.5, '#b08a3e');
  tube.addColorStop(1, '#7a5a22');
  c.fillStyle = tube;
  rr(c, -58, -11, 128, 22, 8); c.fill();
  c.fillStyle = '#8a6527';
  c.fillRect(52, -14, 16, 28);
  c.fillRect(-24, -13, 9, 26);
  c.fillRect(16, -13, 9, 26);
  // objective glass catching the moon
  c.fillStyle = '#a8d4e8';
  c.beginPath(); c.ellipse(69, 0, 4.5, 12, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.beginPath(); c.ellipse(70, -5, 1.8, 4.5, 0, 0, Math.PI * 2); c.fill();
  // eyepiece
  c.fillStyle = '#2c2f36';
  rr(c, -74, -6, 18, 12, 4); c.fill();
  c.restore();
  c.fillStyle = '#8a6527';
  c.beginPath(); c.arc(x + 66, y + 70, 9, 0, Math.PI * 2); c.fill();
}

function drawPlant(c, t) {
  const x = 1092, y = 420, w = 124;
  const cx = x + w / 2;
  shadow(c, cx, 640, 56, 9, 0.38);
  // leaves first, swaying almost imperceptibly
  const rnd = seeded(77);
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI / 2 + (i / 12 - 0.5) * 1.9 + Math.sin(t * 0.8 + i) * 0.02;
    const len = 96 + rnd() * 74;
    const ex = cx + Math.cos(a) * len;
    const ey = y + 128 + Math.sin(a) * len;
    const mx = cx + Math.cos(a) * len * 0.55 + Math.sin(a) * 16;
    const my = y + 128 + Math.sin(a) * len * 0.55 - Math.cos(a) * 16;
    c.fillStyle = i % 3 === 0 ? '#3f6d45' : i % 3 === 1 ? '#2f5738' : '#4c7d50';
    c.beginPath();
    c.moveTo(cx, y + 132);
    c.quadraticCurveTo(mx, my, ex, ey);
    c.quadraticCurveTo(mx + 13, my + 15, cx, y + 132);
    c.fill();
    c.strokeStyle = 'rgba(220,245,215,0.28)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(cx, y + 130); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
  }
  // terracotta pot
  c.fillStyle = grad(c, cx - 44, 0, cx + 44, 0, [[0, '#8a4a30'], [0.5, '#b06440'], [1, '#7a3f28']]);
  poly(c, [[cx - 42, y + 140], [cx + 42, y + 140], [cx + 32, y + 216], [cx - 32, y + 216]]); c.fill();
  c.fillStyle = '#c2744c';
  rr(c, cx - 48, y + 126, 96, 20, 5); c.fill();
  c.fillStyle = '#3a2818';
  c.beginPath(); c.ellipse(cx, y + 128, 42, 7, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(90,45,25,0.65)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(cx - 38, y + 172); c.lineTo(cx + 38, y + 172); c.stroke();
  c.beginPath(); c.moveTo(cx - 35, y + 196); c.lineTo(cx + 35, y + 196); c.stroke();
}

// --- assemble the frame ------------------------------------------------------

export function drawRoom(c, t, s) {
  drawShell(c, s);
  drawWindow(c, t, s);
  drawPainting(c, t);
  drawClock(c, t, s);
  drawShelf(c, t, s);
  drawTelescope(c, t);
  drawDesk(c, t, s);
  drawLamp(c, t, s);
  drawChest(c, t, s);
  drawDoor(c, t, s);
  drawKeypad(c, t, s);
  drawPlant(c, t);
  drawCat(c, t, s);

  if (s.escaped) {
    // dawn washes the room gold
    const wash = c.createRadialGradient(978, 320, 60, 978, 320, 760);
    wash.addColorStop(0, 'rgba(255,214,140,0.30)');
    wash.addColorStop(1, 'rgba(255,190,110,0.05)');
    c.fillStyle = wash;
    c.fillRect(0, 54, W, 590);
  } else if (s.lampOn) {
    // warm centre, cool corners; dust drifting through the lamplight
    const vig = c.createRadialGradient(592, 360, 240, 640, 360, 860);
    vig.addColorStop(0, 'rgba(10,12,26,0)');
    vig.addColorStop(1, 'rgba(8,10,24,0.42)');
    c.fillStyle = vig;
    c.fillRect(0, 54, W, 590);
    const rnd = seeded(1234);
    for (let i = 0; i < 42; i++) {
      const baseX = 300 + rnd() * 620;
      const baseY = 130 + rnd() * 430;
      const dx = Math.sin(t * 0.24 + i * 1.7) * 16;
      const dy = Math.cos(t * 0.17 + i * 2.3) * 12 + Math.sin(t * 0.5 + i) * 3;
      const tw = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.9 + i * 2.1));
      c.fillStyle = `rgba(255,232,190,${0.34 * tw})`;
      c.beginPath();
      c.arc(baseX + dx, baseY + dy, 1.1 + rnd() * 1.5, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    // lamp out: moonlight takes the room, and the paint wakes up
    c.fillStyle = 'rgba(10,18,38,0.44)';
    c.fillRect(0, 54, W, 590);
    const pool = c.createLinearGradient(336, 340, 560, 644);
    pool.addColorStop(0, 'rgba(190,220,250,0.20)');
    pool.addColorStop(1, 'rgba(190,220,250,0.03)');
    c.fillStyle = pool;
    poly(c, [[252, 346], [424, 346], [640, 644], [330, 644]]); c.fill();
    c.fillStyle = 'rgba(210,232,252,0.10)';
    poly(c, [[336, 346], [424, 346], [640, 644], [500, 644]]); c.fill();
    // the glow-paint, redrawn over the dark so it truly shines
    c.save();
    c.shadowColor = 'rgba(90,230,255,0.95)';
    c.shadowBlur = 20 + Math.sin(t * 2.2) * 5;
    text(c, '3 9 1 8', 978, 110, { font: 'bold 31px Georgia, serif', color: '#a8f2ff' });
    c.shadowBlur = 7;
    text(c, '3 9 1 8', 978, 110, { font: 'bold 31px Georgia, serif', color: '#eefeff' });
    c.restore();
    // keypad lamp still burning in the dark
    c.save();
    c.shadowColor = s.boltOpen ? '#51e07c' : '#ff5a4e';
    c.shadowBlur = 13;
    c.fillStyle = s.boltOpen ? '#51e07c' : '#ff5a4e';
    c.beginPath(); c.arc(874, 310, 5.5, 0, Math.PI * 2); c.fill();
    c.restore();
    // cat eyes, briefly, if you look — no. He sleeps on. Only his outline.
    c.strokeStyle = 'rgba(190,220,250,0.16)';
    c.lineWidth = 2;
    c.beginPath(); c.ellipse(766, 610, 68, 30, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  }
}
