# Formicario

Juego web instalable (PWA) en el que cuidas tu propia colonia de hormigas, solo o con la comunidad.

**Jugar:** https://rmartcan-cyber.github.io/formicario/

## Qué incluye

- **Cuatro especies reales:** *Messor barbarus*, *Lasius niger*, *Camponotus cruentatus* y *Atta cephalotes* (Premium). Cada una tiene su propio ritmo de crecimiento, su comida favorita y su color.
- **Modo hormiguero natural:** un corte de tierra con estratos, piedras y raíces. Las obreras excavan solas túneles y cámaras (cría, granero, basurero…) a medida que la colonia crece. El botón «Excavar» acelera la obra.
- **Modo terrario modular:** módulos bajo cristal unidos por tubos (nido Ytong, arena de forrajeo, bebedero, granja de pulgones y cámara climatizada). Se pueden comprar, mover y retirar.
- **Simulación en tiempo real:** reina, huevos, larvas, pupas, obreras, comida, humedad, limpieza y espacio. La colonia sigue viviendo con el juego cerrado (hasta 72 h).
- **Hormigas animadas:** recorren el hormiguero, salen a forrajear, cargan semillas, larvas, melaza o tierra, y excavan en el frente de obra.
- **Comunidad (Supabase):** el Gran Hormiguero compartido, con un objetivo semanal, un ranking, una recompensa al cumplir el objetivo y el evento «vuelo nupcial» los fines de semana, que regala una reina para fundar otra colonia.
- **Economía:** semillas que se ganan con la recompensa diaria y su racha, con logros, en la comunidad y viendo anuncios. Se gastan en módulos, decorados y colonias nuevas.
- **Monetización:**
  - Anuncios bonificados: turbo ×2 durante 30 min o +30 semillas.
  - Premium: sin anuncios, 5 colonias, 12 huecos modulares, la especie experta y timelapse en vídeo.
  - Enlace de afiliado a formicarios reales.
- **Extras:** foto y timelapse para compartir, avisos, guía de especies, copia y carga de partida, y funcionamiento sin conexión.

## Configuración (`js/config.js`)

Todo funciona en **modo prueba** hasta que conectes tus cuentas.

### Anuncios reales (AdSense H5 Games Ads)
1. Solicita el acceso a H5 Games Ads desde tu cuenta de AdSense aprobada.
2. En `config.js`, pon `ads.mode: 'adsense'` y tu `adsenseClient` (`ca-pub-…`).
3. Mientras pruebas, deja `testAdsOnAdsense: true`. Cámbialo a `false` cuando quieras anuncios reales.

### Premium real (Stripe)
1. Crea en Stripe un *Payment Link* de suscripción.
2. En el Payment Link, pon como URL de éxito: `https://rmartcan-cyber.github.io/formicario/?premium=activado`
3. En `config.js`, pon `premium.mode: 'stripe'` y el enlace en `stripePaymentLink`.

> Nota: con este sistema simple, Premium se activa en el dispositivo al volver del pago. Para verificar las suscripciones de forma segura (y poder cancelarlas), el siguiente paso es una función de Supabase que reciba el webhook de Stripe.

### Afiliados
Pon tu enlace (tienda de formicarios o Amazon con tu ID) en `affiliateUrl`. Aparecerá en la tienda y en el catálogo de módulos.

## Comunidad (Supabase)

Proyecto `formicario` (región Irlanda). Tablas `players`, `weekly_goals` y `contributions` con RLS activado y sin acceso directo. El juego solo puede llamar a tres funciones:

- `register_player`: crea o actualiza el jugador.
- `get_community`: devuelve el objetivo semanal, el ranking y si es fin de semana de vuelo nupcial.
- `contribute`: entre 1 y 50 obreras por envío, un envío cada 20 s como mucho y un máximo semanal por jugador.

El objetivo semanal se crea solo cada lunes.

## Estructura

```
index.html, css/style.css, manifest.webmanifest, sw.js, icons/
js/main.js           arranque y bucles
js/state.js          partida guardada (localStorage)
js/sim.js            simulación y acciones
js/world-natural.js  tierra, túneles y excavación
js/world-modular.js  mesa, módulos y tubos
js/ants.js           hormigas y su movimiento
js/render.js         dibujo en canvas
js/ui.js             pantallas y hojas
js/community.js      Supabase
js/monetization.js   anuncios y Premium
js/data.js           especies, módulos, decorados y logros
```

No hace falta compilar nada: GitHub Pages sirve los archivos tal cual.
