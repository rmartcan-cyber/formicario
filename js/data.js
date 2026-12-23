// Datos del juego: especies, módulos, comidas, decorados y logros.

export const SPECIES = {
  messor: {
    id: 'messor', name: 'Recolectora', latin: 'Messor barbarus', difficulty: 'Fácil', premium: false,
    growth: 1.0, workerLife: 1.0, size: 1.0, favoriteFood: 'semillas',
    colors: { head: '#a04a2a', thorax: '#6e2c1a', gaster: '#2a140c' },
    desc: 'Guarda semillas en graneros. Tranquila y perfecta para empezar.',
    facts: [
      'Es una hormiga granívora muy común en la península ibérica.',
      'Las obreras grandes trituran las semillas con sus mandíbulas potentes.',
      'Almacena las semillas en cámaras-granero bajo tierra.',
    ],
  },
  lasius: {
    id: 'lasius', name: 'Hormiga negra', latin: 'Lasius niger', difficulty: 'Fácil', premium: false,
    growth: 1.3, workerLife: 0.9, size: 0.85, favoriteFood: 'miel',
    colors: { head: '#3a2c22', thorax: '#2a2019', gaster: '#140f0b' },
    desc: 'Crece rápido y cuida pulgones para conseguir melaza.',
    facts: [
      'Es una de las hormigas más comunes de Europa, también en jardines.',
      'Protege a los pulgones a cambio de la melaza azucarada que producen.',
      'Sus colonias pueden reunir miles de obreras.',
    ],
  },
  camponotus: {
    id: 'camponotus', name: 'Carpintera', latin: 'Camponotus cruentatus', difficulty: 'Media', premium: false,
    growth: 0.75, workerLife: 1.3, size: 1.3, favoriteFood: 'insecto',
    colors: { head: '#2a1410', thorax: '#8a2e1c', gaster: '#1c0d09' },
    desc: 'Obreras grandes y soldados. Crece despacio pero vive mucho.',
    facts: [
      'Tiene obreras de distintos tamaños: menores, medias y mayores.',
      'Las hormigas carpinteras excavan galerías en madera blanda o muerta.',
      'Es más activa al anochecer y por la noche.',
    ],
  },
  atta: {
    id: 'atta', name: 'Cortadora de hojas', latin: 'Atta cephalotes', difficulty: 'Experta', premium: true,
    growth: 1.6, workerLife: 0.8, size: 1.05, favoriteFood: 'hojas',
    colors: { head: '#9a4a1e', thorax: '#8a3f18', gaster: '#5a2a12' },
    desc: 'Cultiva su propio hongo con hojas cortadas. Colonias enormes.',
    facts: [
      'No come las hojas: las usa para cultivar un hongo del que se alimenta.',
      'Vive en las selvas de Centroamérica y Sudamérica.',
      'Sus nidos pueden albergar millones de hormigas.',
    ],
  },
};

export const FOODS = {
  semillas: { id: 'semillas', name: 'Semillas', amount: 30, desc: 'Alimento base de las recolectoras.' },
  miel: { id: 'miel', name: 'Gota de miel', amount: 26, desc: 'Azúcar: energía para las obreras.' },
  insecto: { id: 'insecto', name: 'Insecto', amount: 28, desc: 'Proteína: ayuda a criar larvas.' },
  hojas: { id: 'hojas', name: 'Hojas frescas', amount: 26, desc: 'Para cultivar el hongo de las cortadoras.' },
};

