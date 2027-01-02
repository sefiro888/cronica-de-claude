/**
 * Las tomas del juego que salen en la presentación. Las graba rodaje.mjs y las monta montaje.mjs.
 *
 * Cada toma es una partida armada a propósito: mazos, tablero, qué fichas hay y qué pasa y cuándo (ms).
 *   camara: [[ms, [x, y, z], [mira x, y, z], apertura, giro], …] — la mesa mide 7,36 de lado, tu Nexo está
 *           en z = 4,6 y el rival en z = −4,6; una casilla (columna, fila) está en ((c − 3,5) · 0,92, (f − 3,5) · 0,92).
 *   vel: 1 es el ritmo del juego; 0,5, la mitad. Puede ser una función del tiempo.
 *   luz: 'native', 'dawn', 'dusk' o 'moonlight'.
 *   fondo: cuántos grados por debajo del horizonte queda el centro de la pintura del fondo.
 *   desde: por dónde empieza a guardarse. Una criatura aterriza 750 ms después de «llega».
 * Sin «camara» se ve la pantalla entera, con sus botones, como la ve quien juega.
 *   raton: [[ms, sitio, gesto, altura], …] — sitio es un selector, { celda: [columna, fila] } o { x, y };
 *           gesto, 'pulsa', 'suelta' o 'clic'.
 */

/** La partida que se ve jugar: Orden contra Sombra, en la Ciudadela. Las jugadas salen todas de la misma mesa. */
const PARTIDA = { mio: 'orden-celestial', rival: 'reidores-sombra', escena: 'aether-citadel', ritmo: 'normal', fuentes: 9, ancho: 1440, alto: 810, mano: ['pegaso-celestial', 'centinela-solar', 'columna-luz', 'sentencia-solar'] }
/** Cuatro duelos seguidos: a pantalla de portátil las dos cartas se ven más grandes, y sin paneles manda el golpe. */
const DUELO = { ritmo: 'normal', mano: [], ancho: 1280, alto: 720, dura: 1900, desde: 2100, oculta: ':is([class*="leftPanel"],[class*="rightPanel"],[class*="topbar"],[class*="handBar"],[class*="turnDock"],[class*="battleTools"],[class*="eventBanner"],[class*="message"],[data-testid="combat-report"])' }

