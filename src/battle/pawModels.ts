import { CatmullRomCurve3, Vector3, type BufferGeometry } from 'three'
import type { CardDefinition } from '../game'
import { blend, join, limb, mix, once, roundTip, type Coat, type Point } from './weaponModels'

/**
 * Las zarpas de fiera, las pinzas de cangrejo y las guadañas de mantis. Todas
 * compartían una zarpa casi negra, y hasta un cangrejo pegaba con ella: ahora
 * cada una lleva su pelaje, copiado de su ilustración. Las aves tienen la suya en
 * birdModels.ts.
 */
export interface PawLook {
  /** De la muñeca a los dedos: sombra, pelaje y nudillos. */
  readonly fur: readonly [string, string, string]
  /** Color de las rayas o de las manchas, si las lleva. */
  readonly stripes?: string
  /** Cuánto sobresalen los mechones, de 0 a 1: un oso es más greñudo que un tigre. */
  readonly shag?: number
  readonly coat?: Coat
  readonly nail?: readonly [root: string, tip: string]
}
const PAWS = {
  pardo: { fur: ['#150b06', '#5c3820', '#7c5032'], shag: 1, nail: ['#1a1410', '#8a7a66'] },
  polar: { fur: ['#5c6870', '#d6e0e4', '#f6fafa'], shag: 1, nail: ['#15171a', '#6d7680'] },
  musgo: { fur: ['#141d0c', '#5f6a2c', '#8a7440'], shag: 1, nail: ['#1a1410', '#9a8a6a'] },
  tigre: { fur: ['#6a3010', '#e0822a', '#ffd9a0'], stripes: '#140a06', shag: 0.45 },
  tigreBlanco: { fur: ['#6d7278', '#e6eaec', '#ffffff'], stripes: '#17171c', shag: 0.45 },
  leon: { fur: ['#4c2e14', '#c08846', '#e8bc74'], shag: 0.5 },
  hierro: { fur: ['#12100c', '#6e6250', '#9c8e74'], shag: 0.5, nail: ['#3c3428', '#e8dcc0'] },
  negro: { fur: ['#050507', '#25252e', '#3c3c48'], shag: 0.35 },
  ocelote: { fur: ['#5a3c14', '#d8a244', '#ffe2a0'], stripes: '#2c1a08', shag: 0.35 },
  bronce: { fur: ['#3c280c', '#b88830', '#f0c86c'], coat: 'plates', nail: ['#8a6420', '#fff0b8'] },
  tejon: { fur: ['#0e0c0a', '#3c3832', '#6e675c'], shag: 0.8 },
  mono: { fur: ['#4c3c2c', '#c4b294', '#3a302a'], shag: 0.6 },
  grana: { fur: ['#2e0e08', '#9c4026', '#d0724a'], shag: 0.5 },
  // Pellejo sin pelo: el chupacabras y el demonio de la noche.
  pellejo: { fur: ['#1c1612', '#8a7c6e', '#b0a090'], coat: 'leather', nail: ['#1a1210', '#8a7a68'] },
  noche: { fur: ['#060a1c', '#2a3c86', '#4a62b8'], coat: 'leather', nail: ['#e0ac40', '#fff0c0'] },
  jade: { fur: ['#0c2c28', '#339078', '#b8a070'], coat: 'plates', nail: ['#e8dcc0', '#ffffff'] },
  cristal: { fur: ['#1a0a2c', '#5c3a92', '#b48cf0'], coat: 'stone', nail: ['#7a3ce0', '#f4e4ff'] },
  lobo: { fur: ['#0a0a10', '#42424e', '#6e6e7c'], shag: 0.9, nail: ['#1c1a1e', '#c8c4bc'] },
  saurio: { fur: ['#141f0e', '#587436', '#8ca860'], coat: 'plates', nail: ['#2a2018', '#e8d8b0'] },
} as const satisfies Record<string, PawLook>

