// Terrario modular: módulos bajo cristal sobre una mesa, unidos por tubos.
import { mulberry32 } from './util.js';
import { egg, larva, pupa, seed } from './world-natural.js';

export const MOD_W = 160, MOD_H = 150, ROW_GAP = 30, TOP = 150;
export const COLS = [16, 214];
export function slotRect(i) {
  const r = Math.floor(i / 2), c = i % 2;
  return { x: COLS[c], y: TOP + r * (MOD_H + ROW_GAP), w: MOD_W, h: MOD_H };
}
export function worldHeight(slots) { return Math.max(844, TOP + Math.ceil(slots / 2) * (MOD_H + ROW_GAP) + 270); }

// Vecinos conectados por tubo: derecha y abajo.
export function tubes(modules, slots) {
  const out = [];
  for (let i = 0; i < slots; i++) {
    if (!modules[i]) continue;
    if (i % 2 === 0 && i + 1 < slots && modules[i + 1]) out.push([i, i + 1, 'h']);
    if (i + 2 < slots && modules[i + 2]) out.push([i, i + 2, 'v']);
  }
  return out;
}

// ---------- Mesa ----------
export function renderTable(H, S = 2) {
  const W = 390;
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
  const ctx = cv.getContext('2d');
  const rng = mulberry32(4242);
  ctx.fillStyle = '#34221a'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.scale(S, S);
  // Vetas de madera
  for (let i = 0; i < 900; i++) {
    const y = rng() * H, len = 40 + rng() * 260, x = rng() * W - 60;
    ctx.strokeStyle = rng() < 0.5 ? `rgba(20,11,7,${0.15 + rng() * 0.25})` : `rgba(110,72,48,${0.1 + rng() * 0.2})`;
    ctx.lineWidth = 0.4 + rng() * 1.4;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.3, y + (rng() - 0.5) * 3, x + len * 0.6, y + (rng() - 0.5) * 3, x + len, y + (rng() - 0.5) * 2);
    ctx.stroke();
  }
  const lg = ctx.createRadialGradient(W * 0.5, H * 0.35, 60, W * 0.5, H * 0.45, H * 0.8);
  lg.addColorStop(0, 'rgba(255,214,160,0.10)'); lg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
  return cv;
}

// ---------- Módulos ----------
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

