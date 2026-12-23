// Hormiguero natural: túneles y cámaras que las obreras excavan con el tiempo.
import { mulberry32, bez, bezLen, clamp } from './util.js';
import { THEMES } from './data.js';

export const WORLD_W = 390, WORLD_H = 844, SURFACE_Y = 140;
export const surfaceAt = (x) => SURFACE_Y + 4 * Math.sin(x / 37) + 3 * Math.sin(x / 13 + 1);

const ROLES = ['brood', 'granary', 'brood', 'waste', 'granary', 'empty', 'brood', 'granary', 'empty', 'brood', 'empty', 'granary'];

export function createNaturalWorld(seed) {
  const rng = mulberry32(seed);
  const ex = 185 + rng() * 20;
  const nodes = [
    { id: 0, x: ex, y: SURFACE_Y + 2, type: 'entrance', done: true, progress: 1 },
    { id: 1, x: ex + (rng() - 0.5) * 50, y: 245 + rng() * 25, type: 'chamber', role: 'queen', rx: 34, ry: 18, done: true, progress: 1 },
  ];
  const edges = [makeEdge(nodes[0], nodes[1], rng, 1)];
  // Plan de expansión: cámaras repartidas por la tierra, de arriba abajo.
  const plan = [];
  let tries = 0;
  while (plan.length < ROLES.length && tries < 4000) {
    tries++;
    const depthBand = 210 + (plan.length / ROLES.length) * 470;
    const p = { x: 48 + rng() * 294, y: clamp(depthBand + (rng() - 0.5) * 140, 205, 705) };
    const all = [...nodes, ...plan];
    if (all.some((n) => Math.hypot(n.x - p.x, (n.y - p.y) * 1.6) < 104)) continue;
    const role = ROLES[plan.length];
    const big = role === 'granary' || role === 'brood';
    plan.push({ x: p.x, y: p.y, role, rx: (big ? 44 : 34) + rng() * 12, ry: (big ? 22 : 17) + rng() * 5 });
  }
  return { seed, nodes, edges, plan, version: 1 };
}

function makeEdge(a, b, rng, progress = 0) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const nx = -dy, ny = dx, L = Math.hypot(dx, dy) || 1;
  const bend = (rng() - 0.5) * 0.6;
  return {
    a: a.id, b: b.id,
    c1: [a.x + dx * 0.33 + (nx / L) * L * bend * 0.6, a.y + dy * 0.33 + (ny / L) * L * bend * 0.6],
    c2: [a.x + dx * 0.66 - (nx / L) * L * bend * 0.4, a.y + dy * 0.66 - (ny / L) * L * bend * 0.4],
    progress,
  };
}

export function edgePoints(world, e) {
  const A = world.nodes[e.a], B = world.nodes[e.b];
  return [[A.x, A.y], e.c1, e.c2, [B.x, B.y]];
}

// Excava `units` de trabajo. Devuelve la lista de sucesos ("chamber" cuando termina una cámara).
export function dig(world, units) {
  const events = [];
  const rng = mulberry32(world.seed + world.version * 7919);
  let guard = 0;
  while (units > 0.0001 && guard++ < 50) {
    let e = world.edges.find((x) => x.progress < 1);
    const pendingChamber = world.nodes.find((n) => n.type === 'chamber' && !n.done);
    if (e) {
      const cost = bezLen(...edgePoints(world, e)) / 10;
      const need = (1 - e.progress) * cost;
      const use = Math.min(units, need);
      e.progress = Math.min(1, e.progress + use / cost);
      units -= use;
      world.version++;
    } else if (pendingChamber) {
      const cost = (pendingChamber.rx * pendingChamber.ry) / 110;
      const need = (1 - pendingChamber.progress) * cost;
      const use = Math.min(units, need);
      pendingChamber.progress = Math.min(1, pendingChamber.progress + use / cost);
      units -= use;
      world.version++;
      if (pendingChamber.progress >= 1) { pendingChamber.done = true; events.push({ type: 'chamber', role: pendingChamber.role }); }
    } else if (world.plan.length) {
      const t = world.plan.shift();
      const candidates = world.nodes.filter((n) => n.done && n.type !== 'entrance');
      let best = candidates[0], bd = 1e9;
      for (const n of candidates) { const d = Math.hypot(n.x - t.x, n.y - t.y); if (d < bd) { bd = d; best = n; } }
      const node = { id: world.nodes.length, x: t.x, y: t.y, type: 'chamber', role: t.role, rx: t.rx, ry: t.ry, done: false, progress: 0 };
      world.nodes.push(node);
      world.edges.push(makeEdge(best, node, rng, 0));
      // A veces se abre una segunda conexión para formar circuitos.
      const others = candidates.filter((n) => n !== best && Math.hypot(n.x - t.x, n.y - t.y) < 190);
      if (others.length && rng() < 0.3) world.edges.push(makeEdge(others[Math.floor(rng() * others.length)], node, rng, 0));
      world.version++;
    } else {
      break; // Hormiguero completo
    }
  }
  return events;
}

