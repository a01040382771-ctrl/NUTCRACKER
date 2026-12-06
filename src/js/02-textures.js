/* =====================================================================
   02 · TEXTURES — every surface is hand-painted on a canvas at load time
   ===================================================================== */
let MAX_ANISO = 4;
const TEX = {};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function toTex(cv, o = {}) {
  const t = new THREE.CanvasTexture(cv);
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = o.aniso || Math.min(4, MAX_ANISO);
  if (o.nomip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}

/* soft elongated brush dabs, wrapped so tiles stay seamless */
function dabs(ctx, w, h, n, colors, rMin, rMax, alpha, elong = 2.2, ang = null, wrap = true) {
  for (let i = 0; i < n; i++) {
    const x = rnd(0, w), y = rnd(0, h), r = rnd(rMin, rMax);
    const a = ang === null ? rnd(0, TAU) : ang + rnd(-0.35, 0.35);
    ctx.fillStyle = pick(colors);
    ctx.globalAlpha = alpha * rnd(0.45, 1);
    const ext = r * elong;
    const draw = (ox, oy) => {
      ctx.save(); ctx.translate(x + ox, y + oy); ctx.rotate(a); ctx.scale(elong, 1);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.restore();
    };
    draw(0, 0);
    if (wrap) {
      if (x < ext) draw(w, 0); if (x > w - ext) draw(-w, 0);
      if (y < ext) draw(0, h); if (y > h - ext) draw(0, -h);
    }
  }
  ctx.globalAlpha = 1;
}
function speckle(ctx, w, h, n, color, alpha, size = 1.2) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = alpha * rng();
    ctx.fillRect(rnd(0, w), rnd(0, h), size, size);
  }
  ctx.globalAlpha = 1;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function starPath(ctx, cx, cy, R, r, n = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? r : R, a = rot + (i * Math.PI) / n;
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
}

/* ---- generic painterly detail map (multiplies vertex colours) ---- */
function brushTex() {
  const s = 256, cv = makeCanvas(s, s), c = cv.getContext('2d');
  c.fillStyle = '#f4f1ee'; c.fillRect(0, 0, s, s);
  dabs(c, s, s, 260, ['#ffffff', '#fffaf3'], 6, 18, 0.35, 2.6);
  dabs(c, s, s, 180, ['#d9d1cc', '#e3dbd6', '#cfc6c2'], 4, 14, 0.22, 2.8);
  speckle(c, s, s, 1600, '#b9aea8', 0.25);
  return toTex(cv, { repeat: true });
}

/* ---- damask wallpaper (powder pink, ivory, gold) ---- */
function damaskMotif(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(253,244,236,0.72)';
  c.strokeStyle = 'rgba(196,150,74,0.85)';
  c.lineWidth = 1.7;
  const ell = (ex, ey, rx, ry, rot) => { c.beginPath(); c.ellipse(ex, ey, rx, ry, rot, 0, TAU); c.fill(); c.stroke(); };
  ell(0, -8, 10, 27, 0);
  ell(-17, 0, 7, 20, 0.62); ell(17, 0, 7, 20, -0.62);
  ell(0, -45, 5.5, 7, 0);
  c.beginPath(); c.arc(0, 20, 26, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  for (const m of [-1, 1]) {
    c.beginPath();
    for (let i = 0; i <= 26; i++) {
      const t = i / 26, a = m * (t * 4.2) - (m > 0 ? 0 : Math.PI), r = 13 * (1 - t * 0.78);
      const px = m * 27 + Math.cos(a + (m > 0 ? -1.2 : 1.2)) * r, py = 22 + Math.sin(a + (m > 0 ? -1.2 : 1.2)) * r;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
    c.beginPath(); c.ellipse(m * 34, -26, 4, 9, m * 0.5, 0, TAU); c.fill(); c.stroke();
  }
  c.beginPath(); c.moveTo(0, 30); c.quadraticCurveTo(7, 40, 0, 50); c.quadraticCurveTo(-7, 40, 0, 30); c.fill(); c.stroke();
  c.fillStyle = 'rgba(196,150,74,0.8)';
  for (const [dx, dy] of [[0, -58], [-30, 36], [30, 36]]) { c.beginPath(); c.arc(dx, dy, 2.4, 0, TAU); c.fill(); }
  c.restore();
}
function wallpaperTex() {
  const s = 512, cv = makeCanvas(s, s), c = cv.getContext('2d');
  c.fillStyle = '#f0c9cd'; c.fillRect(0, 0, s, s);
  // soft stripes
  for (const x0 of [0, 256]) {
    c.fillStyle = '#ebbcc2'; c.fillRect(x0 + 108, 0, 40, s);
    c.fillStyle = 'rgba(201,160,82,0.85)'; c.fillRect(x0 + 106, 0, 2, s); c.fillRect(x0 + 148, 0, 2, s);
    c.fillStyle = 'rgba(253,244,236,0.55)'; c.fillRect(x0 + 112, 0, 1.5, s); c.fillRect(x0 + 143, 0, 1.5, s);
    for (let y = 0; y < s; y += 32) { c.fillStyle = 'rgba(201,160,82,0.7)'; c.beginPath(); c.arc(x0 + 128, y + 16, 2.2, 0, TAU); c.fill(); }
  }
  dabs(c, s, s, 120, ['#f6d6d8', '#eab9bf', '#f8e0dc'], 10, 26, 0.18, 2.4);
  // half-drop damask
  for (const [x, y] of [[0, 128], [256, 128], [0, 384], [256, 384], [512, 128], [512, 384], [128, 0], [384, 0], [128, 256], [384, 256], [128, 512], [384, 512]]) {
    damaskMotif(c, x, y, 1.05);
  }
  dabs(c, s, s, 90, ['#fff6f2', '#e5b0b8'], 4, 10, 0.12, 3);
  speckle(c, s, s, 2200, '#a7737a', 0.12);
  return toTex(cv, { repeat: true });
}

/* ---- chevron parquet floor ---- */
function parquetTex() {
  const s = 512, cv = makeCanvas(s, s), c = cv.getContext('2d');
  const tones = ['#c99862', '#b9844f', '#d6a874', '#ad7848', '#c28d58', '#d1a06a', '#b67f4c', '#cc9a66'];
  const cols = 4, W = s / cols, P = 32;
  for (let col = 0; col < cols; col++) {
    const x0 = col * W, sl = col % 2 ? 1 : -1;
    c.save(); c.beginPath(); c.rect(x0, 0, W, s); c.clip();
    for (let j = -12; j < 30; j++) {
      const k = ((j % 16) + 16) % 16;
      const y0 = j * P;
      c.beginPath();
      const ya = (x) => y0 + sl * (x - x0) + (sl < 0 ? W : 0);
      c.moveTo(x0, ya(x0)); c.lineTo(x0 + W, ya(x0 + W));
      c.lineTo(x0 + W, ya(x0 + W) + P); c.lineTo(x0, ya(x0) + P); c.closePath();
      c.fillStyle = tones[(k * 3 + col * 5) % tones.length]; c.fill();
      // grain
      c.save(); c.clip();
      for (let g = 0; g < 7; g++) {
        c.strokeStyle = g % 2 ? 'rgba(120,70,35,0.22)' : 'rgba(255,230,190,0.16)';
        c.lineWidth = rnd(0.6, 1.6);
        const off = rnd(2, P - 2);
        c.beginPath();
        for (let x = x0; x <= x0 + W; x += 8) { const yy = ya(x) + off + Math.sin(x * 0.07 + g) * 1.4; x === x0 ? c.moveTo(x, yy) : c.lineTo(x, yy); }
        c.stroke();
      }
      c.restore();
      c.strokeStyle = 'rgba(70,38,20,0.55)'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(x0, ya(x0)); c.lineTo(x0 + W, ya(x0 + W)); c.stroke();
    }
    c.restore();
    c.fillStyle = 'rgba(70,38,20,0.6)'; c.fillRect(x0, 0, 1.6, s);
  }
  dabs(c, s, s, 70, ['#e8c08c', '#a06c3e'], 12, 30, 0.08, 3);
  speckle(c, s, s, 1800, '#5b3519', 0.2);
  return toTex(cv, { repeat: true, aniso: 8 });
}

/* ---- Persian-style carpet: burgundy field, pastel-blue medallion, gold border ---- */
function carpetTex() {
  const W = 1024, H = 640, cv = makeCanvas(W, H), c = cv.getContext('2d');
  c.fillStyle = '#7a1c35'; c.fillRect(0, 0, W, H);
  // field lattice
  c.save(); c.beginPath(); c.rect(70, 70, W - 140, H - 140); c.clip();
  c.strokeStyle = 'rgba(70,10,28,0.7)'; c.lineWidth = 3;
  for (let d = -H; d < W + H; d += 64) {
    c.beginPath(); c.moveTo(d, 0); c.lineTo(d + H, H); c.stroke();
    c.beginPath(); c.moveTo(d, H); c.lineTo(d + H, 0); c.stroke();
  }
  for (let y = 70 + 32; y < H - 70; y += 64) for (let x = 70 + ((y / 64) % 2 ? 0 : 32); x < W - 70; x += 64) {
    c.fillStyle = '#e8a3b2';
    for (let p = 0; p < 4; p++) { c.beginPath(); c.ellipse(x + Math.cos(p * TAU / 4) * 6, y + Math.sin(p * TAU / 4) * 6, 5, 3, p * TAU / 4, 0, TAU); c.fill(); }
    c.fillStyle = '#e2bb69'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill();
  }
  // corner spandrels
  for (const [cx, cy] of [[70, 70], [W - 70, 70], [70, H - 70], [W - 70, H - 70]]) {
    c.fillStyle = '#a9c4df'; c.beginPath(); c.ellipse(cx, cy, 170, 120, 0, 0, TAU); c.fill();
    c.strokeStyle = '#d9b260'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#7a1c35'; c.beginPath(); c.ellipse(cx, cy, 120, 80, 0, 0, TAU); c.fill();
    c.strokeStyle = '#f0d6a0'; c.lineWidth = 2; c.stroke();
    for (let p = 0; p < 10; p++) { const a = (p / 10) * TAU; c.fillStyle = p % 2 ? '#f2c2cb' : '#fbf1e2'; c.beginPath(); c.ellipse(cx + Math.cos(a) * 95, cy + Math.sin(a) * 63, 10, 5, a, 0, TAU); c.fill(); }
  }
  c.restore();
  // central medallion
  const mx = W / 2, my = H / 2;
  const lobed = (rx, ry, n, amp) => {
    c.beginPath();
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * TAU, k = 1 + amp * Math.pow(Math.abs(Math.cos((a * n) / 2)), 3);
      c.lineTo(mx + Math.cos(a) * rx * k, my + Math.sin(a) * ry * k);
    }
    c.closePath();
  };
  lobed(250, 170, 16, 0.12); c.fillStyle = '#d9b260'; c.fill();
  lobed(238, 160, 16, 0.12); c.fillStyle = '#a9c4df'; c.fill();
  c.strokeStyle = '#fbf1e2'; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU; c.fillStyle = i % 2 ? '#f2c2cb' : '#7a1c35';
    c.beginPath(); c.ellipse(mx + Math.cos(a) * 200, my + Math.sin(a) * 133, 16, 8, a, 0, TAU); c.fill();
  }
  c.fillStyle = '#7a1c35'; c.beginPath(); c.ellipse(mx, my, 160, 106, 0, 0, TAU); c.fill();
  c.strokeStyle = '#d9b260'; c.lineWidth = 4; c.stroke();
  c.fillStyle = '#fbf1e2'; c.beginPath(); c.ellipse(mx, my, 108, 72, 0, 0, TAU); c.fill();
  c.strokeStyle = '#d9b260'; c.lineWidth = 3; c.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    c.fillStyle = '#eaa0b0'; c.beginPath(); c.ellipse(mx + Math.cos(a) * 46, my + Math.sin(a) * 32, 30, 13, a, 0, TAU); c.fill();
    c.strokeStyle = '#b8465f'; c.lineWidth = 1.5; c.stroke();
  }
  c.fillStyle = '#d9b260'; c.beginPath(); c.arc(mx, my, 20, 0, TAU); c.fill();
  c.fillStyle = '#7a1c35'; c.beginPath(); c.arc(mx, my, 9, 0, TAU); c.fill();
  for (const sgn of [-1, 1]) { // pendants
    c.fillStyle = '#d9b260';
    c.beginPath(); c.moveTo(mx + sgn * 262, my); c.lineTo(mx + sgn * 300, my - 22); c.lineTo(mx + sgn * 338, my); c.lineTo(mx + sgn * 300, my + 22); c.closePath(); c.fill();
    c.fillStyle = '#a9c4df'; c.beginPath(); c.arc(mx + sgn * 300, my, 9, 0, TAU); c.fill();
  }
  // border bands
  c.fillStyle = '#4c0f20';
  c.fillRect(0, 0, W, 62); c.fillRect(0, H - 62, W, 62); c.fillRect(0, 0, 62, H); c.fillRect(W - 62, 0, 62, H);
  c.strokeStyle = '#d9b260'; c.lineWidth = 5; c.strokeRect(64, 64, W - 128, H - 128);
  c.strokeStyle = '#f2c2cb'; c.lineWidth = 3; c.strokeRect(72, 72, W - 144, H - 144);
  c.strokeStyle = '#d9b260'; c.lineWidth = 3; c.strokeRect(8, 8, W - 16, H - 16);
  // vine meander on border
  const vine = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(len / 46);
    c.strokeStyle = '#d9b260'; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = i / 120, px = lerp(x0, x1, t), py = lerp(y0, y1, t), off = Math.sin(t * n * Math.PI) * 11;
      const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      i ? c.lineTo(px + nx * off, py + ny * off) : c.moveTo(px + nx * off, py + ny * off);
    }
    c.stroke();
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, px = lerp(x0, x1, t), py = lerp(y0, y1, t);
      c.fillStyle = i % 2 ? '#f2c2cb' : '#a9c4df'; c.beginPath(); c.arc(px, py, 7, 0, TAU); c.fill();
      c.fillStyle = '#d9b260'; c.beginPath(); c.arc(px, py, 2.5, 0, TAU); c.fill();
    }
  };
  vine(36, 36, W - 36, 36); vine(36, H - 36, W - 36, H - 36); vine(36, 36, 36, H - 36); vine(W - 36, 36, W - 36, H - 36);
  // wear & pile
  dabs(c, W, H, 260, ['#ffffff', '#2a0510'], 8, 30, 0.04, 2.5, null, false);
  speckle(c, W, H, 26000, '#ffffff', 0.08, 1.3);
  speckle(c, W, H, 26000, '#2a0510', 0.12, 1.3);
  return toTex(cv, { aniso: 8 });
}