const cache = new Map();
export function moduleImage(type, seedN = 1, mask = 15, S = 2) {
  const key = type + ':' + seedN + ':' + mask;
  if (cache.has(key)) return cache.get(key);
  const pad = 14;
  const cv = document.createElement('canvas'); cv.width = (MOD_W + pad * 2) * S; cv.height = (MOD_H + pad * 2) * S;
  const ctx = cv.getContext('2d'); ctx.scale(S, S); ctx.translate(pad, pad);
  const rng = mulberry32(seedN * 977 + type.length * 13);
  // Sombra y marco
  for (let i = 10; i > 0; i--) { rrect(ctx, -i * 0.6 + 4, -i * 0.6 + 8, MOD_W + i * 1.2, MOD_H + i * 1.2, 12 + i); ctx.fillStyle = 'rgba(0,0,0,0.045)'; ctx.fill(); }
  const fg = ctx.createLinearGradient(0, 0, MOD_W, MOD_H); fg.addColorStop(0, '#34363a'); fg.addColorStop(1, '#141416');
  rrect(ctx, 0, 0, MOD_W, MOD_H, 12); ctx.fillStyle = fg; ctx.fill();
  const ix = 7, iy = 7, iw = MOD_W - 14, ih = MOD_H - 14;
  ctx.save(); rrect(ctx, ix, iy, iw, ih, 8); ctx.clip();
  if (type === 'ytong' || type === 'clima') drawYtong(ctx, ix, iy, iw, ih, rng, type === 'clima', seedN, mask);
  else drawSand(ctx, ix, iy, iw, ih, rng);
  if (type === 'arena') drawArena(ctx, ix, iy, iw, ih, rng);
  if (type === 'bebedero') drawTube(ctx, ix + 12, iy + ih / 2 - 13, iw - 24, 26, rng);
  if (type === 'pulgones') drawPlant(ctx, ix, iy, iw, ih, rng);
  for (let i = 0; i < 8; i++) { rrect(ctx, ix - 8 + i, iy - 8 + i, iw + 16 - 2 * i, ih + 16 - 2 * i, 12); ctx.strokeStyle = 'rgba(0,0,0,0.05)'; ctx.lineWidth = 4; ctx.stroke(); }
  // Cristal
  const gg = ctx.createLinearGradient(ix, iy, ix + iw * 0.7, iy + ih);
  gg.addColorStop(0, 'rgba(255,255,255,0.16)'); gg.addColorStop(0.28, 'rgba(255,255,255,0.03)'); gg.addColorStop(0.5, 'rgba(255,255,255,0)');
  gg.addColorStop(0.56, 'rgba(255,255,255,0.07)'); gg.addColorStop(0.62, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(255,255,255,0.02)');
  ctx.fillStyle = gg; ctx.fillRect(ix, iy, iw, ih);
  ctx.restore();
  rrect(ctx, ix + 0.5, iy + 0.5, iw - 1, ih - 1, 8); ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.stroke();
  const out = { canvas: cv, pad };
  cache.set(key, out);
  return out;
}

// Galerías internas de un nido (coordenadas relativas al módulo).
export function nestLayout(seedN) {
  const rng = mulberry32(seedN * 131 + 7);
  const ch = [
    { x: 40 + rng() * 12, y: 42 + rng() * 10, rx: 18, ry: 11 },
    { x: 112 + rng() * 10, y: 44 + rng() * 10, rx: 17, ry: 10 },
    { x: 46 + rng() * 14, y: 106 + rng() * 8, rx: 22, ry: 13 },
    { x: 116 + rng() * 8, y: 104 + rng() * 8, rx: 16, ry: 10 },
  ];
  return { chambers: ch, hub: { x: 80, y: 75 } };
}

function drawYtong(ctx, x, y, w, h, rng, cold, seedN, mask) {
  ctx.fillStyle = cold ? '#b9c6cf' : '#cdc9c2'; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 1600; i++) {
    const r = [0.4, 0.5, 0.6, 0.8, 1.1, 1.4][Math.floor(rng() * 6)];
    ctx.fillStyle = `rgba(100,98,94,${0.25 + rng() * 0.45})`; ctx.beginPath(); ctx.arc(x + rng() * w, y + rng() * h, r, 0, 6.3); ctx.fill();
  }
  const lay = nestLayout(seedN);
  const carve = (grow, col, dy) => {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = 11 + grow * 2;
    ctx.beginPath();
    for (const c of lay.chambers) { ctx.moveTo(lay.hub.x, lay.hub.y + dy); ctx.lineTo(c.x, c.y + dy); }
    ctx.stroke();
    // Salidas solo hacia los lados con tubo (1 izq, 2 der, 4 arriba, 8 abajo)
    ctx.lineWidth = 7 + grow * 2; ctx.beginPath();
    if (mask & 1) { ctx.moveTo(lay.hub.x, lay.hub.y + dy); ctx.lineTo(0, 75 + dy); }
    if (mask & 2) { ctx.moveTo(lay.hub.x, lay.hub.y + dy); ctx.lineTo(160, 75 + dy); }
    if (mask & 4) { ctx.moveTo(lay.hub.x, lay.hub.y + dy); ctx.lineTo(80, 0 + dy); }
    if (mask & 8) { ctx.moveTo(lay.hub.x, lay.hub.y + dy); ctx.lineTo(80, 150 + dy); }
    ctx.stroke();
    for (const c of lay.chambers) { ctx.beginPath(); ctx.ellipse(c.x, c.y + dy, c.rx + grow, c.ry + grow, 0, 0, 6.3); ctx.fill(); }
    ctx.beginPath(); ctx.arc(lay.hub.x, lay.hub.y + dy, 9 + grow, 0, 6.3); ctx.fill();
  };
  carve(1.5, 'rgba(140,138,130,0.8)', 0);
  carve(0, cold ? '#4b5a66' : '#4d4a46', 0);
  carve(-2.5, cold ? '#62717c' : '#69665f', 2.2);
  if (cold) {
    ctx.fillStyle = 'rgba(160,200,230,0.18)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#e8eef2'; rrect(ctx, x + w - 18, y + 8, 8, 34, 4); ctx.fill();
    ctx.fillStyle = '#4a9fd8'; rrect(ctx, x + w - 16, y + 24, 4, 16, 2); ctx.fill();
  }
}

function drawSand(ctx, x, y, w, h, rng) {
  ctx.fillStyle = '#cca876'; ctx.fillRect(x, y, w, h);
  const cols = ['rgba(235,204,153,', 'rgba(158,122,82,', 'rgba(189,153,107,', 'rgba(250,235,204,', 'rgba(115,89,64,'];
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = cols[Math.floor(rng() * cols.length)] + (0.4 + rng() * 0.5) + ')';
    const r = 0.3 + rng() * 0.8; ctx.fillRect(x + rng() * w, y + rng() * h, r * 1.4, r * 1.4);
  }
  for (let i = 0; i < 8; i++) stone(ctx, x + 6 + rng() * (w - 12), y + 6 + rng() * (h - 12), 2 + rng() * 4, 1.5 + rng() * 3, rng);
}

