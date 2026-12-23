// Simulación de la colonia en tiempo real (también mientras el juego está cerrado).
import { SPECIES, MODULES, FOODS, LIMITS, ACHIEVEMENTS } from './data.js';
import { S, log, capacity, hasModule, countModule, awayCount, addSemillas, maxSlots, todayKey, save, emit } from './state.js';
import { dig } from './world-natural.js';
import { clamp } from './util.js';

export const boostActive = () => S.boostUntil > Date.now();

export function foodCap(c) { return 60 + c.workers * 0.6; }

// Avanza la colonia `hours` horas de juego.
export function step(c, hours, boost = 1) {
  const sp = SPECIES[c.speciesId];
  const g = sp.growth * boost;
  const workers = c.workers;
  const cap = capacity(c);
  const occ = workers + (c.eggs + c.larvae + c.pupae) * 0.25;
  const spaceF = clamp((cap - occ) / Math.max(4, cap * 0.15), 0, 1);
  const foodF = c.food > 0 ? 1 : 0.15;
  const humF = c.humidity < 30 ? Math.max(0.1, c.humidity / 30) : c.humidity > 88 ? 0.8 : 1;
  const cleanF = c.cleanliness < 25 ? 0.7 : 1;

  // Puesta de la reina y desarrollo de la cría
  if (c.queenAlive) c.eggs += 2.2 * g * foodF * humF * Math.max(0.05, spaceF) * cleanF * hours;
  const dev = Math.sqrt(sp.growth) * boost;
  const e2l = Math.min(c.eggs, (c.eggs / 5) * dev * hours * humF);
  const l2p = Math.min(c.larvae, (c.larvae / 7) * dev * hours * (c.food > 0 ? 1 : 0));
  const p2w = Math.min(c.pupae, (c.pupae / 6) * dev * hours);
  c.eggs -= e2l; c.larvae += e2l - l2p; c.pupae += l2p - p2w; c.workers += p2w; c.born = (c.born || 0) + p2w;
  if (c.food <= 0) c.larvae -= c.larvae * 0.05 * hours;

  // Mortalidad de obreras
  let mort = (0.0015 / sp.workerLife) * hours;
  if (c.food <= 0) mort *= 3;
  if (c.humidity < 15) mort *= 2.5;
  if (c.cleanliness < 25) mort *= 1.6;
  if (hasModule(c, 'clima')) mort *= 0.5;
  c.workers = Math.max(0, c.workers - c.workers * mort);

  // Comida
  const eat = (0.02 * workers + 0.06 * c.larvae + 0.05) * hours;
  c.food = Math.max(0, c.food - eat);
  c.food = Math.min(foodCap(c), c.food + countModule(c, 'pulgones') * (MODULES.pulgones.food) * hours * (c.workers > 3 ? 1 : 0.3));

  // Humedad
  let hd = c.mode === 'natural' ? 2.0 : 2.8;
  if (c.mode === 'modular' && hasModule(c, 'bebedero') && c.water > 0) { hd /= 3; c.water = Math.max(0, c.water - hours); }
  c.humidity = clamp(c.humidity - hd * hours, 0, 100);

  // Limpieza
  const cd = c.mode === 'natural' ? 0.2 + workers * 0.0015 : 0.6 + workers * 0.004;
  c.cleanliness = clamp(c.cleanliness - cd * hours, 0, 100);

  // Excavación automática (natural)
  if (c.mode === 'natural' && c.world) {
    const ev = dig(c.world, (0.6 + workers * 0.04) * hours * (spaceF < 0.5 ? 1.6 : 1));
    for (const e of ev) chamberEvent(c, e);
  }

  // Obreras de expedición que vuelven
  if (c.away?.length) {
    const now = Date.now();
    c.away = c.away.filter((x) => x.until > now);
  }
}

function chamberEvent(c, e) {
  const names = { brood: 'de cría', granary: 'granero', waste: 'basurero', empty: 'de reserva', queen: 'real' };
  log(`«${c.name}»: las obreras han terminado una cámara ${names[e.role] || ''}.`, c.id);
}

