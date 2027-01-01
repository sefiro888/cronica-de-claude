import { ball, gem, hash, lump, rod, surface, TAU, type Spot2 } from './arrivalShapes'
import { assemble } from './armoury'
import { blend, limb, mix, once, type Shade } from './weaponModels'

/**
 * Las piezas de los conjuros que barren la mesa entera: una ola de lado a lado,
 * un río desbordado con su dragón y el hielo del tercer invierno. Como en
 * `arrivalModels.ts`, aquí solo está la forma y el color de base; el relieve, la
 * espuma y el brillo los pone `arrivalMatter.ts`.
 */

const clamp = (n: number) => Math.max(0, Math.min(1, n))
const wobble = (x: number, seed: number) => { const i = Math.floor(x), f = x - i; return mix(hash(i, seed), hash(i + 1, seed), f * f * (3 - 2 * f)) }
/** Pasa por una lista de puntos [alto, fondo] sin esquinas. */
const follow = (side: readonly Spot2[], v: number): Spot2 => {
  const s = v * (side.length - 1), i = Math.min(side.length - 2, Math.floor(s)), f = s - i, a = side[Math.max(0, i - 1)]!, b = side[i]!, c = side[i + 1]!, d = side[Math.min(side.length - 1, i + 2)]!
  const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)
  return [at(0), at(1)]
}

// --- Marea ---------------------------------------------------------------

/** Media mesa más un margen: la ola se afina fuera del tablero, no encima. */
export const SPAN = 4.6
/** Cuánto levanta la ola en cada punto de su ancho: entera sobre la mesa y a cero en las puntas. */
export const tideAt = (x: number) => Math.pow(clamp((SPAN - Math.abs(x)) / 1.25), 0.7) * (0.90 + 0.16 * (wobble(x * 0.9 + 20, 11) - 0.5) * 2 + 0.05 * (wobble(x * 2.6 + 40, 12) - 0.5) * 2)
/** Altura de la cresta con la ola entera. */
export const TIDE_HIGH = 1.62
/**
 * La ola gigante, rompiendo hacia +Z. Por delante es un tubo hueco con el labio
 * echado; por detrás, una loma larga, que es lo que ve quien la lanza.
 */