function stone(ctx, x, y, rx, ry, rng) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + 1.2, y + 1.8, rx, ry, 0, 0, 6.3); ctx.fill();
  const base = [[140, 133, 122], [168, 148, 122], [107, 97, 87]][Math.floor(rng() * 3)];
  const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.4, 0, x, y, Math.max(rx, ry) * 1.1);
  g.addColorStop(0, `rgb(${base.map((v) => Math.min(255, v + 60))})`); g.addColorStop(0.6, `rgb(${base})`); g.addColorStop(1, `rgb(${base.map((v) => v * 0.55)})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rng() * 3, 0, 6.3); ctx.fill();
}

function drawArena(ctx, x, y, w, h, rng) {
  // Ramita
  ctx.lineCap = 'round';
  for (const [lw, col, dy] of [[5, 'rgba(25,15,8,0.4)', 1], [4, '#5c3d24', 0], [1.4, '#8c6642', 0]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    ctx.moveTo(x + 14, y + h - 24 + dy); ctx.bezierCurveTo(x + 40, y + h - 34, x + 70, y + h - 30, x + 104, y + h - 48); ctx.stroke();
  }
  // Tapón con miel
  const hx = x + w - 26, hy = y + h - 30;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(hx + 1, hy + 2, 11, 7, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#ebebe6'; ctx.beginPath(); ctx.ellipse(hx, hy, 10, 6.5, 0, 0, 6.3); ctx.fill();
  const g = ctx.createRadialGradient(hx - 2, hy - 3, 0, hx, hy - 1, 7);
  g.addColorStop(0, '#ffd973'); g.addColorStop(0.5, '#d9851a'); g.addColorStop(1, '#8c470a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(hx, hy - 1, 6.5, 4, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(hx - 2.5, hy - 3, 1.2, 0, 6.3); ctx.fill();
  // Comedero (las semillas se dibujan según la comida)
  const dx = x + 38, dy2 = y + 34;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(dx + 1, dy2 + 2, 22, 13, 0, 0, 6.3); ctx.fill();
  const dg = ctx.createRadialGradient(dx - 6, dy2 - 6, 0, dx, dy2, 24); dg.addColorStop(0, '#fafaf5'); dg.addColorStop(1, '#c7c7c2');
  ctx.fillStyle = dg; ctx.beginPath(); ctx.ellipse(dx, dy2, 21, 12, 0, 0, 6.3); ctx.fill();
}

function drawTube(ctx, x, y, w, h, rng) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rrect(ctx, x + 2, y + 4, w, h, h / 2); ctx.fill();
  const wg = ctx.createLinearGradient(0, y, 0, y + h); wg.addColorStop(0, 'rgba(140,191,217,0.55)'); wg.addColorStop(1, 'rgba(64,115,153,0.75)');
  ctx.fillStyle = wg; rrect(ctx, x + 30, y + 3, w - 32, h - 6, (h - 6) / 2); ctx.fill();
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,255,255,${0.6 + rng() * 0.35})`; ctx.beginPath(); ctx.arc(x + 20 + rng() * 14, y + 4 + rng() * (h - 8), 1.5 + rng() * 2, 0, 6.3); ctx.fill(); }
  const gg = ctx.createLinearGradient(0, y, 0, y + h);
  gg.addColorStop(0, 'rgba(255,255,255,0.35)'); gg.addColorStop(0.2, 'rgba(255,255,255,0.05)'); gg.addColorStop(0.8, 'rgba(255,255,255,0.02)'); gg.addColorStop(1, 'rgba(255,255,255,0.2)');
  ctx.fillStyle = gg; rrect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.8; ctx.stroke();
}

function drawPlant(ctx, x, y, w, h, rng) {
  ctx.fillStyle = 'rgba(60,40,25,0.55)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h - 18, 34, 12, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = '#3e6a2c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + h - 20); ctx.bezierCurveTo(x + w / 2 - 6, y + 80, x + w / 2 + 8, y + 50, x + w / 2, y + 16); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const t = 0.15 + i * 0.12, ly = y + h - 20 - t * (h - 36), side = i % 2 ? 1 : -1;
    ctx.fillStyle = i % 3 ? '#5f9a3e' : '#4c8233';
    ctx.beginPath(); ctx.ellipse(x + w / 2 + side * 16, ly, 16, 6, side * 0.5, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,20,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x + w / 2, ly); ctx.lineTo(x + w / 2 + side * 28, ly - side * 3); ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const ax = x + w / 2 + (rng() - 0.5) * 8, ay = y + 20 + rng() * (h - 50);
    ctx.fillStyle = rng() < 0.7 ? '#9fcf5a' : '#7fb544'; ctx.beginPath(); ctx.ellipse(ax, ay, 1.6, 1.1, rng() * 3, 0, 6.3); ctx.fill();
  }
}