/** Por orden: la primera que encaja manda. */
const NAMED_PAW: readonly (readonly [keyof typeof PAWS, RegExp])[] = [
  ['polar', /lago-quebrado|baluartes|yeti|liebre/], ['musgo', /musgo|oso-forestal/], ['tigreBlanco', /tigre-blanco|edicto-rasgado/], ['tigre', /tigre/],
  ['hierro', /piel-de-hierro/], ['bronce', /guardian-de-bronce/], ['leon', /leon|quimera/], ['negro', /pantera|leopardo|jaguar|gato/], ['ocelote', /ocelote/],
  ['tejon', /tejon|topo|berserker/], ['mono', /mono-/], ['grana', /manticora/], ['noche', /rakshasa/], ['jade', /tzitzimitl/], ['cristal', /devorador|fractura/], ['pellejo', /chupacabras/],
]
type Beast = Pick<CardDefinition, 'id' | 'faction'>
export const pawFor = (beast: Beast | undefined): PawLook => {
  const named = beast && NAMED_PAW.find(([, words]) => words.test(beast.id))?.[0]
  return PAWS[named ?? (beast?.faction === 'licantropos' ? 'lobo' : beast?.faction === 'colosos' ? 'saurio' : beast?.faction === 'void' ? 'cristal' : 'pardo')]
}

/** Pasa de un valor al siguiente sin esquinas. */
const along = (stops: readonly (readonly [number, number])[], u: number): number => {
  const at = stops.findIndex(([edge]) => u <= edge)
  if (at <= 0) return stops[at === 0 ? 0 : stops.length - 1]![1]
  const [from, a] = stops[at - 1]!, [to, b] = stops[at]!, t = (u - from) / (to - from)
  return mix(a, b, t * t * (3 - 2 * t))
}

/** Dedos de una zarpa: dónde cae cada uno de lado a lado (la separación de los surcos de `claw` en blowShaders.ts) y cuánto se retrasan los de fuera. */
const FINGERS = [0, 1, 2, 3].map((finger) => ({ y: (finger - 1.5) * 0.262, back: finger === 0 || finger === 3 ? 0.10 : 0 }))
const NAIL = ['#5e4526', '#ffffff'] as const
/** Medio ancho del brazo: muñeca fina y mano ancha. Recto de arriba abajo parecía una manopla de horno. */
const ARM_WIDE = [[0, 0.31], [0.38, 0.262], [0.80, 0.45], [1, 0.45]] as const
const ARM: readonly Point[] = [[-1.74, 0, -0.30], [-1.32, 0, -0.14], [-0.92, 0, -0.01], [-0.52, 0, 0.02]]
const made = new Map<PawLook, readonly [BufferGeometry, BufferGeometry]>()
/** La mano, que va con pelaje, y las cuatro uñas curvas que apuntan a +X, lisas. */
export const pawModels = (look: PawLook): readonly [hand: BufferGeometry, nails: BufferGeometry] => {
  let model = made.get(look)
  if (!model) {
    const [dark, coat, light] = look.fur, [root, tip] = look.nail ?? NAIL, shag = look.shag ?? 0
    const pelt = (u: number) => blend([[0, dark], [0.5, coat], [0.88, coat], [1, dark]], u)
    // Las rayas cruzan el brazo de lado a lado y no llevan todas el mismo paso.
    const striped = (u: number) => look.stripes && Math.sin(u * 31 + Math.sin(u * 9) * 1.4) > 0.46 ? look.stripes : pelt(u)
    const seen = (u: number) => Math.min(1, u * 1.9)
    const curve = new CatmullRomCurve3(ARM.map(([x, y, z]) => new Vector3(x, y, z)))
    // Mechones en el borde y sobre la muñeca: son los que rompen la silueta.
    const tufts = shag ? Array.from({ length: 34 }, (_, index) => {
      const edge = index < 22, side = index % 2 ? 1 : -1, u = edge ? 0.06 + Math.floor(index / 2) * 0.068 : 0.10 + ((index * 0.381) % 1) * 0.56
      const loose = (index * 0.618) % 1, at = curve.getPoint(u), wide = along(ARM_WIDE, u)
      const across = edge ? side * wide * 0.84 : (((index * 0.733) % 1) - 0.5) * wide * 1.3, high = edge ? -0.01 : wide * 0.50 * Math.sqrt(Math.max(0.1, 1 - Math.pow(across / wide, 2)))
      const long = (0.15 + loose * 0.11) * (0.5 + shag * 0.7), out = edge ? side * (0.055 + loose * 0.05) * (0.4 + shag * 0.8) : 0
      return limb({
        path: [[at.x, at.y + across, at.z + high * 0.8], [at.x + long * 0.55, at.y + across + out * 0.8, at.z + high * 1.04 + (edge ? 0 : 0.02)], [at.x + long, at.y + across + out, at.z + high * 0.98]],
        radius: (v) => (edge ? 0.075 : 0.06) * Math.pow(1 - v, 0.7), shade: (v) => [blend([[0, striped(u)], [1, blend([[0, striped(u)], [1, light]], 0.35 * loose)]], v), seen(u)], sides: 7, rings: 8,
      })
    }) : []
    model = [join([
      limb({ path: ARM, radius: (u) => along(ARM_WIDE, u) * roundTip(1 - u, 0.20), shade: (u) => [striped(u), seen(u)], flat: 0.5, sides: 22, rings: look.stripes ? 90 : 36 }),
      ...FINGERS.map(({ y, back }) => limb({
        path: [[-0.84 - back, y * 0.64, 0.07], [-0.56 - back, y * 0.85, 0.20], [-0.29 - back, y * 0.92, 0.05]],
        // Nudillo y yema: dos bultos con un valle en medio, como un dedo doblado.
        radius: (u) => 0.134 * Math.pow(Math.sin(Math.PI * mix(0.14, 0.87, u)), 0.5) * (1 - 0.10 * Math.exp(-Math.pow((u - 0.62) / 0.09, 2))),
        shade: (u) => [look.stripes && Math.abs(u - 0.34) < 0.06 ? look.stripes : blend([[0, dark], [0.26, coat], [0.72, light], [1, coat]], u)], sides: 14, rings: 30,
      })),
      ...tufts,
    ]), join(FINGERS.map(({ y, back }) => limb({
      path: [[-0.38 - back, y * 0.90, 0.02], [-0.22 - back, y * 0.97, 0.17], [-0.06 - back, y * 1.01, 0.15], [0.06 - back, y * 0.98, -0.03]], radius: (u) => 0.066 * Math.pow(1 - u, 0.60) * Math.min(1, 0.6 + u * 3),
      shade: (u) => [blend([[0, root], [0.30, root], [0.62, tip], [0.90, tip], [1, root]], u), Math.min(1, u * 9)], flat: 0.8, sides: 12, rings: 26,
    })))]
    made.set(look, model)
  }
  return model
}

