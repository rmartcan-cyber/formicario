// Interfaz: HUD de la colonia, pestañas, hojas, incorporación y anuncios de prueba.
import { SPECIES, FOODS, MODULES, THEMES, ACHIEVEMENTS, LIMITS } from './data.js';
import { S, colony, createColony, save, emit, log, capacity, maxColonies, maxSlots, awayCount, addSemillas, resetAll, exportSave, importSave, hasModule } from './state.js';
import * as sim from './sim.js';
import { fetchCommunity, contribute, register, weekKey } from './community.js';
import { showRewarded, premiumCheckout } from './monetization.js';
import { CONFIG } from './config.js';
import { fmt, escapeHtml, timeAgo } from './util.js';
import { drawAnt } from './ants.js';

const $ = (s, r = document) => r.querySelector(s);
const ICON = {
  feed: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="8" cy="14" rx="3" ry="4.5"/><ellipse cx="16" cy="10" rx="3" ry="4.5"/></svg>',
  water: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/></svg>',
  dig: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l8-8M14 4l6 6-4 4-6-6z"/></svg>',
  clean: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M7 20l3-12h4l3 12M10 8V4h4v4"/></svg>',
  modules: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;stroke:none"><path d="M7 4v16l13-8z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5"/></svg>',
  seed: '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:#e0b25a;stroke:none"><ellipse cx="12" cy="12" rx="6" ry="9"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
};