export function digFront(world) {
  const e = world.edges.find((x) => x.progress < 1);
  if (e) return bez(...edgePoints(world, e), Math.max(0.02, e.progress));
  const c = world.nodes.find((n) => n.type === 'chamber' && !n.done);
  return c ? [c.x, c.y] : null;
}

// ---------- Navegación para las hormigas ----------
export function buildNav(world) {
  const nodes = world.nodes.map((n) => ({
    id: n.id, x: n.x, y: n.y,
    room: n.type === 'chamber' && n.done ? { cx: n.x, cy: n.y + n.ry * 0.15, rx: n.rx * 0.75, ry: n.ry * 0.45 } : null,
    weight: n.type === 'entrance' ? 3 : n.done ? (n.role === 'queen' ? 1.5 : 2) : 0,
    role: n.role || n.type,
  }));
  const edges = [];
  const adj = nodes.map(() => []);
  for (const e of world.edges) {
    if (e.progress < 1) continue;
    const pts = edgePoints(world, e);
    const idx = edges.length;
    edges.push({ a: e.a, b: e.b, len: bezLen(...pts), at: (t) => bez(...pts, t) });
    adj[e.a].push({ to: e.b, edge: idx, dir: 1 });
    adj[e.b].push({ to: e.a, edge: idx, dir: -1 });
  }
  // Tramos de superficie para las forrajeras.
  return { nodes, edges, adj, surface: { y: (x) => surfaceAt(x) - 2, entrance: nodes[0] } };
}

// ---------- Dibujo ----------
function valueNoise(w, h, cell, rng) {
  const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
  const g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = rng();
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = y / cell, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < w; x++) {
      const fx = x / cell, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx);
      const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
      out[y * w + x] = (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
    }
  }
  return out;
}

