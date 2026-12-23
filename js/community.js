// Modo comunidad: el Gran Hormiguero compartido (Supabase).
import { CONFIG } from './config.js';
import { S } from './state.js';
import { SPECIES } from './data.js';

async function rpc(fn, body) {
  const res = await fetch(`${CONFIG.supabaseUrl}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: CONFIG.supabaseKey, Authorization: `Bearer ${CONFIG.supabaseKey}` },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new Error((data && data.message) || 'Sin conexión con la comunidad');
  return data;
}

let registered = false;
export async function register(colony) {
  if (!S.nickname) return;
  await rpc('register_player', {
    p_id: S.playerId, p_nickname: S.nickname,
    p_colony: colony?.name || '', p_species: colony ? SPECIES[colony.speciesId].latin : '',
  });
  registered = true;
}

export async function fetchCommunity(colony) {
  if (!registered) await register(colony);
  return rpc('get_community', { p_id: S.playerId });
}

export async function contribute(amount) {
  return rpc('contribute', { p_id: S.playerId, p_amount: amount });
}

export function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return t.getUTCFullYear() + '-W' + Math.ceil(((t - y0) / 86400000 + 1) / 7);
}
