import { BufferAttribute, BufferGeometry, Color } from 'three'
import type { CardDefinition } from '../game'
import { blend, join, limb, mix, once, type Point } from './weaponModels'

/**
 * La garra de un ave de presa, con sus alas. Antes las águilas, los halcones y el
 * Roc golpeaban con la misma zarpa peluda que un oso, y el propietario la marcó
 * para rehacer (1 ene.): un ave coge con tres dedos de escamas delante y uno
 * detrás, acabados en garfios.
 *
 * Todo va en gris claro y se tiñe al usarlo: la misma ala es la del cóndor y la
 * del halcón de las campanas. Pata y dedos apuntan a +X, como el resto de
 * modelos, con Z hacia quien juega.
 */

interface Plume {
  readonly long: number; readonly wide: number
  readonly at: Point
  /** Hacia dónde apunta la punta, en el plano de la pantalla. */
  readonly turn: number
  /** Franjas oscuras que la cruzan y cuánto se estrecha hacia la punta, como los dedos del ala. */
  readonly bars?: number; readonly finger?: number
  readonly dark?: string; readonly light?: string
  readonly bend?: number
}

const ink = new Color()
/** Columnas de una pluma: los dos bordes, las barbas y el cañón, que va claro y estrecho. */
const ACROSS = [-1, -0.55, -0.11, -0.045, 0.045, 0.11, 0.55, 1] as const
const ROWS = 12
/** Una pluma suelta, plana y con cañón. También son las que cuelgan de arcos y lanzas (ver archery.ts). */
export const plume = ({ long, wide, at, turn, bars = 0, finger = 0, dark = '#4a4a4a', light = '#dcdcdc', bend = 0.06 }: Plume): BufferGeometry => {
  const points = (ROWS + 1) * ACROSS.length
  const position = new Float32Array(points * 3)
  const color = new Float32Array(points * 4)
  const index: number[] = []
  const c = Math.cos(turn), s = Math.sin(turn)
  for (let row = 0; row <= ROWS; row += 1) {
    const u = row / ROWS
    const slim = 1 - finger * Math.max(0, Math.min(1, (u - 0.42) / 0.16))
    const half = wide * Math.pow(Math.sin(Math.PI * mix(0.05, 0.965, Math.pow(u, 0.85))), 0.5) * slim
    const band = bars && Math.sin(u * bars * Math.PI * 2) > 0.1 ? 0.42 : 1
    ACROSS.forEach((v, column) => {
      const k = row * ACROSS.length + column
      // La barba de delante es más estrecha que la de atrás, como en una pluma de verdad.
      const x = u * long - Math.abs(v) * half * 0.35, y = v * half * (v > 0 ? 0.74 : 1) - bend * long * u * u
      position.set([at[0] + x * c - y * s, at[1] + x * s + y * c, at[2] - Math.abs(v) * half * 0.30 + 0.05 * long * Math.sin(u * Math.PI)], k * 3)
      const shaft = Math.abs(v) < 0.1
      ink.set(blend([[0, dark], [0.24, light], [0.66, light], [0.9, dark], [1, dark]], u)).multiplyScalar(shaft ? 1.1 : band * (Math.abs(v) > 0.9 ? 1.25 : 0.78))
      if (shaft) ink.lerp(new Color('#ffffff'), 0.35)
      color.set([ink.r, ink.g, ink.b, 1], k * 4)
      if (row < ROWS && column < ACROSS.length - 1) index.push(k, k + ACROSS.length, k + 1, k + 1, k + ACROSS.length, k + ACROSS.length + 1)
    })
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('color', new BufferAttribute(color, 4))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** Hombro, codo, muñeca y punta de la mano: de ahí cuelgan las plumas. */
const ARM: readonly Point[] = [[0, 0, 0], [0.42, 0.25, 0], [0.96, 0.30, 0], [1.28, 0.08, 0]]
const along = (t: number): Point => {
  const at = Math.max(0, Math.min(2.9999, t * 3)), i = Math.floor(at), f = at - i
  const a = ARM[i]!, b = ARM[i + 1]!
  return [mix(a[0], b[0], f), mix(a[1], b[1], f), 0]
}
/** Las de la punta se abren como dedos; las de dentro caen rectas. */
const hang = (t: number) => t < 0.67 ? mix(-1.86, -1.38, t / 0.67) : mix(-1.38, -0.10, Math.pow((t - 0.67) / 0.33, 1.15))

/** Ala abierta hacia +X: remeras, secundarias y dos filas de coberteras encima. */
export const wingModel = once(() => join([
  ...Array.from({ length: 10 }, (_, index) => { const k = index / 9, t = mix(1, 0.69, k); const [x, y] = along(t); return plume({ long: 1.06 - Math.abs(k - 0.25) * 0.36, wide: 0.088, at: [x, y, -0.05 - index * 0.006], turn: hang(t), bars: 3.5, finger: 0.42 * (1 - k * 0.8), bend: 0.10, dark: '#1e1e1e', light: '#a8a8a8' }) }),
  ...Array.from({ length: 10 }, (_, index) => { const t = mix(0.66, 0.34, index / 9); const [x, y] = along(t); return plume({ long: mix(0.74, 0.62, index / 9), wide: 0.088, at: [x, y, -0.11 - index * 0.006], turn: hang(t), bars: 3, dark: '#2c2c2c', light: '#c2c2c2' }) }),
  ...Array.from({ length: 6 }, (_, index) => { const t = mix(0.31, 0.02, index / 5); const [x, y] = along(t); return plume({ long: mix(0.60, 0.42, index / 5), wide: 0.092, at: [x, y, -0.17 - index * 0.006], turn: hang(t), bars: 2.5, dark: '#2c2c2c', light: '#c2c2c2' }) }),
  ...Array.from({ length: 17 }, (_, index) => { const t = mix(0.98, 0.03, index / 16); const [x, y] = along(t); return plume({ long: 0.36, wide: 0.066, at: [x, y + 0.01, 0.00 - index * 0.002], turn: hang(t) + 0.05, dark: '#4a4a4a', light: '#d6d6d6' }) }),
  ...Array.from({ length: 19 }, (_, index) => { const t = mix(0.96, 0.03, index / 18); const [x, y] = along(t); return plume({ long: 0.20, wide: 0.052, at: [x, y + 0.02, 0.05 - index * 0.002], turn: hang(t) + 0.10, dark: '#7c7c7c', light: '#ffffff' }) }),
  limb({ path: ARM.map(([x, y]) => [x, y + 0.02, 0.04] as const), radius: (u) => mix(0.085, 0.028, u), shade: (u) => [blend([[0, '#8c8c8c'], [0.6, '#c8c8c8'], [1, '#7a7a7a']], u)], flat: 0.7, sides: 10, rings: 30 }),
]))

/** Muslo emplumado: se pierde hacia arriba, donde estaría el cuerpo, y acaba en calzas sobre la pata. */
export const thighModel = once(() => join([
  limb({ path: [[-2.05, 0, -0.10], [-1.55, 0, 0], [-1.10, 0, 0.04], [-0.70, 0, 0.05]], radius: (u) => mix(0.42, 0.135, Math.pow(u, 0.8)), shade: (u) => [blend([[0, '#3a3a3a'], [0.5, '#8a8a8a'], [1, '#b0b0b0']], u), Math.min(1, u * 2.4)], flat: 0.8, sides: 18, rings: 26 }),
  ...[-1.62, -1.36, -1.12, -0.90, -0.72].flatMap((x, row) => Array.from({ length: 6 }, (_, index) => {
    const side = (index - 2.5) / 2.5, spread = mix(0.30, 0.11, row / 4)
    return plume({ long: mix(0.44, 0.34, row / 4), wide: mix(0.085, 0.055, row / 4), at: [x, side * spread, 0.10 + 0.10 * (1 - side * side) - row * 0.006], turn: side * mix(0.24, 0.16, row / 4), dark: '#5c5c5c', light: index % 2 ? '#e6e6e6' : '#c6c6c6', bend: 0 })
  })),
]))

/** Escudos de la pata: uno claro y su junta oscura, de arriba abajo. */
const scute = (u: number, count: number) => { const f = (u * count) % 1; return f < 0.14 ? '#a8966f' : blend([[0.14, '#dccfae'], [0.5, '#f6ecd2'], [1, '#cdbd96']], f) }
const ridged = (u: number, count: number) => 1 - 0.06 * Math.max(0, 1 - ((u * count) % 1) / 0.25)
/** Pata de escamas, con el nudo del que salen los dedos. */
export const shankModel = once(() => join([
  limb({ path: [[-0.92, 0, 0.02], [-0.55, 0, 0.05], [-0.20, 0, 0.06], [0.01, 0, 0.05]], radius: (u) => (0.070 + 0.022 * Math.pow(u, 3)) * ridged(u, 21), shade: (u) => [scute(u, 21)], flat: 0.9, sides: 14, rings: 168 }),
  limb({ path: [[-0.07, 0, 0.05], [0, 0, 0.06], [0.07, 0, 0.05]], radius: (u) => 0.100 * Math.sqrt(Math.sin(Math.PI * mix(0.10, 0.90, u))), shade: () => ['#e2d5b6'], sides: 14, rings: 14 }),
]))

/** Un dedo con sus nudillos y su garfio. `hook` tuerce la uña hacia dentro, que es como agarran. */
const digit = (reach: number, thick: number, claw: number, hook: number) => join([
  limb({
    path: [[0, 0, 0.045], [reach * 0.36, 0, 0.115], [reach * 0.74, 0, 0.105], [reach, hook * 0.06, 0.050]],
    radius: (u) => thick * (1.06 - 0.24 * u) * (1 + 0.24 * Math.pow(Math.abs(Math.sin(u * Math.PI * 2.5 + 0.5)), 3)) * ridged(u, 15), shade: (u) => [scute(u, 15)], flat: 0.9, sides: 14, rings: 120,
  }),
  limb({
    path: [[reach * 0.90, hook * 0.04, 0.066], [reach + claw * 0.42, hook * 0.10, 0.100], [reach + claw * 0.86, hook * 0.50, 0.050], [reach + claw, hook, -0.055]],
    radius: (u) => thick * 0.86 * Math.pow(1 - u, 0.66), shade: (u) => [blend([[0, '#8a7350'], [0.14, '#4a382a'], [0.45, '#1c1410'], [0.82, '#3a2c22'], [1, '#fff4dc']], u)], flat: 0.82, sides: 12, rings: 34,
  }),
])
/** Dedo de delante, el mismo en espejo y el de atrás, que es el que mata: más corto y con la uña más larga. */
export const toeModels = once(() => [digit(0.27, 0.050, 0.205, 0.085), digit(0.31, 0.054, 0.215, 0.03), digit(0.27, 0.050, 0.205, -0.085), digit(0.17, 0.056, 0.25, 0.07)] as const)
/** Hacia dónde sale cada dedo, medido desde el de en medio. */
export const TOE_SPLAY = [0.86, 0.02, -0.84, 2.62] as const

/** Una pluma suelta, centrada: las que quedan flotando. */
export const looseFeatherModel = once(() => plume({ long: 0.34, wide: 0.050, at: [-0.17, 0, 0], turn: 0, bars: 3, bend: 0.16 }))

/** De qué color es cada ave: el plumaje y la pata, copiados de su ilustración. */
export interface Plumage {
  readonly coat: string; readonly foot: string
  /** Luz propia: el halcón de fuego arde. */
  readonly glow?: number
}
const PLUMES: readonly (readonly [RegExp, Plumage])[] = [
  [/halcon-de-fuego/, { coat: '#17943a', foot: '#8ad876', glow: 1 }],
  [/genios-ave-roc/, { coat: '#3f49b8', foot: '#9a7fb8' }],
  [/condor/, { coat: '#39505f', foot: '#b5ac98' }],
  [/buitre/, { coat: '#8f6c48', foot: '#b37f58' }],
  [/simurgh/, { coat: '#bd6226', foot: '#cf9a4c' }],
  [/garuda/, { coat: '#f0a72e', foot: '#ffc64a', glow: 0.7 }],
  [/anzu/, { coat: '#7c879c', foot: '#a3997c' }],
  [/aguila-de-pohjola/, { coat: '#744838', foot: '#a87c48' }],
  [/roc-/, { coat: '#936638', foot: '#cf9c48' }],
  [/halcon-de-las-campanas/, { coat: '#d99f6c', foot: '#f0ae26' }],
  [/cascada/, { coat: '#a8986a', foot: '#f0b426' }],
  [/halcon/, { coat: '#a8622c', foot: '#f0ae26' }],
  [/grifo/, { coat: '#b07f34', foot: '#e8a92e' }],
]
/** Águila parda de patas amarillas. */
const EAGLE: Plumage = { coat: '#7d5f3c', foot: '#eda926' }
export const plumageFor = (card: Pick<CardDefinition, 'id'> | undefined): Plumage => PLUMES.find(([name]) => name.test(card?.id ?? ''))?.[1] ?? EAGLE
