// Estado guardado del jugador y de sus colonias.
import { SPECIES, MODULES, LIMITS } from './data.js';
import { createNaturalWorld } from './world-natural.js';

const KEY = 'formicario.save.v1';
export let S = null;

const listeners = new Set();
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emit() { for (const fn of listeners) fn(S); }

export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function todayKey(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function freshSave() {
  return {
    v: 1, playerId: uuid(), nickname: '', semillas: 100, premium: false,
    themesOwned: ['clasico'], streak: { count: 0, last: '' }, ads: { date: '', count: 0 },
    boostUntil: 0, stats: { fed: 0, contributed: 0, adsWatched: 0 }, achievements: [],
    log: [], activeColony: null, colonies: [], queensAvailable: 0, weeklyClaim: '', nuptialClaim: '',
    onboarded: false,
  };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    S = raw ? JSON.parse(raw) : freshSave();
    if (!S || S.v !== 1) S = freshSave();
  } catch { S = freshSave(); }
  return S;
}

let saveTimer = null;
export function save(now = false) {
  clearTimeout(saveTimer);
  const doSave = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('No se pudo guardar', e); } };
  if (now) doSave(); else saveTimer = setTimeout(doSave, 400);
}

export function resetAll() { localStorage.removeItem(KEY); S = freshSave(); save(true); emit(); }

export function exportSave() { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
export function importSave(text) {
  const data = JSON.parse(decodeURIComponent(escape(atob(text.trim()))));
  if (!data || data.v !== 1 || !Array.isArray(data.colonies)) throw new Error('Partida no válida');
  S = data; save(true); emit();
}

export function colony() { return S.colonies.find((c) => c.id === S.activeColony) || S.colonies[0] || null; }

export function maxColonies() { return S.premium ? LIMITS.premiumColonies : LIMITS.freeColonies; }
export function maxSlots() { return S.premium ? LIMITS.premiumSlots : LIMITS.freeSlots; }

export function createColony({ name, speciesId, mode }) {
  const now = Date.now();
  const seed = Math.floor(Math.random() * 1e9);
  const c = {
    id: uuid(), name: name || 'Mi colonia', speciesId, mode, theme: 'clasico', seed,
    createdAt: now, lastTick: now,
    eggs: 6, larvae: 4, pupae: 3, workers: 3, queenAlive: true,
    food: 24, humidity: 72, cleanliness: 100, away: [], digProgress: 0, water: 0,
    cooldowns: { dig: 0, clean: 0 }, born: 3, notified: {},
  };
  if (mode === 'natural') c.world = createNaturalWorld(seed);
  else {
    c.modules = new Array(LIMITS.premiumSlots).fill(null);
    c.modules[0] = { type: 'ytong' }; c.modules[1] = { type: 'arena' }; c.modules[2] = { type: 'bebedero' };
    c.water = 72;
  }
  S.colonies.push(c);
  S.activeColony = c.id;
  log(`Has fundado la colonia «${c.name}» con una reina de ${SPECIES[speciesId].latin}.`);
  save(); emit();
  return c;
}

export function log(msg, colonyId = null) {
  S.log.unshift({ t: Date.now(), msg, read: false, colonyId });
  if (S.log.length > 60) S.log.length = 60;
}

export function addSemillas(n, reason) {
  S.semillas = Math.max(0, Math.round(S.semillas + n));
  if (reason) log(`+${n} semillas: ${reason}`);
}

export function capacity(c) {
  if (c.mode === 'natural') {
    const done = (c.world?.nodes || []).filter((n) => n.type === 'chamber' && n.done);
    return 12 + done.reduce((a, n) => a + (n.role === 'queen' ? 8 : 48), 0);
  }
  return (c.modules || []).slice(0, maxSlots()).reduce((a, m) => a + (m ? MODULES[m.type].capacity || 0 : 0), 0);
}

export function hasModule(c, type) {
  return c.mode === 'modular' && (c.modules || []).slice(0, maxSlots()).some((m) => m && m.type === type);
}
export function countModule(c, type) {
  return c.mode === 'modular' ? (c.modules || []).slice(0, maxSlots()).filter((m) => m && m.type === type).length : 0;
}

export function awayCount(c) { return (c.away || []).reduce((a, x) => a + x.n, 0); }