/* ---- snowy night village behind the windows ---- */
function nightTex() {
  const W = 1024, H = 512, cv = makeCanvas(W, H), c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#121a44'); g.addColorStop(0.42, '#34418a'); g.addColorStop(0.72, '#8f86c3'); g.addColorStop(0.86, '#d9b9d2'); g.addColorStop(1, '#e9d2df');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) {
    const x = rnd(0, W), y = rnd(0, H * 0.62), r = rnd(0.5, 1.7);
    c.fillStyle = `rgba(255,250,235,${rnd(0.4, 1)})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  // moon
  const mx = 810, my = 150;
  let mg = c.createRadialGradient(mx, my, 20, mx, my, 190);
  mg.addColorStop(0, 'rgba(255,246,214,0.55)'); mg.addColorStop(1, 'rgba(255,246,214,0)');
  c.fillStyle = mg; c.fillRect(mx - 200, my - 200, 400, 400);
  mg = c.createRadialGradient(mx - 12, my - 12, 4, mx, my, 54);
  mg.addColorStop(0, '#fffbea'); mg.addColorStop(1, '#f2deaa');
  c.fillStyle = mg; c.beginPath(); c.arc(mx, my, 52, 0, TAU); c.fill();
  c.fillStyle = 'rgba(214,190,140,0.35)';
  for (const [dx, dy, r] of [[-14, -8, 10], [16, 12, 8], [4, -22, 5], [-20, 20, 6]]) { c.beginPath(); c.arc(mx + dx, my + dy, r, 0, TAU); c.fill(); }
  // far hills
  const hills = (base, amp, col, snow) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, base - Math.sin(x * 0.006 + amp) * 26 - Math.sin(x * 0.017 + amp * 2) * 12);
    c.lineTo(W, H); c.closePath(); c.fill();
    if (snow) { c.strokeStyle = 'rgba(240,244,255,0.65)'; c.lineWidth = 3; c.stroke(); }
  };
  hills(330, 1.3, '#7c78b4', true);
  hills(362, 4.1, '#6a6aa6', true);
  // village
  const house = (x, y, w, h, roof, wall) => {
    c.fillStyle = wall; c.fillRect(x, y - h, w, h);
    c.fillStyle = roof; c.beginPath(); c.moveTo(x - 6, y - h); c.lineTo(x + w / 2, y - h - roof * 0); c.lineTo(x + w / 2, y - h - w * 0.55); c.lineTo(x + w + 6, y - h); c.closePath(); c.fill();
    c.fillStyle = '#eef2ff'; c.beginPath(); c.moveTo(x - 7, y - h + 1); c.lineTo(x + w / 2, y - h - w * 0.55 - 2); c.lineTo(x + w + 7, y - h + 1); c.lineTo(x + w + 2, y - h + 5); c.lineTo(x + w / 2, y - h - w * 0.55 + 6); c.lineTo(x - 2, y - h + 5); c.closePath(); c.fill();
    for (let i = 0; i < Math.floor(w / 14); i++) {
      const wx = x + 6 + i * 14, wy = y - h * 0.62;
      const lg = c.createRadialGradient(wx + 3, wy + 4, 1, wx + 3, wy + 4, 14);
      lg.addColorStop(0, 'rgba(255,214,130,0.55)'); lg.addColorStop(1, 'rgba(255,214,130,0)');
      c.fillStyle = lg; c.fillRect(wx - 12, wy - 10, 30, 30);
      c.fillStyle = '#ffd98a'; c.fillRect(wx, wy, 6, 8);
    }
  };
  const roofs = ['#3a3f78', '#463f7a', '#353a70'];
  for (let i = 0; i < 26; i++) {
    const x = i * 40 + rnd(-8, 8), w = rnd(26, 46), h = rnd(26, 52);
    house(x, 412 + rnd(-6, 6), w, h, 0, pick(['#4a4e8a', '#555891', '#4b4683']));
  }
  // church (left window)
  const cx = 205;
  c.fillStyle = '#434886'; c.fillRect(cx - 24, 330, 48, 86);
  c.beginPath(); c.moveTo(cx - 30, 332); c.lineTo(cx, 220); c.lineTo(cx + 30, 332); c.closePath(); c.fill();
  c.fillStyle = '#eef2ff'; c.beginPath(); c.moveTo(cx - 30, 332); c.lineTo(cx, 220); c.lineTo(cx - 4, 240); c.lineTo(cx - 24, 334); c.closePath(); c.fill();
  c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(cx, 350, 8, Math.PI, 0); c.fillRect(cx - 8, 350, 16, 14); c.fill();
  c.fillStyle = '#e8c56a'; c.fillRect(cx - 1.5, 200, 3, 22); c.fillRect(cx - 7, 206, 14, 3);
  // pines
  const pine = (x, y, s) => {
    for (let k = 0; k < 4; k++) {
      const yy = y - k * 12 * s, ww = (22 - k * 4.5) * s;
      c.fillStyle = '#25375c'; c.beginPath(); c.moveTo(x - ww, yy); c.lineTo(x, yy - 20 * s); c.lineTo(x + ww, yy); c.closePath(); c.fill();
      c.fillStyle = 'rgba(236,242,255,0.9)'; c.beginPath(); c.moveTo(x - ww * 0.6, yy - 6 * s); c.lineTo(x, yy - 20 * s); c.lineTo(x + ww * 0.3, yy - 12 * s); c.closePath(); c.fill();
    }
  };
  for (let i = 0; i < 22; i++) pine(rnd(0, W), 446 + rnd(-6, 10), rnd(0.8, 1.4));
  // foreground snow
  const sg = c.createLinearGradient(0, 430, 0, H);
  sg.addColorStop(0, '#dfe6fb'); sg.addColorStop(1, '#f6f2fb');
  c.fillStyle = sg; c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) c.lineTo(x, 440 + Math.sin(x * 0.02) * 6 + Math.sin(x * 0.05) * 3);
  c.lineTo(W, H); c.closePath(); c.fill();
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${rnd(0.35, 0.9)})`; c.beginPath(); c.arc(rnd(0, W), rnd(0, H), rnd(0.8, 2.4), 0, TAU); c.fill(); }
  dabs(c, W, H, 120, ['#ffffff', '#a8a0d8'], 10, 30, 0.04, 2.5, null, false);
  return toTex(cv, { nomip: false });
}