export const tideModel = once(() => {
  const side: readonly Spot2[] = [[0.02, -2.10], [0.13, -1.72], [0.40, -1.30], [0.84, -0.86], [1.26, -0.50], [1.54, -0.18], [1.62, 0.14], [1.50, 0.50], [1.20, 0.74], [1.05, 0.66], [1.02, 0.44], [0.88, 0.22], [0.62, 0.10], [0.36, 0.12], [0.16, 0.28], [0.05, 0.54], [0.0, 0.86]]
  const thread = (x: number, v: number) => {
    const at = x * 17 + 0.9 * Math.sin(v * 7 + x * 3), c = Math.floor(at), on = hash(c, 31)
    return on < 0.30 ? 0 : Math.max(0, 1 - Math.abs(at - c - 0.5) * 2 / (0.20 + 0.50 * hash(c, 32))) * clamp((v - 0.60 - 0.16 * hash(c, 33)) * 12) * clamp((0.88 + 0.14 * hash(c, 34) - v) * 9) * (0.15 + 0.60 * on)
  }
  return surface(320, 72, (u, v) => {
    const x = (u - 0.5) * 2 * SPAN, cap = tideAt(x), [y, z] = follow(side, v), lip = Math.max(0, 1 - Math.abs(v - 0.515) * 9), bowed = 0.55 * Math.pow(x / SPAN, 2)
    const drip = lip * (0.26 * Math.pow(wobble(x * 5.6 + 60, 5), 2) + 0.09 * wobble(x * 14 + 90, 7)), ragged = 1 + 0.10 * (wobble(x * 6 + 30, 4) - 0.5)
    return [x, Math.max(0, (y * ragged - drip + 0.022 * lump(x * 1.4, v * 4, 1, 2)) * cap), mix(0.3, z, 0.25 + 0.75 * cap) - bowed + 0.10 * (wobble(x * 3 + 70, 6) - 0.5)]
  }, (u, v) => {
    const x = (u - 0.5) * 2 * SPAN, torn = 0.060 * (wobble(x * 5 + 10, 1) - 0.5) + 0.040 * (wobble(x * 13 + 50, 2) - 0.5)
    // Esmeralda donde el agua es fina y la luz la atraviesa, casi negra al pie.
    const deep = blend([[0, '#0a3a44'], [0.14, '#0c4a52'], [0.26, '#12706c'], [0.33, '#2aa88c'], [0.365, '#c6efe0'], [0.42, '#f6fdfa'], [0.51, '#eef8f4'], [0.55, '#9fe6cf'], [0.60, '#37bd99'], [0.68, '#178a7c'], [0.78, '#0f6a68'], [0.88, '#0a4a54'], [0.945, '#1f7a78'], [0.975, '#d2ede7'], [1, '#f4fbf8']], clamp(v + torn))
    const foam = v > 0.58 ? thread(x, v) : 0.55 * clamp((0.34 - v) * 5) * Math.pow(wobble(x * 3.1 + v * 9, 15) * wobble(x * 8 - v * 22 + 30, 16), 1.2)
    return [blend([[0, deep], [1, '#e6f6f1']], foam), clamp(v * 12) * clamp((SPAN - Math.abs(x)) * 3)]
  })
})
/** Agua que corre detrás de la ola, de poco fondo, y se acaba en nada. De Z=0 hacia -Z. */
export const runoffModel = once(() => surface(110, 64, (u, v) => {
  const x = (u - 0.5) * 2 * SPAN, z = -v * 6.4
  return [x, Math.max(0.006, (0.085 + 0.045 * Math.sin(z * 3.4 + 1.2 * Math.sin(x * 0.9)) + 0.03 * lump(x * 0.9, 1, z * 1.1, 3)) * (1 - v)), z]
}, (u, v) => {
  const x = (u - 0.5) * 2 * SPAN, z = v * 6.4, lace = Math.pow(wobble(x * 2.3 + 2.2 * Math.sin(z * 1.7), 21) * wobble(z * 2.9 + 1.5 * Math.sin(x * 2.1) + 50, 22), 0.9)
  return [blend([[0, '#17706e'], [0.45, '#2c9a90'], [1, '#e8f8f2']], clamp(lace * 1.9 - 0.25)), 0.92 * clamp(v * 9 + 0.35) * Math.pow(1 - v, 1.5) * clamp((SPAN - Math.abs(x)) * 2)]
}))

// --- Jade ----------------------------------------------------------------