export class UI {
  constructor(renderer) {
    this.r = renderer; this.tab = 'colonia'; this.reorg = null; this.community = null; this.communityErr = null;
    this.hud = $('#hud'); this.panel = $('#panel'); this.tabs = $('#tabs');
    this.tabs.addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) this.setTab(b.dataset.tab); });
    $('#scene').addEventListener('click', (e) => this.onSceneClick(e));
  }

  // ---------- Utilidades ----------
  toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 2600);
  }
  sheet(title, html, onMount) {
    const root = $('#sheet-root');
    root.innerHTML = `<div class="sheet-backdrop"><div class="sheet" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <div class="sheet-head"><h2>${escapeHtml(title)}</h2><button class="close" aria-label="Cerrar">${ICON.close}</button></div>${html}</div></div>`;
    const bd = root.firstElementChild;
    const close = () => { root.innerHTML = ''; this.refresh(); };
    bd.addEventListener('click', (e) => { if (e.target === bd) close(); });
    $('.close', bd).addEventListener('click', close);
    onMount?.(bd.firstElementChild, close);
    return close;
  }
  confirm(title, text, okLabel = 'Aceptar') {
    return new Promise((res) => {
      const close = this.sheet(title, `<p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 16px">${text}</p>
        <div class="row"><button class="btn" data-no>Cancelar</button><button class="btn primary" data-ok>${escapeHtml(okLabel)}</button></div>`, (el) => {
        $('[data-ok]', el).onclick = () => { close(); res(true); };
        $('[data-no]', el).onclick = () => { close(); res(false); };
      });
    });
  }
  fakeAd() {
    return new Promise((resolve) => {
      const el = document.createElement('div'); el.className = 'ad';
      let n = 5;
      el.innerHTML = `<div class="box"><span class="muted" style="font-size:12px;letter-spacing:.08em">ANUNCIO DE PRUEBA</span>
        <strong style="font-size:18px">Aquí se mostrará un anuncio real</strong>
        <span class="muted">cuando conectes AdSense o AdMob en la configuración.</span>
        <span class="count" aria-live="polite">${n}</span></div>
        <button class="btn" data-skip>Cerrar sin recompensa</button>`;
      $('#app').appendChild(el);
      const iv = setInterval(() => {
        n--; $('.count', el).textContent = n > 0 ? n : '✓';
        if (n <= 0) { clearInterval(iv); setTimeout(() => { el.remove(); resolve(true); }, 400); }
      }, 1000);
      $('[data-skip]', el).onclick = () => { clearInterval(iv); el.remove(); resolve(false); };
    });
  }
  async rewarded(name) {
    if (S.premium) return true; // Premium: sin anuncios
    if (sim.adsLeftToday() <= 0) { this.toast('Has visto todos los anuncios de hoy. ¡Vuelve mañana!'); return false; }
    const ok = await showRewarded(name, this);
    if (ok) sim.registerAdView();
    return ok;
  }

  // ---------- Pestañas ----------
  setTab(t) {
    this.tab = t; this.reorg = null;
    for (const b of this.tabs.querySelectorAll('button')) b.classList.toggle('active', b.dataset.tab === t);
    if (t === 'comunidad') this.loadCommunity();
    this.refresh(true);
  }
  refresh(full = false) {
    if (!S.colonies.length) return;
    this.r.emptySlots = this.tab === 'colonia' && !!this.reorg;
    this.r.highlightSlot = this.reorg?.from ?? -1;
    if (this.tab === 'colonia') { this.panel.hidden = true; this.hud.hidden = false; this.renderHud(); }
    else {
      this.hud.hidden = true; this.panel.hidden = false;
      if (full || !this._panelRendered || this._panelTab !== this.tab) { this.renderPanel(); this._panelTab = this.tab; this._panelRendered = true; }
    }
  }
  renderPanel() {
    const html = { comunidad: () => this.communityHtml(), especies: () => this.speciesHtml(), tienda: () => this.shopHtml() }[this.tab]();
    this.panel.innerHTML = html; this.panel.scrollTop = 0;
    this.bindPanel();
  }

  // ---------- HUD de la colonia ----------
  renderHud() {
    const c = colony(); if (!c) return;
    const sp = SPECIES[c.speciesId];
    const day = Math.floor((Date.now() - c.createdAt) / 86400000) + 1;
    const cap = capacity(c), occ = c.workers + (c.eggs + c.larvae + c.pupae) * 0.25;
    const space = Math.max(0, Math.round(100 - (occ / Math.max(1, cap)) * 100));
    const foodPct = Math.round((c.food / sim.foodCap(c)) * 100);
    const unread = S.log.filter((l) => !l.read).length;
    const away = awayCount(c);
    const boost = sim.boostActive() ? Math.ceil((S.boostUntil - Date.now()) / 60000) : 0;
    const warns = [];
    if (foodPct < 12) warns.push('Queda poca comida');
    if (c.humidity < 25) warns.push('Tierra demasiado seca');
    if (c.cleanliness < 25) warns.push('Hace falta limpiar');
    if (space < 5) warns.push(c.mode === 'modular' ? 'Nido lleno: añade otro nido' : 'Sin espacio: excavando');
    const digCd = c.cooldowns.dig > Date.now();
    const adLabel = S.premium ? 'Turbo ×2' : '×2 anuncio';
    const isModular = c.mode === 'modular';
    let html;
    if (this.reorg) {
      html = this.topHtml(c, sp, day, unread) + `<div class="reorg-bar glass">
        <p><strong>Reorganizar módulos.</strong> ${this.reorg.from == null ? 'Toca un módulo para moverlo o retirarlo.' : 'Toca otro hueco para moverlo allí.'}</p>
        <div class="row">${this.reorg.from != null ? '<button class="btn danger" data-act="sell">Retirar módulo</button>' : ''}<button class="btn primary" data-act="reorg-done">Hecho</button></div></div>`;
    } else {
      html = this.topHtml(c, sp, day, unread) + `
      <button class="stats glass" data-act="details" aria-label="Ver detalles de la colonia" style="border:1px solid var(--line)">
        <div class="stat"><span>Obreras</span><strong>${fmt(c.workers - away)}${away ? `<small style="font-size:10px;color:var(--muted)"> +${away}</small>` : ''}</strong></div>
        <div class="stat ${foodPct < 15 ? 'bad' : ''}"><span>Comida</span><strong>${foodPct}%</strong></div>
        <div class="stat ${c.humidity < 30 ? 'bad' : ''}"><span>Humedad</span><strong>${Math.round(c.humidity)}%</strong></div>
        <div class="stat ${space < 10 ? 'bad' : ''}"><span>Espacio</span><strong>${space}%</strong></div>
      </button>
      <div class="pills">${boost ? `<span class="pill glass boost">${ICON.flame}Turbo ×2 · ${boost} min</span>` : ''}${warns.slice(0, 2).map((w) => `<span class="pill glass warn">${w}</span>`).join('')}</div>
      <div class="dock-wrap">
        <div class="side-btns">${isModular ? `<button class="chip glass accent" data-act="boost" style="height:44px">${ICON.play}${adLabel}</button>` : ''}<button class="icon-btn glass" data-act="photo" aria-label="Foto o vídeo de tu colonia">${ICON.camera}</button></div>
        <div class="dock glass">
          <button data-act="feed" class="${foodPct < 15 ? 'needs' : ''}">${ICON.feed}Alimentar</button>
          <button data-act="water" class="${c.humidity < 30 ? 'needs' : ''}">${ICON.water}${isModular && hasModule(c, 'bebedero') ? 'Bebedero' : 'Humedecer'}</button>
          ${isModular ? `<button data-act="clean" class="${c.cleanliness < 30 ? 'needs' : ''}">${ICON.clean}Limpiar</button>`
            : `<button data-act="dig" ${digCd ? 'aria-disabled="true" style="opacity:.55"' : ''}>${ICON.dig}Excavar${digCd ? `<small>${Math.ceil((c.cooldowns.dig - Date.now()) / 60000)}m</small>` : ''}</button>`}
          ${isModular ? `<button data-act="modules">${ICON.modules}Módulos</button>` : `<button data-act="boost" class="primary">${ICON.play}${adLabel}</button>`}
        </div>
      </div>`;
    }
    if (html !== this._hudHtml) { this.hud.innerHTML = html; this._hudHtml = html; }
    this.hud.onclick = (e) => { const b = e.target.closest('[data-act]'); if (b) this.act(b.dataset.act); };
  }
  topHtml(c, sp, day, unread) {
    return `<div class="hud-top">
      <button class="hud-title" data-act="colonies" aria-label="Cambiar de colonia">
        <small><em>${escapeHtml(sp.latin)}</em> · Día ${day} · ${c.mode === 'natural' ? 'Natural' : 'Modular'}</small>
        <h1>${escapeHtml(c.name)}${S.colonies.length > 1 ? ICON.chev : ''}</h1>
      </button>
      <div class="hud-chips">
        <button class="chip glass" data-act="shop" aria-label="${S.semillas} semillas">${ICON.seed}${fmt(S.semillas)}</button>
        <button class="icon-btn glass" data-act="log" aria-label="Avisos">${ICON.bell}${unread ? `<span class="badge">${unread > 9 ? '9+' : unread}</span>` : ''}</button>
      </div></div>`;
  }

  async act(a) {
    const c = colony(); if (!c) return;
    if (a === 'feed') return this.feedSheet(c);
    if (a === 'water') { const r = sim.moisten(c); this.toast(r.msg); return this.commit(); }
    if (a === 'dig') { const r = sim.helpDig(c); this.toast(r.msg); return this.commit(); }
    if (a === 'clean') { const r = sim.clean(c); this.toast(r.msg); return this.commit(); }
    if (a === 'modules') return this.moduleSheet(c);
    if (a === 'boost') {
      const ok = await this.rewarded('turbo');
      if (ok) { sim.startBoost(); this.toast('¡Turbo activado! La colonia crece el doble durante 30 min.'); this.commit(); }
      return;
    }
    if (a === 'details') return this.detailsSheet(c);
    if (a === 'log') return this.logSheet();
    if (a === 'colonies') return this.coloniesSheet();
    if (a === 'shop') return this.setTab('tienda');
    if (a === 'photo') return this.photoSheet();
    if (a === 'reorg-done') { this.reorg = null; return this.commit(); }
    if (a === 'sell') {
      const from = this.reorg?.from; if (from == null) return;
      const m = c.modules[from];
      if (!(await this.confirm('Retirar módulo', `Se retirará «${MODULES[m.type].name}» y recuperarás ${Math.floor(MODULES[m.type].price / 2)} semillas.`, 'Retirar'))) return;
      const r = sim.sellModule(c, from); this.toast(r.msg || 'No se puede retirar.'); this.reorg = { from: null }; return this.commit();
    }
  }
  commit() { sim.checkAchievements(); save(); emit(); this.refresh(); }

  onSceneClick(e) {
    const c = colony(); if (!c || this.tab !== 'colonia' || c.mode !== 'modular') return;
    const slot = this.r.slotAt(e.clientX, e.clientY);
    if (slot < 0) return;
    if (this.reorg) {
      if (this.reorg.from == null) { if (c.modules[slot]) this.reorg.from = slot; }
      else { sim.moveModule(c, this.reorg.from, slot); this.reorg.from = null; this.toast('Módulo movido.'); }
      return this.commit();
    }
    if (!c.modules[slot]) return this.moduleSheet(c, slot);
    const m = MODULES[c.modules[slot].type];
    this.sheet(m.name, `<p class="muted" style="font-size:14px;line-height:1.45;margin:0 0 14px">${m.effect}</p>
      ${c.modules[slot].type === 'bebedero' ? `<div class="kv"><span>Agua</span><span>${Math.round(c.water)} h</span></div>` : ''}
      <button class="btn block" data-reorg>${ICON.modules}Reorganizar módulos</button>`, (el, close) => {
      $('[data-reorg]', el).onclick = () => { close(); this.reorg = { from: slot }; this.refresh(); };
    });
  }

  // ---------- Hojas ----------
  feedSheet(c) {
    const sp = SPECIES[c.speciesId];
    const foods = Object.values(FOODS).filter((f) => f.id !== 'hojas' || c.speciesId === 'atta');
    this.sheet('Alimentar', `<p class="muted" style="margin:0 0 12px;font-size:13px">Despensa: ${Math.round((c.food / sim.foodCap(c)) * 100)}%. Su comida favorita rinde más.</p>
      ${foods.map((f) => `<button class="opt" data-food="${f.id}"><div class="tx"><strong>${f.name}${sp.favoriteFood === f.id ? '<span class="tag">FAVORITA</span>' : ''}</strong><span>${f.desc}</span></div></button>`).join('')}`, (el, close) => {
      el.querySelectorAll('[data-food]').forEach((b) => b.onclick = () => { const r = sim.feed(c, b.dataset.food); this.toast(r.msg); close(); this.commit(); });
    });
  }
  detailsSheet(c) {
    const sp = SPECIES[c.speciesId];
    const cap = capacity(c);
    this.sheet(c.name, `<div class="kv">
      <span>Especie</span><span>${sp.name}</span>
      <span>Reina</span><span>${c.queenAlive ? 'Sana' : 'Sin reina'}</span>
      <span>Obreras</span><span>${fmt(c.workers)}${awayCount(c) ? ` (${awayCount(c)} de expedición)` : ''}</span>
      <span>Huevos</span><span>${fmt(c.eggs)}</span>
      <span>Larvas</span><span>${fmt(c.larvae)}</span>
      <span>Pupas</span><span>${fmt(c.pupae)}</span>
      <span>Nacidas en total</span><span>${fmt(c.born || 0)}</span>
      <span>Capacidad</span><span>${fmt(cap)} hormigas</span>
      <span>Limpieza</span><span>${Math.round(c.cleanliness)}%</span>
      ${c.mode === 'natural' ? `<span>Cámaras excavadas</span><span>${c.world.nodes.filter((n) => n.type === 'chamber' && n.done).length}</span>` : `<span>Módulos</span><span>${c.modules.slice(0, maxSlots()).filter(Boolean).length} / ${maxSlots()}</span>`}
    </div>
    ${c.mode === 'natural' && c.cleanliness < 90 ? '<button class="btn block" data-clean>Retirar restos del basurero</button>' : ''}
    <p class="muted" style="margin-top:12px">La colonia sigue viviendo aunque cierres el juego (hasta ${LIMITS.maxOfflineHours} h).</p>`, (el, close) => {
      const b = $('[data-clean]', el); if (b) b.onclick = () => { const r = sim.clean(c); this.toast(r.msg); close(); this.commit(); };
    });
  }
  logSheet() {
    const items = S.log.slice(0, 40);
    this.sheet('Avisos', items.length ? items.map((l) => `<div class="logitem ${l.read ? '' : 'unread'}">${escapeHtml(l.msg)}<small>${timeAgo(l.t)}</small></div>`).join('') : '<p class="muted">Sin avisos todavía.</p>');
    S.log.forEach((l) => { l.read = true; }); save();
  }
  coloniesSheet() {
    const list = S.colonies.map((c) => `<button class="opt" data-col="${c.id}" ${c.id === S.activeColony ? 'style="border-color:var(--accent)"' : ''}>
      <div class="tx"><strong>${escapeHtml(c.name)}</strong><span>${SPECIES[c.speciesId].latin} · ${c.mode === 'natural' ? 'Natural' : 'Modular'} · ${fmt(c.workers)} obreras</span></div></button>`).join('');
    this.sheet('Tus colonias', list + `<button class="btn primary block" data-new>Fundar otra colonia</button>
      <p class="muted" style="margin-top:8px">Colonias: ${S.colonies.length} de ${maxColonies()}${S.premium ? '' : ' (Premium: hasta 5)'}.</p>`, (el, close) => {
      el.querySelectorAll('[data-col]').forEach((b) => b.onclick = () => { S.activeColony = b.dataset.col; close(); this.commit(); });
      $('[data-new]', el).onclick = () => { close(); this.newColonyFlow(); };
    });
  }
  moduleSheet(c, slot = null) {
    let cat = 'Todos';
    const free = c.modules.slice(0, maxSlots()).filter((m) => !m).length;
    const render = (el) => {
      const mods = Object.values(MODULES).filter((m) => cat === 'Todos' || m.cat === cat);
      $('[data-list]', el).innerHTML = mods.map((m) => {
        const bad = (m.species && !m.species.includes(c.speciesId)) ? 'Otra especie' : (m.minWorkers && c.workers < m.minWorkers) ? `${m.minWorkers} obreras` : null;
        return `<div class="opt"><span class="thumb" style="background:${{ ytong: '#c9c5be', arena: '#cca876', bebedero: '#4d7a93', pulgones: '#5f9a3e', clima: '#9fb4c2' }[m.id]}"></span>
          <div class="tx"><strong>${m.name}</strong><span>${m.effect}</span></div>
          <button class="price ${bad || S.semillas < m.price ? 'off' : ''}" data-buy="${m.id}" ${bad ? 'disabled' : ''}>${bad || `${m.price} semillas`}</button></div>`;
      }).join('');
      el.querySelectorAll('[data-tabc]').forEach((b) => b.classList.toggle('on', b.dataset.tabc === cat));
    };
    this.sheet('Módulos', `<p class="muted" style="margin:0 0 10px">${free} huecos libres de ${maxSlots()} · ${fmt(S.semillas)} semillas</p>
      <div class="tabs-inline">${['Todos', 'Nidos', 'Arenas', 'Clima'].map((t) => `<button data-tabc="${t}">${t}</button>`).join('')}</div>
      <div data-list></div>
      <div class="row" style="margin-top:6px"><button class="btn" data-reorg>${ICON.modules}Reorganizar</button>${S.premium ? '' : '<button class="btn ghost" data-prem>12 huecos · Premium</button>'}</div>
      ${CONFIG.affiliateUrl ? `<div class="card event" style="margin-top:12px"><h2 style="font-size:15px">Estos módulos existen de verdad</h2><p style="font-size:13px">Nidos Ytong, arenas y bebederos como los de los formicarios reales.</p><a href="${escapeHtml(CONFIG.affiliateUrl)}" target="_blank" rel="noopener sponsored" style="color:var(--ok);font-weight:600;font-size:13px">Ver módulos reales →</a></div>` : ''}`, (el, close) => {
      render(el);
      el.addEventListener('click', (e) => {
        const t = e.target.closest('[data-tabc]'); if (t) { cat = t.dataset.tabc; render(el); return; }
        const b = e.target.closest('[data-buy]');
        if (b) { const r = sim.buyModule(c, b.dataset.buy, slot); this.toast(r.msg); if (r.ok) { close(); this.commit(); } }
      });
      $('[data-reorg]', el).onclick = () => { close(); this.reorg = { from: null }; this.refresh(); };
      const p = $('[data-prem]', el); if (p) p.onclick = () => { close(); this.premiumSheet(); };
    });
  }
  photoSheet() {
    this.sheet('Compartir tu colonia', `<button class="opt" data-photo><div class="tx"><strong>Foto</strong><span>Guarda o comparte una imagen de tu hormiguero.</span></div></button>
      <button class="opt" data-video><div class="tx"><strong>Timelapse de 8 s ${S.premium ? '' : '<span class="tag">PREMIUM</span>'}</strong><span>Vídeo acelerado de tus hormigas para redes sociales.</span></div></button>`, (el, close) => {
      $('[data-photo]', el).onclick = () => { close(); this.sharePhoto(); };
      $('[data-video]', el).onclick = () => { close(); if (!S.premium) return this.premiumSheet(); this.recordTimelapse(); };
    });
  }
  async sharePhoto() {
    const blob = await new Promise((r) => $('#scene').toBlob(r, 'image/png'));
    const file = new File([blob], 'formicario.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Mi colonia en Formicario' }); return; } catch { /* cancelado */ } }
    download(blob, 'formicario.png'); this.toast('Foto guardada.');
  }
  recordTimelapse() {
    const cv = $('#scene');
    if (!cv.captureStream || !window.MediaRecorder) return this.toast('Tu navegador no permite grabar vídeo.');
    const stream = cv.captureStream(30);
    const type = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm';
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4e6 });
    const chunks = []; rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => { this.r.speed = 1; download(new Blob(chunks, { type }), 'formicario-timelapse.' + (type.includes('mp4') ? 'mp4' : 'webm')); this.toast('Timelapse guardado.'); };
    this.r.speed = 5; rec.start(); this.toast('Grabando timelapse…');
    setTimeout(() => rec.stop(), 8000);
  }
  premiumSheet() {
    if (S.premium) return this.toast('Ya tienes Premium. ¡Gracias!');
    const test = CONFIG.premium.mode !== 'stripe' || !CONFIG.premium.stripePaymentLink;
    this.sheet('Formicario Premium', `<div class="card premium-card"><h2>${CONFIG.premium.priceLabel}</h2><ul>
      <li>Sin anuncios: el turbo es inmediato</li><li>Hasta 5 colonias a la vez</li><li>12 huecos en el terrario modular</li>
      <li>Especie experta: hormiga cortadora de hojas</li><li>Timelapse en vídeo para compartir</li></ul>
      <button class="btn block" data-buy>${test ? 'Activar Premium (modo prueba)' : 'Suscribirme'}</button></div>
      ${test ? '<p class="muted">Modo prueba: no se cobra nada. Cuando conectes Stripe, este botón abrirá el pago real.</p>' : ''}`, (el, close) => {
      $('[data-buy]', el).onclick = () => {
        const r = premiumCheckout();
        if (r === 'test') { S.premium = true; log('Premium activado (modo prueba).'); this.toast('¡Premium activado!'); close(); this.commit(); this.refresh(true); }
        else close();
      };
    });
  }
  newColonyFlow() {
    if (S.colonies.length >= maxColonies()) {
      if (!S.premium) return this.premiumSheet();
      return this.toast(`Ya tienes el máximo de ${LIMITS.premiumColonies} colonias.`);
    }
    const free = S.queensAvailable > 0;
    if (!free && S.semillas < LIMITS.newColonyPrice) return this.toast(`Necesitas ${LIMITS.newColonyPrice} semillas o una reina del vuelo nupcial.`);
    this.onboarding({ extra: true });
  }

  // ---------- Paneles ----------
  communityHtml() {
    const d = this.community, c = colony();
    const head = `<div class="panel-head"><div><div class="eyebrow">Comunidad${d ? ` · ${fmt(d.active_today)} hormigueros hoy` : ''}</div><h1>${d ? escapeHtml(d.goal.title) : 'El Gran Hormiguero'}</h1></div></div>`;
    if (!S.nickname) return head + `<div class="card"><h2>Ponte un nombre</h2><p>Para aparecer en el ranking necesitas un nombre de cuidadora.</p>
      <div class="field" style="margin-top:12px"><label for="nick">Tu nombre</label><input id="nick" maxlength="20" autocomplete="nickname"></div>
      <button class="btn primary block" data-act="nick">Guardar</button></div>`;
    if (this.communityErr) return head + `<div class="card"><h2>Sin conexión</h2><p>${escapeHtml(this.communityErr)}</p><button class="btn block" data-act="retry" style="margin-top:12px">Reintentar</button></div>`;
    if (!d) return head + '<div class="card"><p>Cargando la comunidad…</p></div>';
    const pct = Math.min(100, Math.round((d.goal.progress / d.goal.target) * 100));
    const msLeft = new Date(d.goal.ends_at) - Date.now();
    const left = msLeft > 86400000 ? `${Math.floor(msLeft / 86400000)} días ${Math.floor((msLeft % 86400000) / 3600000)} h` : `${Math.max(0, Math.floor(msLeft / 3600000))} h`;
    const complete = d.goal.progress >= d.goal.target;
    const claimed = S.weeklyClaim === weekKey();
    const free = Math.floor((c?.workers || 0) - awayCount(c));
    const nuptialClaimed = S.nuptialClaim === weekKey();
    return head + `
      <div class="card">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><h2 style="font-size:16px">Objetivo semanal de excavación</h2><strong style="color:var(--accent)">${pct}%</strong></div>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <p class="muted">${fmt(d.goal.progress)} / ${fmt(d.goal.target)} túneles · quedan ${left}</p>
        <p style="margin-top:10px;font-size:13px">Envía obreras de «${escapeHtml(c?.name || '')}» a excavar: vuelven en 30 min y cada envío te da 5 semillas.</p>
        <button class="btn primary block" style="margin-top:12px" data-act="send" ${free < 20 ? 'disabled' : ''}>Enviar 10 obreras a excavar</button>
        ${free < 20 ? '<p class="muted" style="margin-top:6px">Necesitas al menos 20 obreras disponibles.</p>' : ''}
        ${complete ? `<button class="btn ghost block" style="margin-top:8px" data-act="claim" ${claimed ? 'disabled' : ''}>${claimed ? 'Recompensa semanal recogida' : '¡Objetivo cumplido! Recoger 200 semillas'}</button>` : ''}
      </div>
      <div class="card event"><h2 style="font-size:16px">Evento: vuelo nupcial</h2>
        <p style="font-size:13px">${d.nuptial_flight ? 'Hoy vuelan las reinas aladas. Captura una para fundar una colonia nueva gratis.' : 'Los fines de semana vuelan las reinas aladas: podrás capturar una para fundar otra colonia gratis.'}</p>
        ${d.nuptial_flight ? `<button class="btn block" style="margin-top:10px;background:#4f6b35;color:#fff" data-act="queen" ${nuptialClaimed ? 'disabled' : ''}>${nuptialClaimed ? 'Reina capturada esta semana' : 'Capturar una reina'}</button>` : ''}
      </div>
      <div class="panel-head" style="margin:18px 0 8px"><h2 style="font-size:18px">Mayores aportaciones</h2><span class="muted">Esta semana</span></div>
      <div class="list">${(d.leaderboard || []).map((r, i) => `<div class="lrow ${r.me ? 'me' : ''}"><span style="width:22px;font-weight:700;color:var(--muted)">${i + 1}</span><span class="avatar">${escapeHtml(initials(r.nickname))}</span><span class="grow"><strong>${escapeHtml(r.nickname)}</strong><span>${escapeHtml(r.colony_name || '')}</span></span><strong>${fmt(r.amount)}</strong></div>`).join('') || '<p class="muted">Nadie ha aportado todavía esta semana. ¡Sé la primera!</p>'}
      ${d.me && !(d.leaderboard || []).some((r) => r.me) ? `<div class="lrow me"><span style="width:22px;font-weight:700;color:var(--muted)">${d.me.rank}</span><span class="avatar">${escapeHtml(initials(S.nickname))}</span><span class="grow"><strong>Tú</strong><span>${escapeHtml(c?.name || '')}</span></span><strong>${fmt(d.me.amount)}</strong></div>` : ''}</div>
      <p class="muted" style="margin-top:12px">Juegas como <strong>${escapeHtml(S.nickname)}</strong> · <button class="btn" style="height:32px;font-size:12px;padding:0 10px" data-act="rename">Cambiar nombre</button></p>`;
  }
  async loadCommunity() {
    if (!S.nickname) return;
    this.communityErr = null;
    try { this.community = await fetchCommunity(colony()); }
    catch (e) { this.communityErr = 'No se ha podido conectar con la comunidad. Revisa tu conexión.'; console.warn(e); }
    if (this.tab === 'comunidad') this.refresh(true);
  }
  speciesHtml() {
    const cols = S.colonies.map((c) => `<button class="opt" data-col="${c.id}" ${c.id === S.activeColony ? 'style="border-color:var(--accent)"' : ''}><div class="tx"><strong>${escapeHtml(c.name)}</strong><span>${SPECIES[c.speciesId].latin} · ${c.mode === 'natural' ? 'Natural' : 'Modular'} · ${fmt(c.workers)} obreras</span></div></button>`).join('');
    const sps = Object.values(SPECIES).map((sp) => `<div class="card"><div style="display:flex;gap:12px;align-items:center;margin-bottom:6px"><span class="sp-icon"><canvas data-ant="${sp.id}" width="96" height="64"></canvas></span>
      <div><h2 style="font-size:17px;margin:0">${sp.name}${sp.premium && !S.premium ? '<span class="tag">PREMIUM</span>' : ''}</h2><span class="muted"><em>${sp.latin}</em> · Dificultad: ${sp.difficulty}</span></div></div>
      <p>${sp.desc}</p><ul class="facts">${sp.facts.map((f) => `<li>${f}</li>`).join('')}</ul></div>`).join('');
    const achieved = ACHIEVEMENTS.map((a) => `<div class="lrow ${S.achievements.includes(a.id) ? 'me' : ''}"><span class="grow"><strong>${a.name}</strong><span>${a.desc}</span></span><span class="muted">${S.achievements.includes(a.id) ? '✓' : `+${a.reward}`}</span></div>`).join('');
    return `<div class="panel-head"><div><div class="eyebrow">Tus colonias y guía</div><h1>Especies</h1></div></div>
      <h2 style="font-size:18px;margin:0 0 8px">Tus colonias (${S.colonies.length}/${maxColonies()})</h2>${cols}
      <button class="btn primary block" data-act="newcol" style="margin:4px 0 6px">Fundar otra colonia</button>
      <p class="muted" style="margin:0 0 18px">${S.queensAvailable > 0 ? `Tienes ${S.queensAvailable} reina del vuelo nupcial: la próxima colonia es gratis.` : `Una colonia nueva cuesta ${LIMITS.newColonyPrice} semillas, o es gratis con una reina del vuelo nupcial.`}${S.premium ? '' : ' Sin Premium solo puedes tener una.'}</p>
      <h2 style="font-size:18px;margin:0 0 8px">Guía de especies</h2>${sps}
      <h2 style="font-size:18px;margin:18px 0 8px">Logros</h2><div class="list">${achieved}</div>`;
  }
  shopHtml() {
    const c = colony();
    const adsLeft = sim.adsLeftToday();
    const themes = Object.values(THEMES).map((t) => {
      const owned = S.themesOwned.includes(t.id), on = c?.theme === t.id;
      const L = t.layers;
      return `<button class="theme-tile ${on ? 'on' : ''}" data-theme="${t.id}"><span class="sw" style="background:linear-gradient(rgb(${t.sky}) 0 22%, rgb(${L[0]}) 22% 45%, rgb(${L[2]}) 45% 75%, rgb(${L[4]}) 75%)"></span>
        <span class="tx"><strong>${t.name}</strong><span>${on ? 'En uso' : owned ? 'Usar' : `${t.price} semillas`}</span></span></button>`;
    }).join('');
    return `<div class="panel-head"><div><div class="eyebrow">${fmt(S.semillas)} semillas</div><h1>Tienda</h1></div><button class="icon-btn" style="background:#2a1e16;border:0" data-act="settings" aria-label="Ajustes">${ICON.gear}</button></div>
      ${S.premium ? '<div class="card event"><h2 style="font-size:16px">Eres Premium</h2><p style="font-size:13px">Gracias por apoyar Formicario.</p></div>' : `<div class="card premium-card"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><h2>Formicario Premium</h2><strong>${CONFIG.premium.priceLabel}</strong></div>
        <ul><li>Sin anuncios</li><li>Hasta 5 colonias a la vez</li><li>Timelapse para compartir</li><li>Especie experta y 12 huecos modulares</li></ul>
        <button class="btn block" data-act="premium">${CONFIG.premium.mode === 'stripe' && CONFIG.premium.stripePaymentLink ? 'Suscribirme' : 'Probar Premium'}</button></div>`}
      <div class="card"><h2 style="font-size:16px">Consigue semillas</h2><p style="font-size:13px">Mira un anuncio corto y recibe 30 semillas. ${S.premium ? '' : `Te quedan ${adsLeft} hoy.`}</p>
        <button class="btn primary block" style="margin-top:10px" data-act="adseeds" ${!S.premium && adsLeft <= 0 ? 'disabled' : ''}>${ICON.play}${S.premium ? 'Recoger 30 semillas' : 'Ver anuncio · +30 semillas'}</button>
        <p class="muted" style="margin-top:8px">También ganas semillas entrando cada día (racha de ${S.streak.count} ${S.streak.count === 1 ? 'día' : 'días'}), con logros y en la comunidad.</p></div>
      ${c?.mode === 'natural' ? `<h2 style="font-size:18px;margin:16px 0 8px">Decora tu hormiguero</h2><div class="grid3">${themes}</div>` : `<button class="btn block" data-act="openmodules" style="margin:8px 0">${ICON.modules}Catálogo de módulos</button>`}
      ${CONFIG.affiliateUrl ? `<div class="card" style="margin-top:14px;border-color:#4f6b35"><h2 style="font-size:15px">¿Te animas con hormigas de verdad?</h2><p style="font-size:13px">Formicarios de iniciación recomendados por la comunidad.</p><a href="${escapeHtml(CONFIG.affiliateUrl)}" target="_blank" rel="noopener sponsored" style="font-weight:600;font-size:13px">Ver formicarios →</a></div>` : ''}`;
  }
  bindPanel() {
    this.panel.querySelectorAll('canvas[data-ant]').forEach((cv) => {
      const sp = SPECIES[cv.dataset.ant], ctx = cv.getContext('2d');
      ctx.scale(4, 4); drawAnt(ctx, 12, 8, 0, 0.75, sp.colors, 1, null);
    });
    this.panel.onclick = async (e) => {
      const b = e.target.closest('[data-act],[data-col],[data-theme]'); if (!b || b.disabled) return;
      if (b.dataset.col) { S.activeColony = b.dataset.col; this.commit(); this.setTab('colonia'); return; }
      if (b.dataset.theme) return this.themeAction(b.dataset.theme);
      const a = b.dataset.act;
      if (a === 'nick' || a === 'rename') return this.nickAction(a);
      if (a === 'retry') return this.loadCommunity();
      if (a === 'send') return this.sendAction();
      if (a === 'claim') { if (S.weeklyClaim !== weekKey()) { S.weeklyClaim = weekKey(); addSemillas(200, 'objetivo semanal de la comunidad'); this.toast('+200 semillas'); this.commit(); this.refresh(true); } return; }
      if (a === 'queen') { if (S.nuptialClaim !== weekKey()) { S.nuptialClaim = weekKey(); S.queensAvailable++; log('Has capturado una reina en el vuelo nupcial.'); this.toast('¡Reina capturada! Funda una colonia nueva gratis.'); this.commit(); this.refresh(true); } return; }
      if (a === 'newcol') return this.newColonyFlow();
      if (a === 'premium') return this.premiumSheet();
      if (a === 'settings') return this.settingsSheet();
      if (a === 'openmodules') { const c = colony(); this.setTab('colonia'); return this.moduleSheet(c); }
      if (a === 'adseeds') {
        const ok = await this.rewarded('semillas');
        if (ok) { addSemillas(30, S.premium ? 'regalo Premium' : 'anuncio visto'); this.toast('+30 semillas'); this.commit(); this.refresh(true); }
      }
    };
  }
  async nickAction(a) {
    if (a === 'nick') {
      const v = $('#nick', this.panel).value.trim();
      if (v.length < 2) return this.toast('Escribe al menos 2 letras.');
      S.nickname = v.slice(0, 20); save();
      try { await register(colony()); } catch { /* se reintenta al cargar */ }
      this.loadCommunity(); this.refresh(true); return;
    }
    this.sheet('Cambiar nombre', `<div class="field"><label for="nick2">Tu nombre</label><input id="nick2" maxlength="20" value="${escapeHtml(S.nickname)}"></div><button class="btn primary block" data-ok>Guardar</button>`, (el, close) => {
      $('[data-ok]', el).onclick = async () => {
        const v = $('#nick2', el).value.trim(); if (v.length < 2) return this.toast('Escribe al menos 2 letras.');
        S.nickname = v.slice(0, 20); save(); close();
        try { await register(colony()); } catch { /* sin conexión */ }
        this.loadCommunity();
      };
    });
  }
  async sendAction() {
    const c = colony();
    const r = sim.sendExpedition(c, 10);
    if (!r.ok) return this.toast(r.msg);
    try {
      this.community = await contribute(10);
      S.stats.contributed++; addSemillas(5, 'obreras enviadas al Gran Hormiguero');
      this.toast('¡10 obreras excavando! +5 semillas'); this.commit(); this.refresh(true);
    } catch (e) {
      c.away.pop(); this.toast(e.message || 'No se pudo enviar.'); this.commit();
    }
  }
  themeAction(id) {
    const c = colony(), t = THEMES[id];
    if (!S.themesOwned.includes(id)) {
      if (S.semillas < t.price) return this.toast('No tienes semillas suficientes.');
      S.semillas -= t.price; S.themesOwned.push(id); this.toast(`Decorado «${t.name}» comprado.`);
    }
    c.theme = id; this.commit(); this.refresh(true);
  }
  settingsSheet() {
    this.sheet('Ajustes', `<div class="kv"><span>Nombre</span><span>${escapeHtml(S.nickname || '—')}</span><span>Premium</span><span>${S.premium ? 'Activo' : 'No'}</span><span>Anuncios</span><span>${CONFIG.ads.mode === 'test' ? 'Modo prueba' : 'AdSense'}</span></div>
      <button class="opt" data-export><div class="tx"><strong>Copiar partida</strong><span>Guarda un código para pasar tu partida a otro dispositivo.</span></div></button>
      <button class="opt" data-import><div class="tx"><strong>Cargar partida</strong><span>Pega el código de otra partida.</span></div></button>
      ${S.premium && CONFIG.premium.mode === 'test' ? '<button class="opt" data-unprem><div class="tx"><strong>Desactivar Premium de prueba</strong><span>Para ver el juego como un jugador gratuito.</span></div></button>' : ''}
      <button class="opt" data-reset><div class="tx"><strong style="color:#ffb39a">Borrar partida</strong><span>Empieza de cero. No se puede deshacer.</span></div></button>
      <p class="muted" style="margin-top:10px">Formicario guarda la partida en este dispositivo. La comunidad solo guarda tu nombre, el de tu colonia y tus aportaciones.</p>`, (el, close) => {
      $('[data-export]', el).onclick = async () => { const code = exportSave(); try { await navigator.clipboard.writeText(code); this.toast('Código copiado.'); } catch { close(); this.sheet('Tu código', `<textarea readonly>${code}</textarea>`); } };
      $('[data-import]', el).onclick = () => { close(); this.sheet('Cargar partida', '<textarea id="imp" placeholder="Pega aquí el código"></textarea><button class="btn primary block" data-ok style="margin-top:10px">Cargar</button>', (el2, close2) => {
        $('[data-ok]', el2).onclick = () => { try { importSave($('#imp', el2).value); close2(); this.toast('Partida cargada.'); location.reload(); } catch { this.toast('El código no es válido.'); } };
      }); };
      const up = $('[data-unprem]', el); if (up) up.onclick = () => { S.premium = false; close(); this.commit(); this.refresh(true); };
      $('[data-reset]', el).onclick = async () => { close(); if (await this.confirm('Borrar partida', 'Se borrarán todas tus colonias, semillas y logros de este dispositivo.', 'Borrar todo')) { resetAll(); location.reload(); } };
    });
  }

  // ---------- Incorporación ----------
  onboarding({ extra = false } = {}) {
    const ob = $('#onboarding'); ob.hidden = false;
    const st = { step: extra || S.nickname ? 1 : 0, speciesId: 'messor', mode: 'natural', name: '' };
    const draw = () => {
      if (st.step === 0) {
        ob.innerHTML = `<div class="eyebrow">Bienvenida a</div><h1>Formicario</h1>
          <p class="lead">Cuida una colonia de hormigas de verdad: elige la especie, mira cómo excavan, crecen y viven aunque cierres el juego. Puedes jugar solo o con la comunidad.</p>
          <div class="hero-ant"><canvas width="480" height="280" style="width:240px;height:140px" data-hero></canvas></div>
          <div class="field"><label for="nick0">¿Cómo te llamas? (para la comunidad)</label><input id="nick0" maxlength="20" placeholder="Tu nombre" autocomplete="nickname"></div>
          <div class="ob-foot"><button class="btn primary block" data-next>Empezar</button><button class="btn block" data-skip>Jugar sin nombre</button></div>`;
        const cv = $('[data-hero]', ob), ctx = cv.getContext('2d'); ctx.scale(2, 2);
        drawAnt(ctx, 56, 38, -0.15, 3.4, SPECIES.messor.colors, 1.2, 'seed');
      } else if (st.step === 1) {
        ob.innerHTML = `<div class="eyebrow">Paso 1 de 3</div><h1>Elige tu reina</h1>
          <p class="lead">Especies reales, con su comportamiento real. Empiezas con una reina y sus primeras obreras.</p>
          ${Object.values(SPECIES).map((sp) => `<button class="sp-card ${st.speciesId === sp.id ? 'on' : ''}" data-sp="${sp.id}">
            <span class="sp-icon"><canvas data-ant="${sp.id}" width="96" height="64"></canvas></span>
            <span class="tx"><strong>${sp.name}${sp.premium ? '<span class="tag">PREMIUM</span>' : ''}</strong>
            <span class="meta"><em>${sp.latin}</em> · Dificultad: ${sp.difficulty}</span><span class="desc">${sp.desc}</span></span></button>`).join('')}
          <div class="ob-foot"><button class="btn primary block" data-next>Continuar</button>${extra ? '<button class="btn block" data-cancel>Cancelar</button>' : ''}</div>`;
        ob.querySelectorAll('canvas[data-ant]').forEach((cv) => { const ctx = cv.getContext('2d'); ctx.scale(4, 4); drawAnt(ctx, 12, 8, 0, 0.75, SPECIES[cv.dataset.ant].colors, 1, null); });
      } else if (st.step === 2) {
        ob.innerHTML = `<div class="eyebrow">Paso 2 de 3</div><h1>¿Dónde vivirá tu colonia?</h1>
          <p class="lead">Puedes probar el otro modo más adelante con una segunda colonia.</p>
          <button class="mode-card ${st.mode === 'natural' ? 'on' : ''}" data-mode="natural"><span class="pic" style="background:linear-gradient(#2e3b24 0 22%, #4a3222 22% 55%, #6b4a30 55%)"></span>
            <span class="tx"><strong>Hormiguero natural</strong><span class="desc">Un bloque de tierra donde las hormigas excavan solas sus túneles y cámaras. Tú cuidas el clima y la comida.</span><span class="muted">Para mirar · Ritmo tranquilo · Ideal para empezar</span></span></button>
          <button class="mode-card ${st.mode === 'modular' ? 'on' : ''}" data-mode="modular"><span class="pic" style="background:#34221a;display:flex;align-items:center;justify-content:center;gap:0"><span style="width:60px;height:56px;border-radius:8px;border:3px solid #222;background:#cdc9c2"></span><span style="width:22px;height:8px;background:#9fb6c2"></span><span style="width:76px;height:56px;border-radius:8px;border:3px solid #222;background:#cca876"></span></span>
            <span class="tx"><strong>Terrario modular</strong><span class="desc">Tú diseñas el formicario: nidos, arenas y bebederos unidos por tubos. Cada módulo cambia cómo crece tu colonia.</span><span class="muted">Para construir · Desbloqueas módulos · Más retos</span></span></button>
          <div class="ob-foot"><button class="btn primary block" data-next>Continuar</button><button class="btn block" data-back>Atrás</button></div>`;
      } else {
        const cost = extra ? (S.queensAvailable > 0 ? 'Gratis con tu reina del vuelo nupcial.' : `Cuesta ${LIMITS.newColonyPrice} semillas.`) : '';
        ob.innerHTML = `<div class="eyebrow">Paso 3 de 3</div><h1>Ponle nombre</h1>
          <p class="lead">${SPECIES[st.speciesId].latin} · ${st.mode === 'natural' ? 'Hormiguero natural' : 'Terrario modular'}. ${cost}</p>
          <div class="field"><label for="cname">Nombre de la colonia</label><input id="cname" maxlength="24" value="${escapeHtml(st.name || suggestName())}"></div>
          <div class="ob-foot"><button class="btn primary block" data-next>Fundar colonia</button><button class="btn block" data-back>Atrás</button></div>`;
      }
    };
    draw();
    ob.onclick = async (e) => {
      const sp = e.target.closest('[data-sp]'); if (sp) { st.speciesId = sp.dataset.sp; return draw(); }
      const md = e.target.closest('[data-mode]'); if (md) { st.mode = md.dataset.mode; return draw(); }
      if (e.target.closest('[data-cancel]')) { ob.hidden = true; return; }
      if (e.target.closest('[data-back]')) { st.step--; return draw(); }
      if (e.target.closest('[data-skip]')) { st.step = 1; return draw(); }
      if (!e.target.closest('[data-next]')) return;
      if (st.step === 0) {
        const v = $('#nick0', ob).value.trim();
        if (v.length >= 2) S.nickname = v.slice(0, 20);
        st.step = 1; return draw();
      }
      if (st.step === 1) {
        if (SPECIES[st.speciesId].premium && !S.premium) { this.premiumSheet(); return; }
        st.step = 2; return draw();
      }
      if (st.step === 2) { st.step = 3; return draw(); }
      const name = $('#cname', ob).value.trim() || 'Mi colonia';
      if (extra) {
        if (S.queensAvailable > 0) S.queensAvailable--;
        else if (S.semillas >= LIMITS.newColonyPrice) S.semillas -= LIMITS.newColonyPrice;
        else return this.toast('No tienes semillas suficientes.');
      }
      createColony({ name, speciesId: st.speciesId, mode: st.mode });
      S.onboarded = true;
      ob.hidden = true; ob.innerHTML = '';
      this.tabs.hidden = false;
      this.setTab('colonia');
      this.commit();
      if (S.nickname) register(colony()).catch(() => {});
      this.toast(extra ? '¡Nueva colonia fundada!' : '¡Tu colonia ya está viva! Aliméntala y mantén la humedad.');
    };
  }
}

function initials(n) { return String(n || '?').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase(); }
function suggestName() { const a = ['Ámbar', 'Cristal', 'Raíz', 'Granito', 'Arcilla', 'Musgo', 'Duna', 'Bellota']; return 'Colonia ' + a[Math.floor(Math.random() * a.length)]; }
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