/** Caparazón: sombra, color y borde; los dientes y la punta de la pinza. */
export interface ShellLook { readonly shell: readonly [string, string, string]; readonly tooth: string; readonly tip: string; readonly glow: number }
const SHELLS = {
  hielo: { shell: ['#123a86', '#4a90e0', '#c4ecff'], tooth: '#ffffff', tip: '#ffffff', glow: 0.6 },
  bodega: { shell: ['#0c1626', '#2c4c78', '#a8683c'], tooth: '#f0dcb4', tip: '#1c120c', glow: 0.34 },
  faro: { shell: ['#232e28', '#8c5240', '#d8886a'], tooth: '#fff0dc', tip: '#201410', glow: 0.36 },
  portal: { shell: ['#16031e', '#6c1a80', '#e058d0'], tooth: '#ffd4f8', tip: '#2a0430', glow: 0.55 },
} as const satisfies Record<string, ShellLook>
export const shellFor = (beast: Pick<CardDefinition, 'id'> | undefined): ShellLook => /hielo/.test(beast?.id ?? '') ? SHELLS.hielo : /bodega/.test(beast?.id ?? '') ? SHELLS.bodega : /portal/.test(beast?.id ?? '') ? SHELLS.portal : SHELLS.faro

interface Trunk { readonly path: readonly Point[]; readonly radius: (u: number) => number; readonly flat: number }
/**
 * Púas, verrugas y muelas nacidas en la superficie de un miembro tendido en el
 * plano de la carta. `turn` dice por dónde asoman: 90 arriba, -90 abajo y 0 de
 * cara a quien juega. Puestas a ojo flotaban a un palmo del caparazón.
 */