/** La crecida del río: un frente bajo y revuelto que empuja barro, y detrás el agua embravecida. Avanza hacia +Z. */
export const FLOOD_LONG = 8.8
/** Oleaje de torrente, de 0 a 1: olas cortas atravesadas a la corriente, torcidas y con la cresta afilada. */
const surge = (x: number, z: number) => clamp(0.62 * Math.pow(0.5 + 0.5 * Math.sin(z * 4.6 + 3.4 * wobble(x * 0.75 + 11, 51) + 0.8 * Math.sin(x * 2.1)), 2.4) + 0.22 * Math.pow(0.5 + 0.5 * Math.sin(x * 3.3 + 2.0 * Math.sin(z * 0.8)), 1.6) + 0.20 * (0.5 + 0.5 * lump(x * 1.9, 2, z * 1.9, 5)))
export const floodModel = once(() => {
  const face: readonly Spot2[] = [[0, 0.42], [0.12, 0.40], [0.27, 0.26], [0.34, 0.04], [0.29, -0.22], [0.20, -0.52]]
  return surface(190, 110, (u, v) => {
    const x = (u - 0.5) * 2 * SPAN, edge = clamp((SPAN - Math.abs(x)) * 1.1), tongue = 0.34 * (wobble(x * 1.7 + 12, 2) - 0.5) + 0.16 * (wobble(x * 4.3 + 32, 3) - 0.5)
    if (v < 0.12) { const [y, z] = follow(face, v / 0.12); return [x, Math.max(0, y * (0.75 + 0.6 * wobble(x * 3.1 + 7, 4)) * edge), z + tongue] }
    const w = (v - 0.12) / 0.88, z = -0.52 - w * (FLOOD_LONG - 0.52)
    return [x, Math.max(0.004, (0.075 + 0.185 * surge(x, z)) * edge * (1 - 0.35 * w) * clamp((1 - w) * 6)), z + tongue * clamp(1 - w * 5)]
  }, (u, v) => {
    const x = (u - 0.5) * 2 * SPAN, z = v * FLOOD_LONG, edge = clamp((SPAN - Math.abs(x)) * 2)
    if (v < 0.12) return [blend([[0, '#f2e8cf'], [0.35, '#dcc79a'], [0.7, '#b08a4e'], [1, '#8a6632']], clamp(v / 0.12 + 0.5 * (wobble(x * 7 + 3, 8) - 0.5))), edge]
    // Clara en las crestas, parda en los senos y con hilos de espuma que siguen la corriente: de un solo tono era una tabla.
    const thread = x + 0.35 * Math.sin(z * 0.9 + 0.6 * Math.sin(x * 1.7)), rush = wobble(thread * 5.2 + 40, 23) * wobble(z * 1.5 + 1.1 * Math.sin(x * 2.3) + 50, 24)
    return [blend([[0, '#3f2a12'], [0.28, '#6e4c20'], [0.52, '#9c7439'], [0.74, '#ccb07a'], [1, '#f6eeda']], clamp(1.05 * surge(x, -0.52 - ((v - 0.12) / 0.88) * (FLOOD_LONG - 0.52)) + 0.55 * rush - 0.08)), 0.97 * edge * clamp((1 - v) * 5)]
  })
})
const SILT = { back: '#1f5138', flank: '#4f7a4c', belly: '#d2bd8c', foam: '#f4ecd6', horn: '#e6d6a4' } as const
/** Un tramo del dragón del río, tumbado a lo largo de X: lomo verde, vientre de arena y una cresta de espuma. */
export const riverRingModel = once(() => assemble(
  surface(22, 5, (u, v) => { const a = u * TAU, r = 0.150 * (1 + 0.10 * Math.sin(v * Math.PI) + 0.05 * Math.sin(a * 5)); return [(v - 0.5) * 0.20, Math.cos(a) * r, Math.sin(a) * r * 0.92] }, (u) => [blend([[0, SILT.back], [0.24, SILT.flank], [0.36, SILT.belly], [0.5, '#efe2bf']], Math.abs(u < 0.5 ? u : 1 - u))]),
  // La crin: salpicaduras echadas hacia atrás.
  ...[-0.05, 0.05].map((x, k) => limb({ path: [[x + 0.03, 0.12, 0.012 * (k ? 1 : -1)], [x - 0.02, 0.205, 0.02 * (k ? 1 : -1)], [x - 0.11, 0.255, 0.03 * (k ? 1 : -1)]], radius: (u) => 0.034 * Math.pow(1 - u * 0.96, 0.6), shade: () => [SILT.foam], flat: 0.5, sides: 7, rings: 7 })),
))
/** Su cabeza, mirando a +X: hocico ancho, fauces abiertas, cuernos, bigotes de agua y melena de espuma. */
export const riverHeadModel = once(() => {
  const skull = (u: number): Shade => [blend([[0, SILT.back], [0.55, SILT.flank], [1, '#7c9a62']], u)], foam = (u: number): Shade => [SILT.foam, 1 - 0.55 * u]
  return assemble(
    limb({ path: [[-0.24, -0.01, 0], [-0.02, 0.055, 0], [0.20, 0.050, 0], [0.46, 0.030, 0]], radius: (u) => 0.168 * (1 - 0.46 * u) * Math.pow(Math.sin(Math.PI * mix(0.18, 0.90, u)), 0.4), shade: skull, flat: 0.86, sides: 18, rings: 26 }),
    limb({ path: [[-0.06, -0.10, 0], [0.14, -0.175, 0], [0.38, -0.215, 0]], radius: (u) => 0.078 * (1 - 0.42 * u), shade: () => [SILT.belly], flat: 1.35, sides: 14, rings: 16 }),
    // Boca por dentro, colmillos y nariz.
    limb({ path: [[0.00, -0.055, 0], [0.16, -0.085, 0], [0.34, -0.095, 0]], radius: (u) => 0.060 * (1 - 0.5 * u), shade: () => ['#3a1a12'], flat: 1.3, sides: 10, rings: 8 }), ball([0.455, 0.075, 0], 0.062, '#7c9a62', 0.72),
    ...[1, -1].flatMap((s) => [
      limb({ path: [[-0.04, 0.14, 0.075 * s], [-0.20, 0.30, 0.12 * s], [-0.40, 0.37, 0.15 * s], [-0.56, 0.52, 0.14 * s]], radius: (u) => 0.034 * (1 - u * 0.8), shade: () => [SILT.horn], sides: 9, rings: 20 }), limb({ path: [[-0.27, 0.33, 0.13 * s], [-0.25, 0.46, 0.18 * s], [-0.32, 0.56, 0.20 * s]], radius: (u) => 0.022 * (1 - u * 0.8), shade: () => [SILT.horn], sides: 8, rings: 10 }),
      limb({ path: [[0.44, 0.03, 0.07 * s], [0.60, 0.10, 0.20 * s], [0.52, -0.06, 0.36 * s], [0.24, -0.12, 0.48 * s], [0.02, 0.02, 0.56 * s]], radius: (u) => 0.018 * (1 - u * 0.85), shade: () => [SILT.foam], sides: 7, rings: 28 }),
      ball([0.14, 0.135, 0.100 * s], 0.036, '#1c3a26'), ...[0.40, 0.30].map((x) => rod([x, -0.035, 0.070 * s], [x + 0.02, -0.135, 0.062 * s], 0.014, () => ['#fff8e0'], { rings: 3, sides: 6 })), ...[0.34, 0.22].map((x) => rod([x, -0.165, 0.060 * s], [x + 0.02, -0.085, 0.058 * s], 0.012, () => ['#fff8e0'], { rings: 3, sides: 6 })),
      ...Array.from({ length: 9 }, (_, k) => { const a = 0.2 + k * 0.30, out = 0.15; return limb({ path: [[-0.10, Math.cos(a) * out, Math.sin(a) * out * s], [-0.30, Math.cos(a) * out * 1.9, Math.sin(a) * out * 1.9 * s], [-0.56 - 0.10 * hash(k, 3), Math.cos(a) * out * 1.7 + 0.05, Math.sin(a) * out * 2.2 * s]], radius: (u) => 0.045 * Math.pow(1 - u * 0.96, 0.65), shade: foam, flat: 0.55, sides: 7, rings: 12 }) }),
    ]),
  )
})
/** Los ojos van aparte: son lo único que arde en un dragón de agua. */
export const riverEyeModel = once(() => assemble(...[1, -1].map((s) => ball([0.155, 0.142, 0.112 * s], 0.026, '#8dffb8'))))
/** Tronco arrancado de la orilla, con sus ramas rotas. */
export const driftwoodModel = once(() => assemble(
  limb({ path: [[-0.42, 0, 0], [-0.10, 0.03, 0.03], [0.20, 0.0, -0.02], [0.46, 0.04, 0.02]], radius: (u) => 0.062 * (1 - 0.45 * u) * (1 + 0.12 * Math.sin(u * 31)), shade: (u) => [blend([[0, '#4a3624'], [1, '#6a5238']], u)], sides: 10, rings: 22 }),
  ...([[-0.05, 0.16, 0.10, 0.9], [0.14, 0.14, -0.12, -0.7], [0.28, 0.10, 0.10, 0.5]] as const).map(([x, y, z, lean]): ReturnType<typeof limb> => limb({ path: [[x, 0.01, 0], [x + 0.06 * lean, y * 0.6, z * 0.6], [x + 0.16 * lean, y, z]], radius: (u) => 0.022 * (1 - u * 0.8), shade: () => ['#57412b'], sides: 7, rings: 8 })),
))