/* ---- porcelain doll faces (planar-projected onto the head) ---- */
function faceTex(kind, expr) {
  const s = 512, cv = makeCanvas(s, s), c = cv.getContext('2d');
  const cfg = {
    clara: { skin: '#fbe5d9', iris: ['#8a5634', '#2e170d'], brow: '#8c5537', lips: '#d8566e', blush: 'rgba(240,120,138,0.5)', lash: '#3a2015' },
    fairy: { skin: '#fcebe3', iris: ['#7da2c9', '#253a5c'], brow: '#b58a5a', lips: '#e0607b', blush: 'rgba(244,128,160,0.5)', lash: '#3d2420' },
    prince: { skin: '#f9e2d4', iris: ['#6d4a32', '#22140c'], brow: '#6a4026', lips: '#c9606e', blush: 'rgba(232,130,130,0.32)', lash: '#2f1a12' },
  }[kind];
  c.fillStyle = cfg.skin; c.fillRect(0, 0, s, s);
  const glow = c.createRadialGradient(256, 250, 30, 256, 256, 250);
  glow.addColorStop(0, 'rgba(255,248,242,0.6)'); glow.addColorStop(1, 'rgba(255,248,242,0)');
  c.fillStyle = glow; c.fillRect(0, 0, s, s);
  for (const sx of [-1, 1]) {
    const bg = c.createRadialGradient(256 + sx * 104, 318, 4, 256 + sx * 104, 318, 50);
    bg.addColorStop(0, cfg.blush); bg.addColorStop(1, 'rgba(240,120,138,0)');
    c.fillStyle = bg; c.fillRect(256 + sx * 104 - 52, 266, 104, 104);
  }
  const ex = 80, ey = 262;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // brows
  c.strokeStyle = cfg.brow; c.lineWidth = kind === 'prince' ? 7 : 4.5;
  for (const sx of [-1, 1]) {
    c.beginPath();
    if (expr === 'determined') { c.moveTo(256 + sx * (ex + 30), 198); c.quadraticCurveTo(256 + sx * ex, 196, 256 + sx * (ex - 30), 214); }
    else if (expr === 'surprised') { c.moveTo(256 + sx * (ex + 30), 196); c.quadraticCurveTo(256 + sx * ex, 172, 256 + sx * (ex - 28), 192); }
    else { c.moveTo(256 + sx * (ex + 32), 206); c.quadraticCurveTo(256 + sx * ex, 186, 256 + sx * (ex - 28), 202); }
    c.stroke();
  }
  // eyes
  for (const sx of [-1, 1]) {
    const x = 256 + sx * ex, y = ey;
    if (expr === 'blink' || expr === 'happy') {
      c.strokeStyle = cfg.lash; c.lineWidth = 6;
      c.beginPath();
      if (expr === 'blink') { c.moveTo(x - 24, y); c.quadraticCurveTo(x, y + 14, x + 24, y); }
      else { c.moveTo(x - 23, y + 8); c.quadraticCurveTo(x, y - 18, x + 23, y + 8); }
      c.stroke();
      if (kind !== 'prince') { c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + sx * 22, y + (expr === 'blink' ? 1 : 6)); c.lineTo(x + sx * 32, y + (expr === 'blink' ? 6 : -2)); c.stroke(); }
      continue;
    }
    const big = expr === 'surprised' ? 1.12 : 1;
    const rx = 23 * big, ry = (kind === 'prince' ? 25 : 29) * big;
    c.fillStyle = '#fffaf6'; c.beginPath(); c.ellipse(x, y + 2, rx + 4, ry + 3, 0, 0, TAU); c.fill();
    const ig = c.createRadialGradient(x, y + 10, 3, x, y + 2, ry);
    ig.addColorStop(0, cfg.iris[0]); ig.addColorStop(1, cfg.iris[1]);
    c.fillStyle = ig; c.beginPath(); c.ellipse(x, y + 4, rx, ry, 0, 0, TAU); c.fill();
    c.fillStyle = '#120806'; c.beginPath(); c.ellipse(x, y + 5, rx * (expr === 'surprised' ? 0.38 : 0.5), ry * 0.52, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x - 8, y - 9, 8, 9.5, -0.3, 0, TAU); c.fill();
    c.globalAlpha = 0.85; c.beginPath(); c.arc(x + 9, y + 15, 4, 0, TAU); c.fill(); c.globalAlpha = 1;
    if (kind === 'fairy') { // serene lid
      c.fillStyle = cfg.skin; c.beginPath(); c.ellipse(x, y - ry * 0.75, rx + 6, ry * 0.5, 0, 0, TAU); c.fill();
    }
    c.strokeStyle = cfg.lash; c.lineWidth = kind === 'prince' ? 5 : 7;
    c.beginPath();
    const ly = kind === 'fairy' ? y - ry * 0.3 : y - ry + 4;
    c.moveTo(x - rx - 3, y - 2); c.quadraticCurveTo(x, ly - 14, x + rx + 3, y - 2); c.stroke();
    if (kind !== 'prince') {
      c.lineWidth = 3.5;
      for (let k = 0; k < 3; k++) { c.beginPath(); const bx = x + sx * (rx - 2 + k * 3), by = y - 6 - k * 7; c.moveTo(bx, by); c.lineTo(bx + sx * 11, by - 6 - k * 2); c.stroke(); }
    }
    c.strokeStyle = 'rgba(90,50,40,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - rx + 4, y + ry + 4); c.quadraticCurveTo(x, y + ry + 10, x + rx - 4, y + ry + 4); c.stroke();
  }
  // nose
  c.strokeStyle = 'rgba(214,140,120,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(250, 304); c.quadraticCurveTo(256, 309, 262, 304); c.stroke();
  // mouth
  if (expr === 'happy') {
    c.fillStyle = '#9e2f47'; c.beginPath(); c.moveTo(232, 336); c.quadraticCurveTo(256, 372, 280, 336); c.closePath(); c.fill();
    c.fillStyle = '#ef8fa0'; c.beginPath(); c.ellipse(256, 352, 11, 6, 0, 0, Math.PI); c.fill();
  } else if (expr === 'surprised') {
    c.fillStyle = '#a3344c'; c.beginPath(); c.ellipse(256, 346, 9, 12, 0, 0, TAU); c.fill();
    c.fillStyle = '#e9849a'; c.beginPath(); c.ellipse(256, 352, 6, 4, 0, 0, TAU); c.fill();
  } else if (expr === 'determined') {
    c.strokeStyle = cfg.lips; c.lineWidth = 5; c.beginPath(); c.moveTo(240, 342); c.quadraticCurveTo(256, 348, 272, 340); c.stroke();
  } else {
    c.strokeStyle = cfg.lips; c.lineWidth = kind === 'fairy' ? 6 : 5;
    c.beginPath(); c.moveTo(234, 336); c.quadraticCurveTo(256, 354, 278, 336); c.stroke();
    c.fillStyle = kind === 'fairy' ? 'rgba(236,110,140,0.75)' : 'rgba(239,143,158,0.55)';
    c.beginPath(); c.ellipse(256, 347, kind === 'fairy' ? 12 : 9, 4, 0, 0, TAU); c.fill();
  }
  return toTex(cv);
}

/* ---- the Nutcracker: the measures his textures and his builder share (metres, in his own coordinates) ---- */
const NUT = {
  HIP: 0.695,                                  // his body hangs from this height (his hips; his feet stand on the floor)
  OVAL: 0.82,                                  // the coat is an oval: depth ÷ width
  BACK: 0.2,                                   // how far behind the middle of his body his back is (the depth of his coat at the chest)
  /* the coat: [radius, height] from the hem up to the collar, in his body's coordinates (the first point is the middle of the underside) */
  COAT: [[0.0, -0.15], [0.215, -0.15], [0.243, -0.12], [0.231, -0.06], [0.197, 0.0], [0.162, 0.05], [0.18, 0.14], [0.215, 0.26], [0.222, 0.36], [0.2, 0.445], [0.14, 0.49], [0.085, 0.512]],
  COAT_Y: [-0.4, 0.52],                        // the heights his coat texture covers (the tails hang below the coat's own hem)
  FACE: { r: 0.23, spread: 0.46 },
  /* plain patches of his textures that parts without a painted place of their own borrow (so that they share the mesh, and the draw call, of the painted part): a white strip along the bottom of
     the coat texture (satin, ruffles, belt …: [u0, v0, u1, v1]), a dark red texel in the corner of the face texture (the roof of the mouth: [u, v]), a plain felt patch of the hat texture (the peak) */
  WHITE: [0.46, 0.0, 0.54, 0.03], ROOF: [0.985, 0.015], FELT: [0.0, 0.3, 0.03, 0.6],             // the front of his head is projected straight onto the face texture: x and y in metres ÷ r × spread, round the middle (0.5, 0.5)
};
/* the radius of the coat at height y */
function nutCoatR(y) {
  const C = NUT.COAT;
  for (let i = 2; i < C.length; i++) if (y <= C[i][1]) { const a = C[i - 1], b = C[i]; return lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1]), 0, 1)); }
  return C[C.length - 1][0];
}
/* a small deterministic random generator of his own: his textures must not take numbers from the game's (the order of those numbers is part of how the rooms are laid out) */
function nutRng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---- the Nutcracker's coat: burgundy velvet, an ivory placket with two columns of buttons, gold frogging across the chest, gold piping at the hem and down the back.
   The coat is a lathe (u round it, 0.5 at the front; v the height over NUT.COAT_Y), so everything is drawn through P(x, y): a point on the front of the coat. ---- */
