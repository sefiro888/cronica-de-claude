import { BufferAttribute, BufferGeometry, Color, TorusGeometry } from 'three'
import type { CardDefinition, FactionId } from '../game'
import { assemble, plate } from './armoury'
import { plume } from './birdModels'
import type { ElementKind } from './elements'
import { blend, limb, mix, once, type Point } from './weaponModels'

/**
 * Arcos, ballestas, flechas y lanzas. El propietario marcó la flecha para rehacer
 * (1 ene.): era un palito claro y el arco, del color de la carta, no se veía.
 * Ahora cada pueblo lleva el suyo, copiado de la ilustración de sus arqueros: la
 * rama viva del bosque, el arco de cuerno de Samsara, la ballesta de la Muralla.
 *
 * El arco tiene la empuñadura en el origen y dispara hacia +X; la flecha y la
 * lanza van de la cola a la punta, que queda en el origen.
 */
type Pair = readonly [string, string]
export type BowKind = 'recurve' | 'long' | 'horn' | 'crossbow'
export type HeadKind = 'broad' | 'leaf' | 'bodkin' | 'crescent' | 'thorn' | 'ice' | 'bone' | 'obsidian' | 'flint'
type VaneKind = 'feather' | 'leaf' | 'plume' | 'bolt'
type BowCharm = 'feathers' | 'leaves' | 'spikes' | 'ice' | 'moons' | 'tassel'

interface BowLook {
  readonly kind: BowKind
  /** Puntas, palas y centro. */
  readonly wood: readonly [string, string, string]
  readonly grip: Pair; readonly metal: string
  /** Segundo color de las palas, en franjas. */
  readonly stripes?: string
  readonly charm?: BowCharm; readonly charmTone?: Pair
}
interface ArrowLook {
  readonly shaft: Pair; readonly head: HeadKind
  /** Cara y filo de la punta. */
  readonly metal: Pair
  readonly wrap: Pair
  readonly vane: VaneKind; readonly plumage: Pair
}
export interface Archery {
  readonly bow: BowLook; readonly arrow: ArrowLook
  /** Color del destello, de la estela y de las chispas que se juntan al tensar. */
  readonly spark: string
  /** Lo que desata además al clavarse. */
  readonly temper?: ElementKind
  /** Va envuelta en llamas. */
  readonly blaze?: boolean
}