// Avance hasta ahora, con trozos de 5 minutos (máximo 72 h sin conexión).
export function catchUp(c, now = Date.now()) {
  let hours = (now - c.lastTick) / 3600000;
  if (hours <= 0) { c.lastTick = now; return 0; }
  hours = Math.min(hours, LIMITS.maxOfflineHours);
  const before = { workers: c.workers, eggs: c.eggs };
  // El turbo solo cuenta durante el tiempo en que estuvo activo
  const boostEndH = Math.max(0, (S.boostUntil - c.lastTick) / 3600000);
  let done = 0;
  while (done < hours) {
    const h = Math.min(1 / 12, hours - done);
    step(c, h, done < boostEndH ? 2 : 1);
    done += h;
  }
  c.lastTick = now;
  notify(c, before, hours);
  return hours;
}

function notify(c, before, hours) {
  const n = c.notified || (c.notified = {});
  const w = Math.floor(c.workers);
  for (const m of [5, 10, 25, 50, 100, 150, 250, 500, 1000, 2500, 5000]) {
    if (w >= m && !n['w' + m]) { n['w' + m] = 1; log(`«${c.name}» ya tiene ${m} obreras.`, c.id); }
  }
  const warn = (key, cond, msg) => {
    if (cond && !n[key]) { n[key] = 1; log(msg, c.id); }
    if (!cond) n[key] = 0;
  };
  warn('food', c.food < foodCap(c) * 0.12, `«${c.name}» se está quedando sin comida.`);
  warn('hum', c.humidity < 25, `«${c.name}» está demasiado seca: humedécela.`);
  warn('clean', c.cleanliness < 25, `«${c.name}» necesita limpieza: aparece moho.`);
  const occ = c.workers + (c.eggs + c.larvae + c.pupae) * 0.25;
  warn('space', occ > capacity(c) * 0.95, c.mode === 'modular' ? `«${c.name}»: el nido está lleno. Conecta otro nido.` : `«${c.name}»: falta espacio, las obreras excavan más.`);
  if (hours > 1 && Math.floor(c.workers) > Math.floor(before.workers)) {
    log(`Mientras no estabas nacieron ${Math.floor(c.workers) - Math.floor(before.workers)} obreras en «${c.name}».`, c.id);
  }
}

export function tickAll() {
  const now = Date.now();
  for (const c of S.colonies) catchUp(c, now);
  checkAchievements();
}

// ---------- Acciones ----------
export function feed(c, foodId) {
  const f = FOODS[foodId]; const sp = SPECIES[c.speciesId];
  let amount = f.amount * (sp.favoriteFood === foodId ? 1.4 : 0.85);
  amount *= 1 + countModule(c, 'arena') * MODULES.arena.forage;
  const cap = foodCap(c);
  if (c.food >= cap * 0.98) return { ok: false, msg: 'La despensa está llena.' };
  c.food = Math.min(cap, c.food + amount);
  S.stats.fed++;
  return { ok: true, msg: sp.favoriteFood === foodId ? `¡Les encanta! +${Math.round(amount)} de comida.` : `+${Math.round(amount)} de comida.` };
}

export function moisten(c) {
  if (c.humidity >= 92 && (c.mode === 'natural' || !hasModule(c, 'bebedero') || c.water > 60)) return { ok: false, msg: 'Ya está bien húmeda.' };
  c.humidity = clamp(c.humidity + 35, 0, 100);
  if (c.mode === 'modular' && hasModule(c, 'bebedero')) c.water = 72;
  if (c.humidity > 92) c.cleanliness = Math.max(0, c.cleanliness - 6);
  return { ok: true, msg: c.mode === 'modular' && hasModule(c, 'bebedero') ? 'Bebedero lleno para 3 días.' : 'Tierra humedecida.' };
}

export const DIG_COOLDOWN = 30 * 60 * 1000;
export function helpDig(c) {
  const now = Date.now();
  if (c.cooldowns.dig > now) return { ok: false, msg: `Podrás volver a ayudar en ${Math.ceil((c.cooldowns.dig - now) / 60000)} min.` };
  const ev = dig(c.world, 6 + c.workers * 0.05);
  ev.forEach((e) => chamberEvent(c, e));
  c.cooldowns.dig = now + DIG_COOLDOWN;
  return { ok: true, msg: ev.length ? '¡Nueva cámara terminada!' : 'Las obreras avanzan más rápido en el túnel.' };
}