function nutCoatTex() {
  const W = 768, H = 768, cv = makeCanvas(W, H), c = cv.getContext('2d'), r = nutRng(77);
  const Y0 = NUT.COAT_Y[0], Y1 = NUT.COAT_Y[1];
  const P = (x, y) => [(0.5 + Math.asin(clamp(x / Math.max(0.06, nutCoatR(Math.min(y, 0.51))), -1, 1)) / TAU) * W, (1 - (y - Y0) / (Y1 - Y0)) * H];
  const Pb = (x, y) => [(((Math.PI - Math.asin(clamp(x / Math.max(0.06, nutCoatR(Math.min(y, 0.51))), -1, 1))) / TAU) % 1) * W, (1 - (y - Y0) / (Y1 - Y0)) * H];   // a point on the back (x > 0 is his left)
  /* ground: velvet, a little lighter over the chest, darker towards the hem and under the arms */
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#8c1a33'); g.addColorStop(0.42, '#8a1730'); g.addColorStop(0.7, '#7c1228'); g.addColorStop(1, '#5e0c1e');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {   // the nap of the velvet: short light and dark strokes
    const x = r() * W, y = r() * H, l = 6 + r() * 12, a = Math.PI / 2 + (r() - 0.5) * 0.5;
    c.strokeStyle = r() < 0.5 ? 'rgba(210,90,110,0.07)' : 'rgba(40,0,10,0.09)'; c.lineWidth = 1 + r();
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  c.lineCap = 'round'; c.lineJoin = 'round';
  const Q = W / 1024;
  const braid = (w) => {   // the current path as gold braid: a dark underlay, the gold, a bright thread along it
    w *= Q;
    c.strokeStyle = '#7d4d18'; c.lineWidth = w + 2; c.stroke();
    c.strokeStyle = '#dfb15a'; c.lineWidth = w; c.stroke();
    c.strokeStyle = 'rgba(255,238,170,0.85)'; c.lineWidth = Math.max(1, w * 0.28); c.stroke();
  };
  const poly = (pts) => { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  const curve = (f, a, b, n = 24) => { c.beginPath(); for (let i = 0; i <= n; i++) { const q = f(lerp(a, b, i / n)); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } };
  /* the ivory placket down the middle of the chest: wide at the chest, narrow at the waist; gold piping along both edges */
  for (const sgn of [-1, 1]) {
    const edge = (t) => { const y = lerp(0.495, 0.07, t); return P(sgn * lerp(0.052, 0.034, Math.pow(t, 0.8)), y); };
    c.beginPath(); for (let i = 0; i <= 30; i++) { const q = edge(i / 30); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
    const mid = P(0, 0.07), top = P(0, 0.495); c.lineTo(mid[0], mid[1]); c.lineTo(top[0], top[1]); c.closePath();
    const pg = c.createLinearGradient(0, P(0, 0.5)[1], 0, P(0, 0.07)[1]); pg.addColorStop(0, '#fbf4e6'); pg.addColorStop(1, '#eadfc8');
    c.fillStyle = pg; c.fill();
    c.beginPath(); for (let i = 0; i <= 30; i++) { const q = edge(i / 30); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } braid(3.2);
  }
  /* four bars of gold frogging each side, each ending in a loop and a little olive toggle at the placket */
  for (const sgn of [-1, 1]) for (let k = 0; k < 4; k++) {
    const y = 0.405 - k * 0.07, x0 = 0.056 - k * 0.004, x1 = 0.138 - k * 0.012;
    curve((t) => P(sgn * lerp(x0, x1, t), y + Math.sin(t * Math.PI) * 0.006), 0, 1, 20); braid(4);
    curve((t) => P(sgn * lerp(x0, x1, t), y - 0.016 - Math.sin(t * Math.PI) * 0.004), 0, 1, 20); braid(2.6);
    c.beginPath(); for (let i = 0; i <= 18; i++) { const a = (i / 18) * TAU, q = P(sgn * (x1 + 0.008 + Math.cos(a) * 0.012), y - 0.008 + Math.sin(a) * 0.014); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } braid(2.4);
    const t0 = P(sgn * (x0 + 0.002), y - 0.008); c.fillStyle = '#e6bb62'; c.beginPath(); c.ellipse(t0[0], t0[1], 12, 6.5, 0, 0, TAU); c.fill(); c.strokeStyle = '#7d4d18'; c.lineWidth = 1.5; c.stroke();
  }
  /* the two rings round the base of each button and the buttonholes are drawn with the buttons themselves; the gold collar line and the hem piping */
  curve((t) => P(lerp(-0.2, 0.2, t), 0.488), 0, 1, 40); braid(3);
  for (const y of [-0.142, -0.118]) { c.beginPath(); c.moveTo(0, (1 - (y - Y0) / (Y1 - Y0)) * H); c.lineTo(W, (1 - (y - Y0) / (Y1 - Y0)) * H); braid(y < -0.13 ? 4 : 2); }
  /* the back: a gold seam down the middle, two buttons' rings at the waist, piping along the tails */
  c.beginPath(); c.moveTo(1, 0); c.lineTo(1, H); braid(3); c.beginPath(); c.moveTo(W - 1, 0); c.lineTo(W - 1, H); braid(3);
  for (const sgn of [-1, 1]) {
    const e1 = (t) => Pb(sgn * 0.02, lerp(0.05, -0.4, t));
    curve(e1, 0, 1, 20); braid(2.4);
  }
  /* a very fine weave over everything, so that the velvet is not flat */
  c.globalAlpha = 0.05; c.strokeStyle = '#000';
  for (let i = -H; i < W; i += 5) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + H, H); c.stroke(); }
  c.globalAlpha = 1;
  c.fillStyle = '#ffffff'; c.fillRect(0, H * (1 - NUT.WHITE[3] - 0.01), W, H);                                              // the plain white strip the satin parts borrow (NUT.WHITE)
  return toTex(cv);
}

/* ---- the Nutcracker's painted face. The front of his head is projected straight onto this picture (NUT.FACE: 2048 pixels to the metre both ways, the middle of the face at the middle
   of the picture); everything is placed in metres on his face through F(x, y), y measured up from the middle of the head mesh. The nose, the brows and the cheeks are relief in the
   head's own shape: here they only get their colour and shadow. The picture's outer margins stay plain skin, with the same wig line along the top: the hair texture's end columns match them. ---- */