const studs = ({ path, radius, flat }: Trunk, list: readonly (readonly [u: number, turn: number, long: number, thick: number])[], root: string, tip: string, blunt = false, lean = 0): BufferGeometry[] => {
  const curve = new CatmullRomCurve3(path.map(([x, y, z]) => new Vector3(x, y, z)))
  return list.map(([u, turn, long, thick]) => {
    const at = curve.getPoint(u), way = curve.getTangent(u), angle = turn * Math.PI / 180, wide = radius(u)
    const up = Math.sin(angle), front = Math.cos(angle)
    // Hacia fuera de una sección ovalada, no hacia fuera del centro.
    const out = new Vector3(-way.y * up / flat, way.x * up / flat, front).normalize()
    const skin: Point = [at.x - way.y * up * wide * flat, at.y + way.x * up * wide * flat, at.z + front * wide]
    const reach = (far: number, slide: number): Point => [skin[0] + out.x * far + way.x * slide, skin[1] + out.y * far + way.y * slide, skin[2] + out.z * far]
    return limb({
      path: [reach(-thick * 0.9, 0), reach(long * 0.45, long * lean * 0.3), reach(long, long * lean)],
      radius: (v) => thick * (blunt ? Math.sqrt(Math.max(0, 1 - Math.pow(v, 4))) : Math.pow(1 - v, 0.75)), shade: (v) => [blend([[0, root], [0.4, root], [1, tip]], v)], sides: 8, rings: 9,
    })
  })
}

/** Gozne del dedo que se mueve. */
export const PINCER_HINGE = [-0.60, 0.15] as const
const PALM: Trunk = { path: [[-1.28, -0.11, 0], [-1.01, -0.03, 0.02], [-0.74, -0.02, 0.02], [-0.47, -0.08, 0]], radius: (u) => 0.262 * Math.pow(Math.sin(Math.PI * mix(0.10, 0.74, u)), 0.8) * roundTip(1 - u, 0.16), flat: 1.42 }
const FIXED: Trunk = { path: [[-0.76, -0.20, 0], [-0.46, -0.36, 0.01], [-0.18, -0.30, 0.01], [0.03, -0.03, 0]], radius: (u) => 0.120 * Math.pow(1 - u, 0.58), flat: 1.28 }
const MOVING: Trunk = { path: [[-0.10, -0.04, 0], [0.15, 0.18, 0.01], [0.43, 0.16, 0.01], [0.63, -0.15, 0]], radius: (u) => 0.132 * Math.pow(1 - u, 0.58) * Math.min(1, 0.74 + u * 2), flat: 1.28 }
/** Verrugas repartidas por el lomo. Los dos pasos no pueden sumar 1: con 0,618 y 0,381 salían en fila, como un collar. */
const WARTS = Array.from({ length: 18 }, (_, index) => [0.16 + ((index * 0.7549) % 1) * 0.66, -46 + ((index * 0.5698) % 1) * 128, 0.026 + ((index * 0.27) % 1) * 0.022, 0.022 + ((index * 0.53) % 1) * 0.020] as const)
const MOLARS = [0.34, 0.45, 0.555, 0.655, 0.75, 0.835]
const pincers = new Map<ShellLook, readonly [BufferGeometry, BufferGeometry]>()
/** La pala con su dedo fijo y, aparte, el dedo que cierra. Las puntas se tocan en el origen. */
export const pincerModels = (look: ShellLook): readonly [hand: BufferGeometry, thumb: BufferGeometry] => {
  let model = pincers.get(look)
  if (!model) {
    const { shell: [dark, color, edge], tooth, tip } = look
    const finger = (u: number): readonly [string, number] => [blend([[0, color], [0.45, blend([[0, color], [1, edge]], 0.7)], [0.72, edge], [0.86, tip], [1, tip]], u), 1]
    const bitten = (trunk: Trunk, turn: number) => studs(trunk, MOLARS.map((u, index) => [u, turn, index % 2 ? 0.042 : 0.062, 0.044 - index * 0.0042] as const), edge, tooth, true)
    model = [join([
      // Brazo, muñeca y pala: sale de la sombra, como las demás.
      limb({ path: [[-2.26, -0.78, -0.24], [-1.96, -0.56, -0.14], [-1.70, -0.38, -0.05], [-1.48, -0.26, 0]], radius: (u) => 0.095 + 0.052 * Math.sin(u * 2.2), shade: (u) => [blend([[0, dark], [0.6, color], [0.93, color], [1, dark]], u), Math.min(1, u * 2.2)], flat: 1.25, sides: 14, rings: 34 }),
      limb({ path: [[-1.54, -0.30, 0], [-1.42, -0.22, 0.01], [-1.30, -0.15, 0.01], [-1.19, -0.09, 0]], radius: (u) => 0.152 * Math.pow(Math.sin(Math.PI * mix(0.10, 0.90, u)), 0.6), shade: (u) => [blend([[0, dark], [0.35, color], [0.8, edge], [1, dark]], u)], flat: 1.22, sides: 16, rings: 24 }),
      limb({ ...PALM, shade: (u) => [blend([[0, dark], [0.14, color], [0.72, color], [1, edge]], u)], sides: 24, rings: 44 }),
      limb({ ...FIXED, shade: finger, sides: 16, rings: 36 }),
      ...studs(PALM, WARTS, color, edge, true),
      // Cresta de púas inclinadas hacia la presa.
      ...studs(PALM, [0.22, 0.36, 0.50, 0.64].map((u, index) => [u, 88, 0.105 + index * 0.014, 0.046] as const), color, tooth, false, 0.7),
      ...studs(PALM, [0.34, 0.52, 0.70].map((u) => [u, -84, 0.07, 0.038] as const), color, edge, false, 0.5),
      ...bitten(FIXED, 80),
    ]), join([
      limb({ ...MOVING, shade: finger, sides: 16, rings: 36 }),
      ...bitten(MOVING, -80),
      ...studs(MOVING, [0.14, 0.27, 0.40, 0.53].map((u, index) => [u, 86, 0.09 - index * 0.012, 0.040 - index * 0.004] as const), color, tooth, false, 0.6),
    ])]
    pincers.set(look, model)
  }
  return model
}