// --- Fimbul --------------------------------------------------------------

/** Manojo de agujas de hielo clavadas en la losa: la de en medio mide uno de alto. */
export const iceSpikeModel = once(() => {
  const needle = (tall: number, wide: number, lean: number, turn: number, salt: number) => gem(tall * 1.28, wide, 5 + (salt % 2), ['#9ccbe6', '#5f9dc6', '#d8eef8', '#7ab4d8', '#b8ddef', '#4b87b4']).rotateZ(Math.PI / 2).translate(0, tall * 0.36, 0).rotateZ(-lean).rotateY(turn)
  return assemble(needle(1, 0.120, 0.05, 0, 1), needle(0.66, 0.088, 0.42, 0.6, 2), needle(0.56, 0.080, 0.50, 2.5, 3), needle(0.44, 0.070, 0.62, 4.4, 4), needle(0.30, 0.055, 0.85, 1.6, 5), needle(0.32, 0.055, 0.80, 3.5, 6))
})
/** Nieve amontonada por el viento: suave por donde sopla, con el filo cayendo al otro lado (+Z). Mide uno de ancho y uno de alto. */
export const snowDriftModel = once(() => surface(60, 22, (u, v) => {
  const a = u * TAU, r = Math.sin(v * Math.PI / 2), x = Math.cos(a) * r, z = Math.sin(a) * r, lee = z > 0 ? 1 - 0.28 * z : 1
  const high = Math.pow(Math.max(0, 1 - r * r), 0.75) * (1 + 0.10 * lump(x * 0.9, 0.4, z * 0.9, 4)) + 0.035 * Math.sin(z * 15 + 3 * Math.sin(x * 4)) * (1 - r)
  return [x * (1 + 0.08 * Math.sin(a * 3 + 1)), high, z * lee + 0.12 * high]
}, (_u, v) => [blend([[0, '#f6fafc'], [0.6, '#dfeaf2'], [1, '#a9c2d6']], v)]))
/**
 * Una hilera de nieve de lado a lado, peinada por el viento: loma suave por donde
 * sopla y filo al otro lado (-Z). Sube desde debajo de la losa, así que primero
 * asoman las crestas y luego se juntan, que es como cuaja de verdad.
 */