function nutFaceTex(open) {
  const S = 1024, cv = makeCanvas(S, S), c = cv.getContext('2d'), r = nutRng(5);
  const K = S * NUT.FACE.spread / NUT.FACE.r;                                      // pixels per metre
  const F = (x, y) => [S / 2 + x * K, S / 2 - y * K];
  const skin = '#f3cdb0', skinLt = '#fae0c8', skinDk = '#e3ad8e';
  c.fillStyle = skin; c.fillRect(0, 0, S, S);
  const glow = (x, y, rx, ry, col, a0, a1 = 0) => {   // a soft oval of colour
    const [px, py] = F(x, y), g = c.createRadialGradient(px, py, 0, px, py, K * rx);
    g.addColorStop(0, col.replace('A', a0)); g.addColorStop(1, col.replace('A', a1));
    c.save(); c.translate(px, py); c.scale(1, ry / rx); c.translate(-px, -py); c.fillStyle = g; c.fillRect(px - K * rx, py - K * rx, 2 * K * rx, 2 * K * rx); c.restore();
  };
  /* light and shade of a face carved from wood and painted: bright forehead and cheekbones, warm shadow in the eye sockets, under the nose, round the mouth and along the jaw */
  glow(0, 0.06, 0.2, 0.15, 'rgba(255,238,220,A)', 0.55);
  glow(0, -0.09, 0.2, 0.09, 'rgba(206,140,112,A)', 0.18);
  for (const sx of [-1, 1]) {
    glow(sx * 0.076, 0.02, 0.05, 0.034, 'rgba(188,122,98,A)', 0.2);
    glow(sx * 0.108, -0.054, 0.052, 0.04, 'rgba(228,92,98,A)', 0.5);                // the cheeks' rose
    glow(sx * 0.108, -0.05, 0.026, 0.02, 'rgba(240,120,120,A)', 0.26);
    glow(sx * 0.15, -0.02, 0.05, 0.09, 'rgba(190,128,102,A)', 0.2);                // the temples turn away into shade
  }
  glow(0, -0.056, 0.032, 0.026, 'rgba(232,112,106,A)', 0.36);                       // the tip of the nose catches the rose too
  /* soft mottling of the brush (a hand-painted toy is never one flat colour), the faint grain of the wood under the paint, and fine speckle */
  for (let i = 0; i < 150; i++) {
    const x = r() * S, y = r() * S, rad = (14 + r() * 40), g = c.createRadialGradient(x, y, 0, x, y, rad), warm = r() < 0.5;
    g.addColorStop(0, warm ? 'rgba(236,170,140,0.07)' : 'rgba(255,238,220,0.08)'); g.addColorStop(1, 'rgba(255,238,220,0)');
    c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  c.lineWidth = 1.2;
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y0 = r() * S, l = 80 + r() * 200; c.strokeStyle = r() < 0.5 ? 'rgba(190,130,100,0.09)' : 'rgba(255,240,224,0.1)';
    c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x + (r() - 0.5) * 18, y0 + l * 0.3, x + (r() - 0.5) * 18, y0 + l * 0.7, x + (r() - 0.5) * 10, y0 + l); c.stroke();
  }
  c.fillStyle = '#a46a4c';   // fine speckle (with his own random numbers: the game's stream is not touched, the rooms are laid out from it)
  for (let i = 0; i < 1400; i++) { c.globalAlpha = 0.06 * r(); c.fillRect(r() * S, r() * S, 1.4, 1.4); }
  c.globalAlpha = 1;
  c.lineCap = 'round'; c.lineJoin = 'round';

  /* the nose: a soft shadow down each side of the bridge, a pale light along its ridge, the two nostrils under the tip */
  for (const sx of [-1, 1]) {
    const [a0, b0] = F(sx * 0.024, 0.06), [a1, b1] = F(sx * 0.032, -0.04);
    const g = c.createLinearGradient(a0, b0, a1, b1); g.addColorStop(0, 'rgba(170,100,80,0)'); g.addColorStop(0.5, 'rgba(170,100,80,0.2)'); g.addColorStop(1, 'rgba(170,100,80,0.05)');
    c.strokeStyle = g; c.lineWidth = 0.012 * K; c.beginPath(); c.moveTo(a0, b0); c.quadraticCurveTo(F(sx * 0.026, 0.012)[0], F(sx * 0.026, 0.012)[1], a1, b1); c.stroke();
    glow(sx * 0.0175, -0.0685, 0.012, 0.008, 'rgba(110,48,40,A)', 0.55);
  }
  const [rx0, ry0] = F(0, 0.07), [rx1, ry1] = F(0, -0.045);
  const lg = c.createLinearGradient(rx0, ry0, rx1, ry1); lg.addColorStop(0, 'rgba(255,246,236,0)'); lg.addColorStop(0.5, 'rgba(255,246,236,0.3)'); lg.addColorStop(1, 'rgba(255,246,236,0.08)');
  c.strokeStyle = lg; c.lineWidth = 0.01 * K; c.beginPath(); c.moveTo(rx0, ry0 + 0.02 * K); c.lineTo(rx1, ry1); c.stroke();
  glow(0.004, -0.05, 0.011, 0.008, 'rgba(255,250,244,A)', 0.55);                    // a little light on the tip

  /* the smile: soft creases from the wings of the nose down to the corners of the mouth, and the corners themselves */
  for (const sx of [-1, 1]) {
    c.strokeStyle = 'rgba(160,92,72,0.2)'; c.lineWidth = 0.004 * K;
    c.beginPath(); const p0 = F(sx * 0.034, -0.07); c.moveTo(p0[0], p0[1]);
    const p1 = F(sx * 0.086, -0.09), p2 = F(sx * 0.1, -0.124); c.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); c.stroke();
    c.strokeStyle = 'rgba(176,84,86,0.55)'; c.lineWidth = 0.0035 * K;
    c.beginPath(); const m0 = F(sx * 0.082, -0.128), m1 = F(sx * 0.1, -0.12), m2 = F(sx * 0.108, -0.108); c.moveTo(m0[0], m0[1]); c.quadraticCurveTo(m1[0], m1[1], m2[0], m2[1]); c.stroke();
  }
  /* the lips, where the moustache leaves them bare: a soft rose line just above the mouth line */
  { const [l0, l1] = F(-0.092, -0.128), [r0, r1] = F(0.092, -0.128), [m0, m1] = F(0, -0.136);
    c.strokeStyle = 'rgba(196,100,102,0.5)'; c.lineWidth = 0.007 * K; c.beginPath(); c.moveTo(l0, l1); c.quadraticCurveTo(m0, m1 + 6, r0, r1); c.stroke(); }

  /* the eyes: large almond eyes with a hazel iris, the upper lid heavy and dark, the outer corner lifted a little, a crease above; the iris is clipped by the lids */
  for (const sx of [-1, 1]) {
    const cx = sx * 0.074, cy = 0.018, Z = 1.24;                                     // (Z: a little larger than life)
    const pt = (dx, dy) => F(cx + sx * dx * Z, cy + dy * Z);                         // dx > 0 towards the temple
    const inner = pt(-0.036, -0.003), outer = pt(0.037, 0.007);
    const eye = () => { const a = pt(-0.012, 0.021), b = pt(0.016, 0.021), d = pt(0.014, -0.017), e = pt(-0.014, -0.014);
      c.beginPath(); c.moveTo(inner[0], inner[1]); c.bezierCurveTo(a[0], a[1], b[0], b[1], outer[0], outer[1]); c.bezierCurveTo(d[0], d[1], e[0], e[1], inner[0], inner[1]); c.closePath(); };
    c.save(); eye(); c.clip();
    const w = c.createLinearGradient(0, pt(0, 0.022)[1], 0, pt(0, -0.016)[1]); w.addColorStop(0, '#e9ddd2'); w.addColorStop(0.35, '#fffdf8'); w.addColorStop(1, '#f6ece2');
    c.fillStyle = w; c.fillRect(0, 0, S, S);
    const ip = pt(sx * -0.001, 0.0), IR = 0.0185 * Z, ig = c.createRadialGradient(ip[0], ip[1] - 0.004 * K, 0.002 * K, ip[0], ip[1], IR * K);
    ig.addColorStop(0, '#f0c775'); ig.addColorStop(0.35, '#c98a3e'); ig.addColorStop(0.8, '#8a5226'); ig.addColorStop(1, '#2d190d');
    c.fillStyle = ig; c.beginPath(); c.arc(ip[0], ip[1], IR * K, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(30,16,8,0.9)'; c.lineWidth = 0.002 * K; c.stroke();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; c.strokeStyle = 'rgba(255,230,160,0.26)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ip[0] + Math.cos(a) * 0.006 * Z * K, ip[1] + Math.sin(a) * 0.006 * Z * K); c.lineTo(ip[0] + Math.cos(a) * 0.016 * Z * K, ip[1] + Math.sin(a) * 0.016 * Z * K); c.stroke(); }
    c.fillStyle = '#120a07'; c.beginPath(); c.arc(ip[0], ip[1], 0.0085 * Z * K, 0, TAU); c.fill();
    const sh = c.createLinearGradient(0, pt(0, 0.024)[1], 0, pt(0, 0.004)[1]); sh.addColorStop(0, 'rgba(60,30,20,0.55)'); sh.addColorStop(1, 'rgba(60,30,20,0)');
    c.fillStyle = sh; c.fillRect(0, 0, S, S);                                          // the shadow of the upper lid on the eye
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(ip[0] - sx * 0.0062 * Z * K, ip[1] - 0.0066 * Z * K, 0.0054 * Z * K, 0.0066 * Z * K, -0.4 * sx, 0, TAU); c.fill();
    c.globalAlpha = 0.85; c.beginPath(); c.arc(ip[0] + sx * 0.0072 * Z * K, ip[1] + 0.0078 * Z * K, 0.0028 * Z * K, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.restore();
    /* the lids: a dark upper line thickest over the iris and flicked up past the outer corner, a soft lower line, the crease */
    const a = pt(-0.012, 0.0215), b = pt(0.016, 0.0215);
    c.strokeStyle = '#1d0e08'; c.lineWidth = 0.0042 * K;
    c.beginPath(); c.moveTo(inner[0], inner[1]); c.bezierCurveTo(a[0], a[1], b[0], b[1], outer[0], outer[1]); c.stroke();
    c.lineWidth = 0.0026 * K; const wing = pt(0.047, 0.0155);
    c.beginPath(); c.moveTo(outer[0], outer[1]); c.quadraticCurveTo(pt(0.043, 0.0095)[0], pt(0.043, 0.0095)[1], wing[0], wing[1]); c.stroke();
    c.strokeStyle = 'rgba(70,36,26,0.55)'; c.lineWidth = 0.0017 * K;
    const d = pt(0.014, -0.0175), e = pt(-0.014, -0.0145);
    c.beginPath(); c.moveTo(outer[0], outer[1]); c.bezierCurveTo(d[0], d[1], e[0], e[1], inner[0], inner[1]); c.stroke();
    c.strokeStyle = 'rgba(120,64,46,0.5)'; c.lineWidth = 0.0022 * K;
    const q0 = pt(-0.03, 0.012), q1 = pt(0.0, 0.0335), q2 = pt(0.036, 0.0185);
    c.beginPath(); c.moveTo(q0[0], q0[1]); c.quadraticCurveTo(q1[0], q1[1], q2[0], q2[1]); c.stroke();
    for (let k = 0; k < 7; k++) {   // fine lashes along the outer half of the upper lid
      const t = 0.45 + k * 0.08, lx = lerp(inner[0], outer[0], t), ly = lerp(inner[1], outer[1], t) - Math.sin(t * Math.PI) * 0.0215 * K * 0.78;
      c.strokeStyle = '#1d0e08'; c.lineWidth = 0.0016 * K; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + sx * (0.003 + k * 0.0008) * K, ly - (0.0045 + k * 0.0005) * K); c.stroke();
    }
  }
  /* the brows: chestnut, arched, full at the nose and thinning to a fine tail, drawn as a tapered shape and then combed with short hair strokes */
  for (const sx of [-1, 1]) {
    const top = (t) => F(sx * lerp(0.03, 0.12, t), 0.066 + Math.sin(Math.pow(t, 0.9) * Math.PI) * 0.0095 - t * 0.0075 + 0.004 * (1 - t));
    const thick = (t) => 0.0105 * Math.pow(1 - t, 0.65) + 0.0021;
    c.fillStyle = '#4b2a19'; c.beginPath();
    for (let i = 0; i <= 24; i++) { const t = i / 24, q = top(t); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
    for (let i = 24; i >= 0; i--) { const t = i / 24, q = top(t); c.lineTo(q[0], q[1] + thick(t) * K); }
    c.closePath(); c.fill();
    for (let i = 0; i < 70; i++) {
      const t = r() * 0.98, q = top(t), tt = Math.min(1, t + 0.04), q2 = top(tt), dy = (r() - 0.3) * thick(t) * K;
      c.strokeStyle = r() < 0.5 ? 'rgba(94,56,32,0.55)' : 'rgba(32,16,8,0.45)'; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(q[0], q[1] + dy); c.lineTo(q2[0], q2[1] + dy - 0.0008 * K); c.stroke();
    }
  }
  /* the wig's line under the hat: ivory along the top, in little scallops where the curls begin */
  { const y0 = F(0, 0.113)[1];
    c.fillStyle = '#f5f0e7'; c.beginPath(); c.moveTo(0, 0); c.lineTo(S, 0); c.lineTo(S, y0);
    for (let i = 0; i <= 60; i++) { const x = S - (i / 60) * S, bump = Math.sin(i * 1.9) * 5 + (i % 2 ? 6 : 0); c.lineTo(x, y0 + bump); }
    c.closePath(); c.fill();
    const hg = c.createLinearGradient(0, y0 - 40, 0, y0 + 14); hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(1, 'rgba(200,170,140,0.18)');
    c.fillStyle = hg; c.fillRect(0, y0 - 40, S, 54); }
  if (open) { c.fillStyle = '#4a1414'; c.fillRect(S * 0.39, S * 0.92, S * 0.22, S * 0.08); }
  c.fillStyle = '#2a0a10'; c.fillRect(S * 0.97, S * 0.97, S * 0.03, S * 0.03);                                                // the roof of the mouth: the texel the cap's uv points at (NUT.ROOF)
  return toTex(cv);
}

/* ---- the Nutcracker's white wig: one strip that runs round the back of his head, from one temple (u = 0) to the other (u = 1) ----
   Its two end columns are the face texture's edge columns (skin, with the same ivory wig line across the top), so the seam between the painted face and the hair does not show;
   the hair itself starts a little behind the temple. Over the ivory ground: combed strands in four tones, and rolled curls (spirals) in the lower half, all kept light so that
   no stroke can be mistaken for a feature of the face. */
