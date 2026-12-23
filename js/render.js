// Bucle de dibujo: tierra o mesa, túneles o módulos, cría, reina y hormigas.
import { SPECIES } from './data.js';
import { renderSoil, renderTunnels, buildNav, drawChamberContents, digFront, WORLD_W, WORLD_H } from './world-natural.js';
import { renderTable, moduleImage, buildModularNav, drawModularContents, slotRect, tubes, worldHeight, queenSpot, seedFor, connMask, MOD_W, MOD_H } from './world-modular.js';
import { Colony, drawAnt } from './ants.js';
import { awayCount, maxSlots } from './state.js';

export class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.ants = new Colony();
    this.key = ''; this.navKey = '';
    this.scrollY = 0; this.maxScroll = 0;
    this.speed = 1; this.highlightSlot = -1; this.emptySlots = false;
    this.last = performance.now();
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize();
    addEventListener('resize', () => this.resize());
    this.bindScroll();
  }
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = this.cv.clientWidth, h = this.cv.clientHeight;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.dpr = dpr;
    this.scale = (w / WORLD_W) || 1;
    this.ox = 0; this.oy = 0;
    this.viewH = h / this.scale;
  }
  bindScroll() {
    let startY = null, startScroll = 0;
    this.cv.addEventListener('pointerdown', (e) => { startY = e.clientY; startScroll = this.scrollY; });
    addEventListener('pointerup', () => { startY = null; });
    this.cv.addEventListener('pointermove', (e) => {
      if (startY == null || this.maxScroll <= 0) return;
      this.scrollY = Math.max(0, Math.min(this.maxScroll, startScroll - (e.clientY - startY) / this.scale));
    });
    this.cv.addEventListener('wheel', (e) => { if (this.maxScroll > 0) { this.scrollY = Math.max(0, Math.min(this.maxScroll, this.scrollY + e.deltaY * 0.5)); } }, { passive: true });
  }
  toWorld(clientX, clientY) {
    const r = this.cv.getBoundingClientRect();
    return [(clientX - r.left - this.ox) / this.scale, (clientY - r.top) / this.scale + this.scrollY];
  }
  setColony(c) { this.c = c; }
  rebuild() {
    const c = this.c; if (!c) return;
    const slots = maxSlots();
    if (c.mode === 'natural') {
      const k = `n:${c.id}:${c.theme}`;
      if (k !== this.key) { this.key = k; this.bg = renderSoil(c.theme, c.seed); this.tunnelVersion = -1; this.worldH = WORLD_H; this.scrollY = 0; }
      if (this.tunnelVersion !== c.world.version) {
        this.tunnelVersion = c.world.version;
        this.tunnels = renderTunnels(c.world);
        const doneKey = c.world.edges.filter((e) => e.progress >= 1).length + ':' + c.world.nodes.filter((n) => n.done).length;
        if (doneKey !== this.navKey || this.ants.nav == null) { this.navKey = doneKey; this.ants.setNav(buildNav(c.world)); }
      }
    } else {
      const H = worldHeight(slots);
      const k = `m:${c.id}:${H}`;
      if (k !== this.key) { this.key = k; this.bg = renderTable(H); this.tunnels = null; this.worldH = H; this.scrollY = 0; }
      const mk = c.modules.slice(0, slots).map((m) => (m ? m.type : '-')).join(',');
      if (mk !== this.navKey) { this.navKey = mk; this.ants.setNav(buildModularNav(c.modules, slots)); }
    }
    this.maxScroll = Math.max(0, this.worldH - this.viewH);
    this.scrollY = Math.min(this.scrollY, this.maxScroll);
  }
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const c = this.c, ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d0906'; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
    if (!c) return;
    this.rebuild();
    const sp = SPECIES[c.speciesId];
    const visible = Math.max(0, Math.min(this.reduced ? 40 : 90, Math.floor(c.workers - awayCount(c))));
    this.ants.setCount(visible);
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, this.dpr * this.ox, -this.dpr * this.scale * this.scrollY);
    ctx.drawImage(this.bg, 0, 0, WORLD_W, this.worldH);
    let opts = { foodCarry: sp.favoriteFood === 'hojas' ? 'leaf' : sp.favoriteFood === 'miel' ? 'honey' : 'seed', forageCarry: sp.favoriteFood === 'hojas' ? 'leaf' : 'seed' };
    if (c.mode === 'natural') {
      ctx.drawImage(this.tunnels, 0, 0, WORLD_W, WORLD_H);
      drawChamberContents(ctx, c.world, c, now);
      const front = digFront(c.world);
      if (front) {
        // Nodo hecho más cercano al frente de excavación
        let best = null, bd = 1e9;
        for (const n of this.ants.nav.nodes) { if (n.weight <= 0 && n.role !== 'entrance') continue; const d = Math.hypot(n.x - front[0], n.y - front[1]); if (d < bd) { bd = d; best = n; } }
        opts.digNode = best ? best.id : null; opts.digFront = front;
        // Polvillo en el frente
        if (!this.reduced) for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(160,120,80,0.5)'; ctx.beginPath(); ctx.arc(front[0] + Math.sin(now / 200 + i * 2) * 4, front[1] + Math.cos(now / 260 + i) * 3, 1, 0, 6.3); ctx.fill(); }
      }
      const q = c.world.nodes.find((n) => n.role === 'queen');
      if (q && c.queenAlive) drawAnt(ctx, q.x + Math.sin(now / 3000) * 2, q.y + q.ry * 0.2, Math.PI + 0.15, 1.35 * sp.size, sp.colors, this.reduced ? 0 : now / 600, null, true);
    } else {
      this.drawModules(ctx, c, now);
      drawModularContents(ctx, c, maxSlots());
      const q = queenSpot(c, maxSlots());
      if (q && c.queenAlive) drawAnt(ctx, q.x, q.y, Math.PI + 0.1, 1.0 * sp.size, sp.colors, this.reduced ? 0 : now / 600, null, true);
    }
    if (!this.reduced) this.ants.update(dt * this.speed, opts);
    this.ants.draw(ctx, sp.colors, 0.9 * sp.size);
  }
  drawModules(ctx, c, now) {
    const slots = maxSlots();
    for (const [a, b, dir] of tubes(c.modules, slots)) {
      const ra = slotRect(a), rb = slotRect(b);
      const [x0, y0, x1, y1] = dir === 'h' ? [ra.x + MOD_W - 6, ra.y + 75, rb.x + 6, rb.y + 75] : [ra.x + 80, ra.y + MOD_H - 6, rb.x + 80, rb.y + 6];
      for (const [w, col, off] of [[13, 'rgba(0,0,0,0.25)', 2], [11, 'rgba(191,209,219,0.35)', 0], [7, 'rgba(89,71,56,0.35)', 0], [2, 'rgba(255,255,255,0.55)', -2.5]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
        if (dir === 'h') { ctx.moveTo(x0, y0 + off); ctx.lineTo(x1, y1 + off); } else { ctx.moveTo(x0 + off, y0); ctx.lineTo(x1 + off, y1); }
        ctx.stroke();
      }
    }
    for (let i = 0; i < slots; i++) {
      const r = slotRect(i), m = c.modules[i];
      if (m) {
        const img = moduleImage(m.type, seedFor(i, m), connMask(c.modules, slots, i));
        ctx.drawImage(img.canvas, r.x - img.pad, r.y - img.pad, MOD_W + img.pad * 2, MOD_H + img.pad * 2);
      } else if (this.emptySlots) {
        ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(242,165,65,0.8)'; ctx.lineWidth = 2;
        ctx.fillStyle = 'rgba(18,12,8,0.4)'; ctx.beginPath(); ctx.roundRect(r.x + 1, r.y + 1, MOD_W - 2, MOD_H - 2, 12); ctx.fill(); ctx.stroke(); ctx.restore();
        ctx.fillStyle = 'rgba(242,165,65,0.9)'; ctx.font = '600 28px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('+', r.x + 80, r.y + 72);
        ctx.font = '600 12px Inter, sans-serif'; ctx.fillText('Hueco libre', r.x + 80, r.y + 96);
      }
      if (i === this.highlightSlot) {
        ctx.save(); ctx.strokeStyle = '#F2A541'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(r.x - 3, r.y - 3, MOD_W + 6, MOD_H + 6, 14); ctx.stroke(); ctx.restore();
      }
    }
  }
  slotAt(clientX, clientY) {
    const [x, y] = this.toWorld(clientX, clientY);
    for (let i = 0; i < maxSlots(); i++) { const r = slotRect(i); if (x >= r.x && x <= r.x + MOD_W && y >= r.y && y <= r.y + MOD_H) return i; }
    return -1;
  }
  snapshot() { return this.cv.toDataURL('image/png'); }
}