// Módulos del terrario modular.
export const MODULES = {
  ytong: { id: 'ytong', name: 'Nido Ytong', cat: 'Nidos', price: 200, capacity: 60,
    effect: '+60 obreras de capacidad. Mantiene la humedad estable.' },
  arena: { id: 'arena', name: 'Arena de forrajeo', cat: 'Arenas', price: 150, forage: 0.25,
    effect: 'Zona para buscar comida: la comida rinde un 25 % más.' },
  bebedero: { id: 'bebedero', name: 'Bebedero', cat: 'Clima', price: 120,
    effect: 'Agua automática: la humedad baja tres veces más despacio.' },
  pulgones: { id: 'pulgones', name: 'Granja de pulgones', cat: 'Arenas', price: 320, food: 1.5, species: ['lasius', 'camponotus'],
    effect: 'Produce melaza cada hora. Solo Lasius y Camponotus.' },
  clima: { id: 'clima', name: 'Cámara climatizada', cat: 'Clima', price: 400, minWorkers: 150, capacity: 30,
    effect: 'Permite hibernar: las obreras viven el doble. Requiere 150 obreras.' },
};

// Decorados del hormiguero natural.
export const THEMES = {
  clasico: { id: 'clasico', name: 'Tierra clásica', price: 0,
    layers: [[74, 50, 34], [96, 66, 44], [124, 92, 62], [104, 68, 46], [82, 54, 38]], sky: [22, 30, 24], grass: true },
  desierto: { id: 'desierto', name: 'Arena del desierto', price: 120,
    layers: [[176, 132, 82], [196, 152, 98], [214, 172, 116], [186, 140, 90], [160, 116, 74]], sky: [52, 40, 30], grass: false },
  musgo: { id: 'musgo', name: 'Musgo y raíces', price: 150,
    layers: [[52, 44, 30], [70, 58, 38], [86, 70, 46], [64, 52, 36], [48, 40, 28]], sky: [18, 34, 22], grass: true },
  nocturno: { id: 'nocturno', name: 'Cristal nocturno', price: 200,
    layers: [[40, 36, 48], [52, 46, 62], [64, 56, 74], [50, 44, 60], [36, 32, 44]], sky: [12, 14, 26], grass: true },
};

export const ACHIEVEMENTS = [
  { id: 'first_worker', name: 'Primera obrera', desc: 'Nace tu primera obrera.', reward: 30, check: (s, c) => c.workers >= 1 },
  { id: 'w25', name: 'Pequeña colonia', desc: 'Llega a 25 obreras.', reward: 40, check: (s, c) => c.workers >= 25 },
  { id: 'w100', name: 'Colonia sólida', desc: 'Llega a 100 obreras.', reward: 80, check: (s, c) => c.workers >= 100 },
  { id: 'w250', name: 'Gran colonia', desc: 'Llega a 250 obreras.', reward: 150, check: (s, c) => c.workers >= 250 },
  { id: 'w500', name: 'Imperio', desc: 'Llega a 500 obreras.', reward: 300, check: (s, c) => c.workers >= 500 },
  { id: 'chambers5', name: 'Arquitectas', desc: 'Ten 5 cámaras excavadas.', reward: 60, check: (s, c) => c.mode === 'natural' && (c.world?.nodes || []).filter((n) => n.type === 'chamber' && n.done).length >= 5 },
  { id: 'modules4', name: 'Ingeniería', desc: 'Conecta 4 módulos.', reward: 60, check: (s, c) => c.mode === 'modular' && (c.modules || []).filter(Boolean).length >= 4 },
  { id: 'fed20', name: 'Buena despensa', desc: 'Alimenta 20 veces.', reward: 40, check: (s) => s.stats.fed >= 20 },
  { id: 'streak7', name: 'Cuidadora fiel', desc: 'Entra 7 días seguidos.', reward: 120, check: (s) => s.streak.count >= 7 },
  { id: 'community', name: 'Espíritu de colmena', desc: 'Aporta obreras al Gran Hormiguero.', reward: 30, check: (s) => s.stats.contributed >= 1 },
  { id: 'twocolonies', name: 'Coleccionista', desc: 'Ten dos colonias a la vez.', reward: 100, check: (s) => s.colonies.length >= 2 },
];

export const LIMITS = {
  freeColonies: 1,
  premiumColonies: 5,
  freeSlots: 6,
  premiumSlots: 12,
  newColonyPrice: 300,
  adsPerDay: 8,
  boostMinutes: 30,
  maxOfflineHours: 72,
};