function nutHairTex() {
  const W = 768, H = 384, cv = makeCanvas(W, H), c = cv.getContext('2d');
  const img = c.createImageData(W, H), D = img.data;
  const skin = [243, 205, 176], hair = [245, 240, 231], shade = [213, 198, 178];
  const bandRows = Math.round(H * (0.5 - 0.113 * (NUT.FACE.spread / NUT.FACE.r)));   // the wig line of the face texture, in this texture's rows
  for (let y = 0; y < H; y++) {
    const low = y / H;                                          // 0 at the crown, 1 at the nape
    const edge = 0.125 - 0.1 * Math.exp(-Math.pow((low - 0.4) / 0.1, 2)) + 0.04 * smoothstep(0.55, 0.8, low) - 0.06 * smoothstep(0.82, 0.95, low);   // where the hair starts: a lock reaching forward at the temple, back behind the cheek, forward again at the nape
    const nape = smoothstep(0.55, 1, low) * 0.3;                // the hair is a touch creamier towards the neck
    for (let x = 0; x < W; x++) {
      const s = x / (W - 1), m = y < bandRows ? 1 : smoothstep(edge, edge + 0.045, Math.min(s, 1 - s));
      const i = (y * W + x) * 4, k2 = nape * m;
      for (let k = 0; k < 3; k++) D[i + k] = (skin[k] + (hair[k] - skin[k]) * m) * (1 - k2) + shade[k] * k2;
      D[i + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
  let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.lineCap = 'round';
  const strand = (x0, y0, len, amp, fq, col, w, sway) => {
    c.strokeStyle = col; c.lineWidth = w; c.beginPath();
    for (let y = 0; y <= len; y += 5) { const x = x0 + Math.sin(y * fq + sway) * amp + y * 0.05 * Math.sin(sway * 3); y ? c.lineTo(x, y0 + y) : c.moveTo(x, y0 + y); }
    c.stroke();
  };
  const tones = ['rgba(222,210,194,0.4)', 'rgba(255,255,255,0.5)', 'rgba(232,222,208,0.4)', 'rgba(250,246,238,0.45)'];
  for (let n = 0; n < 420; n++) {   // combed strands from the crown down to the nape, well behind the temple
    const x0 = W * (0.2 + 0.6 * r()), y0 = r() * H * 0.35, len = H * (0.45 + 0.6 * r()), ph = r() * TAU, amp = 3 + 9 * r(), fq = 0.012 + 0.02 * r();
    strand(x0, y0, len, amp, fq, tones[n % 4], 1 + 2 * r(), ph);
  }
  for (let n = 0; n < 11; n++) {    // rolled curls: a spiral of light and shade, lower down and out to the sides of the back
    const cx = W * (0.24 + 0.52 * ((n + 0.5 * (n % 2)) / 11)), cy = H * (0.66 + 0.22 * ((n * 5) % 3) / 3), R0 = 22 + 9 * r();
    for (let k = 0; k < 3; k++) {
      c.strokeStyle = k === 0 ? 'rgba(224,212,196,0.5)' : k === 1 ? 'rgba(255,255,255,0.7)' : 'rgba(238,230,216,0.5)'; c.lineWidth = 5 - k * 1.5;
      c.beginPath();
      for (let a = 0; a <= 4.2 * Math.PI; a += 0.2) { const rad = R0 * (1 - a / (4.4 * Math.PI)); const x = cx + Math.cos(a + k * 0.3) * rad, y = cy + Math.sin(a + k * 0.3) * rad * 0.8; a ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
    }
  }
  return toTex(cv);
}

/* ---- the Nutcracker's shako: black felt, a burgundy headband and a top band both worked in gold lace (scrolls and pearls), gold braid down each side, and a panel framed in gold
   on the front where the crest sits. u round the hat (0.5 at the front), v = height (0 at the brim, 1 at the crown). ---- */
function nutHatTex() {
  const W = 768, H = 384, cv = makeCanvas(W, H), c = cv.getContext('2d'), r = nutRng(31);
  const Y = (v) => (1 - v) * H;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1a20'); g.addColorStop(0.5, '#1d1217'); g.addColorStop(1, '#170e12');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 3200; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,230,235,0.035)' : 'rgba(0,0,0,0.12)'; c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }   // felt
  const gold = (w) => { c.strokeStyle = '#7d4d18'; c.lineWidth = w + 2; c.stroke(); c.strokeStyle = '#e0b35c'; c.lineWidth = w; c.stroke(); c.strokeStyle = 'rgba(255,238,170,0.8)'; c.lineWidth = Math.max(1, w * 0.3); c.stroke(); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  const lace = (v0, v1, ground, cells) => {   // a band of gold lace between two heights
    const y0 = Y(v1), y1 = Y(v0), ym = (y0 + y1) / 2, amp = (y1 - y0) * 0.25;
    c.fillStyle = ground; c.fillRect(0, y0, W, y1 - y0);
    for (const y of [y0 + 3, y1 - 3]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); gold(2.6); }
    c.beginPath(); for (let x = 0; x <= W; x += 3) { const t = (x / W) * cells * TAU, y = ym + Math.sin(t) * amp; x ? c.lineTo(x, y) : c.moveTo(x, y); } gold(3);
    c.beginPath(); for (let x = 0; x <= W; x += 3) { const t = (x / W) * cells * TAU, y = ym - Math.sin(t) * amp; x ? c.lineTo(x, y) : c.moveTo(x, y); } gold(2);
    for (let i = 0; i < cells; i++) {   // a pearl in each hollow, a small leaf at each crossing
      const x = ((i + 0.25) / cells) * W; c.fillStyle = '#f4e3b0'; c.beginPath(); c.arc(x, ym - amp * 1.15, 4.5, 0, TAU); c.fill(); c.strokeStyle = '#7d4d18'; c.lineWidth = 1.4; c.stroke();
      const x2 = ((i + 0.75) / cells) * W; c.beginPath(); c.arc(x2, ym + amp * 1.15, 4.5, 0, TAU); c.fill(); c.stroke();
    }
  };
  lace(0.0, 0.16, '#5c0f22', 24); lace(0.86, 1.0, '#5c0f22', 24);
  for (const u of [0.25, 0.75]) { c.beginPath(); c.moveTo(u * W, Y(0.16)); c.lineTo(u * W, Y(0.86)); gold(5); c.beginPath(); c.moveTo(u * W - 9, Y(0.16)); c.lineTo(u * W - 9, Y(0.86)); gold(2); c.beginPath(); c.moveTo(u * W + 9, Y(0.16)); c.lineTo(u * W + 9, Y(0.86)); gold(2); }
  /* the front panel: a thin gold frame with leaves up its two sides */
  { const x0 = W * 0.37, x1 = W * 0.63, y0 = Y(0.84), y1 = Y(0.18);
    c.beginPath(); c.moveTo(x0, y0 + 10); c.lineTo(x0, y1 - 10); c.quadraticCurveTo(x0, y1, x0 + 10, y1); c.lineTo(x1 - 10, y1); c.quadraticCurveTo(x1, y1, x1, y1 - 10); c.lineTo(x1, y0 + 10); c.quadraticCurveTo(x1, y0, x1 - 10, y0); c.lineTo(x0 + 10, y0); c.quadraticCurveTo(x0, y0, x0, y0 + 10); gold(2.6);
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) { const t = i / 8, x = W * 0.5 + sx * (W * 0.115 + Math.sin(t * Math.PI) * 6), y = lerp(y1 - 24, y0 + 24, t);
      c.save(); c.translate(x, y); c.rotate(sx * (0.9 - t * 0.3)); c.fillStyle = '#e0b35c'; c.strokeStyle = '#7d4d18'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, 11, 4.4, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); } }
  /* a few small stars over the felt, high up */
  for (let i = 0; i < 18; i++) { const x = (i / 18) * W + 20, y = Y(0.7) - Math.sin(i * 2.1) * 20; c.fillStyle = 'rgba(224,179,92,0.8)'; starPath(c, x, y, 7, 3, 5); c.fill(); }
  return toTex(cv);
}

/* ---- the Prince's cape: crimson velvet with a gold border (a scroll along the hem, a fine line up each side), a gold star between the shoulder blades and a scatter of small gold stars.
   One picture for both faces of the cloth: the left half (u 0 … 0.5) is the outside, the right half the ivory satin lining, quilted and edged in gold; u runs across the cape, v down it
   (the top of the picture is the neck). A small gold swatch in the top right corner is what the rims of the cloth borrow. ---- */
function princeCapeTex() {
  const W = 512, H = 512, hw = W / 2, cv = makeCanvas(W, H), c = cv.getContext('2d'), r = nutRng(53);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const gold = (w) => { c.strokeStyle = '#7d4d18'; c.lineWidth = w + 1.6; c.stroke(); c.strokeStyle = '#e0b35c'; c.lineWidth = w; c.stroke(); c.strokeStyle = 'rgba(255,240,176,0.8)'; c.lineWidth = Math.max(0.8, w * 0.3); c.stroke(); };
  const line = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); };
  /* the outside: velvet, darker towards the hem */
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#922444'); g.addColorStop(0.45, '#7c1735'); g.addColorStop(1, '#5a0e24');
  c.fillStyle = g; c.fillRect(0, 0, hw, H);
  for (let i = 0; i < 2400; i++) {   // the nap: short light and dark strokes down the cloth
    const x = r() * hw, y = r() * H, l = 5 + r() * 12; c.strokeStyle = r() < 0.5 ? 'rgba(220,100,120,0.07)' : 'rgba(40,0,12,0.1)'; c.lineWidth = 1 + r();
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 2, y + l); c.stroke();
  }
  /* the hem: a darker band with a gold scroll between two gold lines */
  const hy0 = H * 0.9;
  c.fillStyle = 'rgba(48,4,16,0.55)'; c.fillRect(0, hy0, hw, H - hy0);
  line(0, hy0, hw, hy0); gold(3); line(0, H - 5, hw, H - 5); gold(3.4);
  c.beginPath(); for (let x = 0; x <= hw; x += 2) { const y = (hy0 + H - 5) / 2 + Math.sin(x / hw * 12 * Math.PI) * 7; x ? c.lineTo(x, y) : c.moveTo(x, y); } gold(2.4);
  c.beginPath(); for (let x = 0; x <= hw; x += 2) { const y = (hy0 + H - 5) / 2 - Math.sin(x / hw * 12 * Math.PI) * 7; x ? c.lineTo(x, y) : c.moveTo(x, y); } gold(1.8);
  for (let i = 0; i < 12; i++) { const x = ((i + 0.25) / 12) * hw; c.fillStyle = '#f4e3b0'; c.beginPath(); c.arc(x, (hy0 + H - 5) / 2 - 11, 3, 0, TAU); c.fill(); c.beginPath(); c.arc(x + hw / 12 / 2, (hy0 + H - 5) / 2 + 11, 3, 0, TAU); c.fill(); }
  /* a fine gold line up each side, a little in from the edge */
  line(5, 0, 5, hy0); gold(2.2); line(hw - 5, 0, hw - 5, hy0); gold(2.2);
  /* the star between the shoulder blades, in a ring of dots, and a scatter of small stars */
  const ex = hw / 2, ey = H * 0.27;
  c.fillStyle = '#e0b35c'; starPath(c, ex, ey, 30, 12.5, 5); c.fill(); c.strokeStyle = '#7d4d18'; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = '#f6dc92'; starPath(c, ex, ey, 17, 7, 5); c.fill();
  c.fillStyle = '#e0b35c'; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; c.beginPath(); c.arc(ex + Math.cos(a) * 44, ey + Math.sin(a) * 44, 2.4, 0, TAU); c.fill(); }
  c.beginPath(); c.arc(ex, ey, 52, 0, TAU); gold(1.8);
  for (let i = 0; i < 30; i++) { const x = 18 + r() * (hw - 36), y = 14 + r() * (hy0 - 30); if (Math.hypot(x - ex, y - ey) < 62) continue; c.fillStyle = 'rgba(232,184,96,' + (0.55 + 0.35 * r()) + ')'; starPath(c, x, y, 4 + r() * 3.5, 1.8, 4); c.fill(); }
  /* the lining */
  const lg = c.createLinearGradient(hw, 0, hw, H); lg.addColorStop(0, '#fbf3e2'); lg.addColorStop(1, '#efe0c0');
  c.fillStyle = lg; c.fillRect(hw, 0, hw, H);
  c.save(); c.beginPath(); c.rect(hw, 0, hw, H); c.clip();                                                                        // (the quilting stays on the lining's half)
  c.strokeStyle = 'rgba(205,180,130,0.55)'; c.lineWidth = 1.2;
  for (let i = -H; i < hw; i += 26) { line(hw + i, 0, hw + i + H, H); c.stroke(); line(hw + i + H, 0, hw + i, H); c.stroke(); }
  c.restore();
  line(hw + 5, 0, hw + 5, H); gold(1.8); line(W - 5, 0, W - 5, H); gold(1.8); line(hw, H - 5, W, H - 5); gold(2.4);
  c.fillStyle = '#e0b35c'; c.fillRect(W - 7, 0, 7, 7);                                                                           // the swatch the rims borrow
  return toTex(cv);
}

