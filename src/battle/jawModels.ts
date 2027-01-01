import { BufferAttribute, CircleGeometry, Color, type BufferGeometry } from 'three'
import { blend, join, limb, mix, once, roundTip, type Coat, type Point, type Shade } from './weaponModels'

/**
 * Bocas de quien muerde, vistas de frente: se abren sobre la carta y se cierran
 * de golpe. Empezó habiendo una sola, la del lobo, y con ella mordían también
 * los zombis, los sapos y los dinosaurios. La bisagra queda en el origen.
 */
export type JawKind = 'beast' | 'saurian' | 'snake' | 'shark' | 'undead' | 'toad' | 'spider' | 'maw'

/** Sitio en la arcada (ángulo desde el centro), largo y ancho; `only` lo deja en un solo lado: a un zombi le faltan dientes. */
interface Tooth { readonly at: number; readonly long: number; readonly wide: number; readonly only?: 1 | -1 }
interface Arcade {
  readonly wide: number; readonly deep: number
  readonly gum: number
  readonly top: readonly Tooth[]; readonly low: readonly Tooth[]
  /** Cuánto se curvan hacia dentro: rectos parecían estacas. */
  readonly hook?: number
  /** Planos y en punta, como los del tiburón. */
  readonly blade?: boolean
  readonly ivory?: readonly (readonly [number, string])[]
  readonly flesh?: string
  /** Una segunda fila por detrás. */
  readonly inner?: boolean
}
const teeth = (...list: readonly (readonly [at: number, long: number, wide: number, only?: 1 | -1])[]): readonly Tooth[] => list.map(([at, long, wide, only]) => ({ at, long, wide, only }))
const IVORY = [[0, '#7c5a36'], [0.2, '#cdb27c'], [0.45, '#f3e7c8'], [0.8, '#fffaf0'], [1, '#ffffff']] as const
const SHARK = { top: [0.10, 0.30, 0.50, 0.71, 0.93, 1.16, 1.40].map((at, index) => ({ at, long: 0.34 - index * 0.026, wide: 0.100 - index * 0.006 })), low: [0.02, 0.21, 0.41, 0.62, 0.84, 1.07, 1.31].map((at, index) => ({ at, long: 0.28 - index * 0.022, wide: 0.078 - index * 0.005 })) }

const ARCADES: Readonly<Record<JawKind, Arcade>> = {
  beast: {
    wide: 0.47, deep: 0.66, gum: 0.046,
    top: teeth([0.13, 0.15, 0.046], [0.37, 0.18, 0.050], [0.72, 0.47, 0.084], [1.02, 0.15, 0.058], [1.22, 0.17, 0.066], [1.42, 0.11, 0.060]),
    low: teeth([0.11, 0.12, 0.040], [0.32, 0.14, 0.044], [0.56, 0.38, 0.074], [0.90, 0.13, 0.054], [1.12, 0.15, 0.062], [1.34, 0.10, 0.058]),
  },
  // Puñales desiguales que asoman incluso con la boca cerrada.
  saurian: {
    wide: 0.45, deep: 0.84, gum: 0.044, hook: 0.26,
    top: teeth([0.10, 0.20, 0.046], [0.27, 0.29, 0.056], [0.46, 0.20, 0.048], [0.66, 0.35, 0.062], [0.88, 0.22, 0.052], [1.10, 0.28, 0.058], [1.33, 0.16, 0.048]),
    low: teeth([0.06, 0.15, 0.040], [0.22, 0.22, 0.048], [0.41, 0.15, 0.042], [0.60, 0.25, 0.052], [0.82, 0.16, 0.044], [1.05, 0.20, 0.048], [1.28, 0.12, 0.042]),
  },
  snake: {
    wide: 0.40, deep: 0.62, gum: 0.040, hook: 0.34,
    top: teeth([0.38, 0.66, 0.062], [0.92, 0.10, 0.030], [1.18, 0.09, 0.028]), low: teeth([0.24, 0.13, 0.032], [0.66, 0.10, 0.028], [1.0, 0.09, 0.028]),
  },
  shark: { wide: 0.66, deep: 0.52, gum: 0.056, blade: true, ...SHARK },
  undead: {
    wide: 0.33, deep: 0.40, gum: 0.040, hook: 0.06, flesh: '#3a1a18', ivory: [[0, '#4a3218'], [0.3, '#8f7440'], [0.7, '#c9b27a'], [1, '#e6d8ae']],
    top: teeth([0.13, 0.13, 0.050], [0.39, 0.12, 0.048, -1], [0.64, 0.25, 0.052], [0.92, 0.11, 0.050], [1.20, 0.09, 0.048, 1]),
    low: teeth([0.12, 0.11, 0.044], [0.36, 0.13, 0.046], [0.61, 0.17, 0.046, 1], [0.88, 0.09, 0.048], [1.16, 0.10, 0.046, -1]),
  },
  toad: {
    wide: 0.70, deep: 0.48, gum: 0.050, flesh: '#6a2c3c',
    top: teeth(...[0.10, 0.28, 0.46, 0.64, 0.82, 1.0, 1.18, 1.36].map((at) => [at, 0.060, 0.026] as const)), low: [],
  },
  // Sin dientes: los quelíceros van aparte (ver `chelicerae`).
  spider: { wide: 0.30, deep: 0.36, gum: 0.040, flesh: '#1a0d0c', top: [], low: teeth([0.5, 0.16, 0.040], [1.1, 0.12, 0.036]), ivory: [[0, '#120a09'], [0.6, '#4a1d16'], [1, '#d98a5a']] },
  // Un agujero con dientes: no hay animal detrás.
  maw: { wide: 0.68, deep: 0.48, gum: 0.100, blade: true, inner: true, flesh: '#3b1550', ...SHARK },
}

