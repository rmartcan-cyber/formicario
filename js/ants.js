// Hormigas animadas que recorren el hormiguero.

export function drawAnt(ctx, x, y, ang, s, col, phase, carry, queen = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  // sombra
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(-1, 1.6, queen ? 11 : 8.5, queen ? 4 : 3, 0, 0, 6.3); ctx.fill();
  // patas (trípode alterno)
  const sw = Math.sin(phase) * 0.35;
  ctx.strokeStyle = '#1a0b07'; ctx.lineWidth = 0.65; ctx.lineCap = 'round';
  const legs = [[0, 1, -1], [1.3, 1, 1], [2.6, 1, -1], [0, -1, 1], [1.3, -1, -1], [2.6, -1, 1]];
  ctx.beginPath();
  for (const [lx, side, grp] of legs) {
    const a = sw * grp;
    const kx = lx + (lx < 1 ? -3 : lx > 2 ? 2.4 : -0.3) + a * 2, ky = side * (4.5 + Math.abs(a));
    const fx = kx + (lx < 1 ? -3 : lx > 2 ? 2.6 : -1.4) + a * 2.5, fy = side * (7.5 + Math.abs(a) * 0.5);
    ctx.moveTo(lx, side * 1); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy);
  }
  ctx.stroke();
  // gáster
  const gx = queen ? -8.4 : -6.8, grx = queen ? 6.2 : 4.4, gry = queen ? 4.6 : 3.4;
  ctx.fillStyle = col.gaster; ctx.beginPath(); ctx.ellipse(gx, 0, grx, gry, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(gx - 0.8, -gry * 0.4, grx * 0.4, gry * 0.24, 0, 0, 6.3); ctx.fill();
  // pecíolo
  ctx.fillStyle = col.thorax; ctx.beginPath(); ctx.arc(-2.2, 0, 1, 0, 6.3); ctx.arc(-1, 0, 0.9, 0, 6.3); ctx.fill();
  // tórax
  ctx.beginPath(); ctx.ellipse(1.6, 0, queen ? 3.4 : 2.6, queen ? 2.3 : 1.5, 0, 0, 6.3); ctx.fill();
  // cabeza
  ctx.fillStyle = col.head; ctx.beginPath(); ctx.ellipse(6.2, 0, 2.8, 2.6, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.ellipse(5.8, -1, 1.2, 0.7, 0, 0, 6.3); ctx.fill();
  // antenas acodadas
  const aw = Math.sin(phase * 0.7) * 0.6;
  ctx.lineWidth = 0.5; ctx.beginPath();
  ctx.moveTo(7.4, -1.6); ctx.lineTo(9.2, -4.4); ctx.lineTo(12.6, -3.4 + aw);
  ctx.moveTo(7.4, 1.6); ctx.lineTo(9.2, 4.4); ctx.lineTo(12.6, 3.4 - aw);
  ctx.stroke();
  if (carry === 'seed') { ctx.fillStyle = '#d9a441'; ctx.strokeStyle = '#7a5418'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.ellipse(10.6, 0, 2.4, 1.6, 0, 0, 6.3); ctx.fill(); ctx.stroke(); }
  else if (carry === 'larva') { ctx.fillStyle = '#f4eedf'; ctx.beginPath(); ctx.ellipse(10.6, 0, 2.2, 1.5, 0, 0, 6.3); ctx.fill(); }
  else if (carry === 'honey') { ctx.fillStyle = 'rgba(227,154,42,0.9)'; ctx.beginPath(); ctx.arc(10.4, 0, 1.7, 0, 6.3); ctx.fill(); }
  else if (carry === 'dirt') { ctx.fillStyle = '#7a5638'; ctx.beginPath(); ctx.arc(10.4, 0, 1.6, 0, 6.3); ctx.fill(); }
  else if (carry === 'leaf') { ctx.fillStyle = '#6fa847'; ctx.beginPath(); ctx.ellipse(11, -2, 4, 2.4, -0.6, 0, 6.3); ctx.fill(); }
  ctx.restore();
}

function bfs(nav, from, to) {
  if (from === to) return [];
  const prev = new Map([[from, null]]); const q = [from];
  while (q.length) {
    const n = q.shift();
    for (const l of nav.adj[n] || []) {
      if (prev.has(l.to)) continue;
      prev.set(l.to, { n, l }); if (l.to === to) { q.length = 0; break; } q.push(l.to);
    }
  }
  if (!prev.has(to)) return null;
  const path = []; let cur = to;
  while (prev.get(cur)) { const p = prev.get(cur); path.unshift(p.l); cur = p.n; }
  return path;
}

function pickWeighted(nodes, rnd) {
  const tot = nodes.reduce((a, n) => a + (n.weight || 0), 0);
  let r = rnd() * tot;
  for (const n of nodes) { r -= n.weight || 0; if (r <= 0) return n; }
  return nodes[0];
}

function randomIn(room, rnd) {
  const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
  return [room.cx + Math.cos(a) * room.rx * d, room.cy + Math.sin(a) * room.ry * d];
}

export class Colony {
  constructor() { this.ants = []; this.nav = null; this.rnd = Math.random; }
  setNav(nav) {
    this.nav = nav;
    // Recoloca a las hormigas cuyo camino ya no existe
    for (const a of this.ants) this.place(a);
  }
  place(a) {
    const nav = this.nav; if (!nav || !nav.nodes.length) return;
    const n = pickWeighted(nav.nodes.filter((x) => x.weight > 0), this.rnd) || nav.nodes[0];
    a.node = n.id; a.state = 'room'; a.path = null; a.timer = this.rnd() * 3;
    const p = this.roomPoint(n); a.x = p[0]; a.y = p[1]; a.tx = a.x; a.ty = a.y;
  }
  roomPoint(n) {
    if (n.room) return randomIn(n.room, this.rnd);
    if (n.chambers) { const ch = n.chambers[Math.floor(this.rnd() * n.chambers.length)]; return randomIn({ cx: ch.x, cy: ch.y, rx: ch.rx, ry: ch.ry }, this.rnd); }
    return [n.x, n.y];
  }
  setCount(n) {
    while (this.ants.length < n) {
      const a = { phase: this.rnd() * 6, speed: 16 + this.rnd() * 10, lane: (this.rnd() - 0.5) * 5, angle: this.rnd() * 6, carry: null };
      this.place(a); this.ants.push(a);
    }
    if (this.ants.length > n) this.ants.length = n;
  }
  update(dt, opts) {
    const nav = this.nav; if (!nav || !nav.nodes.length) return;
    for (const a of this.ants) {
      a.phase += dt * a.speed * 0.9;
      if (a.state === 'room') {
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
        if (d > 1) { const st = Math.min(d, a.speed * 0.6 * dt); a.x += (dx / d) * st; a.y += (dy / d) * st; a.angle = Math.atan2(dy, dx); }
        else { a.phase -= dt * a.speed * 0.9; }
        a.timer -= dt;
        if (d <= 1 && a.timer > 0 && this.rnd() < dt * 0.8) { const p = this.roomPoint(nav.nodes[a.node]); a.tx = p[0]; a.ty = p[1]; }
        if (a.timer <= 0) this.depart(a, opts);
      } else if (a.state === 'go') {
        // Volver al nodo antes de salir por el túnel
        const n = nav.nodes[a.node], dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy);
        if (d < 1.5) { a.state = 'edge'; a.u = 0; }
        else { const st = Math.min(d, a.speed * dt); a.x += (dx / d) * st; a.y += (dy / d) * st; a.angle = Math.atan2(dy, dx); }
      } else if (a.state === 'edge') {
        const l = a.path[0], e = nav.edges[l.edge];
        if (!e) { this.place(a); continue; }
        a.u += (a.speed * dt) / Math.max(4, e.len);
        const u = Math.min(1, a.u), t = l.dir > 0 ? u : 1 - u;
        const p = e.at(t), p2 = e.at(Math.min(1, Math.max(0, t + 0.01 * l.dir)));
        const ang = Math.atan2(p2[1] - p[1], p2[0] - p[0]);
        a.x = p[0] - Math.sin(ang) * a.lane; a.y = p[1] + Math.cos(ang) * a.lane; a.angle = ang;
        if (a.u >= 1) {
          a.node = l.to; a.path.shift();
          if (a.path.length) { a.u = 0; }
          else this.arrive(a, opts);
        }
      } else if (a.state === 'surface') {
        const dx = a.tx - a.x; const d = Math.abs(dx);
        const st = Math.min(d, a.speed * dt); a.x += Math.sign(dx) * st; a.y = nav.surface.y(a.x) - 1;
        a.angle = dx > 0 ? 0 : Math.PI;
        if (d < 1) {
          if (a.back) { a.state = 'edge'; a.node = nav.surface.entrance.id; this.depart(a, opts, true); }
          else { a.back = true; a.tx = nav.surface.entrance.x; a.carry = opts.forageCarry; a.timer = 0; }
        }
      } else if (a.state === 'dig') {
        const dx = a.fx - a.x, dy = a.fy - a.y, d = Math.hypot(dx, dy);
        if (d > 2) { const st = Math.min(d, a.speed * 0.7 * dt); a.x += (dx / d) * st; a.y += (dy / d) * st; a.angle = Math.atan2(dy, dx); }
        else { a.timer -= dt; a.x += (this.rnd() - 0.5) * 0.8; a.y += (this.rnd() - 0.5) * 0.8; a.angle += (this.rnd() - 0.5) * 0.3; }
        if (a.timer <= 0) { a.carry = 'dirt'; a.state = 'room'; a.timer = 0; a.tx = a.x; a.ty = a.y; }
      }
    }
  }
  depart(a, opts, fromSurface = false) {
    const nav = this.nav;
    const here = nav.nodes[a.node];
    // Algunas salen a forrajear por la superficie
    if (!fromSurface && nav.surface && here.id === nav.surface.entrance.id && this.rnd() < 0.55) {
      a.state = 'surface'; a.back = false; a.tx = 10 + this.rnd() * 370; a.carry = null; return;
    }
    let dest;
    if (opts.digNode != null && this.rnd() < 0.12 && a.carry !== 'dirt') dest = nav.nodes[opts.digNode];
    else if (a.carry === 'dirt' && nav.surface) dest = nav.surface.entrance;
    else dest = pickWeighted(nav.nodes.filter((n) => n.weight > 0), this.rnd);
    const path = bfs(nav, a.node, dest.id);
    if (!path || !path.length) { a.state = 'room'; a.timer = 1 + this.rnd() * 3; const p = this.roomPoint(here); a.tx = p[0]; a.ty = p[1]; return; }
    a.path = path; a.state = 'go'; a.dest = dest.id;
    // Qué lleva según a dónde va
    if (a.carry === 'dirt') return;
    const role = dest.role;
    if (role === 'granary' || role === 'arena') a.carry = this.rnd() < 0.6 ? opts.foodCarry : null;
    else if (role === 'brood' || role === 'ytong') a.carry = this.rnd() < 0.3 ? 'larva' : a.carry && this.rnd() < 0.5 ? a.carry : null;
    else if (this.rnd() < 0.5) a.carry = null;
  }
  arrive(a, opts) {
    const nav = this.nav, n = nav.nodes[a.node];
    if (opts.digNode === n.id && opts.digFront && a.carry !== 'dirt') {
      a.state = 'dig'; a.timer = 2 + this.rnd() * 4;
      a.fx = opts.digFront[0] + (this.rnd() - 0.5) * 6; a.fy = opts.digFront[1] + (this.rnd() - 0.5) * 6;
      return;
    }
    if (a.carry === 'dirt' && nav.surface && n.id === nav.surface.entrance.id) { a.carry = null; }
    a.state = 'room'; a.timer = n.room || n.chambers ? 2 + this.rnd() * 5 : 0.05;
    const p = this.roomPoint(n); a.tx = p[0]; a.ty = p[1];
  }
  draw(ctx, colors, size) {
    for (const a of this.ants) drawAnt(ctx, a.x, a.y, a.angle, size, colors, a.phase, a.carry);
  }
}