const QUIVERS = {
  // Jinetes de la llanura: arco compuesto con puntas de asta.
  llanura: {
    bow: { kind: 'recurve', wood: ['#efe0ba', '#7a4622', '#a5652f'], grip: ['#351d10', '#7c4c28'], metal: '#e0b558', charm: 'feathers', charmTone: ['#6a2414', '#f0dcae'] },
    arrow: { shaft: ['#8a5a30', '#d0a468'], head: 'broad', metal: ['#a7b2bb', '#ffffff'], wrap: ['#8c2f18', '#e0b558'], vane: 'feather', plumage: ['#d4501f', '#4a1c10'] }, spark: '#ffc46a',
  },
  // El de la luna afila puntas de media luna.
  luna: {
    bow: { kind: 'recurve', wood: ['#f6faff', '#4f6296', '#93a9dc'], grip: ['#172242', '#8ea6dc'], metal: '#eef4ff', charm: 'moons', charmTone: ['#c4d6ff', '#ffffff'] },
    arrow: { shaft: ['#8d97b6', '#e6ecfa'], head: 'crescent', metal: ['#c6d8ff', '#ffffff'], wrap: ['#2c437e', '#eef4ff'], vane: 'feather', plumage: ['#c3d3ff', '#3c4f8a'] }, spark: '#cfe0ff',
  },
  // El señor de las llanuras, de ébano y oro.
  khan: {
    bow: { kind: 'recurve', wood: ['#f6cf66', '#33201a', '#6e4526'], grip: ['#170d09', '#a87c30'], metal: '#f6cf66', stripes: '#8a6426', charm: 'feathers', charmTone: ['#1a181b', '#d6ccba'] },
    arrow: { shaft: ['#3e2617', '#8a5a34'], head: 'broad', metal: ['#8d969e', '#ffffff'], wrap: ['#f6cf66', '#8c2a1a'], vane: 'feather', plumage: ['#332c30', '#d6ccba'] }, spark: '#ffd27a',
  },
  // Rama viva: le brotan hojas y la punta es una espina.
  bosque: {
    bow: { kind: 'long', wood: ['#a5c866', '#4f3b20', '#75592f'], grip: ['#2c481b', '#84b44a'], metal: '#c2ea78', charm: 'leaves', charmTone: ['#4a8f2d', '#cdf58a'] },
    arrow: { shaft: ['#5f4726', '#9c7c46'], head: 'thorn', metal: ['#3f7a2c', '#dcff9c'], wrap: ['#3f6a24', '#b2e268'], vane: 'leaf', plumage: ['#4f9a30', '#d0f58a'] }, spark: '#b8ff7a', temper: 'nature',
  },
  // Orcos: hierro, hueso y cuero negro.
  colmillo: {
    bow: { kind: 'recurve', wood: ['#e4d9ba', '#2d2624', '#4d4039'], grip: ['#171110', '#664c3a'], metal: '#9ca1a6', charm: 'spikes', charmTone: ['#b9ab8a', '#fff6de'] },
    arrow: { shaft: ['#3c2d20', '#77593c'], head: 'bone', metal: ['#d4c9ac', '#fffaea'], wrap: ['#8a1f15', '#2a1a14'], vane: 'feather', plumage: ['#2a2629', '#7a2018'] }, spark: '#ff9a5a',
  },
  nilo: {
    bow: { kind: 'recurve', wood: ['#ffe28c', '#4a2c14', '#c9953a'], grip: ['#173a66', '#f0c458'], metal: '#ffe28c', stripes: '#d6a13c' },
    arrow: { shaft: ['#c79a4e', '#f6dfa0'], head: 'leaf', metal: ['#dba83e', '#fff6d0'], wrap: ['#1c4f88', '#ffe28c'], vane: 'feather', plumage: ['#fbf6e6', '#2a62a0'] }, spark: '#ffe08a',
  },
  hielo: {
    bow: { kind: 'long', wood: ['#e0f7ff', '#3f3c44', '#68646c'], grip: ['#1e242c', '#93a6b6'], metal: '#a8e0ff', charm: 'ice', charmTone: ['#7fd0ff', '#f4fdff'] },
    arrow: { shaft: ['#4f4c52', '#9c9aa2'], head: 'ice', metal: ['#86d4ff', '#ffffff'], wrap: ['#28506f', '#d2f1ff'], vane: 'feather', plumage: ['#f1f8fb', '#7d98ac'] }, spark: '#a8e6ff', temper: 'frost',
  },
  // Asta de búfalo ceñida con oro.
  cuerno: {
    bow: { kind: 'horn', wood: ['#3a2417', '#f1dfb8', '#7c3c1c'], grip: ['#7a3418', '#f0c258'], metal: '#f7c650', stripes: '#cda972' },
    arrow: { shaft: ['#8a4a24', '#d08c42'], head: 'broad', metal: ['#e4ad40', '#fff4c8'], wrap: ['#1f7a5a', '#f7c650'], vane: 'feather', plumage: ['#ff8a2a', '#1f7a5a'] }, spark: '#ffc060',
  },
  brahma: {
    bow: { kind: 'horn', wood: ['#fff0b4', '#e8a52c', '#b2601a'], grip: ['#8c2c10', '#ffd868'], metal: '#fff0b4', stripes: '#ffd868' },
    arrow: { shaft: ['#e0921e', '#ffe694'], head: 'broad', metal: ['#ffc63e', '#fffde8'], wrap: ['#ff6a1a', '#fff2b8'], vane: 'feather', plumage: ['#fff0c0', '#f0901c'] }, spark: '#ffb23c', temper: 'fire', blaze: true,
  },
  // Ballesta de la Muralla, con su borla roja.
  muralla: {
    bow: { kind: 'crossbow', wood: ['#d9dfe3', '#7f8a93', '#4a3322'], grip: ['#4a3322', '#7d5836'], metal: '#c9a95e', charm: 'tassel', charmTone: ['#7e1a12', '#e8392a'] },
    arrow: { shaft: ['#5a3e26', '#a57e48'], head: 'bodkin', metal: ['#8d969e', '#ffffff'], wrap: ['#b32b1e', '#f0c858'], vane: 'bolt', plumage: ['#d8382a', '#5a1812'] }, spark: '#8ff0c8',
  },
  // Ballesta enana: verga de acero y virote macizo.
  acero: {
    bow: { kind: 'crossbow', wood: ['#f2d27c', '#b9c5ce', '#5c3a20'], grip: ['#5c3a20', '#8c5c34'], metal: '#f0c256' },
    arrow: { shaft: ['#6e757d', '#c4ced6'], head: 'bodkin', metal: ['#c8d2da', '#ffffff'], wrap: ['#f0c256', '#8a5a1c'], vane: 'bolt', plumage: ['#e8b04a', '#7a4a14'] }, spark: '#ffd27a',
  },
  heleno: {
    bow: { kind: 'recurve', wood: ['#f8e6bc', '#a8733a', '#d3a066'], grip: ['#1f3f8a', '#f0ca58'], metal: '#f0ca58' },
    arrow: { shaft: ['#a8783c', '#e6c088'], head: 'leaf', metal: ['#c98c3e', '#ffecba'], wrap: ['#1f3f8a', '#f0ca58'], vane: 'feather', plumage: ['#fafaf6', '#2c58bc'] }, spark: '#ffeaa0',
  },
  // Turquesa, oro y plumas de guacamayo.
  chinampa: {
    bow: { kind: 'long', wood: ['#f8ca54', '#1fa39c', '#d0361f'], grip: ['#7a1c10', '#f8ca54'], metal: '#f8ca54', stripes: '#c8321e', charm: 'feathers', charmTone: ['#b81c12', '#ff6a3a'] },
    arrow: { shaft: ['#8a5a2c', '#d0a25a'], head: 'obsidian', metal: ['#1b2230', '#b4cdf2'], wrap: ['#d8281c', '#2fc4bc'], vane: 'plume', plumage: ['#c4200f', '#ff7a3a'] }, spark: '#6ff0e4',
  },
  // Abedul del norte.
  abedul: {
    bow: { kind: 'long', wood: ['#f2ebdc', '#5a4534', '#86694e'], grip: ['#7a2a1c', '#d4c49c'], metal: '#b4b4ac', charm: 'feathers', charmTone: ['#5c5248', '#e6dece'] },
    arrow: { shaft: ['#a89a84', '#f0e8d8'], head: 'leaf', metal: ['#7d8894', '#f2f7fa'], wrap: ['#8a2f1f', '#f0e8d8'], vane: 'feather', plumage: ['#9c8870', '#f4ecdc'] }, spark: '#ffd9a0',
  },
  jungla: {
    bow: { kind: 'recurve', wood: ['#e2cfa4', '#6e5230', '#94724a'], grip: ['#46562a', '#c0a262'], metal: '#c0a878', charm: 'feathers', charmTone: ['#3f5c24', '#d8c070'] },
    arrow: { shaft: ['#7a6038', '#c09e62'], head: 'flint', metal: ['#7d776e', '#ece8dc'], wrap: ['#5a3c1c', '#d0b888'], vane: 'feather', plumage: ['#a8834c', '#2c2418'] }, spark: '#ffd070',
  },
} as const satisfies Record<string, Archery>