/** Media mandíbula; `up` la de arriba. */
const jaw = (kind: JawKind, up: boolean): BufferGeometry => {
  const { wide, deep, gum, top, low, hook = 0.16, blade = false, ivory = IVORY, flesh = '#310f15', inner = false } = ARCADES[kind]
  const sign = up ? 1 : -1
  const arch = (angle: number, close = 1): Point => [Math.sin(angle) * wide * close, 0, Math.cos(angle) * deep * close]
  const span = 1.62
  const parts: BufferGeometry[] = [
    // Encía festoneada: la carne sube entre diente y diente. Lisa parecía unos labios.
    limb({
      path: Array.from({ length: 13 }, (_, index) => { const a = mix(-span, span, index / 12); const [x, , z] = arch(a); return [x, sign * (0.055 + 0.02 * Math.cos(a)), z] as const }),
      radius: (u) => gum * (0.72 + 0.28 * Math.sin(u * Math.PI)) * (1 + 0.20 * Math.sin(u * 62)),
      shade: (u) => [blend([[0, '#080304'], [0.3, '#1d090d'], [0.5, flesh], [0.7, '#1d090d'], [1, '#080304']], u), Math.min(1, Math.min(u, 1 - u) * 9)],
      flat: 1.15, sides: 12, rings: 52,
    }),
  ]
  for (const row of inner ? [1, 0.7] : [1]) for (const side of [-1, 1] as const) for (const { at, long, wide: thick, only } of up ? top : low) {
    if (only && only !== side) continue
    const [x, , z] = arch(at * side, row)
    const out = Math.sin(at * side)
    const size = long * row
    parts.push(limb({
      path: [[x, sign * 0.10, z], [x + out * 0.03, -sign * size * 0.30, z + 0.035], [x + out * 0.01, -sign * size * 0.68, z + 0.010], [x - out * 0.03, -sign * size, z - size * hook]],
      radius: (u) => thick * row * (blade ? 1 - u : Math.pow(1 - u, 0.66)) * (u < 0.12 ? 0.86 + u : 1),
      shade: (u) => [blend(ivory, u)], flat: blade ? 0.42 : 0.86, sides: blade ? 6 : 10, rings: 12,
    }))
  }
  if (kind === 'spider') parts.push(...chelicerae(up))
  return join(parts)
}

/** Los dos garfios de una araña, que se cierran en pinza, y los palpos de abajo. */
const chelicerae = (up: boolean) => [1, -1].map((side) => up
  ? limb({ path: [[0.20 * side, 0.10, 0.44], [0.31 * side, -0.14, 0.54], [0.27 * side, -0.46, 0.52], [0.06 * side, -0.74, 0.40]], radius: (u) => 0.135 * Math.pow(1 - u, 0.58), shade: (u) => [blend([[0, '#1d100d'], [0.35, '#3d1610'], [0.7, '#8f2a1c'], [0.92, '#ffb877'], [1, '#fff0d2']], u)], sides: 14, rings: 34 })
  : limb({ path: [[0.34 * side, -0.14, 0.20], [0.50 * side, -0.34, 0.40], [0.36 * side, -0.34, 0.58], [0.20 * side, -0.20, 0.60]], radius: (u) => 0.070 * Math.pow(1 - u, 0.5), shade: (u) => [blend([[0, '#1a100e'], [0.7, '#3b2218'], [1, '#b06a3c']], u)], sides: 10, rings: 22 }))

const pair = <T,>(make: (side: 1 | -1) => readonly T[]): readonly T[] => [...make(1), ...make(-1)]
const bump = (at: Point, size: number, tint: string) => limb({ path: [[at[0] - size * 0.8, at[1], at[2]], [at[0], at[1] + size * 0.1, at[2] + size * 0.2], [at[0] + size * 0.8, at[1], at[2]]], radius: (u) => size * Math.pow(Math.sin(Math.PI * mix(0.12, 0.88, u)), 0.6), shade: () => [tint], sides: 9, rings: 8 })
const fade = (stops: readonly (readonly [number, string])[], from: number, fall = 2.3) => (u: number): Shade => [blend(stops, u), 1 - Math.max(0, u - from) * fall]
const swell = (size: number, a = 0.12, b = 0.92) => (u: number) => size * Math.sin(Math.PI * mix(a, b, u))
const tuft = (path: readonly Point[], wide: number, tint = '#2c2725') => limb({ path, radius: (u) => wide * Math.pow(1 - u, 0.8) * Math.min(1, 0.5 + u * 4), shade: (u) => [blend([[0, '#151211'], [1, tint]], u)], flat: 0.8, sides: 7, rings: 12 })