export function renderSoil(themeId, seed, S = 2) {
  const theme = THEMES[themeId] || THEMES.clasico;
  const rng = mulberry32(seed ^ 0x5eed);
  const W = WORLD_W * S, H = WORLD_H * S;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(W, H);
  const n1 = valueNoise(W, H, 60, rng), n2 = valueNoise(W, H, 14, rng), n3 = valueNoise(W, H, 3, rng);
  const bands = [SURFACE_Y, 265, 430, 600, 740];
  const L = theme.layers;
  for (let y = 0; y < H; y++) {
    const wy = y / S;
    for (let x = 0; x < W; x++) {
      const wx = x / S, i = y * W + x, p = i * 4;
      let col;
      if (wy < surfaceAt(wx)) {
        const k = 0.75 + n1[i] * 0.6;
        col = [theme.sky[0] * k + n2[i] * 10, theme.sky[1] * k + n2[i] * 18, theme.sky[2] * k + n2[i] * 8];
      } else {
        let li = 0;
        for (let b = 1; b < bands.length; b++) if (wy > bands[b] + 7 * Math.sin(wx / 41 + b) + 4 * Math.sin(wx / 17 + b * 2)) li = b;
        const c = L[li];
        const t = 0.84 + n1[i] * 0.22 + (n2[i] - 0.5) * 0.16 + (n3[i] - 0.5) * 0.2;
        col = [c[0] * t, c[1] * t, c[2] * t];
      }
      img.data[p] = col[0]; img.data[p + 1] = col[1]; img.data[p + 2] = col[2]; img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  ctx.scale(S, S);
  // Clip a la tierra
  ctx.save();
  ctx.beginPath(); ctx.moveTo(0, surfaceAt(0));
  for (let x = 0; x <= WORLD_W; x += 2) ctx.lineTo(x, surfaceAt(x));
  ctx.lineTo(WORLD_W, WORLD_H); ctx.lineTo(0, WORLD_H); ctx.closePath(); ctx.clip();
  for (let i = 0; i < 900; i++) { // grumos
    const x = rng() * WORLD_W, y = SURFACE_Y + rng() * (WORLD_H - SURFACE_Y), r = 1.5 + rng() * 3;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(20,12,6,0.22)' : 'rgba(150,115,80,0.18)';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.5 + rng() * 0.4), rng() * 3, 0, 6.3); ctx.fill();
  }
  for (let i = 0; i < 7000; i++) { // granos
    const x = rng() * WORLD_W, y = SURFACE_Y + rng() * (WORLD_H - SURFACE_Y), t = rng();
    ctx.fillStyle = t < 0.55 ? `rgba(${170 + rng() * 40},130,92,0.5)` : t < 0.85 ? 'rgba(40,28,18,0.5)' : 'rgba(225,210,185,0.6)';
    const r = 0.4 + rng() * 0.9; ctx.fillRect(x, y, r * 1.4, r * 1.4);
  }
  for (let i = 0; i < 45; i++) { // piedras
    const x = rng() * WORLD_W, y = 175 + rng() * (WORLD_H - 195);
    const s = rng() < 0.85 ? 3 + rng() * 8 : 12 + rng() * 8;
    pebble(ctx, x, y, s, s * (0.6 + rng() * 0.3), rng() * 3, rng);
  }
  if (theme.grass) for (const rx of [22, 58, 128, 262, 330, 372]) root(ctx, rx, surfaceAt(rx) - 2, Math.PI / 2 + (rng() - 0.5) * 0.6, 90 + rng() * 100, 2.2 + rng() * 1.2, rng, 0);
  ctx.restore();
  // Hierba
  if (theme.grass) {
    for (let i = 0; i < 240; i++) {
      const x = rng() * (WORLD_W + 10) - 5; if (Math.abs(x - 195) < 28) continue;
      const y = surfaceAt(x) + 1.5, h = 8 + rng() * 22, lean = (rng() - 0.5) * 12;
      const g = [[77, 107, 46], [97, 133, 56], [61, 87, 36], [122, 148, 71]][Math.floor(rng() * 4)];
      ctx.fillStyle = `rgba(${g[0]},${g[1]},${g[2]},0.95)`;
      ctx.beginPath(); ctx.moveTo(x - 1.3, y);
      ctx.bezierCurveTo(x - 1, y - h * 0.5, x + lean * 0.6, y - h * 0.8, x + lean, y - h);
      ctx.bezierCurveTo(x + lean * 0.5, y - h * 0.7, x + 0.6, y - h * 0.4, x + 1.3, y); ctx.fill();
    }
  } else {
    for (let i = 0; i < 60; i++) { const x = rng() * WORLD_W; pebble(ctx, x, surfaceAt(x) - 1, 2 + rng() * 3, 1.5 + rng() * 2, rng(), rng); }
  }
  // Luz cálida y viñeta
  const lg = ctx.createRadialGradient(WORLD_W * 0.35, WORLD_H * 0.3, 40, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_H * 0.75);
  lg.addColorStop(0, 'rgba(255,220,170,0.07)'); lg.addColorStop(0.6, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = lg; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  const fade = ctx.createLinearGradient(0, WORLD_H * 0.8, 0, WORLD_H);
  fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = fade; ctx.fillRect(0, WORLD_H * 0.8, WORLD_W, WORLD_H * 0.2);
  return cv;
}

function pebble(ctx, x, y, rx, ry, rot, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(1.5, 2, rx, ry, 0, 0, 6.3); ctx.fill();
  const base = [[140, 133, 122], [158, 140, 115], [115, 102, 92], [178, 163, 143]][Math.floor(rng() * 4)];
  const g = ctx.createRadialGradient(-rx * 0.35, -ry * 0.4, 0, 0, 0, Math.max(rx, ry) * 1.1);
  g.addColorStop(0, `rgb(${Math.min(255, base[0] + 60)},${Math.min(255, base[1] + 60)},${Math.min(255, base[2] + 60)})`);
  g.addColorStop(0.6, `rgb(${base})`); g.addColorStop(1, `rgb(${base.map((v) => v * 0.55)})`);
  ctx.fillStyle = g; ctx.beginPath();
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, k = 1 + (rng() - 0.5) * 0.24; ctx.lineTo(Math.cos(a) * rx * k, Math.sin(a) * ry * k); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

function root(ctx, x, y, ang, length, w, rng, depth) {
  const pts = [[x, y]];
  for (let i = 0; i < length / 6; i++) {
    ang += (rng() - 0.5) * 0.5; ang = ang * 0.9 + (Math.PI / 2) * 0.1;
    x += Math.cos(ang) * 6; y += Math.sin(ang) * 6; pts.push([x, y]);
  }
  ctx.lineCap = 'round';
  for (const [ox, oy, col, wm] of [[1.2, 1.5, 'rgba(25,15,8,0.45)', 1.15], [0, 0, 'rgba(209,184,143,0.95)', 1], [-0.4, -0.4, 'rgba(242,224,189,0.6)', 0.4]]) {
    ctx.strokeStyle = col;
    for (let i = 0; i < pts.length - 1; i++) {
      ctx.lineWidth = Math.max(0.4, w * (1 - i / pts.length)) * wm;
      ctx.beginPath(); ctx.moveTo(pts[i][0] + ox, pts[i][1] + oy); ctx.lineTo(pts[i + 1][0] + ox, pts[i + 1][1] + oy); ctx.stroke();
    }
  }
  if (depth < 2) for (let k = 0; k < 1 + Math.floor(rng() * 3); k++) {
    const j = 2 + Math.floor(rng() * Math.max(1, pts.length - 3));
    if (pts[j]) root(ctx, pts[j][0], pts[j][1], ang + (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.6), length * 0.45, w * 0.5, rng, depth + 1);
  }
}

// Capa de túneles (se redibuja solo cuando cambia el hormiguero).
export function renderTunnels(world, S = 2) {
  const cv = document.createElement('canvas'); cv.width = WORLD_W * S; cv.height = WORLD_H * S;
  const ctx = cv.getContext('2d'); ctx.scale(S, S);
  const rng = mulberry32(world.seed + 17);
  const phase = [rng() * 6, rng() * 6, rng() * 6];
  const samples = [];
  let k = 0;
  for (const e of world.edges) {
    const pts = edgePoints(world, e);
    const n = Math.max(6, Math.round(bezLen(...pts) / 1.6));
    const m = Math.round(n * e.progress);
    for (let i = 0; i <= m; i++) {
      const [x, y] = bez(...pts, i / n);
      const r = 9.5 + Math.sin(k * 0.09 + phase[0]) * 1.5 + Math.sin(k * 0.23 + phase[1]) * 0.9 + Math.sin(k * 0.51 + phase[2]) * 0.5;
      samples.push([x, y, r]); k++;
    }
  }
  const blobs = world.nodes.filter((n) => n.type === 'chamber' && n.progress > 0).map((n) => {
    const pts = [], s = 0.25 + 0.75 * n.progress;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const f = 1 + 0.07 * Math.sin(3 * a + n.id) + 0.05 * Math.sin(5 * a + n.id * 2) + 0.03 * Math.sin(9 * a);
      pts.push([n.x + Math.cos(a) * n.rx * f * s, n.y + Math.sin(a) * n.ry * f * s * (Math.sin(a) < 0 ? 1 : 0.72)]);
    }
    return { pts, cx: n.x, cy: n.y };
  });
  const shapes = (grow, col, dx = 0, dy = 0) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (const [x, y, r] of samples) { ctx.moveTo(x + dx + r + grow, y + dy); ctx.arc(x + dx, y + dy, Math.max(0.5, r + grow), 0, 6.3); }
    ctx.fill();
    for (const b of blobs) {
      ctx.beginPath();
      b.pts.forEach(([x, y], i) => {
        const vx = x - b.cx, vy = y - b.cy, L = Math.hypot(vx, vy) || 1;
        const px = x + (vx / L) * grow + dx, py = y + (vy / L) * grow + dy;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      });
      ctx.closePath(); ctx.fill();
    }
  };
  // Montículo de tierra en la entrada
  const ent = world.nodes[0];
  const moundH = 4 + Math.min(10, world.nodes.filter((n) => n.done).length * 1.2);
  for (let i = 0; i < 260 + moundH * 30; i++) {
    const x = ent.x + gauss(rng) * 20, h = Math.max(0, moundH - Math.abs(x - ent.x) / 3.5);
    ctx.fillStyle = `rgba(${115 + rng() * 60},${82 + rng() * 45},64,0.9)`;
    ctx.beginPath(); ctx.arc(x, surfaceAt(x) - rng() * h, 0.6 + rng() * 0.9, 0, 6.3); ctx.fill();
  }
  shapes(7, 'rgba(76,51,33,0.35)');
  shapes(4, 'rgba(61,41,26,0.6)');
  shapes(0.8, 'rgba(140,107,77,0.35)', -0.8, -1.2);
  shapes(0, 'rgb(26,17,10)');
  shapes(-3, 'rgb(34,23,15)', 0, 2.5);
  shapes(-6, 'rgba(43,29,19,0.9)', 0, 4.5);
  ctx.fillStyle = 'rgba(97,69,46,0.6)';
  for (let i = 0; i < samples.length; i += 3) {
    const [x, y, r] = samples[i];
    ctx.fillRect(x + (rng() - 0.5) * r, y + r * (0.35 + rng() * 0.4), 1.2, 1.2);
  }
  return cv;
}

function gauss(rng) { return (rng() + rng() + rng() - 1.5) / 0.5; }

// Contenido de cámaras (cría, semillas, basura) según el estado de la colonia.
export function drawChamberContents(ctx, world, c, t) {
  const rng = mulberry32(world.seed + 99);
  const chambers = world.nodes.filter((n) => n.type === 'chamber' && n.done);
  const brood = chambers.filter((n) => n.role === 'brood');
  const gran = chambers.filter((n) => n.role === 'granary');
  const waste = chambers.filter((n) => n.role === 'waste');
  const queen = chambers.find((n) => n.role === 'queen');
  // Sin cámara de cría todavía: la cría está con la reina.
  const broodRooms = brood.length ? brood : queen ? [queen] : [];
  const eggs = Math.min(60, Math.round(c.eggs)), larvae = Math.min(40, Math.round(c.larvae)), pupae = Math.min(30, Math.round(c.pupae));
  broodRooms.forEach((room, ri) => {
    const share = (n) => Math.ceil(n / broodRooms.length);
    const r2 = mulberry32(world.seed + room.id * 31);
    const spot = () => [room.x + (r2() - 0.5) * room.rx * 1.3, room.y + room.ry * (0.1 + r2() * 0.35)];
    for (let i = 0; i < share(eggs); i++) { const [x, y] = spot(); egg(ctx, x, y); }
    for (let i = 0; i < share(larvae); i++) { const [x, y] = spot(); larva(ctx, x, y, r2() * 3); }
    for (let i = 0; i < share(pupae); i++) { const [x, y] = spot(); pupa(ctx, x, y, r2() * 3); }
  });
  const seedsN = Math.round(Math.min(1, c.food / 80) * 40);
  gran.forEach((room) => {
    const r2 = mulberry32(world.seed + room.id * 53);
    for (let i = 0; i < Math.ceil(seedsN / gran.length); i++) {
      const x = room.x + (r2() - 0.5) * room.rx * 1.4 * (0.4 + 0.6 * r2()), y = room.y + room.ry * (0.45 - r2() * 0.35 * (1 - Math.abs(x - room.x) / room.rx));
      seed(ctx, x, y, r2() * 3);
    }
  });
  if (!gran.length && queen) for (let i = 0; i < Math.min(8, seedsN); i++) seed(ctx, queen.x + 18 + i * 3.2, queen.y + queen.ry * 0.45, i);
  waste.forEach((room) => {
    const r2 = mulberry32(world.seed + room.id * 71);
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(${20 + r2() * 50},${14 + r2() * 20},10,0.9)`; ctx.beginPath(); ctx.arc(room.x + (r2() - 0.5) * room.rx * 1.3, room.y + room.ry * (0.3 + r2() * 0.3), 0.8 + r2() * 1.6, 0, 6.3); ctx.fill(); }
  });
  void rng; void t;
}

export function egg(ctx, x, y) {
  const g = ctx.createRadialGradient(x - 0.7, y - 0.5, 0, x, y, 2.2);
  g.addColorStop(0, '#fffef6'); g.addColorStop(1, '#c9bfae');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 1.9, 1.3, 0.3, 0, 6.3); ctx.fill();
}
export function larva(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  for (let k = 0; k < 4; k++) {
    const a = Math.PI * 0.9 * k / 3 - 0.2, px = Math.cos(a) * 2.6, py = Math.sin(a) * 2.6;
    ctx.fillStyle = k % 2 ? '#efe7d6' : '#fbf6ea'; ctx.beginPath(); ctx.arc(px, py, 1.9 - k * 0.15, 0, 6.3); ctx.fill();
  }
  ctx.restore();
}
export function pupa(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const g = ctx.createLinearGradient(-4, 0, 4, 0); g.addColorStop(0, '#e9d9b8'); g.addColorStop(1, '#c4a679');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.2, 0, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,50,0.5)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(-1, -2); ctx.lineTo(-1, 2); ctx.moveTo(1.4, -2); ctx.lineTo(1.4, 2); ctx.stroke();
  ctx.restore();
}
export function seed(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const g = ctx.createRadialGradient(-0.8, -0.6, 0, 0, 0, 3);
  g.addColorStop(0, '#fff0c0'); g.addColorStop(0.5, '#d09c48'); g.addColorStop(1, '#6e4c1e');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 3, 1.9, 0, 0, 6.3); ctx.fill(); ctx.restore();
}