const NAMED_QUIVER: readonly (readonly [keyof typeof QUIVERS, RegExp])[] = [['luna', /luna/], ['khan', /senor-de-las-grandes-llanuras/], ['brahma', /brahma/]]
const PEOPLE_QUIVER: Readonly<Partial<Record<FactionId, keyof typeof QUIVERS>>> = {
  centauros: 'llanura', nature: 'bosque', orcos: 'colmillo', duna: 'nilo', fimbul: 'hielo', samsara: 'cuerno', jade: 'muralla', enanos: 'acero', olimpo: 'heleno',
  sol: 'chinampa', kalevala: 'abedul', bestiario: 'jungla', hongos: 'bosque', licantropos: 'jungla', goblins: 'colmillo', tercios: 'acero', forja: 'acero', genios: 'cuerno', alba: 'abedul', order: 'heleno',
}
type Shooter = Pick<CardDefinition, 'id' | 'faction'>
export const archeryFor = (shooter: Shooter | undefined): Archery =>
  QUIVERS[(shooter && (NAMED_QUIVER.find(([, words]) => words.test(shooter.id))?.[0] ?? PEOPLE_QUIVER[shooter.faction])) ?? 'llanura']

/** Franjas de dos colores entre dos puntos del astil. */
interface Wrap { readonly from: number; readonly to: number; readonly turns?: number }
const rod = (from: number, to: number, radius: number, [dark, light]: Pair, [a, b]: Pair, wraps: readonly Wrap[], swell = 0.22) => {
  const inside = (x: number) => wraps.find((wrap) => x >= wrap.from && x <= wrap.to)
  return limb({
    path: [[from, 0, 0], [mix(from, to, 0.5), 0, 0.0001], [to, 0, 0]], sides: 10, rings: 90,
    radius: (u) => radius * (inside(mix(from, to, u)) ? 1 + swell : 1),
    shade: (u) => {
      const x = mix(from, to, u), wrap = inside(x)
      if (wrap) return [Math.floor(((x - wrap.from) / (wrap.to - wrap.from)) * (wrap.turns ?? 5)) % 2 ? b : a]
      return [blend([[0, dark], [1, light]], 0.5 + 0.35 * Math.sin(x * 21) + 0.15 * Math.sin(x * 57))]
    },
  })
}
/** Nervio a las dos caras de una hoja: sin él parecía recortada en cartón. */
const ridge = (from: number, to: number, color: string, high = 0.02) => [1, -1].map((side) => limb({
  path: [[from, 0, high * side], [mix(from, to, 0.5), 0, high * side], [to, 0, high * 0.3 * side]], radius: (u) => 0.011 * (1 - u * 0.8), shade: () => [color], flat: 0.6, sides: 6, rings: 8,
}))

const HEADS: Readonly<Record<HeadKind, (metal: Pair) => readonly BufferGeometry[]>> = {
  broad: ([face, edge]) => [plate('M.03,0 Q-.07,.052 -.225,.112 L-.160,.026 L-.160,-.026 L-.225,-.112 Q-.07,-.052 .03,0 Z', face, edge, { thick: 0.014, bevel: 0.016 }), ...ridge(-0.19, 0, '#56616b')],
  leaf: ([face, edge]) => [plate('M.03,0 Q-.05,.072 -.130,.070 Q-.190,.060 -.235,.020 L-.235,-.020 Q-.190,-.060 -.130,-.070 Q-.05,-.072 .03,0 Z', face, edge, { thick: 0.014, bevel: 0.016 }), ...ridge(-0.24, 0, '#7a5a26')],
  bodkin: ([face, edge]) => [limb({ path: [[-0.26, 0, 0], [-0.13, 0, 0.0001], [0.03, 0, 0]], radius: (u) => u < 0.28 ? mix(0.026, 0.066, u / 0.28) : 0.066 * Math.pow((1 - u) / 0.72, 0.85), shade: (u) => [blend([[0, face], [0.3, edge], [0.5, face], [1, edge]], u)], sides: 4, rings: 26 })],
  // Dos cuernos hacia delante.
  crescent: ([face, edge]) => [plate('M.055,.150 Q-.075,.105 -.080,0 Q-.075,-.105 .055,-.150 Q-.105,-.160 -.160,-.045 L-.215,-.020 L-.215,.020 L-.160,.045 Q-.105,.160 .055,.150 Z', face, edge, { thick: 0.014, bevel: 0.016 })],
  thorn: ([face, edge]) => [
    limb({ path: [[-0.27, 0, 0], [-0.13, 0.008, 0], [0.03, 0, 0]], radius: (u) => 0.056 * Math.pow(1 - u, 0.72) * Math.min(1, 0.5 + u * 5), shade: (u) => [blend([[0, '#4a3a1c'], [0.3, face], [1, edge]], u)], sides: 9, rings: 24 }),
    ...[1, -1].map((side) => limb({ path: [[-0.20, 0.03 * side, 0], [-0.22, 0.085 * side, 0], [-0.27, 0.125 * side, 0]], radius: (u) => 0.022 * (1 - u), shade: (u) => [blend([[0, face], [1, edge]], u)], sides: 7, rings: 10 })),
  ],
  ice: ([face, edge]) => [[0, 0, 0.06, 0.32], [1, 0.34, 0.032, 0.17], [-1, -0.34, 0.032, 0.17]].map(([side, turn, wide, long]) => {
    const back = -0.28 + (side ? 0.03 : 0), c = Math.cos(turn!), s = Math.sin(turn!)
    return limb({ path: [[back, side! * 0.02, 0], [back + long! * 0.5 * c, side! * 0.02 + long! * 0.5 * s, 0.0001], [back + long! * c, side! * 0.02 + long! * s, 0]], radius: (u) => wide! * (u < 0.34 ? mix(0.45, 1, u / 0.34) : Math.pow((1 - u) / 0.66, 0.9)), shade: (u) => [blend([[0, face], [0.45, edge], [0.7, face], [1, edge]], u)], sides: 5, rings: 18 })
  }),
  bone: ([face, edge]) => [plate('M.04,0 L-.06,.050 L-.078,.032 L-.135,.084 L-.150,.048 L-.235,.118 L-.185,.022 L-.185,-.022 L-.235,-.118 L-.150,-.048 L-.135,-.084 L-.078,-.032 L-.06,-.050 Z', face, edge, { thick: 0.018, bevel: 0.016 }), ...ridge(-0.2, 0, '#8a7b5c')],
  obsidian: ([face, edge]) => [plate('M.04,0 L-.045,.046 L-.066,.040 L-.115,.076 L-.137,.068 L-.215,.100 L-.180,.022 L-.180,-.022 L-.215,-.100 L-.137,-.068 L-.115,-.076 L-.066,-.040 L-.045,-.046 Z', face, edge, { thick: 0.016, bevel: 0.022 })],
  flint: ([face, edge]) => [plate('M.03,0 L-.035,.050 L-.090,.066 L-.120,.082 L-.190,.074 L-.215,.022 L-.215,-.022 L-.180,-.070 L-.130,-.082 L-.080,-.060 L-.030,-.044 Z', face, edge, { thick: 0.020, bevel: 0.020 })],
}

