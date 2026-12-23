// Anuncios bonificados y Premium. En modo 'test' todo funciona sin cobrar ni mostrar anuncios reales.
import { CONFIG } from './config.js';

let adsenseReady = false;
export function initAds() {
  if (CONFIG.ads.mode !== 'adsense' || !CONFIG.ads.adsenseClient) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(CONFIG.ads.adsenseClient)}`;
  s.crossOrigin = 'anonymous';
  if (CONFIG.ads.testAdsOnAdsense) s.setAttribute('data-adbreak-test', 'on');
  document.head.appendChild(s);
  window.adsbygoogle = window.adsbygoogle || [];
  window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
  window.adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: () => { adsenseReady = true; } });
}

// Muestra un anuncio bonificado. Resuelve true si el jugador lo vio entero.
export function showRewarded(name, overlay) {
  if (CONFIG.ads.mode === 'adsense' && window.adBreak) {
    return new Promise((resolve) => {
      let rewarded = false, shown = false;
      window.adBreak({
        type: 'reward', name,
        beforeReward: (showAdFn) => { shown = true; showAdFn(); },
        adViewed: () => { rewarded = true; },
        adDismissed: () => { rewarded = false; },
        adBreakDone: () => {
          if (!shown) overlay.toast(adsenseReady ? 'No hay anuncios disponibles ahora. Prueba más tarde.' : 'Los anuncios aún se están cargando.');
          resolve(rewarded);
        },
      });
    });
  }
  return overlay.fakeAd();
}

export function premiumCheckout() {
  if (CONFIG.premium.mode === 'stripe' && CONFIG.premium.stripePaymentLink) {
    window.open(CONFIG.premium.stripePaymentLink, '_blank', 'noopener');
    return 'redirect';
  }
  return 'test';
}
