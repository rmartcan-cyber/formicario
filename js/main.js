import { load, S, colony, save, log } from './state.js';
import * as sim from './sim.js';
import { Renderer } from './render.js';
import { UI } from './ui.js';
import { initAds } from './monetization.js';
import { CONFIG } from './config.js';

load();

// Vuelta desde el pago de Stripe (configura la URL de éxito del Payment Link con ?premium=activado)
const params = new URLSearchParams(location.search);
if (params.get('premium') === 'activado' && CONFIG.premium.mode === 'stripe') {
  S.premium = true; log('¡Premium activado! Gracias por tu apoyo.');
  history.replaceState(null, '', location.pathname);
}

const renderer = new Renderer(document.getElementById('scene'));
const ui = new UI(renderer);
window.formicario = { S, ui, renderer, sim }; // útil para depurar

sim.tickAll();
const daily = sim.dailyLogin();
save(true);

if (!S.colonies.length) {
  ui.onboarding();
} else {
  document.getElementById('tabs').hidden = false;
  ui.setTab('colonia');
  if (daily) setTimeout(() => ui.toast(`Recompensa diaria: +${daily.reward} semillas (racha de ${daily.streak})`), 600);
}
initAds();

// Bucle de dibujo
function loop(now) {
  renderer.setColony(colony());
  renderer.frame(now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Simulación y HUD cada segundo
let saveCounter = 0;
setInterval(() => {
  if (!S.colonies.length) return;
  sim.tickAll();
  const got = sim.checkAchievements();
  got.forEach((a) => ui.toast(`Logro: ${a.name} (+${a.reward} semillas)`));
  if (ui.tab === 'colonia' && !document.querySelector('#sheet-root .sheet')) ui.refresh();
  if (++saveCounter % 10 === 0) save(true);
}, 1000);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) save(true);
  else { sim.tickAll(); ui.refresh(); }
});
addEventListener('pagehide', () => save(true));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
