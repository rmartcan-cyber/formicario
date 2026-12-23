// Configuración de Formicario. Edita este archivo para conectar tus cuentas reales.
export const CONFIG = {
  // Comunidad (Supabase). La clave publicable es pública por diseño: la base de datos
  // solo permite las funciones del juego (registro, ver comunidad y aportar obreras).
  supabaseUrl: 'https://izrmruoqrarbvewatido.supabase.co',
  supabaseKey: 'sb_publishable_cRAvhr9UIiSjS9_VELrO9A_-cNX2Wzx',

  // Anuncios bonificados.
  //  'test'    → anuncio simulado de 5 s (no genera ingresos). Úsalo hasta tener cuenta aprobada.
  //  'adsense' → anuncios reales con AdSense H5 Games Ads (necesita aprobación de Google).
  ads: {
    mode: 'test',
    adsenseClient: '',      // p. ej. 'ca-pub-1234567890123456'
    testAdsOnAdsense: true, // pon false cuando quieras anuncios reales
  },

  // Premium.
  //  'test'   → se activa sin cobrar (para probar).
  //  'stripe' → abre tu enlace de pago de Stripe (Payment Link).
  premium: {
    mode: 'test',
    priceLabel: '2,99 €/mes',
    stripePaymentLink: '', // p. ej. 'https://buy.stripe.com/…'
  },

  // Enlace de afiliado a formicarios reales (tienda o Amazon con tu ID de afiliado).
  affiliateUrl: '',
};