export const TOMAS = {
  // ── Cuatro tableros: se ven dentro del portal, la cámara lo cruza (800 ms) y cae volando sobre la mesa. ──
  // ── La criatura aterriza un segundo después de cruzar. ──
  orcos: {
    portal: 'el-que-vuelve-de-la-pila', mio: 'horda-ceniza-prueba', rival: 'mandato-jade', escena: 'bastion-orcos', ritmo: 'cinematic',
    suyas: [['leon-guardian-de-bronce', 3, 1], ['monje-de-la-montana', 5, 2]], mias: [['berserker-de-la-pira', 1, 5]],
    pasos: [{ t: 1050, llega: 'rinoceronte-de-guerra', en: [3, 4] }],
    camara: [[0, [-7.0, 7.0, 10.6], [0, 0.2, -1.6], 48, 0.1], [800, [-5.6, 5.0, 8.2], [0, 0.2, -1.6], 46, 0.08], [1550, [-3.3, 2.5, 5.2], [-0.3, 0.5, -0.4], 42, 0.03], [2600, [-1.9, 1.45, 3.6], [-0.45, 0.62, 0.3], 40, 0]], dura: 1750,
  },
  licantropos: {
    portal: 'licantropos-soberano-del-eclipse', mio: 'manada-de-la-luna', rival: 'orden-celestial', escena: 'claro-de-la-luna', luz: 'moonlight', ritmo: 'cinematic',
    suyas: [['paladin-glorioso', 4, 1], ['heraldo-juicio', 2, 2]], mias: [['licantropos-matriarca-del-clan', 6, 5]],
    pasos: [{ t: 1050, llega: 'licantropos-lobo-blanco-ancestral', en: [4, 4] }],
    camara: [[0, [7.2, 6.4, 10.4], [0, 0.4, -1.6], 48, -0.1], [800, [5.8, 4.6, 8.0], [0, 0.4, -1.6], 46, -0.08], [1550, [3.5, 2.3, 5.0], [0.5, 0.7, -0.4], 42, -0.03], [2600, [2.2, 1.35, 3.5], [0.5, 0.75, 0.3], 40, 0]], dura: 1750,
  },
  sol: {
    portal: 'murcielago-del-ocaso-ofrendado', mio: 'alimentar-sol', rival: 'secretos-arcano', escena: 'solar-court', ritmo: 'cinematic',
    suyas: [['mago-celestial', 2, 1], ['custodio-del-solsticio', 5, 2]], mias: [['danzante-del-fuego-nuevo', 1, 5]],
    pasos: [{ t: 1050, llega: 'serpiente-emplumada', en: [3, 4] }],
    camara: [[0, [-0.6, 8.6, 11.8], [0, 0.1, -1.8], 48, 0.08], [800, [-1.2, 6.4, 9.4], [0, 0.1, -1.8], 46, 0.06], [1550, [-1.6, 2.7, 5.6], [-0.4, 0.5, -0.6], 42, 0.03], [2600, [-1.3, 1.4, 3.7], [-0.45, 0.65, 0.3], 40, 0]], dura: 1750,
  },
  genios: {
    portal: 'genios-palacio-flotante', mio: 'corte-de-las-lamparas', rival: 'sabiduria-bosque', escena: 'corte-de-las-lamparas', ritmo: 'cinematic',
    suyas: [['ancestro-del-bosque', 5, 1], ['elfo-ancestral', 2, 2]], mias: [['genios-sultana-sin-sombra', 6, 5]],
    pasos: [{ t: 1050, llega: 'genios-genio-de-las-nueve-puertas', en: [4, 4] }],
    camara: [[0, [6.2, 7.2, 10.8], [0, 0.3, -1.8], 48, -0.1], [800, [4.9, 5.2, 8.4], [0, 0.3, -1.8], 46, -0.08], [1550, [3.0, 2.6, 5.3], [0.5, 0.6, -0.5], 42, -0.03], [2600, [1.7, 1.4, 3.6], [0.45, 0.7, 0.3], 40, 0]], dura: 1750,
  },
  // ── Dos llegadas de cerca: aterrizan a los 1.200 ms. ──
  colosos: {
    mio: 'colosos-ecosistema', rival: 'horda-ceniza-prueba', escena: 'valle-colosos', ritmo: 'cinematic',
    suyas: [['verdugo-de-la-horda', 3, 1], ['berserker-de-la-pira', 5, 2]], mias: [],
    pasos: [{ t: 450, llega: 'tiranosaurio-rex-el-ultimo-rey', en: [3, 4] }],
    camara: [[0, [1.9, 0.7, 3.8], [-0.2, 0.7, 0], 42, 0.02], [1200, [0.9, 0.9, 3.1], [-0.4, 0.75, 0.3], 40, 0], [2400, [0.1, 1.05, 2.5], [-0.45, 0.72, 0.4], 38, 0]], vel: (t) => t > 1150 ? 0.75 : 1, dura: 2050,
  },
  minotauros: {
    mio: 'minotauros-carga-prueba', rival: 'orden-celestial', escena: 'laberinto-minotauros', ritmo: 'cinematic',
    suyas: [['paladin-glorioso', 4, 1], ['heraldo-juicio', 2, 1]], mias: [],
    pasos: [{ t: 450, llega: 'minotauros-titan-de-los-pasajes', en: [4, 4] }],
    camara: [[0, [-1.3, 0.8, 4.2], [0.4, 0.65, 0], 42, -0.02], [1200, [-0.4, 0.8, 3.4], [0.45, 0.7, 0.3], 40, 0], [2400, [0.2, 0.85, 2.7], [0.5, 0.7, 0.4], 38, 0]], vel: (t) => t > 1150 ? 0.75 : 1, dura: 2050,
  },
  // ── Cuatro duelos, tal como se ven jugando. ──
  fauces: { ...DUELO, mio: 'bestias-legendarias', rival: 'contagio-plaga', escena: 'bestiary-ravine', mias: [['cancerbero', 3, 4]], suyas: [['golem-de-carne-cosida', 3, 3]], pasos: [{ t: 100, ataca: 'cancerbero', sobre: 'golem-de-carne-cosida' }], desde: 1300 },
  flecha: { ...DUELO, mio: 'centauros-marcha-prueba', rival: 'gremio-chispa', escena: 'llanura-centauros', mias: [['centauros-senor-de-las-grandes-llanuras', 3, 5]], suyas: [['maquina-andante', 3, 3]], pasos: [{ t: 100, ataca: 'centauros-senor-de-las-grandes-llanuras', sobre: 'maquina-andante' }] },
  aliento: { ...DUELO, mio: 'secretos-arcano', rival: 'reidores-sombra', escena: 'sanctuary', mias: [['dragon-escarcha', 3, 5]], suyas: [['senora-de-la-mortaja', 3, 3]], pasos: [{ t: 100, ataca: 'dragon-escarcha', sobre: 'senora-de-la-mortaja' }] },
  martillo: { ...DUELO, mio: 'gremio-forja', rival: 'sabiduria-bosque', escena: 'foundry', mias: [['coloso-de-la-fundicion', 3, 4]], suyas: [['jabali-embestida', 3, 3]], pasos: [{ t: 100, ataca: 'coloso-de-la-fundicion', sobre: 'jabali-embestida' }] },
  // ── La partida, con sus botones y su ratón. ──
  invoca: { ...PARTIDA, mano: ['pegaso-celestial', 'centinela-solar', 'arcangel-del-veredicto', 'columna-luz', 'sentencia-solar'], mias: [['paladin-glorioso', 2, 5]], suyas: [['pesadilla-mortal', 4, 2], ['senora-de-la-mortaja', 2, 1]],
    raton: [[0, { x: 900, y: 560 }], [300, '[data-hand-instance*="arcangel"]', 'pulsa', 0.25], [800, { celda: [3, 4] }, 'suelta'], [1500, { x: 1010, y: 520 }]], dura: 3000 },
  mueve: { ...PARTIDA, mias: [['arcangel-del-veredicto', 3, 4], ['paladin-glorioso', 2, 5]], suyas: [['pesadilla-mortal', 4, 2], ['senora-de-la-mortaja', 2, 1]],
    raton: [[0, { x: 820, y: 560 }], [350, { celda: [3, 4], alto: 0.5 }, 'clic'], [900, { celda: [3, 2] }, 'clic'], [1700, { x: 900, y: 480 }]], dura: 3000 },
  hechizo: { ...PARTIDA, mias: [['arcangel-del-veredicto', 3, 5]], suyas: [['senora-de-la-mortaja', 2, 3], ['senor-osario', 4, 3], ['ciempies-del-osario', 5, 2]],
    pasos: [{ t: 100, juega: 'sentencia-solar' }], vel: (t) => t > 600 && t < 2050 ? 3.2 : 1, dura: 4600 },
  nexo: { ...PARTIDA, vida: { ai: 14 }, mias: [['arcangel-del-veredicto', 3, 0]], suyas: [['senor-osario', 1, 2]], oculta: '[data-testid="combat-report"]',
    pasos: [{ t: 100, ataca: 'arcangel-del-veredicto', sobre: 'nexo' }], desde: 2100, dura: 1900 },
  // ── El hechizo grande de Jade y el Nexo que revienta, a cámara lenta. ──
  jade: { mio: 'mandato-jade', rival: 'horda-ceniza-prueba', escena: 'jade-court', ritmo: 'normal', mano: ['inundacion-del-rio'], mias: [['qilin-de-buen-augurio', 2, 5]], suyas: [['verdugo-de-la-horda', 1, 2], ['rinoceronte-de-guerra', 3, 2], ['berserker-de-la-pira', 5, 2], ['matriarca-del-hueso', 4, 1]],
    pasos: [{ t: 100, juega: 'inundacion-del-rio' }], camara: [[2700, [-4.9, 2.3, 4.9], [0.2, 0.7, 0.4], 46, 0.03], [3900, [-4.1, 1.7, 3.3], [0.3, 0.9, -0.6], 42, 0.02], [5600, [-3.0, 1.9, 2.2], [0.5, 0.7, -1.7], 42, 0]], vel: 0.5, desde: 2700, dura: 2900 },
  estallido: { mio: 'orden-celestial', rival: 'reidores-sombra', escena: 'aether-citadel', ritmo: 'normal', mano: [], vida: { ai: 3 }, mias: [['arcangel-del-veredicto', 3, 0]], suyas: [],
    pasos: [{ t: 100, ataca: 'arcangel-del-veredicto', sobre: 'nexo' }], camara: [[4400, [1.9, 1.5, 0.6], [0, 1.0, -4.4], 44, 0.03], [5250, [1.5, 1.35, -0.3], [0, 1.15, -4.4], 42, 0.02], [7400, [2.2, 2.0, 1.2], [0.1, 1.2, -4.2], 48, 0]], vel: (t) => t > 5250 && t < 6200 ? 0.45 : 1, desde: 4400, dura: 2600 },
}