/** Cara por encima de la mandíbula de arriba. */
const FACES: Readonly<Record<JawKind, () => BufferGeometry>> = {
  beast: () => join([
    // Morro que se estrecha hacia la trufa, con el cráneo ancho detrás.
    limb({ path: [[0, 0.17, 0.64], [0, 0.25, 0.40], [0, 0.40, 0.06], [0, 0.50, -0.30], [0, 0.50, -0.70]], radius: (u) => (u < 0.62 ? mix(0.14, 0.43, Math.pow(u / 0.62, 1.5)) : 0.43), shade: fade([[0, '#4a403a'], [0.3, '#2b2523'], [0.6, '#1b1716'], [1, '#0a0809']], 0.60, 2.4), flat: 0.86, sides: 22, rings: 34 }),
    // Lomo claro del hocico, arrugas de gruñido y trufa.
    limb({ path: [[0, 0.30, 0.56], [0, 0.42, 0.30], [0, 0.62, 0.04]], radius: swell(0.055, 0.2, 0.9), shade: () => ['#6a5d54'], sides: 8, rings: 16 }),
    limb({ path: [[-0.10, 0.27, 0.62], [0, 0.305, 0.69], [0.10, 0.27, 0.62]], radius: (u) => 0.078 * Math.pow(Math.sin(Math.PI * mix(0.14, 0.86, u)), 0.6), shade: () => ['#060405'], sides: 12, rings: 16 }),
    ...pair((side) => [
      ...[0, 1, 2].map((row) => limb({ path: [[0.03 * side, 0.315 + row * 0.055, 0.52 - row * 0.09], [0.10 * side, 0.305 + row * 0.055, 0.49 - row * 0.09], [0.165 * side, 0.255 + row * 0.050, 0.44 - row * 0.09]], radius: swell(0.017, 0.1, 0.95), shade: () => ['#0d0a0a'], sides: 6, rings: 10 })),
      // Ceño caído hacia el hocico: es lo que da la mala cara.
      limb({ path: [[0.05 * side, 0.47, 0.34], [0.20 * side, 0.62, 0.20], [0.40 * side, 0.68, -0.06]], radius: swell(0.078, 0.12, 0.9), shade: () => ['#1a1615'], sides: 9, rings: 18 }),
      // Orejas: anchas de frente. De canto parecían los cuernos de un demonio.
      limb({ path: [[0.25 * side, 0.74, -0.22], [0.31 * side, 0.95, -0.24], [0.35 * side, 1.20, -0.30]], radius: (u) => 0.072 * Math.pow(1 - u, 0.72), shade: (u) => [blend([[0, '#171312'], [0.7, '#332b27'], [1, '#54473f']], u)], flat: 2.5, sides: 14, rings: 18 }),
      limb({ path: [[0.265 * side, 0.80, -0.15], [0.31 * side, 0.94, -0.17], [0.34 * side, 1.08, -0.22]], radius: (u) => 0.030 * Math.pow(1 - u, 0.72), shade: () => ['#5b2f2c'], flat: 2.9, sides: 10, rings: 12 }),
      // Barbas del carrillo, de arriba abajo.
      ...[0, 1, 2, 3, 4].map((row) => tuft([[0.30 * side, 0.66 - row * 0.115, -0.10 + row * 0.02], [0.47 * side, 0.60 - row * 0.145, -0.16], [(0.66 - row * 0.022) * side, 0.54 - row * 0.185, -0.26]], 0.100 - row * 0.008, '#3a322e')),
      ...[0, 1].map((row) => tuft([[(0.06 + row * 0.10) * side, 0.82, -0.14], [(0.08 + row * 0.12) * side, 0.95, -0.20], [(0.07 + row * 0.15) * side, 1.05 - row * 0.03, -0.30]], 0.070)),
    ]),
  ]),
  saurian: () => join([
    // Hocico largo y alto, labio claro y una hilera de bultos por el lomo.
    limb({ path: [[0, 0.20, 0.94], [0, 0.26, 0.66], [0, 0.35, 0.30], [0, 0.47, -0.06], [0, 0.53, -0.42], [0, 0.50, -0.86]], radius: (u) => (u < 0.26 ? mix(0.19, 0.235, u / 0.26) : u < 0.68 ? mix(0.235, 0.47, Math.pow((u - 0.26) / 0.42, 1.25)) : 0.47) * roundTip(u, 0.10), shade: fade([[0, '#9c7a45'], [0.28, '#6d5029'], [0.62, '#3b2a14'], [1, '#0d0904']], 0.62), flat: 0.80, sides: 26, rings: 52 }),
    limb({ path: [-1.3, -0.8, -0.35, 0, 0.35, 0.8, 1.3].map((a) => [Math.sin(a) * 0.485, 0.135, Math.cos(a) * 0.88] as const), radius: (u) => 0.040 * (1 + 0.16 * Math.sin(u * 74)), shade: () => ['#c8ab70'], sides: 9, rings: 50 }),
    ...[0, 1, 2, 3, 4].map((row) => bump([0, 0.43 + row * 0.072, 0.78 - row * 0.17], 0.052 + row * 0.006, '#c0803a')),
    ...pair((side) => [
      bump([0.090 * side, 0.300, 0.93], 0.034, '#0a0704'),
      // Crestas de color sobre los ojos, caídas hacia el hocico.
      limb({ path: [[0.08 * side, 0.52, 0.52], [0.24 * side, 0.71, 0.30], [0.39 * side, 0.69, -0.04]], radius: swell(0.092), shade: (u) => [blend([[0, '#7a2c16'], [0.5, '#d2532a'], [1, '#5a1f10']], u)], flat: 0.8, sides: 12, rings: 20 }),
      limb({ path: [[0.30 * side, 0.30, 0.34], [0.45 * side, 0.30, 0.10], [0.53 * side, 0.34, -0.20]], radius: swell(0.085), shade: () => ['#5a421f'], sides: 10, rings: 16 }),
      // Púas del cuello.
      ...[0, 1, 2, 3].map((row) => limb({ path: [[0.42 * side, 0.62 - row * 0.15, -0.16], [(0.58 - row * 0.01) * side, 0.66 - row * 0.19, -0.24], [(0.74 - row * 0.03) * side, 0.66 - row * 0.235, -0.34]], radius: (u) => 0.062 * Math.pow(1 - u, 0.8), shade: (u) => [blend([[0, '#3a2912'], [0.6, '#8a6530'], [1, '#e6cf9a']], u)], flat: 0.8, sides: 8, rings: 12 })),
    ]),
    // Cresta de plumas en abanico.
    ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((row) => { const far = Math.abs(row); return limb({ path: [[row * 0.065, 0.88 - far * 0.022, -0.18], [row * 0.125, 1.08 - far * 0.045, -0.26], [row * 0.205, 1.30 - far * 0.085, -0.38]], radius: (u) => 0.030 * Math.pow(Math.sin(Math.PI * mix(0.16, 1, u)), 0.7), shade: (u) => [blend([[0, '#2c150b'], [0.45, '#b5461f'], [0.78, '#f0a23c'], [1, '#fff0cc']], u)], flat: 2.3, sides: 9, rings: 16 }) }),
  ]),
  snake: () => join([
    // Cabeza de víbora: hocico chato, mucho más ancha en la bisagra y de cuello fino.
    limb({ path: [[0, 0.13, 0.76], [0, 0.18, 0.52], [0, 0.26, 0.18], [0, 0.31, -0.18], [0, 0.28, -0.75]], radius: (u) => (u < 0.6 ? mix(0.17, 0.43, Math.pow(u / 0.6, 1.3)) : mix(0.43, 0.25, (u - 0.6) / 0.4)) * roundTip(u, 0.14), shade: fade([[0, '#6f8a3a'], [0.3, '#4c6a2b'], [0.65, '#2c421c'], [1, '#0a1208']], 0.58), flat: 0.58, sides: 24, rings: 40 }),
    ...pair((side) => [
      // Ceja saliente: sin ella tenía cara de buena.
      limb({ path: [[0.08 * side, 0.30, 0.56], [0.22 * side, 0.43, 0.34], [0.38 * side, 0.43, 0.04]], radius: swell(0.058, 0.12, 0.95), shade: () => ['#7d9640'], sides: 9, rings: 16 }),
      limb({ path: [[0.060 * side, 0.235, 0.715], [0.075 * side, 0.245, 0.725], [0.092 * side, 0.235, 0.710]], radius: () => 0.016, shade: () => ['#050805'], sides: 7, rings: 6 }),
    ]),
  ]),
  shark: () => join([
    // Morro en punta, con el lomo oscuro y la panza clara (la parte el material).
    limb({ path: [[0, 0.34, 1.10], [0, 0.345, 0.80], [0, 0.35, 0.42], [0, 0.37, 0.0], [0, 0.40, -0.60]], radius: (u) => (0.07 + 0.56 * Math.pow(Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5), 1.3)) * roundTip(u, 0.08), shade: fade([[0, '#566874'], [0.3, '#3a4b57'], [0.65, '#1f2b34'], [1, '#090d11']], 0.58), flat: 0.46, sides: 26, rings: 44 }),
    ...pair((side) => [
      limb({ path: [[0.085 * side, 0.275, 0.90], [0.125 * side, 0.265, 0.84], [0.165 * side, 0.27, 0.77]], radius: swell(0.020, 0.1, 0.95), shade: () => ['#020405'], sides: 7, rings: 8 }),
      // Ojo negro sin brillo y cicatrices en el costado.
      limb({ path: [[0.375 * side, 0.395, 0.46], [0.405 * side, 0.400, 0.42], [0.435 * side, 0.405, 0.37]], radius: swell(0.052, 0.14, 0.9), shade: () => ['#010203'], sides: 10, rings: 12 }),
      ...[0, 1, 2].map((row) => limb({ path: [[(0.53 + row * 0.045) * side, 0.50, 0.06 - row * 0.11], [(0.575 + row * 0.045) * side, 0.39, 0.04 - row * 0.11], [(0.56 + row * 0.045) * side, 0.28, 0.05 - row * 0.11]], radius: swell(0.014, 0.1, 0.95), shade: () => ['#04070a'], sides: 6, rings: 10 })),
    ]),
    // Aleta al fondo, de frente.
    limb({ path: [[0, 0.58, -0.10], [0.02, 0.86, -0.24], [0.05, 1.16, -0.46]], radius: (u) => 0.10 * Math.pow(1 - u, 0.8), shade: (u) => ['#2a3843', 0.95 - u * 0.2], flat: 0.5, sides: 12, rings: 16 }),
  ]),
  undead: () => join([
    // Calavera con la piel pegada: pómulos, cuencas hondas y nariz comida.
    limb({ path: [[0, 0.12, 0.16], [0, 0.34, 0.17], [0, 0.60, 0.10], [0, 0.86, 0.0], [0, 1.08, -0.10]], radius: (u) => (u < 0.30 ? mix(0.27, 0.35, u / 0.30) : u < 0.68 ? mix(0.35, 0.445, (u - 0.30) / 0.38) : mix(0.445, 0.40, (u - 0.68) / 0.32)) * roundTip(1 - u, 0.30), shade: (u) => [blend([[0, '#8c9570'], [0.35, '#a3ab86'], [0.7, '#7c8764'], [1, '#39412f']], u)], flat: 0.94, sides: 28, rings: 46 }),
    ...pair((side) => [
      limb({ path: [[0.085 * side, 0.595, 0.475], [0.175 * side, 0.585, 0.475], [0.265 * side, 0.60, 0.405]], radius: (u) => 0.118 * Math.pow(Math.sin(Math.PI * mix(0.16, 0.84, u)), 0.7), shade: () => ['#050403'], sides: 14, rings: 16 }),
      limb({ path: [[0.030 * side, 0.45, 0.525], [0.045 * side, 0.385, 0.545], [0.055 * side, 0.33, 0.515]], radius: swell(0.036, 0.15, 0.92), shade: () => ['#070404'], sides: 8, rings: 10 }),
      limb({ path: [[0.12 * side, 0.415, 0.50], [0.27 * side, 0.43, 0.43], [0.42 * side, 0.52, 0.16]], radius: swell(0.066), shade: () => ['#b9c09a'], sides: 11, rings: 18 }),
      limb({ path: [[0.035 * side, 0.685, 0.525], [0.19 * side, 0.745, 0.505], [0.37 * side, 0.67, 0.30]], radius: swell(0.060), shade: () => ['#8d9772'], sides: 10, rings: 18 }),
      // Carne viva donde falta la mejilla.
      ...[0, 1, 2].map((row) => limb({ path: [[(0.215 + row * 0.060) * side, 0.39, 0.40 - row * 0.075], [(0.235 + row * 0.058) * side, 0.24, 0.41 - row * 0.085], [(0.225 + row * 0.055) * side, 0.09, 0.36 - row * 0.080]], radius: () => 0.021, shade: () => [row % 2 ? '#7d2a28' : '#4d1416'], sides: 7, rings: 12 })),
      // Greñas.
      ...[0, 1, 2, 3, 4].map((row) => limb({ path: [[(0.05 + row * 0.075) * side, 1.05 - row * 0.045, 0.10], [(0.19 + row * 0.085) * side, 0.96 - row * 0.05, 0.24 - row * 0.05], [(0.30 + row * 0.060) * side, 0.66 - row * 0.05, 0.28 - row * 0.09], [(0.33 + row * 0.055) * side, 0.34 - row * 0.09, 0.20 - row * 0.09]], radius: (u) => 0.030 * Math.pow(1 - u, 0.6), shade: () => [row % 2 ? '#2b2620' : '#15120f'], flat: 1.5, sides: 7, rings: 22 })),
    ]),
  ]),
  toad: () => join([
    limb({ path: [[0, 0.12, 0.62], [0, 0.18, 0.42], [0, 0.26, 0.10], [0, 0.31, -0.25], [0, 0.28, -0.80]], radius: (u) => (u < 0.5 ? mix(0.42, 0.76, Math.pow(u / 0.5, 0.8)) : 0.76) * roundTip(u, 0.22), shade: fade([[0, '#a9ad55'], [0.3, '#7c8539'], [0.62, '#3f481d'], [1, '#0c0f06']], 0.58), flat: 0.40, sides: 28, rings: 44 }),
    limb({ path: [-1.35, -0.8, -0.3, 0.3, 0.8, 1.35].map((a) => [Math.sin(a) * 0.74, 0.105, Math.cos(a) * 0.52] as const), radius: () => 0.046, shade: () => ['#cfcb82'], sides: 9, rings: 40 }),
    ...pair((side) => [
      // Ojos saltones en lo alto.
      limb({ path: [[0.28 * side, 0.50, 0.17], [0.42 * side, 0.55, 0.19], [0.56 * side, 0.49, 0.12]], radius: (u) => 0.185 * Math.pow(Math.sin(Math.PI * mix(0.12, 0.88, u)), 0.55), shade: () => ['#8b9442'], sides: 16, rings: 18 }),
      bump([0.075 * side, 0.265, 0.66], 0.024, '#14160a'),
      ...([[0.16, 0.42, 0.34, 0.046], [0.27, 0.35, 0.42, 0.036], [0.10, 0.50, 0.18, 0.040], [0.60, 0.33, 0.20, 0.050], [0.48, 0.28, 0.34, 0.036], [0.68, 0.24, 0.06, 0.042], [0.20, 0.58, 0.0, 0.050], [0.05, 0.37, 0.48, 0.030]] as const).map(([x, y, z, size]) => bump([x * side, y, z], size, '#c3c46c')),
    ]),
  ]),
  spider: () => join([
    limb({ path: [[0, 0.44, 0.44], [0, 0.48, 0.20], [0, 0.56, -0.16], [0, 0.60, -0.72]], radius: (u) => mix(0.34, 0.54, Math.pow(u, 0.7)) * roundTip(u, 0.24), shade: fade([[0, '#4d3528'], [0.35, '#2a1c16'], [0.7, '#140d0b'], [1, '#070404']], 0.55), flat: 0.86, sides: 24, rings: 34 }),
    ...pair((side) => [
      // Base peluda de cada garfio.
      limb({ path: [[0.17 * side, 0.44, 0.40], [0.20 * side, 0.24, 0.48], [0.21 * side, 0.04, 0.46]], radius: (u) => 0.165 * Math.pow(Math.sin(Math.PI * mix(0.2, 0.84, u)), 0.5), shade: () => ['#3c281e'], sides: 14, rings: 18 }),
      // Cuatro patas por lado que se arquean por detrás: es lo que dice «araña» de un vistazo.
      ...[0, 1, 2, 3].map((row) => limb({ path: [[0.36 * side, 0.58 - row * 0.10, -0.24], [(0.78 + row * 0.05) * side, 1.16 - row * 0.30, -0.32], [(1.14 + row * 0.02) * side, 0.76 - row * 0.36, -0.30], [(1.26 - row * 0.06) * side, 0.06 - row * 0.34, -0.22]], radius: (u) => 0.066 * Math.pow(1 - u, 0.5) * (1 + 0.32 * Math.exp(-Math.pow((u - 0.34) * 14, 2)) + 0.28 * Math.exp(-Math.pow((u - 0.66) * 14, 2))), shade: (u) => [blend([[0, '#1b110d'], [0.32, '#5a3a26'], [0.4, '#231610'], [0.66, '#62402a'], [0.74, '#231610'], [1, '#0c0706']], u)], sides: 9, rings: 40 })),
      ...[0, 1, 2, 3, 4, 5].map((row) => tuft([[(0.10 + row * 0.07) * side, 0.86 - row * 0.05, 0.0], [(0.13 + row * 0.10) * side, 0.99 - row * 0.07, -0.02], [(0.15 + row * 0.13) * side, 1.10 - row * 0.10, -0.06]], 0.026, '#7a5236')),
    ]),
  ]),
  maw: () => limb({ path: Array.from({ length: 13 }, (_, index) => { const a = mix(-1.75, 1.75, index / 12); return [Math.sin(a) * 0.80, 0.16 + 0.10 * Math.cos(a), Math.cos(a) * 0.46] as const }), radius: (u) => 0.17 * (1 + 0.16 * Math.sin(u * 38)), shade: (u) => [blend([[0, '#0c0512'], [0.5, '#4b1f68'], [1, '#0c0512']], u), Math.min(1, Math.min(u, 1 - u) * 7)], sides: 16, rings: 60 }),
}