/* ---- gift wrapping papers atlas (4x4) ---- */
const GIFT_CELLS = 4;
function giftAtlasTex() {
  const s = 512, n = GIFT_CELLS, cs = s / n, cv = makeCanvas(s, s), c = cv.getContext('2d');
  const cells = [
    (x, y) => { c.fillStyle = '#7d1d36'; c.fillRect(x, y, cs, cs); c.save(); c.beginPath(); c.rect(x, y, cs, cs); c.clip(); c.strokeStyle = '#fbf1e2'; c.lineWidth = 10; for (let d = -cs; d < cs * 2; d += 32) { c.beginPath(); c.moveTo(x + d, y); c.lineTo(x + d + cs, y + cs); c.stroke(); } c.restore(); },
    (x, y) => { c.fillStyle = '#a9c8e8'; c.fillRect(x, y, cs, cs); c.fillStyle = '#e3b85c'; for (let i = 0; i < 9; i++) { starPath(c, x + 16 + (i % 3) * 44 + (Math.floor(i / 3) % 2) * 10, y + 20 + Math.floor(i / 3) * 42, 11, 4.6); c.fill(); } },
    (x, y) => { c.fillStyle = '#f2bfc9'; c.fillRect(x, y, cs, cs); c.fillStyle = '#fff8f2'; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(x + 16 + (i % 4) * 32 + (Math.floor(i / 4) % 2) * 16, y + 16 + Math.floor(i / 4) * 32, 7, 0, TAU); c.fill(); } },
    (x, y) => { c.fillStyle = '#fbf1e2'; c.fillRect(x, y, cs, cs); c.strokeStyle = '#d4a752'; c.lineWidth = 3; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const px = x + 16 + i * 32, py = y + 16 + j * 32; c.beginPath(); c.moveTo(px, py - 12); c.lineTo(px + 10, py); c.lineTo(px, py + 12); c.lineTo(px - 10, py); c.closePath(); c.stroke(); } },
    (x, y) => { c.fillStyle = '#2f6450'; c.fillRect(x, y, cs, cs); c.fillStyle = 'rgba(176,47,69,0.75)'; for (let i = 0; i < 4; i++) { c.fillRect(x + i * 32 + 8, y, 12, cs); c.fillRect(x, y + i * 32 + 8, cs, 12); } c.fillStyle = 'rgba(226,186,98,0.8)'; for (let i = 0; i < 4; i++) { c.fillRect(x + i * 32 + 25, y, 2, cs); c.fillRect(x, y + i * 32 + 25, cs, 2); } },
    (x, y) => { c.fillStyle = '#d9b260'; c.fillRect(x, y, cs, cs); c.fillStyle = '#7d1d36'; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(x + 16 + (i % 4) * 32, y + 16 + Math.floor(i / 4) * 32, 5, 0, TAU); c.fill(); } },
    (x, y) => { c.fillStyle = '#b9d4ee'; c.fillRect(x, y, cs, cs); c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const px = x + 32 + (i % 2) * 64, py = y + 32 + Math.floor(i / 2) * 64; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * 18, py + Math.sin(a) * 18); c.stroke(); } } },
    (x, y) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fbf1e2' : '#f0b6c2'; c.fillRect(x + i * 16, y, 16, cs); } },
    (x, y) => { c.fillStyle = '#7d1d36'; c.fillRect(x, y, cs, cs); c.fillStyle = '#e3b85c'; for (let i = 0; i < 6; i++) { starPath(c, x + 22 + (i % 3) * 42, y + 32 + Math.floor(i / 3) * 64, 14, 6); c.fill(); } },
    (x, y) => { c.fillStyle = '#fbf1e2'; c.fillRect(x, y, cs, cs); c.fillStyle = '#c03a52'; for (let i = 0; i < 9; i++) { const px = x + 22 + (i % 3) * 42, py = y + 22 + Math.floor(i / 3) * 42; c.beginPath(); c.arc(px - 5, py, 6, 0, TAU); c.arc(px + 5, py, 6, 0, TAU); c.fill(); c.fillStyle = '#2f6450'; c.beginPath(); c.ellipse(px, py - 10, 9, 4, 0.5, 0, TAU); c.fill(); c.fillStyle = '#c03a52'; } },
    (x, y) => { const g = c.createLinearGradient(x, y, x, y + cs); g.addColorStop(0, '#26305e'); g.addColorStop(1, '#3b4a8a'); c.fillStyle = g; c.fillRect(x, y, cs, cs); c.fillStyle = '#f1d38a'; for (let i = 0; i < 12; i++) { starPath(c, x + rnd(10, cs - 10), y + rnd(10, cs - 10), rnd(5, 10), 2.6); c.fill(); } c.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 30; i++) c.fillRect(x + rnd(0, cs), y + rnd(0, cs), 1.5, 1.5); },
    (x, y) => { c.fillStyle = '#c9e4d4'; c.fillRect(x, y, cs, cs); c.fillStyle = '#f0b6c2'; for (let i = 0; i < 4; i++) c.fillRect(x + i * 32 + 6, y, 10, cs); },
  ];
  for (let i = 0; i < n * n; i++) cells[i % cells.length]((i % n) * cs, Math.floor(i / n) * cs);
  dabs(c, s, s, 160, ['#ffffff', '#000000'], 6, 18, 0.05, 2.4, null, false);
  return toTex(cv);
}
/* uv rect for an atlas cell (v flipped because canvas y grows downward) */
function atlasRect(i, n = GIFT_CELLS, pad = 0.03) {
  const cx = i % n, cy = Math.floor(i / n);
  return [(cx + pad) / n, 1 - (cy + 1 - pad) / n, (cx + 1 - pad) / n, 1 - (cy + pad) / n];
}

/* ---- alphabet blocks atlas ---- */
function blockAtlasTex() {
  const s = 512, n = 4, cs = s / n, cv = makeCanvas(s, s), c = cv.getContext('2d');
  const items = ['N', 'O', 'E', 'L', '★', 'A', 'B', 'C', '♥', '1', '2', '3', '✦', 'K', 'Z', '♪'];
  const bgs = ['#f3c3cc', '#b7d2ec', '#c6e3d2', '#f6e2b0'];
  const fgs = ['#7d1d36', '#2b3767', '#7d1d36', '#9a5a1c'];
  items.forEach((ch, i) => {
    const x = (i % n) * cs, y = Math.floor(i / n) * cs, k = i % 4;
    c.fillStyle = '#fbf4e6'; c.fillRect(x, y, cs, cs);
    c.fillStyle = bgs[k]; rr(c, x + 10, y + 10, cs - 20, cs - 20, 10); c.fill();
    c.strokeStyle = '#d4a752'; c.lineWidth = 3; rr(c, x + 16, y + 16, cs - 32, cs - 32, 8); c.stroke();
    c.fillStyle = fgs[k]; c.font = 'bold 72px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(ch, x + cs / 2, y + cs / 2 + 5);
  });
  dabs(c, s, s, 200, ['#ffffff', '#5a3a2a'], 5, 14, 0.06, 2.2, null, false);
  return toTex(cv);
}

/* ---- clock dial ---- */
function clockFaceTex() {
  const s = 256, cv = makeCanvas(s, s), c = cv.getContext('2d');
  c.fillStyle = '#d7ad5a'; c.fillRect(0, 0, s, s);
  const g = c.createRadialGradient(128, 118, 10, 128, 128, 120);
  g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#efe0c2');
  c.fillStyle = g; c.beginPath(); c.arc(128, 128, 118, 0, TAU); c.fill();
  c.strokeStyle = '#9a7232'; c.lineWidth = 4; c.stroke();
  c.lineWidth = 1.5; c.beginPath(); c.arc(128, 128, 84, 0, TAU); c.stroke();
  c.fillStyle = '#3a2418'; c.font = 'bold 22px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  R.forEach((t, i) => {
    const a = (i / 12) * TAU - Math.PI / 2;
    c.save(); c.translate(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); c.rotate(a + Math.PI / 2); c.fillText(t, 0, 0); c.restore();
  });
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU; c.fillStyle = '#6b4a2a'; c.fillRect(128 + Math.cos(a) * 86 - 1, 128 + Math.sin(a) * 86 - 1, i % 5 ? 2 : 4, i % 5 ? 2 : 4); }
  c.fillStyle = '#c07a8a';
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.ellipse(128 + Math.cos(a) * 30, 128 + Math.sin(a) * 30, 12, 6, a, 0, TAU); c.fill(); }
  c.fillStyle = '#d7ad5a'; c.beginPath(); c.arc(128, 128, 12, 0, TAU); c.fill();
  return toTex(cv);
}

/* ---- oil paintings ---- */
function portraitTex() {
  const W = 256, H = 320, cv = makeCanvas(W, H), c = cv.getContext('2d');
  const g = c.createRadialGradient(128, 130, 10, 128, 160, 220);
  g.addColorStop(0, '#9b6a5c'); g.addColorStop(0.5, '#5a2f30'); g.addColorStop(1, '#22100f');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  dabs(c, W, H, 90, ['#7a4a40', '#3a1c1c', '#a77a62'], 8, 24, 0.18, 2.6, null, false);
  c.fillStyle = 'rgba(40,18,18,0.6)'; c.fillRect(0, 262, W, 58);
  const sk = '#f6d9c8';
  c.lineCap = 'round';
  c.strokeStyle = '#f0c3cc'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(124, 205); c.lineTo(122, 284); c.stroke();
  c.beginPath(); c.moveTo(134, 205); c.lineTo(156, 236); c.lineTo(128, 252); c.stroke();
  c.fillStyle = '#f7d0d8';
  c.beginPath(); c.ellipse(128, 200, 64, 15, -0.06, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(128 + rnd(-58, 58), 200 + rnd(-8, 8), rnd(4, 9), 2, rnd(-0.3, 0.3), 0, TAU); c.fill(); }
  c.fillStyle = '#e88da0'; rr(c, 116, 150, 24, 48, 9); c.fill();
  c.strokeStyle = sk; c.lineWidth = 6;
  c.beginPath(); c.moveTo(118, 156); c.quadraticCurveTo(84, 120, 112, 92); c.stroke();
  c.beginPath(); c.moveTo(138, 156); c.quadraticCurveTo(172, 120, 144, 92); c.stroke();
  c.fillStyle = sk; c.beginPath(); c.arc(128, 132, 14, 0, TAU); c.fill();
  c.fillStyle = '#5a3020'; c.beginPath(); c.arc(128, 124, 13, Math.PI, TAU); c.fill(); c.beginPath(); c.arc(128, 112, 7, 0, TAU); c.fill();
  c.fillStyle = '#f2d58a'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(128 + i * 5, 118 - Math.abs(i) * -1, 2, 0, TAU); c.fill(); }
  const lg = c.createRadialGradient(128, 160, 10, 128, 160, 120);
  lg.addColorStop(0, 'rgba(255,230,200,0.25)'); lg.addColorStop(1, 'rgba(255,230,200,0)');
  c.fillStyle = lg; c.fillRect(0, 0, W, H);
  speckle(c, W, H, 2400, '#000000', 0.18);
  return toTex(cv);
}
function landscapeTex() {
  const W = 320, H = 200, cv = makeCanvas(W, H), c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#e9b9c4'); g.addColorStop(0.5, '#f3d6c8'); g.addColorStop(1, '#f7efe8');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,240,210,0.8)'; c.beginPath(); c.arc(240, 62, 18, 0, TAU); c.fill();
  const hill = (b, col, ph) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 6) c.lineTo(x, b - Math.sin(x * 0.02 + ph) * 12 - Math.sin(x * 0.045 + ph) * 6); c.lineTo(W, H); c.fill(); };
  hill(118, '#c9cbe6', 1); hill(138, '#e8ecf8', 3);
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * 44, y = 150;
    c.fillStyle = ['#c98d8f', '#a9b8d6', '#d6b27a'][i % 3]; c.fillRect(x, y - 22, 26, 22);
    c.fillStyle = '#7d1d36'; c.beginPath(); c.moveTo(x - 4, y - 22); c.lineTo(x + 13, y - 38); c.lineTo(x + 30, y - 22); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x - 4, y - 22); c.lineTo(x + 13, y - 38); c.lineTo(x + 18, y - 33); c.lineTo(x + 2, y - 21); c.fill();
    c.fillStyle = '#ffd98a'; c.fillRect(x + 9, y - 14, 7, 8);
  }
  for (let i = 0; i < 9; i++) { const x = rnd(0, W), y = rnd(150, 178); c.fillStyle = '#3d6a55'; c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x, y - 26); c.lineTo(x + 9, y); c.fill(); }
  dabs(c, W, H, 160, ['#ffffff', '#c7a5b2', '#9fb1d6'], 4, 12, 0.18, 2.6, null, false);
  speckle(c, W, H, 1500, '#3a2020', 0.15);
  return toTex(cv);
}