const FEMUR: Trunk = { path: [[-0.20, 0.00, 0], [0.04, 0.10, 0], [0.32, 0.09, 0], [0.56, -0.01, 0]], radius: (u) => 0.040 + 0.058 * Math.pow(Math.sin(Math.PI * mix(0.10, 0.94, u)), 0.8), flat: 1.35 }
const SICKLE: Trunk = { path: [[0.54, 0.00, 0], [0.80, 0.17, 0], [1.12, 0.15, 0], [1.38, -0.15, 0]], radius: (u) => 0.060 * Math.pow(1 - u, 0.52), flat: 1.45 }
/** Pata de mantis: un fémur con púas y la guadaña que se despliega. La maneja el mismo golpe que una espada (ver armoury.ts); el color lo pone `mantisTint`. */
export const mantisArm = once(() => join([
  limb({ ...FEMUR, shade: (u) => [blend([[0, '#3c3c3c'], [0.35, '#b8b8b8'], [1, '#8a8a8a']], u)], sides: 14, rings: 30 }),
  limb({ path: [[0.49, 0, 0], [0.55, 0, 0.0001], [0.61, 0, 0]], radius: (u) => 0.082 * Math.sin(Math.PI * mix(0.16, 0.84, u)), shade: () => ['#dcdcdc'], sides: 12, rings: 10 }),
  limb({ ...SICKLE, shade: (u) => [blend([[0, '#909090'], [0.5, '#dedede'], [0.80, '#ffffff'], [0.92, '#5c4030'], [1, '#20140e']], u)], sides: 12, rings: 44 }),
  ...studs(SICKLE, Array.from({ length: 12 }, (_, index) => [0.10 + index * 0.066, -88, index % 2 ? 0.070 : 0.125, 0.022] as const), '#c4c4c4', '#ffffff', false, 0.5),
  ...studs(FEMUR, Array.from({ length: 8 }, (_, index) => [0.24 + index * 0.085, -88, index % 2 ? 0.075 : 0.120, 0.022] as const), '#a8a8a8', '#ffffff', false, -0.4),
]))
/** De qué color es cada mantis. */
export const mantisTint = (beast: Pick<CardDefinition, 'id'> | undefined): string => {
  const id = beast?.id ?? ''
  return /prisma/.test(id) ? '#6ab4ff' : /violeta/.test(id) ? '#c05cff' : /loto/.test(id) ? '#ff9a3a' : '#e8b868'
}
/** El pelo de cada montura: la pesadilla es negra y los pegasos, blancos. */
export const hoofTint = (beast: Pick<CardDefinition, 'id'> | undefined): string => /pesadilla/.test(beast?.id ?? '') ? '#41356e' : /pegaso/.test(beast?.id ?? '') ? '#fff6ea' : '#a8754e'