/** Por dentro: paladar con sus pliegues arriba y lengua abajo. Hueca, la boca era una dentadura de feria. */
const mouth = (kind: JawKind, up: boolean): BufferGeometry => {
  const wide = ARCADES[kind].wide * 0.9
  const deep = ARCADES[kind].deep * 0.92
  const flesh = (u: number): Shade => [blend(kind === 'maw' ? [[0, '#5a2a86'], [0.45, '#25093f'], [1, '#050109']] : [[0, '#8a2f3a'], [0.45, '#5a1822'], [1, '#12040a']], u), 1]
  const bed = limb({
    path: [[0, up ? 0.055 : -0.055, deep], [0, up ? 0.09 : -0.09, deep * 0.4], [0, up ? 0.10 : -0.10, -0.1], [0, up ? 0.10 : -0.10, -0.55]],
    radius: (u) => wide * roundTip(u, 0.45) * (1 + 0.03 * Math.sin(u * 70)), shade: flesh, flat: 0.16, sides: 20, rings: 40,
  })
  if (up || LOOSE_TONGUE.has(kind) || kind === 'maw' || kind === 'spider') return bed
  // La lengua del lobo cuelga un poco; la del tiburón es una almohadilla.
  const hangs = kind === 'beast' || kind === 'undead'
  const tongue = limb({
    path: hangs ? [[0, -0.05, -0.40], [0, 0.03, 0.0], [0, 0.05, deep * 0.6], [0, -0.02, deep * 1.1], [0, -0.10, deep * 1.27]] : [[0, -0.05, -0.35], [0, 0.0, 0.0], [0, -0.02, deep * 0.62]],
    radius: (u) => (hangs ? wide * 0.45 : wide * 0.5) * roundTip(1 - u, 0.22), shade: (u) => [blend(kind === 'undead' ? [[0, '#1d0f14'], [0.5, '#5b3a46'], [1, '#87606a']] : [[0, '#4a0f1a'], [0.5, '#b8414f'], [1, '#e06a72']], u)], flat: 0.30, sides: 16, rings: 30,
  })
  return join([bed, tongue])
}