const ink = new Color()
/** Faldón que sale del astil hacia un lado: las barbas de una pluma recortada, una hoja o una aleta de virote. */
const vane = (angle: number, from: number, to: number, sweep: number, high: (u: number) => number, tint: (u: number, v: number) => string, rows = 26): BufferGeometry => {
  const columns = 5
  const position = new Float32Array(rows * columns * 3)
  const color = new Float32Array(rows * columns * 4)
  const index: number[] = []
  for (let i = 0; i < rows; i += 1) for (let j = 0; j < columns; j += 1) {
    const u = i / (rows - 1), v = j / (columns - 1), k = i * columns + j
    const far = 0.016 + high(u) * v
    position.set([mix(from, to, u) - sweep * v, Math.sin(angle) * far, Math.cos(angle) * far], k * 3)
    ink.set(tint(u, v))
    color.set([ink.r, ink.g, ink.b, 1], k * 4)
    if (i < rows - 1 && j < columns - 1) index.push(k, k + columns, k + 1, k + 1, k + columns, k + columns + 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('color', new BufferAttribute(color, 4))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
/** Arriba, abajo y hacia quien juega: de frente se ven las dos grandes. */
const AROUND = [Math.PI / 2, -Math.PI / 2, 0] as const
const VANES: Readonly<Record<VaneKind, (plumage: Pair) => readonly BufferGeometry[]>> = {
  // Alta por detrás y afilada hacia delante, con las barbas abiertas en dos sitios.
  feather: ([main, bar]) => AROUND.map((angle) => vane(angle, -0.95, -0.64, 0.055,
    (u) => 0.112 * Math.pow(1 - u, 0.5) * Math.min(1, u * 7 + 0.42) * (1 - 0.34 * Math.exp(-Math.pow((u - 0.30) / 0.025, 2)) - 0.30 * Math.exp(-Math.pow((u - 0.58) / 0.025, 2))),
    (u, v) => v < 0.1 ? '#f6ead2' : Math.sin(u * 20 + v * 2.4) > 0.35 ? bar : blend([[0, main], [0.7, main], [1, '#ffffff']], v * 0.9))),
  leaf: ([main, edge]) => AROUND.map((angle) => vane(angle, -1.02, -0.66, 0.10, (u) => 0.135 * Math.pow(Math.sin(Math.PI * mix(0.06, 0.98, u)), 0.8), (u, v) => v < 0.1 || Math.abs(((u * 7 + v * 1.6) % 1) - 0.5) < 0.09 ? edge : blend([[0, main], [0.75, main], [1, edge]], v))),
  plume: ([main, light]) => [
    ...[0.17, -0.17, 0.02].map((lean, index) => plume({ long: 0.58 - index * 0.04, wide: 0.062, at: [-0.70, 0.018 * Math.sign(lean), 0.02 * index], turn: Math.PI + lean, dark: main, light, bend: lean * 0.5 })),
    ...AROUND.slice(0, 2).map((angle) => vane(angle, -0.94, -0.66, 0.05, (u) => 0.075 * Math.pow(1 - u, 0.5) * Math.min(1, u * 7 + 0.42), (_, v) => v < 0.1 ? '#f6ead2' : '#1fa85a')),
  ],
  bolt: ([main, dark]) => AROUND.map((angle) => vane(angle, -0.96, -0.66, 0.03, (u) => 0.078 * Math.min(1, (1 - u) * 3.2) * Math.min(1, u * 9 + 0.5), (u, v) => v > 0.85 || Math.abs(u - 0.5) < 0.03 ? dark : main, 16)),
}

const arrows = new Map<ArrowLook, BufferGeometry>()
/** Flecha entera: muesca en -1 y punta en el origen. */
export const arrowOf = (look: ArrowLook): BufferGeometry => {
  let made = arrows.get(look)
  if (!made) {
    const stout = look.vane === 'bolt' ? 0.030 : 0.0215
    made = assemble(
      rod(-0.985, -0.15, stout, look.shaft, look.wrap, [{ from: -0.66, to: -0.60, turns: 4 }, { from: -0.985, to: -0.955, turns: 1 }, { from: -0.27, to: -0.15, turns: 7 }]),
      // Culatín con su muesca: dos labios entre los que entra la cuerda.
      ...[1, -1].map((side) => limb({ path: [[-0.97, 0.010 * side, 0], [-1.0, 0.017 * side, 0], [-1.03, 0.020 * side, 0]], radius: () => 0.011, shade: () => ['#f2e6ca'], sides: 6, rings: 4 })),
      ...HEADS[look.head](look.metal), ...VANES[look.vane](look.plumage),
    )
    arrows.set(look, made)
  }
  return made
}

interface BowCurve {
  /** Media pala, de la empuñadura a la punta. */
  readonly half: readonly (readonly [number, number])[]
  /** Donde se ata la cuerda. */
  readonly tip: readonly [number, number]
  readonly thick: number
  /** Cuánto se echa atrás la cuerda al tensar. */
  readonly draw: number
}
export const BOW_CURVES: Readonly<Record<BowKind, BowCurve>> = {
  recurve: { half: [[0.050, 0.10], [0.015, 0.30], [-0.110, 0.50], [-0.215, 0.62], [-0.205, 0.72], [-0.095, 0.80]], tip: [-0.218, 0.665], thick: 0.046, draw: 0.48 },
  long: { half: [[0.060, 0.12], [0.040, 0.36], [-0.045, 0.60], [-0.165, 0.80], [-0.235, 0.88]], tip: [-0.222, 0.865], thick: 0.043, draw: 0.50 },
  horn: { half: [[0.015, 0.08], [0.105, 0.21], [0.085, 0.40], [-0.060, 0.55], [-0.205, 0.61], [-0.255, 0.70], [-0.180, 0.83]], tip: [-0.250, 0.685], thick: 0.058, draw: 0.46 },
  crossbow: { half: [[0.020, 0.10], [0.000, 0.26], [-0.070, 0.43], [-0.170, 0.56], [-0.150, 0.62]], tip: [-0.170, 0.565], thick: 0.046, draw: 0.30 },
}

/** Punto de la pala a una altura dada, para colgarle hojas, púas o cristales. */
const onLimb = (kind: BowKind, y: number): readonly [number, number] => {
  const { half } = BOW_CURVES[kind], high = Math.abs(y)
  const i = Math.max(1, half.findIndex(([, top]) => top >= high)), [x0, y0] = half[i - 1]!, [x1, y1] = half[i]!
  return [mix(x0, x1, (high - y0) / (y1 - y0)), y]
}
const leafPlate = (long: number, wide: number, [face, edge]: Pair, turn: number, at: Point) =>
  plate(`M0,0 Q${long * 0.35},${wide} ${long},0 Q${long * 0.35},${-wide} 0,0 Z`, face, edge, { thick: 0.008, bevel: 0.010 }).rotateZ(turn).translate(at[0], at[1], at[2])

const CHARMS: Readonly<Record<BowCharm, (kind: BowKind, tone: Pair) => readonly BufferGeometry[]>> = {
  feathers: (kind, [dark, light]) => [1, -1].flatMap((side) => {
    const [x, y] = onLimb(kind, side * 0.52)
    return [0, 1].map((index) => plume({ long: 0.30 - index * 0.07, wide: 0.036, at: [x - 0.01, y, 0.05 + index * 0.012], turn: -1.85 + index * 0.42, dark, light, bars: 2, bend: 0.05 }))
  }),
  leaves: (kind, tone) => [0.20, 0.33, 0.45, 0.57, 0.69, 0.79].flatMap((high, index) => [1, -1].map((side) => {
    const [x, y] = onLimb(kind, side * high), out = index % 2 ? 0.35 : 2.5
    return leafPlate(0.15 - index * 0.008, 0.050, tone, side * (out + 0.25), [x + (index % 2 ? 0.02 : -0.02), y, 0.03])
  })),
  spikes: (kind, [dark, light]) => [0.19, 0.34, 0.49, 0.62].flatMap((high, index) => [1, -1].map((side) => {
    const [x, y] = onLimb(kind, side * high), long = 0.17 - index * 0.022
    return limb({ path: [[x + 0.01, y, 0], [x + long * 0.6, y + side * long * 0.18, 0], [x + long, y + side * long * 0.55, 0]], radius: (u) => 0.030 * Math.pow(1 - u, 0.8), shade: (u) => [blend([[0, dark], [1, light]], u)], sides: 8, rings: 12 })
  })),
  ice: (kind, [deep, light]) => [0.16, 0.27, 0.38, 0.50, 0.61, 0.72].flatMap((high, index) => [1, -1].map((side) => {
    const [x, y] = onLimb(kind, side * high), long = [0.15, 0.10, 0.18, 0.11, 0.15, 0.09][index]!, turn = side * (0.45 + (index % 3) * 0.32)
    return limb({ path: [[x, y, 0], [x + Math.cos(turn) * long * 0.5, y + Math.sin(turn) * long * 0.5, 0.0001], [x + Math.cos(turn) * long, y + Math.sin(turn) * long, 0]], radius: (u) => 0.034 * (u < 0.3 ? 0.8 + u * 0.7 : Math.pow((1 - u) / 0.7, 0.9)), shade: (u) => [blend([[0, deep], [0.5, light], [0.75, deep], [1, light]], u)], sides: 5, rings: 14 })
  })),
  moons: (_, [face, edge]) => [0.86, 0, -0.86].map((y) => plate('M0,.085 Q-.075,.060 -.078,0 Q-.075,-.060 0,-.085 Q-.125,-.088 -.128,0 Q-.125,.088 0,.085 Z', face, edge, { thick: 0.012, bevel: 0.012 }).rotateZ(y ? Math.sign(y) * 1.2 : Math.PI).translate(y ? -0.07 : 0.06, y, 0.03)),
  tassel: (_, [dark, light]) => [
    ...Array.from({ length: 9 }, (_, index) => limb({ path: [[-0.62, -0.06, 0.02], [-0.63 + (index - 4) * 0.010, -0.18, 0.03], [-0.64 + (index - 4) * 0.022, -0.36 + (index % 3) * 0.02, 0.02]], radius: () => 0.011, shade: (u) => [blend([[0, dark], [0.5, light], [1, dark]], u)], sides: 5, rings: 8 })),
    limb({ path: [[-0.62, -0.03, 0.03], [-0.62, -0.075, 0.03], [-0.625, -0.12, 0.03]], radius: (u) => 0.032 * Math.sin(Math.PI * mix(0.2, 0.9, u)), shade: () => ['#f0c858'], sides: 9, rings: 10 }),
  ],
}

/** Cureña de la ballesta vista desde arriba: la verga cruza por delante y el virote va en su canal. */
const stock = (look: BowLook): readonly BufferGeometry[] => [
  limb({ path: [[-0.98, 0, -0.07], [-0.76, 0, -0.07], [-0.38, 0, -0.06], [0.15, 0, -0.06]], radius: (u) => u < 0.34 ? mix(0.092, 0.058, u / 0.34) : 0.058, shade: (u) => [blend([[0, look.grip[0]], [0.3, look.grip[1]], [0.7, look.grip[0]], [1, look.grip[1]]], u)], flat: 0.7, sides: 12, rings: 50 }),
  // Canal del virote, nuez y abrazaderas.
  plate('M-.42,-.016 L.14,-.016 L.14,.016 L-.42,.016 Z', '#1d1510', '#33251a', { thick: 0.01, bevel: 0.006 }).translate(0, 0, -0.008),
  limb({ path: [[-0.45, -0.045, 0.0], [-0.45, 0, 0.0001], [-0.45, 0.045, 0.0]], radius: () => 0.036, shade: () => [look.metal], sides: 10, rings: 6 }),
  ...[-0.74, -0.24, 0.06].map((x) => plate(`M${x - 0.022},-.066 L${x + 0.022},-.066 L${x + 0.022},.066 L${x - 0.022},.066 Z`, look.metal, '#fff4d0', { thick: 0.10, bevel: 0.012 }).translate(0, 0, -0.06)),
  // Estribo para apoyar el pie al cargarla.
  limb({ path: [[0.10, 0.075, -0.05], [0.21, 0.095, -0.05], [0.29, 0, -0.05], [0.21, -0.095, -0.05], [0.10, -0.075, -0.05]], radius: () => 0.017, shade: () => ['#8d969e'], sides: 8, rings: 26 }),
]

const bows = new Map<BowLook, BufferGeometry>()
export const bowOf = (look: BowLook): BufferGeometry => {
  let made = bows.get(look)
  if (!made) {
    const { half, thick } = BOW_CURVES[look.kind]
    const [tip, blade, core] = look.wood, [a, b] = look.grip
    const middle = look.kind === 'crossbow' ? blade : core
    const limbs = limb({
      path: [...half.map(([x, y]) => [x, -y, 0] as const).reverse(), [half[0]![0] - 0.012, 0, 0], ...half.map(([x, y]) => [x, y, 0] as const)],
      radius: (u) => { const d = Math.abs(u - 0.5) * 2; return thick * (d < 0.15 ? 1.22 : mix(1.06, 0.40, (d - 0.15) / 0.85)) + (Math.abs(d - 0.17) < 0.016 || Math.abs(d - 0.80) < 0.012 ? 0.009 : 0) },
      shade: (u) => {
        const d = Math.abs(u - 0.5) * 2
        if (d < 0.15) return [look.kind === 'crossbow' ? blade : Math.floor(u * 130) % 2 ? a : b]
        if (Math.abs(d - 0.17) < 0.016 || Math.abs(d - 0.80) < 0.012) return [look.metal]
        if (d > 0.81) return [blend([[0.81, tip], [1, '#ffffff']], mix(0.81, 0.9, (d - 0.81) / 0.19))]
        if (look.stripes && Math.floor((d - 0.19) * 17) % 3 === 1) return [look.stripes]
        return [blend([[0.18, middle], [0.5, blade], [0.8, middle]], d)]
      },
      flat: 0.66, sides: 12, rings: 190,
    })
    made = assemble(limbs, ...(look.kind === 'crossbow' ? stock(look) : []), ...(look.charm ? CHARMS[look.charm](look.kind, look.charmTone ?? [look.metal, '#ffffff']) : []))
    bows.set(look, made)
  }
  return made
}

export type SpearHead = 'leaf' | 'needle' | 'winged' | 'triangle' | 'molten' | 'trident' | 'crude' | 'diamond'
type SpearCharm = 'ribbon' | 'feathers' | 'rags' | 'pennon' | 'runes'
export interface Spear {
  readonly shaft: Pair; readonly head: SpearHead; readonly metal: Pair; readonly wrap: Pair
  readonly charm?: SpearCharm; readonly charmTone?: Pair
  readonly spark: string; readonly temper?: ElementKind; readonly blaze?: boolean
}
const SPEARS = {
  llanura: { shaft: ['#5f3f22', '#a87a48'], head: 'leaf', metal: ['#a9b5be', '#ffffff'], wrap: ['#4a2c18', '#d8b878'], charm: 'feathers', charmTone: ['#1d3558', '#9dc0e8'], spark: '#ffc46a' },
  // El voluntario lleva atado el pañuelo de su casa.
  alba: { shaft: ['#7a5632', '#c29a64'], head: 'leaf', metal: ['#aeb9c2', '#ffffff'], wrap: ['#8a6430', '#f6e6b8'], charm: 'ribbon', charmTone: ['#fff8e4', '#f2c04c'], spark: '#fff0c0' },
  nilo: { shaft: ['#6a4220', '#c48a42'], head: 'needle', metal: ['#d9a83c', '#fff4c8'], wrap: ['#1c4f88', '#f6d068'], spark: '#ffe08a' },
  enana: { shaft: ['#3a281c', '#77563a'], head: 'winged', metal: ['#a3aeb8', '#ffffff'], wrap: ['#e0ac48', '#6a2418'], spark: '#ffd27a' },
  // Gungnir: no falla porque lo dicen sus runas.
  runas: { shaft: ['#34363c', '#767b85'], head: 'triangle', metal: ['#aebfcc', '#ffffff'], wrap: ['#1e242c', '#b89a5c'], charm: 'runes', charmTone: ['#7fdcff', '#e8fbff'], spark: '#a8e6ff', temper: 'frost' },
  obsidiana: { shaft: ['#160d0b', '#3a2018'], head: 'molten', metal: ['#191114', '#ff8a2c'], wrap: ['#ff6a1a', '#2a100a'], charm: 'runes', charmTone: ['#ff7a1c', '#ffe08a'], spark: '#ff8a2c', temper: 'fire', blaze: true },
  arpon: { shaft: ['#274a4c', '#7fa8a0'], head: 'trident', metal: ['#8fc4bc', '#f0fff8'], wrap: ['#d8cba4', '#1f5a5c'], charm: 'rags', charmTone: ['#0f4a4c', '#4fd0c0'], spark: '#7ff0e4', temper: 'water' },
  laberinto: { shaft: ['#4a2416', '#8f5230'], head: 'leaf', metal: ['#c08a48', '#ffe8b4'], wrap: ['#a8281a', '#e0ac48'], charm: 'rags', charmTone: ['#6a1410', '#d8382a'], spark: '#ffbe6a' },
  jabalina: { shaft: ['#7a2f16', '#c0602c'], head: 'leaf', metal: ['#d6a040', '#fff0c0'], wrap: ['#1b2c5c', '#f0c858'], spark: '#ffd68a' },
  trapos: { shaft: ['#3f2c1c', '#7d5c3c'], head: 'crude', metal: ['#8b857c', '#f2ece0'], wrap: ['#c2a26a', '#4a3018'], charm: 'rags', charmTone: ['#5a100c', '#c42c20'], spark: '#ff9a5a' },
  // Pica de los Tercios, con el aspa de Borgoña.
  pica: { shaft: ['#6a4a2a', '#b08a58'], head: 'diamond', metal: ['#b4bfc8', '#ffffff'], wrap: ['#8d969e', '#d6dee4'], charm: 'pennon', charmTone: ['#f6eedc', '#b4241c'], spark: '#ffe2b0' },
} as const satisfies Record<string, Spear>
const PEOPLE_SPEAR: Readonly<Partial<Record<FactionId, keyof typeof SPEARS>>> = {
  centauros: 'llanura', alba: 'alba', duna: 'nilo', enanos: 'enana', fimbul: 'runas', fury: 'obsidiana', marea: 'arpon', minotauros: 'laberinto', olimpo: 'jabalina', orcos: 'trapos', tercios: 'pica',
  order: 'alba', forja: 'enana', corsarios: 'arpon', goblins: 'trapos', samsara: 'jabalina', sol: 'obsidiana',
}
export const spearFor = (thrower: Shooter | undefined): Spear => SPEARS[(thrower && PEOPLE_SPEAR[thrower.faction]) ?? 'llanura']

const POINTS: Readonly<Record<SpearHead, (metal: Pair) => readonly BufferGeometry[]>> = {
  leaf: ([face, edge]) => [plate('M0,0 Q-.13,.098 -.29,.094 Q-.37,.080 -.44,.024 L-.44,-.024 Q-.37,-.080 -.29,-.094 Q-.13,-.098 0,0 Z', face, edge, { thick: 0.022, bevel: 0.024 }), ...ridge(-0.46, -0.03, '#5f6a74', 0.028)],
  needle: ([face, edge]) => [plate('M0,0 L-.34,.064 L-.46,.024 L-.46,-.024 L-.34,-.064 Z', face, edge, { thick: 0.022, bevel: 0.022 }), ...ridge(-0.48, -0.03, '#8a5f1c', 0.028)],
  winged: ([face, edge]) => [plate('M0,0 L-.30,.118 L-.35,.060 L-.43,.150 L-.48,.026 L-.48,-.026 L-.43,-.150 L-.35,-.060 L-.30,-.118 Z', face, edge, { thick: 0.028, bevel: 0.026 }), ...ridge(-0.5, -0.03, '#e0ac48', 0.032)],
  triangle: ([face, edge]) => [plate('M0,0 L-.33,.130 L-.27,.028 L-.36,.028 L-.36,-.028 L-.27,-.028 L-.33,-.130 Z', face, edge, { thick: 0.022, bevel: 0.022 }), ...ridge(-0.38, -0.03, '#4f6272', 0.028)],
  molten: ([face, edge]) => [plate('M0,0 L-.15,.052 L-.18,.045 L-.27,.100 L-.31,.082 L-.43,.132 L-.47,.066 L-.57,.095 L-.54,.026 L-.54,-.026 L-.57,-.095 L-.47,-.066 L-.43,-.132 L-.31,-.082 L-.27,-.100 L-.18,-.045 L-.15,-.052 Z', face, edge, { thick: 0.034, bevel: 0.026 }),
    ...[1, -1].map((side) => limb({ path: [[-0.52, 0.0, 0.036 * side], [-0.40, 0.035, 0.040 * side], [-0.27, -0.025, 0.040 * side], [-0.13, 0.012, 0.034 * side], [-0.03, 0, 0.018 * side]], radius: (u) => 0.016 * (1 - u * 0.6), shade: () => ['#ffd868'], sides: 6, rings: 26 }))],
  // Arpón de tres dientes con lengüetas: lo que entra no sale.
  trident: ([face, edge]) => [
    plate('M0,0 L-.12,.050 L-.10,.018 L-.42,.022 L-.42,-.022 L-.10,-.018 L-.12,-.050 Z', face, edge, { thick: 0.022, bevel: 0.016 }),
    ...[1, -1].map((side) => plate(`M-.06,${0.150 * side} L-.19,${0.205 * side} L-.17,${0.168 * side} Q-.34,${0.170 * side} -.42,${0.030 * side} L-.47,${0.010 * side} L-.45,${0.085 * side} Q-.36,${0.215 * side} -.16,${0.130 * side} L-.17,${0.110 * side} Z`, face, edge, { thick: 0.020, bevel: 0.014 })),
  ],
  crude: ([face, edge]) => [plate('M0,0 L-.12,.078 L-.20,.062 L-.34,.128 L-.40,.024 L-.40,-.024 L-.30,-.108 L-.18,-.052 Z', face, edge, { thick: 0.028, bevel: 0.022 })],
  diamond: ([face, edge]) => [plate('M0,0 L-.18,.064 L-.31,.024 L-.31,-.024 L-.18,-.064 Z', face, edge, { thick: 0.022, bevel: 0.022 }), ...ridge(-0.33, -0.03, '#68747e', 0.028)],
}
/** Tela que ondea hacia atrás: pañuelo, jirón o banderola. */
const cloth = (at: Point, long: number, wide: number, droop: number, tint: (u: number, v: number) => string, torn = false, columns = 5): BufferGeometry => {
  const rows = columns * 2 + 14
  const position = new Float32Array((rows + 1) * columns * 3)
  const color = new Float32Array((rows + 1) * columns * 4)
  const index: number[] = []
  for (let i = 0; i <= rows; i += 1) for (let j = 0; j < columns; j += 1) {
    const u = i / rows, v = j / (columns - 1) - 0.5, k = i * columns + j
    const wave = Math.sin(u * 8.5 + at[0] * 9 + droop * 30) * 0.035 * u
    // Un jirón acaba en punta; un pañuelo, cortado.
    position.set([at[0] - u * long, at[1] - droop * Math.pow(u, 1.3) + wave + v * wide * (torn ? Math.pow(1 - u, 0.55) : 1 - u * 0.12), at[2] + Math.cos(u * 7 + v * 2) * 0.03 * u], k * 3)
    ink.set(tint(u, v + 0.5)).multiplyScalar(0.82 + 0.26 * Math.cos(u * 8.5 + at[0] * 9))
    color.set([ink.r, ink.g, ink.b, 1], k * 4)
    if (i < rows && j < columns - 1) index.push(k, k + columns, k + 1, k + 1, k + columns, k + columns + 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('color', new BufferAttribute(color, 4))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
const SPEAR_CHARMS: Readonly<Record<SpearCharm, (tone: Pair) => readonly BufferGeometry[]>> = {
  ribbon: ([light, gold]) => [cloth([-0.50, 0, 0.03], 0.62, 0.11, 0.20, (_, v) => v < 0.2 || v > 0.8 ? gold : light), cloth([-0.52, 0, 0.02], 0.44, 0.09, 0.36, (_, v) => v < 0.2 || v > 0.8 ? gold : light)],
  feathers: ([dark, light]) => [0, 1, 2].map((index) => plume({ long: 0.38 - index * 0.06, wide: 0.044, at: [-0.52 - index * 0.03, -0.01, 0.04 + index * 0.01], turn: Math.PI + 0.35 + index * 0.28, dark, light, bars: 2 })),
  rags: ([dark, light]) => [[-0.44, 0.50, 0.060, 0.10], [-0.47, 0.40, 0.052, 0.22], [-0.50, 0.56, 0.056, 0.17], [-0.52, 0.34, 0.050, 0.33], [-0.55, 0.42, 0.048, 0.28], [-0.46, 0.30, 0.044, 0.02]]
    .map(([x, long, wide, droop], index) => cloth([x!, 0, 0.02 + index * 0.008], long!, wide!, droop!, (u) => blend([[0, dark], [0.3, index % 2 ? light : dark], [0.7, light], [1, dark]], u), true)),
  // El aspa va pintada en la tela: dos diagonales con sus nudos.
  pennon: ([field, cross]) => [cloth([-0.40, -0.11, 0.0], 0.52, 0.24, 0.03, (u, v) => Math.min(Math.abs(u - v), Math.abs(u - (1 - v))) < 0.075 ? cross : field, false, 15)],
  runes: ([deep, light]) => Array.from({ length: 7 }, (_, index) => {
    const x = -0.66 - index * 0.135, lean = index % 2 ? 0.026 : -0.026
    return [[x, -0.024, x, 0.024], [x, 0.010, x + 0.036, 0.010 + lean]].map(([x0, y0, x1, y1]) => limb({ path: [[x0!, y0!, 0.034], [(x0! + x1!) / 2, (y0! + y1!) / 2, 0.036], [x1!, y1!, 0.034]], radius: () => 0.0075, shade: () => [index % 2 ? light : deep], sides: 5, rings: 4 }))
  }).flat(),
}
const spears = new Map<Spear, BufferGeometry>()
/** Lanza entera: algo más de casilla y media, con la punta en el origen. */
export const spearOf = (look: Spear): BufferGeometry => {
  let made = spears.get(look)
  if (!made) {
    made = assemble(
      rod(-1.78, -0.36, 0.030, look.shaft, look.wrap, [{ from: -0.56, to: -0.38, turns: 9 }, { from: -1.24, to: -1.00, turns: 11 }], 0.28),
      // Regatón.
      limb({ path: [[-1.92, 0, 0], [-1.84, 0, 0.0001], [-1.74, 0, 0]], radius: (u) => 0.040 * Math.pow(Math.max(0.01, u), 0.5), shade: () => [look.metal[0]], sides: 9, rings: 12 }),
      limb({ path: [[-0.40, 0, 0], [-0.36, 0, 0.0001], [-0.32, 0, 0]], radius: (u) => 0.050 * Math.sin(Math.PI * mix(0.2, 0.8, u)), shade: () => [look.metal[1]], sides: 10, rings: 8 }),
      ...POINTS[look.head](look.metal), ...(look.charm ? SPEAR_CHARMS[look.charm](look.charmTone ?? look.wrap) : []),
    )
    spears.set(look, made)
  }
  return made
}

/** Los dos hilos de aire que deja enroscados lo que gira al volar. */
export const helixModel = once(() => assemble(...[0, Math.PI].map((turn) => limb({
  path: Array.from({ length: 41 }, (_, index) => { const u = index / 40, a = turn + u * Math.PI * 6.5, far = mix(0.190, 0.040, Math.pow(u, 0.8)); return [mix(-1.7, -0.06, u), Math.cos(a) * far, Math.sin(a) * far] as const }),
  radius: (u) => 0.0125 * Math.sin(Math.PI * mix(0.04, 0.94, u)), shade: (u) => ['#ffffff', 0.9 * u * Math.min(1, (1 - u) * 6)], sides: 5, rings: 190,
}))))
/** El aire que se abre delante de una punta rápida. */
export const shockModel = once(() => limb({
  // Afilado: más romo parecía una cápsula que llevaba la flecha dentro.
  path: [[0.04, 0, 0], [-0.24, 0, 0], [-0.80, 0, 0]], radius: (u) => 0.004 + 0.150 * Math.pow(u, 0.85), shade: (u) => ['#ffffff', 0.42 * Math.pow(1 - u, 2.2)], sides: 22, rings: 20,
}))
/** Aro de aire. Va pintado de blanco para compartir programa con las estelas. */
export const ringModel = once(() => {
  const ring = new TorusGeometry(1, 0.035, 6, 56)
  ring.setAttribute('color', new BufferAttribute(new Float32Array(ring.getAttribute('position').count * 4).fill(1), 4))
  ring.deleteAttribute('uv')
  return ring
})
/** Astilla que salta al clavarse. */
export const splinterModel = once(() => limb({ path: [[-0.09, 0, 0], [0, 0.008, 0], [0.09, 0, 0]], radius: (u) => 0.014 * Math.sin(Math.PI * mix(0.04, 0.96, u)), shade: (u) => [blend([[0, '#8a5a30'], [0.5, '#f0cf98'], [1, '#8a5a30']], u)], flat: 0.5, sides: 5, rings: 8 }))