export const snowRowModel = once(() => {
  const dune = (x: number, w: number) => 0.46 * Math.pow(wobble(x * 0.95 + 20 + w * 0.6, 42), 1.5) + 0.20 * wobble(x * 3.4 + 60, 43) + 0.34 * (0.5 + 0.5 * Math.sin(w * 7 + 6 * wobble(x * 0.9 + 30, 41)))
  // El borde va a bocados: recto, la nieve era una alfombra colgando de la mesa.
  const hump = (x: number, w: number) => Math.pow(Math.max(0, 1 - w * w), 0.55) * clamp((3.86 + 0.40 * (wobble(w * 2.2 + x + 9, 46) - 0.5) - Math.abs(x)) * 3.2)
  return surface(180, 28, (u, v) => {
    const x = (u - 0.5) * 8.2, w = v * 2 - 1, up = hump(x, w)
    return [x, (0.026 + 0.125 * dune(x, w)) * up - 0.024 * (1 - up), w * 0.76 + 0.20 * (wobble(x * 1.9 + 10, 44) - 0.5)]
  }, (u, v) => { const x = (u - 0.5) * 8.2, w = v * 2 - 1; return [blend([[0, '#54789c'], [0.30, '#8fb0c9'], [0.58, '#c6d8e5'], [1, '#f3f8fb']], clamp(0.16 + 1.25 * dune(x, w) * (0.35 + 0.65 * hump(x, w))))] })
})
/** Puño de nieve helada que vuela con la tormenta. */
export const hailModel = once(() => assemble(ball([0, 0, 0], 1, '#e6f1f8', 0.92, 7)))