// ---------- Navegación ----------
export function buildModularNav(modules, slots) {
  const nodes = [], edges = [], adj = [];
  const index = new Map();
  for (let i = 0; i < slots; i++) {
    const m = modules[i]; if (!m) continue;
    const r = slotRect(i);
    const isNest = m.type === 'ytong' || m.type === 'clima';
    const id = nodes.length; index.set(i, id);
    nodes.push({
      id, x: r.x + 80, y: r.y + 75, slot: i, type: m.type,
      room: isNest ? null : { cx: r.x + 80, cy: r.y + 75, rx: 58, ry: 48 },
      chambers: isNest ? nestLayout(seedFor(i, m)).chambers.map((c) => ({ x: r.x + c.x, y: r.y + c.y, rx: c.rx * 0.6, ry: c.ry * 0.35 })) : null,
      weight: m.type === 'arena' ? 3 : m.type === 'bebedero' ? 1.5 : 2, role: m.type,
    });
    adj.push([]);
  }
  for (const [a, b, dir] of tubes(modules, slots)) {
    const A = nodes[index.get(a)], B = nodes[index.get(b)];
    const ra = slotRect(a), rb = slotRect(b);
    const pts = dir === 'h'
      ? [[A.x, A.y], [ra.x + MOD_W - 4, A.y], [rb.x + 4, B.y], [B.x, B.y]]
      : [[A.x, A.y], [A.x, ra.y + MOD_H - 4], [B.x, rb.y + 4], [B.x, B.y]];
    const segs = []; let len = 0;
    for (let k = 0; k < pts.length - 1; k++) { const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); segs.push(l); len += l; }
    const at = (t) => {
      let d = t * len;
      for (let k = 0; k < segs.length; k++) {
        if (d <= segs[k] || k === segs.length - 1) { const u = segs[k] ? Math.min(1, d / segs[k]) : 0; return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u]; }
        d -= segs[k];
      }
      return pts[pts.length - 1];
    };
    const idx = edges.length; edges.push({ a: A.id, b: B.id, len, at });
    adj[A.id].push({ to: B.id, edge: idx, dir: 1 }); adj[B.id].push({ to: A.id, edge: idx, dir: -1 });
  }
  return { nodes, edges, adj, surface: null };
}

export function connMask(modules, slots, i) {
  let m = 0;
  for (const [a, b, dir] of tubes(modules, slots)) {
    if (a === i) m |= dir === 'h' ? 2 : 8;
    if (b === i) m |= dir === 'h' ? 1 : 4;
  }
  return m;
}

export function seedFor(i, m) { return (i + 1) * 17 + (m.type.length * 3); }

export function drawModularContents(ctx, c, slots) {
  const mods = c.modules;
  const firstNest = mods.slice(0, slots).findIndex((m) => m && (m.type === 'ytong' || m.type === 'clima'));
  if (firstNest >= 0) {
    const r = slotRect(firstNest), L = nestLayout(seedFor(firstNest, mods[firstNest]));
    const room = L.chambers[0];
    const rng = mulberry32(firstNest * 7 + 3);
    const spot = () => [r.x + room.x + (rng() - 0.5) * room.rx * 1.3, r.y + room.y + room.ry * (rng() * 0.6 - 0.1)];
    for (let i = 0; i < Math.min(24, c.eggs); i++) { const [x, y] = spot(); egg(ctx, x, y); }
    const room2 = L.chambers[1];
    const spot2 = () => [r.x + room2.x + (rng() - 0.5) * room2.rx * 1.3, r.y + room2.y + room2.ry * (rng() * 0.6 - 0.1)];
    for (let i = 0; i < Math.min(16, c.larvae); i++) { const [x, y] = spot2(); larva(ctx, x, y, rng() * 3); }
    for (let i = 0; i < Math.min(12, c.pupae); i++) { const [x, y] = spot2(); pupa(ctx, x, y, rng() * 3); }
  }
  // Semillas en los comederos según la comida
  mods.slice(0, slots).forEach((m, i) => {
    if (!m || m.type !== 'arena') return;
    const r = slotRect(i), rng = mulberry32(i * 13 + 5);
    const n = Math.round(Math.min(1, c.food / 80) * 18);
    for (let k = 0; k < n; k++) seed(ctx, r.x + 7 + 38 + (rng() - 0.5) * 22, r.y + 7 + 33 + (rng() - 0.5) * 10, rng() * 3);
  });
}

export function queenSpot(c, slots) {
  const i = c.modules.slice(0, slots).findIndex((m) => m && (m.type === 'ytong' || m.type === 'clima'));
  if (i < 0) return null;
  const r = slotRect(i), L = nestLayout(seedFor(i, c.modules[i]));
  const ch = L.chambers[2];
  return { x: r.x + ch.x, y: r.y + ch.y + 2 };
}