/** Fondo de la boca: sin él, entre la lengua y el paladar se veía la carta de detrás. Mide 1 de alto; lo estira quien la abre. */
const throat = (kind: JawKind): BufferGeometry => {
  const disc = new CircleGeometry(1, 36)
  const edge = new Color(kind === 'maw' ? '#2c0d4a' : '#4a121b')
  const at = disc.getAttribute('position')
  const colors = new Float32Array(at.count * 3)
  // El centro es el primer vértice y se queda en negro.
  for (let index = 1; index < at.count; index += 1) colors.set([edge.r, edge.g, edge.b], index * 3)
  disc.setAttribute('color', new BufferAttribute(colors, 3))
  disc.scale(ARCADES[kind].wide * 0.98, 1, 1)
  return disc
}

const jowl = (path: readonly Point[], a: number, b: number, flat: number, stops: readonly (readonly [number, string])[]) => limb({ path, radius: (u) => mix(a, b, Math.pow(u, 0.8)) * roundTip(u, 0.16), shade: fade(stops, 0.55, 2.2), flat, sides: 20, rings: 30 })
/** Quijada: sin ella la dentadura de abajo flotaba sola. */
const CHINS: Readonly<Record<JawKind, () => BufferGeometry>> = {
  beast: () => join([
    limb({ path: [[0, -0.10, 0.60], [0, -0.17, 0.34], [0, -0.21, -0.02], [0, -0.20, -0.5]], radius: (u) => mix(0.13, 0.36, Math.pow(u, 0.8)), shade: fade([[0, '#3f3631'], [0.4, '#221d1b'], [1, '#0a0809']], 0.55, 2.2), flat: 0.62, sides: 18, rings: 24 }),
    ...pair((side) => [0, 1, 2].map((row) => limb({ path: [[(0.10 + row * 0.10) * side, -0.22, 0.30 - row * 0.14], [(0.13 + row * 0.14) * side, -0.36, 0.24 - row * 0.16], [(0.12 + row * 0.19) * side, -0.52 + row * 0.03, 0.14 - row * 0.18]], radius: (u) => 0.075 * Math.pow(1 - u, 0.8) * Math.min(1, 0.5 + u * 4), shade: () => ['#322b27'], sides: 7, rings: 12 }))),
  ]),
  saurian: () => join([
    jowl([[0, -0.13, 0.88], [0, -0.20, 0.52], [0, -0.28, 0.06], [0, -0.28, -0.6]], 0.22, 0.46, 0.56, [[0, '#d2b47c'], [0.4, '#8a6a3c'], [1, '#120c05']]),
    // Papada de placas.
    ...pair((side) => [0, 1, 2, 3].map((row) => bump([(0.09 + row * 0.085) * side, -0.36 - row * 0.012, 0.52 - row * 0.17], 0.050, '#e2cc98'))),
  ]),
  snake: () => jowl([[0, -0.05, 0.66], [0, -0.13, 0.34], [0, -0.17, -0.02], [0, -0.16, -0.6]], 0.15, 0.40, 0.36, [[0, '#a8b06a'], [0.5, '#6a7a3c'], [1, '#0c1408']]),
  shark: () => jowl([[0, -0.13, 0.56], [0, -0.20, 0.34], [0, -0.27, -0.02], [0, -0.28, -0.6]], 0.30, 0.62, 0.28, [[0, '#56646d'], [0.5, '#36434b'], [1, '#0a0f13']]),
  undead: () => join([
    // Mandíbula de hueso en herradura, mentón y cuello en tiras.
    limb({ path: [-1.55, -1.1, -0.6, 0, 0.6, 1.1, 1.55].map((a) => [Math.sin(a) * 0.35, -0.135 - 0.05 * Math.cos(a), Math.cos(a) * 0.41] as const), radius: (u) => 0.074 * (0.8 + 0.5 * Math.sin(u * Math.PI)), shade: (u) => [blend([[0, '#4f5840'], [0.5, '#a8b08a'], [1, '#4f5840']], u)], flat: 1.25, sides: 12, rings: 40 }),
    bump([0, -0.245, 0.43], 0.085, '#b5bc97'),
    limb({ path: [[0, -0.20, 0.14], [0, -0.46, 0.05], [0, -0.84, -0.05]], radius: () => 0.20, shade: (u) => [blend([[0, '#59634a'], [1, '#242a1d']], u), 1 - u * 1.05], sides: 16, rings: 18 }),
    ...pair((side) => [0, 1].map((row) => limb({ path: [[(0.05 + row * 0.09) * side, -0.26, 0.30 - row * 0.06], [(0.08 + row * 0.08) * side, -0.48, 0.26 - row * 0.06], [(0.13 + row * 0.07) * side, -0.74, 0.16]], radius: () => 0.026, shade: (u) => ['#8b9570', 1 - u * 0.9], sides: 7, rings: 14 }))),
  ]),
  toad: () => jowl([[0, -0.07, 0.60], [0, -0.20, 0.38], [0, -0.33, 0.02], [0, -0.30, -0.6]], 0.44, 0.74, 0.52, [[0, '#e0d99a'], [0.45, '#a3a35a'], [1, '#14170a']]),
  spider: () => jowl([[0, -0.08, 0.32], [0, -0.14, 0.10], [0, -0.16, -0.5]], 0.20, 0.34, 0.5, [[0, '#2c1d16'], [1, '#080504']]),
  maw: () => limb({ path: Array.from({ length: 13 }, (_, index) => { const a = mix(-1.75, 1.75, index / 12); return [Math.sin(a) * 0.80, -0.16 - 0.10 * Math.cos(a), Math.cos(a) * 0.46] as const }), radius: (u) => 0.16 * (1 + 0.16 * Math.sin(u * 41)), shade: (u) => [blend([[0, '#0c0512'], [0.5, '#45205f'], [1, '#0c0512']], u), Math.min(1, Math.min(u, 1 - u) * 7)], sides: 16, rings: 60 }),
}