/* ---- particle sprite atlas (4x2, all white so they tint) ---- */
function particleAtlasTex() {
  const cs = 128, cv = makeCanvas(cs * 4, cs * 2), c = cv.getContext('2d');
  const cell = (i, fn) => { c.save(); c.translate((i % 4) * cs + cs / 2, Math.floor(i / 4) * cs + cs / 2); fn(); c.restore(); };
  cell(0, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); });
  cell(1, () => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-64, -64, 128, 128);
    c.fillStyle = '#fff';
    for (const [l, w, r] of [[60, 7, 0], [60, 7, Math.PI / 2], [30, 4, Math.PI / 4], [30, 4, -Math.PI / 4]]) { c.save(); c.rotate(r); c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -w, l, 0); c.quadraticCurveTo(0, w, -l, 0); c.fill(); c.restore(); }
  });
  cell(2, () => {
    c.strokeStyle = '#fff'; c.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      c.save(); c.rotate((k / 6) * TAU);
      c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -54); c.stroke();
      c.lineWidth = 5; for (const d of [-22, -38]) { c.beginPath(); c.moveTo(0, d); c.lineTo(-13, d - 12); c.moveTo(0, d); c.lineTo(13, d - 12); c.stroke(); }
      c.restore();
    }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill();
  });
  cell(3, () => {
    for (const [x, y, r] of [[-14, 6, 34], [16, 4, 30], [0, -14, 34], [4, 16, 28]]) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  });
  cell(4, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 62); g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); c.fillStyle = '#fff'; starPath(c, 0, 4, 46, 20); c.fill(); });
  cell(5, () => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 40); c.bezierCurveTo(-60, -4, -30, -52, 0, -20); c.bezierCurveTo(30, -52, 60, -4, 0, 40); c.fill(); });
  cell(6, () => { c.fillStyle = '#fff'; c.fillRect(-30, -18, 60, 36); });
  cell(7, () => { c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 52, 0, TAU); c.stroke(); const g = c.createRadialGradient(0, 0, 40, 0, 0, 62); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); });
  return toTex(cv, { srgb: false });
}
function starburstTex() {
  const s = 256, cv = makeCanvas(s, s), c = cv.getContext('2d');
  c.translate(128, 128);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, L = i % 2 ? 80 : 124, w = i % 2 ? 3 : 6;
    const g = c.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, -w); c.lineTo(L, 0); c.lineTo(0, w); c.fill(); c.restore();
  }
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 70); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(-128, -128, 256, 256);
  return toTex(cv, { srgb: false });
}
function blobTex() {
  const s = 128, cv = makeCanvas(s, s), c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 62);
  g.addColorStop(0, 'rgba(40,12,20,0.55)'); g.addColorStop(0.55, 'rgba(40,12,20,0.3)'); g.addColorStop(1, 'rgba(40,12,20,0)');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
  return toTex(cv);
}
function runeTex() {
  const s = 512, cv = makeCanvas(s, s), c = cv.getContext('2d');
  c.translate(256, 256); c.strokeStyle = '#fff'; c.fillStyle = '#fff';
  for (const [r, w] of [[240, 6], [222, 2], [168, 3], [150, 1.5], [70, 3]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; starPath(c, Math.cos(a) * 196, Math.sin(a) * 196, 14, 6, 5, a); c.fill(); }
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; c.beginPath(); c.arc(Math.cos(a) * 231, Math.sin(a) * 231, 2.5, 0, TAU); c.fill(); }
  c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 70, Math.sin(a) * 70); c.lineTo(Math.cos(a + Math.PI / 3) * 150, Math.sin(a + Math.PI / 3) * 150); c.lineTo(Math.cos(a + (2 * Math.PI) / 3) * 70, Math.sin(a + (2 * Math.PI) / 3) * 70); c.stroke(); }
  starPath(c, 0, 0, 52, 22); c.fill();
  return toTex(cv, { srgb: false });
}
function beamTex() {
  const cv = makeCanvas(64, 256), c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 256);
  const h = c.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.25, 'rgba(0,0,0,0)'); h.addColorStop(0.75, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = h; c.fillRect(0, 0, 64, 256);
  return toTex(cv, { srgb: false });
}
function needleTex() {
  const s = 256, cv = makeCanvas(s, s), c = cv.getContext('2d');
  c.fillStyle = '#e9efe6'; c.fillRect(0, 0, s, s);
  c.lineCap = 'round';
  for (let i = 0; i < 1500; i++) {
    const x = rnd(0, s), y = rnd(0, s), a = Math.PI / 2 + rnd(-0.9, 0.9), L = rnd(6, 14);
    c.strokeStyle = pick(['#ffffff', '#c9d8c4', '#a8bfa6', '#f6fff2', '#8fa88e']); c.globalAlpha = rnd(0.4, 0.9); c.lineWidth = rnd(1, 2.2);
    for (const [ox, oy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + Math.cos(a) * L, y + oy + Math.sin(a) * L); c.stroke(); }
  }
  c.globalAlpha = 1;
  return toTex(cv, { repeat: true });
}
function ermineTex() {
  const s = 128, cv = makeCanvas(s, s), c = cv.getContext('2d');
  c.fillStyle = '#fbf8f2'; c.fillRect(0, 0, s, s);
  dabs(c, s, s, 60, ['#ffffff', '#e8e2da'], 4, 9, 0.5, 2.5);
  c.fillStyle = '#1d1418';
  for (let i = 0; i < 8; i++) { const x = 16 + (i % 4) * 32 + (Math.floor(i / 4) % 2) * 16, y = 24 + Math.floor(i / 4) * 64; c.beginPath(); c.moveTo(x, y - 8); c.quadraticCurveTo(x + 6, y + 6, x, y + 12); c.quadraticCurveTo(x - 6, y + 6, x, y - 8); c.fill(); }
  return toTex(cv, { repeat: true });
}
function marbleTex() {
  const s = 256, cv = makeCanvas(s, s), c = cv.getContext('2d');
  c.fillStyle = '#f6ece6'; c.fillRect(0, 0, s, s);
  dabs(c, s, s, 60, ['#ecdcd6', '#fbf6f2', '#efd9d4'], 16, 40, 0.5, 1.8);
  for (let v = 0; v < 7; v++) {
    let x = rnd(0, s), y = rnd(0, s), a = rnd(0, TAU);
    c.strokeStyle = v % 2 ? 'rgba(190,150,150,0.45)' : 'rgba(170,130,120,0.3)'; c.lineWidth = rnd(0.6, 2);
    c.beginPath(); c.moveTo(x, y);
    for (let i = 0; i < 60; i++) { a += rnd(-0.5, 0.5); x += Math.cos(a) * 6; y += Math.sin(a) * 6; c.lineTo(x, y); }
    c.stroke();
  }
  return toTex(cv, { repeat: true });
}
function bgGradientTex() {
  const cv = makeCanvas(4, 512), c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#2b1124'); g.addColorStop(0.45, '#1c0a16'); g.addColorStop(1, '#0c0509');
  c.fillStyle = g; c.fillRect(0, 0, 4, 512);
  return toTex(cv, { nomip: true });
}

/* paper grain for the DOM storybook panels */
function paperDataURL() {
  const s = 256, cv = makeCanvas(s, s), c = cv.getContext('2d');
  c.fillStyle = '#f6ead2'; c.fillRect(0, 0, s, s);
  dabs(c, s, s, 140, ['#fbf3e2', '#efdcbc', '#f3e3c6'], 8, 26, 0.35, 2.4);
  speckle(c, s, s, 3500, '#9a7a52', 0.12);
  c.strokeStyle = 'rgba(150,120,80,0.08)';
  for (let i = 0; i < 70; i++) { c.lineWidth = rnd(0.5, 1.2); c.beginPath(); const x = rnd(0, s), y = rnd(0, s); c.moveTo(x, y); c.quadraticCurveTo(x + rnd(-20, 20), y + rnd(-6, 6), x + rnd(-40, 40), y + rnd(-10, 10)); c.stroke(); }
  return cv.toDataURL('image/png');
}

function buildTextures() {
  TEX.brush = brushTex();
  TEX.wallpaper = wallpaperTex(); TEX.wallpaper.repeat.set(1 / 3.2, 1 / 3.2);
  TEX.parquet = parquetTex(); TEX.parquet.repeat.set(1 / 3.6, 1 / 3.6);
  TEX.carpet = carpetTex();
  TEX.night = nightTex();
  TEX.faceClara = { smile: faceTex('clara', 'smile'), blink: faceTex('clara', 'blink'), happy: faceTex('clara', 'happy'), surprised: faceTex('clara', 'surprised'), determined: faceTex('clara', 'determined') };
  TEX.faceFairy = { smile: faceTex('fairy', 'smile'), blink: faceTex('fairy', 'blink') };
  TEX.facePrince = { smile: faceTex('prince', 'smile'), blink: faceTex('prince', 'blink'), happy: faceTex('prince', 'happy') };
  TEX.nutFace = nutFaceTex(false);
  TEX.nutHair = nutHairTex();
  TEX.nutCoat = nutCoatTex();
  TEX.nutHat = nutHatTex();
  TEX.princeCape = princeCapeTex();
  TEX.gifts = giftAtlasTex();
  TEX.blocks = blockAtlasTex();
  TEX.clock = clockFaceTex();
  TEX.portrait = portraitTex();
  TEX.landscape = landscapeTex();
  TEX.particles = particleAtlasTex();
  TEX.starburst = starburstTex();
  TEX.blob = blobTex();
  TEX.rune = runeTex();
  TEX.beam = beamTex();
  TEX.needles = needleTex(); TEX.needles.repeat.set(6, 2);
  TEX.ermine = ermineTex(); TEX.ermine.repeat.set(3, 1);
  TEX.marble = marbleTex();
  TEX.bg = bgGradientTex();
}