export function clean(c) {
  const now = Date.now();
  if (c.cleanliness > 90) return { ok: false, msg: 'Está limpia.' };
  if (c.cooldowns.clean > now) return { ok: false, msg: `Podrás limpiar en ${Math.ceil((c.cooldowns.clean - now) / 60000)} min.` };
  c.cleanliness = 100; c.cooldowns.clean = now + 10 * 60 * 1000;
  return { ok: true, msg: 'Arena limpia.' };
}

export function sendExpedition(c, n) {
  const free = Math.floor(c.workers - awayCount(c));
  if (free < n + 10) return { ok: false, msg: `Necesitas al menos ${n + 10} obreras disponibles.` };
  c.away.push({ n, until: Date.now() + 30 * 60 * 1000 });
  return { ok: true };
}

export function buyModule(c, type, slot) {
  const m = MODULES[type];
  if (!m) return { ok: false, msg: 'Módulo desconocido.' };
  if (m.species && !m.species.includes(c.speciesId)) return { ok: false, msg: 'Este módulo no sirve para tu especie.' };
  if (m.minWorkers && c.workers < m.minWorkers) return { ok: false, msg: `Necesitas ${m.minWorkers} obreras.` };
  if (S.semillas < m.price) return { ok: false, msg: 'No tienes semillas suficientes.' };
  if (slot == null) slot = c.modules.slice(0, maxSlots()).findIndex((x) => !x);
  if (slot < 0 || slot >= maxSlots() || c.modules[slot]) return { ok: false, msg: 'No quedan huecos libres.' };
  S.semillas -= m.price; c.modules[slot] = { type };
  log(`Has conectado un módulo «${m.name}» a «${c.name}».`, c.id);
  return { ok: true, msg: `${m.name} conectado.` };
}

export function moveModule(c, from, to) {
  if (from === to || !c.modules[from]) return false;
  const tmp = c.modules[to]; c.modules[to] = c.modules[from]; c.modules[from] = tmp;
  return true;
}

export function sellModule(c, slot) {
  const m = c.modules[slot]; if (!m) return { ok: false };
  const nests = c.modules.filter((x) => x && (x.type === 'ytong' || x.type === 'clima')).length;
  if ((m.type === 'ytong' || m.type === 'clima') && nests <= 1) return { ok: false, msg: 'La colonia necesita al menos un nido.' };
  const refund = Math.floor(MODULES[m.type].price / 2);
  c.modules[slot] = null; S.semillas += refund;
  return { ok: true, msg: `Módulo retirado: +${refund} semillas.` };
}

// ---------- Recompensas ----------
export function dailyLogin() {
  const today = todayKey();
  if (S.streak.last === today) return null;
  const y = new Date(); y.setDate(y.getDate() - 1);
  S.streak.count = S.streak.last === todayKey(y) ? S.streak.count + 1 : 1;
  S.streak.last = today;
  const reward = 20 + 5 * Math.min(S.streak.count, 8);
  addSemillas(reward, `recompensa diaria (racha de ${S.streak.count} ${S.streak.count === 1 ? 'día' : 'días'})`);
  return { reward, streak: S.streak.count };
}

export function checkAchievements() {
  const got = [];
  for (const a of ACHIEVEMENTS) {
    if (S.achievements.includes(a.id)) continue;
    const ok = S.colonies.some((c) => { try { return a.check(S, c); } catch { return false; } });
    if (ok) { S.achievements.push(a.id); addSemillas(a.reward, `logro «${a.name}»`); got.push(a); }
  }
  return got;
}

export function adsLeftToday() {
  const t = todayKey();
  if (S.ads.date !== t) { S.ads.date = t; S.ads.count = 0; }
  return Math.max(0, LIMITS.adsPerDay - S.ads.count);
}
export function registerAdView() { adsLeftToday(); S.ads.count++; S.stats.adsWatched++; }

export function startBoost() {
  // Guarda el progreso hasta ahora con la velocidad anterior
  for (const c of S.colonies) catchUp(c);
  const base = Math.max(Date.now(), S.boostUntil);
  S.boostUntil = base + LIMITS.boostMinutes * 60000;
}

export function commit() { save(); emit(); }