/** Lenguas que salen disparadas: la bífida de las serpientes y la pegajosa de los sapos. */
const LOOSE_TONGUE: ReadonlySet<JawKind> = new Set(['snake', 'toad'])
const TONGUES: Readonly<Partial<Record<JawKind, () => BufferGeometry>>> = {
  snake: () => join([
    limb({ path: [[0, 0, 0.1], [0, 0.02, 0.5], [0, -0.06, 0.9]], radius: (u) => 0.030 - u * 0.008, shade: () => ['#c22638'], sides: 7, rings: 16 }),
    ...pair((side) => [limb({ path: [[0, -0.06, 0.9], [0.05 * side, -0.14, 1.04], [0.12 * side, -0.26, 1.12]], radius: (u) => 0.02 * (1 - u * 0.8), shade: () => ['#c22638'], sides: 6, rings: 10 })]),
  ]),
  toad: () => limb({ path: [[0, 0.02, 0.05], [0.02, 0.02, 0.5], [0.05, -0.12, 0.86], [0.08, -0.36, 1.02], [0.09, -0.52, 1.05]], radius: (u) => (u < 0.78 ? 0.085 : 0.085 + 0.065 * Math.sin(((u - 0.78) / 0.22) * Math.PI * 0.75)) * roundTip(1 - u, 0.08), shade: (u) => [blend([[0, '#7d2a3c'], [0.6, '#e0707e'], [1, '#ffb9bd']], u)], flat: 0.8, sides: 14, rings: 40 }),
}

/** Lo que cambia en el dibujo según quién muerde: la piel, el tamaño y los ojos. */
export interface JawLook {
  readonly coat: Coat; readonly shine: number; readonly size: number
  readonly eyes: readonly Point[]; readonly eyeSize: readonly [number, number]
  readonly slant?: number; readonly eyeTone?: string
  /** Pupila: en vertical la de un lagarto, tumbada la de un sapo. */
  readonly slit?: 'up' | 'flat'
}
const both = (x: number, y: number, z: number): readonly Point[] => [[-x, y, z], [x, y, z]]
export const JAW_LOOK: Readonly<Record<JawKind, JawLook>> = {
  beast: { coat: 'z', shine: 0.3, size: 0.9, eyes: both(0.19, 0.53, 0.40), eyeSize: [0.17, 0.075] },
  saurian: { coat: 'scales', shine: 0.5, size: 0.88, eyes: both(0.245, 0.565, 0.50), eyeSize: [0.155, 0.115], slant: 0.34, eyeTone: '#ffb52e', slit: 'up' },
  snake: { coat: 'scales', shine: 0.55, size: 1.0, eyes: both(0.235, 0.345, 0.46), eyeSize: [0.15, 0.085], slit: 'up' },
  shark: { coat: 'skin', shine: 0.55, size: 0.9, eyes: both(0.405, 0.405, 0.50), eyeSize: [0.050, 0.050] },
  undead: { coat: 'leather', shine: 0.25, size: 1.0, eyes: both(0.175, 0.590, 0.60), eyeSize: [0.070, 0.070], slant: 0, eyeTone: '#c6ff7a' },
  toad: { coat: 'leather', shine: 0.6, size: 0.86, eyes: both(0.42, 0.555, 0.40), eyeSize: [0.20, 0.150], slant: 0, eyeTone: '#ffc63a', slit: 'flat' },
  spider: { coat: 'x', shine: 0.35, size: 0.84, eyes: [...both(0.095, 0.600, 0.60), ...both(0.245, 0.650, 0.50), ...both(0.120, 0.735, 0.44), ...both(0.330, 0.540, 0.40)], eyeSize: [0.085, 0.085], slant: 0 },
  maw: { coat: 'leather', shine: 0.5, size: 0.9, eyes: [], eyeSize: [0, 0] },
}

export interface JawModel { readonly upper: BufferGeometry; readonly lower: BufferGeometry; readonly face: BufferGeometry; readonly chin: BufferGeometry; readonly palate: BufferGeometry; readonly bed: BufferGeometry; readonly throat: BufferGeometry; readonly tongue?: BufferGeometry }
const makers = new Map<JawKind, () => JawModel>()
export const jawModel = (kind: JawKind): JawModel => {
  let make = makers.get(kind)
  if (!make) {
    make = once(() => ({ upper: jaw(kind, true), lower: jaw(kind, false), face: FACES[kind](), chin: CHINS[kind](), palate: mouth(kind, true), bed: mouth(kind, false), throat: throat(kind), tongue: TONGUES[kind]?.() }))
    makers.set(kind, make)
  }
  return make()
}
