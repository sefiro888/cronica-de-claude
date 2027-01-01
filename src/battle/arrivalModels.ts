import { BufferAttribute, Color, IcosahedronGeometry } from 'three'
import { assemble, plate } from './armoury'
import { along, ball, bend, box, gem, hash, hoop, lump, polygon, rock, rod, round, star, surface, TAU, turned, type Spot2 } from './arrivalShapes'
import { blend, limb, mix, once, type Point, type Shade } from './weaponModels'

/**
 * Los cuerpos con los que llega cada pueblo: la raíz, la columna, la lámpara, el
 * huevo. Solo la forma y el color de base; de qué están hechos (relieve, óxido,
 * brillo) lo pone `arrivalMatter.ts`. Por eso lo que es de otra materia va en su
 * propia pieza: el asta y la moharra de una pica, el mármol y el oro.
 */

/** Hoja, pétalo o pluma: una lámina curva tumbada hacia +X, con su nervio hundido. */
const blade = (long: number, wide: number, options: { readonly cup?: number; readonly bow?: number; readonly tip?: number; readonly tints: readonly (readonly [number, string])[]; readonly edge?: string; readonly blunt?: number }) => {
  // `blunt`: por debajo de 0,8 las puntas se redondean, que es lo que distingue una pluma de un cuchillo.
  const { cup = 0.25, bow = 0.2, tip = 0.7, tints, edge, blunt = 0.8 } = options
  return surface(6, 14, (u, v) => {
    const s = (u - 0.5) * 2, w = wide * Math.pow(Math.sin(Math.PI * mix(0.05, 0.985, Math.pow(v, tip))), blunt)
    return [v * long, Math.sin(v * Math.PI * 0.55) * bow * long + Math.abs(s) * w * cup, s * w]
  }, (u, v) => { const s = Math.abs(u - 0.5) * 2, base = blend(tints, v); return [s < 0.1 ? blend([[0, base], [1, '#ffffff']], 0.16) : edge && s > 0.9 ? edge : base] })
}

// --- Lo que salta con cualquiera -----------------------------------------

export const stoneModel = once(() => rock(3))
/** Escoria de lava: negra, con las grietas encendidas. Cuando toda ella era naranja parecían palomitas. */
export const slagModel = once(() => rock(7, { rough: 0.40, fine: 2, tints: ['#3a2f2a', '#2a221f', '#463a33'] }))
export const clodModel = once(() => rock(11, { rough: 0.42, squash: 0.9, tints: ['#4a3523', '#37271a', '#5a4230'] }))
/** Astilla: de madera, de obsidiana o de cascarón, según de qué se la haga. */
export const splinterModel = once(() => gem(2.6, 0.42, 4, ['#ffffff', '#c9c9c9', '#e6e6e6', '#9c9c9c']))

// --- Arcano, Naturaleza, Orden, Sombra -----------------------------------

export const crystalModel = once(() => gem(0.56, 0.115, 6, ['#3f78ff', '#2a35c8', '#8fc4ff', '#4a5cf0', '#6a3ee0', '#7ab0ff', '#3322a8']))

/** Raíz que sale por el borde, se arquea hacia dentro y se retuerce en la punta. */
export const rootModel = once(() => {
  const bark = (u: number): Shade => [blend([[0, '#4a3422'], [0.45, '#745536'], [0.8, '#846e42'], [1, '#8f9a4a']], u)]
  const knot = (salt: number) => (u: number) => 1 + 0.16 * Math.sin(u * 17 + salt) + 0.10 * Math.sin(u * 41 + salt * 2)
  const arm = (path: readonly Point[], thick: number, salt: number, rings = 40) => limb({ path, radius: (u) => thick * Math.pow(1 - u * 0.985, 0.62) * knot(salt)(u), shade: bark, sides: 11, rings })
  return assemble(
    arm([[0.66, -0.55, 0], [0.73, 0.0, 0.01], [0.70, 0.40, 0.03], [0.50, 0.66, 0], [0.26, 0.64, -0.03], [0.15, 0.47, 0.01], [0.21, 0.36, 0.03]], 0.105, 0, 52),
    arm([[0.72, -0.35, 0.06], [0.84, 0.02, 0.09], [0.82, 0.26, 0.13], [0.93, 0.42, 0.16], [0.90, 0.54, 0.12]], 0.058, 2, 30), arm([[0.70, 0.30, 0.02], [0.60, 0.50, 0.13], [0.42, 0.56, 0.17], [0.34, 0.46, 0.20]], 0.040, 4, 26),
    arm([[0.60, -0.3, -0.08], [0.56, 0.06, -0.14], [0.66, 0.18, -0.19], [0.80, 0.10, -0.24], [0.86, -0.06, -0.26]], 0.050, 6, 26), arm([[0.68, -0.2, 0.05], [0.54, 0.05, 0.12], [0.42, 0.02, 0.20], [0.36, -0.08, 0.24]], 0.042, 8, 22),
  )
})
/** El tronco que la aúpa: tres raíces trenzadas que se abren en una mano. La palma, donde se apoya la carta, queda en Y=0. */
export const rootTrunkModel = once(() => {
  const strand = (k: number) => {
    const turn = (k / 3) * TAU, wind = (y: number) => turn + (y + 1.4) * 3.1, last = wind(-0.16) + 0.5
    return limb({
      path: [...[-1.4, -1.15, -0.90, -0.65, -0.40, -0.16].map((y): Point => [Math.cos(wind(y)) * 0.115, y, Math.sin(wind(y)) * 0.095]), [Math.cos(last) * 0.27, -0.035, Math.sin(last) * 0.15], [Math.cos(last + 0.1) * 0.41, 0.09, Math.sin(last + 0.1) * 0.20], [Math.cos(last + 0.15) * 0.43, 0.26, Math.sin(last + 0.15) * 0.17], [Math.cos(last + 0.1) * 0.37, 0.38, Math.sin(last + 0.1) * 0.13]],
      radius: (u) => 0.120 * Math.pow(1 - u * 0.97, 0.55) * (1 + 0.15 * Math.sin(u * 23 + k * 2) + 0.08 * Math.sin(u * 51 + k)), shade: (u) => [blend([[0, '#4a3422'], [0.6, '#7a5a3a'], [1, '#8f9a4a']], u)], sides: 12, rings: 60,
    })
  }
  return assemble(strand(0), strand(1), strand(2), ...[0.4, 2.2, 4.1].map((a, i) => limb({
    path: [[Math.cos(a) * 0.10, -1.1, Math.sin(a) * 0.09], [Math.cos(a + 1.2) * 0.17, -0.75, Math.sin(a + 1.2) * 0.14], [Math.cos(a + 2.5) * 0.16, -0.40, Math.sin(a + 2.5) * 0.13], [Math.cos(a + 3.3) * 0.30, -0.12, Math.sin(a + 3.3) * 0.20], [Math.cos(a + 3.4) * 0.42, -0.16, Math.sin(a + 3.4) * 0.26]], radius: (u) => 0.036 * (1 - u * 0.8), shade: () => [i % 2 ? '#8a6a44' : '#6b5032'], sides: 8, rings: 34 })))
})
/** Bejuco que trepa por el canto de la carta; el otro lado es este reflejado. */
export const creeperModel = once(() => assemble(
  limb({ path: [[0.24, -0.12, 0.16], [0.39, 0.02, 0.19], [0.33, 0.20, 0.20], [0.43, 0.38, 0.09], [0.34, 0.55, 0.10], [0.42, 0.72, -0.02], [0.33, 0.88, 0.02], [0.37, 1.00, -0.06], [0.30, 1.04, 0.0]], radius: (u) => 0.034 * (1 - u * 0.75) * (1 + 0.12 * Math.sin(u * 31)), shade: (u) => [blend([[0, '#7a5a3a'], [0.6, '#7f7a3e'], [1, '#8fb04a']], u)], sides: 9, rings: 60 }),
  ...([[0.40, 0.06, 0.20, -0.3], [0.32, 0.24, 0.20, 2.7], [0.44, 0.40, 0.10, 0.2], [0.33, 0.57, 0.11, 2.9], [0.43, 0.74, 0.0, 0.5], [0.32, 0.90, 0.03, 2.5], [0.36, 1.02, -0.04, 1.2]] as const).map(([x, y, z, turn], i) => blade(0.155, 0.050, { tints: [[0, '#35561a'], [0.4, '#5d8f2a'], [1, '#98c24a']], bow: 0.14, blunt: 0.7 }).rotateX(0.9 + 0.3 * (i % 2)).rotateZ(turn).translate(x, y, z)),
))
const GREEN = [[0, '#2c4a16'], [0.4, '#4d7a22'], [1, '#7fa53a']] as const
export const leafModel = once(() => blade(0.26, 0.070, { tints: GREEN, bow: 0.16 }))
/** Las hojas de cada raíz, donde le brotan. */
export const rootLeavesModel = once(() => assemble(...([[0.72, 0.38, 0.05, 0.7, 1.05], [0.66, 0.52, 0.02, 1.5, 0.95], [0.50, 0.66, 0.03, 2.1, 1.1], [0.36, 0.66, -0.01, 1.1, 0.95], [0.24, 0.62, 0.03, 2.6, 0.8], [0.92, 0.45, 0.16, 0.4, 0.85], [0.90, 0.54, 0.13, 1.9, 0.9], [0.36, 0.50, 0.20, 2.9, 0.75], [0.80, 0.14, 0.12, -0.4, 0.8]] as const)
  .map(([x, y, z, turn, size], i) => blade(0.20 * size, 0.055 * size, { tints: GREEN, bow: 0.14 }).rotateX(i * 1.1).rotateZ(turn).translate(x, y, z))))
export const flowerModel = once(() => assemble(
  ...[0, 1, 2, 3, 4, 5].map((i) => blade(0.125, 0.046, { cup: 0.35, bow: 0.34, tip: 0.55, tints: [[0, '#e9c94a'], [0.25, '#e6b8c6'], [1, '#c25f86']] }).rotateY((i / 6) * TAU)),
  ...[0, 1, 2, 3, 4].map((i) => blade(0.075, 0.030, { cup: 0.4, bow: 0.8, tip: 0.55, tints: [[0, '#e9c94a'], [0.3, '#f0d2da'], [1, '#d98aa6']] }).rotateY((i / 5) * TAU + 0.5)), ball([0, 0.022, 0], 0.022, '#c98a1c', 0.8),
))

/** Pluma de ala: el cañón en el origen y la punta a un metro. */
const plume = (tints: readonly (readonly [number, string])[]) => assemble(
  blade(1, 0.120, { cup: -0.20, bow: -0.10, tip: 1.15, tints, blunt: 0.42 }), limb({ path: [[-0.06, 0, 0], [0.45, -0.045, 0], [0.96, -0.10, 0]], radius: (u) => 0.013 * (1 - u * 0.8), shade: () => ['#cbb996'], sides: 6, rings: 10 }),
)
export const whiteFeather = once(() => plume([[0, '#d8ccb4'], [0.35, '#f0e9dc'], [1, '#ffffff']]))
export const blackFeather = once(() => plume([[0, '#0c0a12'], [0.6, '#15121f'], [1, '#241c38']]))
/** El halo: dos aros torneados unidos por rayos. */
export const haloModel = once(() => assemble(
  hoop(0.40, 0.022, () => ['#c9962e'], { rings: 72 }), hoop(0.53, 0.013, () => ['#d9ab4a'], { rings: 72 }),
  ...Array.from({ length: 24 }, (_, i) => limb({ path: [bend([0.41, 0, 0], (i / 24) * TAU), bend([0.48, 0, 0.0001], (i / 24) * TAU), bend([i % 2 ? 0.58 : 0.66, 0, 0], (i / 24) * TAU)], radius: (u) => 0.013 * (1 - u * 0.9), shade: () => ['#d2a03a'], sides: 6, rings: 6 })),
).rotateX(-Math.PI / 2))
/** Brazo de sombra: una garra que busca algo que agarrar. Se cierra hacia +Z. */
export const graspModel = once(() => {
  const black = (u: number): Shade => [blend([[0, '#08060c'], [0.8, '#0e0a16'], [1, '#1c1230']], u)]
  const finger = (x: number, y: number, turn: number, long: number, thick: number) => limb({
    path: [[x, y, 0], [x + Math.sin(turn) * long * 0.42, y + Math.cos(turn) * long * 0.42, 0.03], [x + Math.sin(turn * 1.15) * long * 0.74, y + Math.cos(turn * 1.15) * long * 0.66, 0.11], [x + Math.sin(turn * 1.1) * long * 0.86, y + Math.cos(turn) * long * 0.60, 0.24]],
    radius: (u) => thick * (1 - 0.35 * u) * Math.pow(1 - Math.pow(u, 3), 0.8) * (1 + 0.22 * Math.exp(-Math.pow((u - 0.42) / 0.09, 2))), shade: black, sides: 9, rings: 20,
  })
  return assemble(
    limb({ path: [[0.05, -0.75, 0], [-0.04, -0.40, 0.01], [0.03, -0.12, 0], [0, 0.08, 0.01]], radius: (u) => mix(0.075, 0.042, u) * (1 + 0.14 * Math.sin(u * 23)), shade: black, sides: 12, rings: 34 }),
    limb({ path: [[0, 0.04, 0], [0, 0.11, 0.008], [0, 0.18, 0.01]], radius: (u) => 0.072 * Math.pow(Math.sin(Math.PI * mix(0.16, 0.88, u)), 0.5), flat: 0.5, shade: black, sides: 12, rings: 12 }),
    finger(-0.055, 0.15, -0.34, 0.30, 0.021), finger(-0.020, 0.17, -0.10, 0.36, 0.022), finger(0.020, 0.17, 0.12, 0.35, 0.022), finger(0.052, 0.15, 0.38, 0.28, 0.020), finger(0.055, 0.08, 1.15, 0.24, 0.022),
  )
})
/** Charco con cuerpo: el borde se estira en lenguas y se redondea. */
const puddle = (color: string, rim: string, high: number, clear = 1) => surface(64, 10, (u, v) => {
  const a = u * TAU, edge = 0.82 + 0.11 * Math.sin(a * 5) + 0.08 * Math.sin(a * 8 + 1.7) + 0.04 * Math.sin(a * 13 + 0.5)
  return [-Math.sin(a) * v * edge, high * Math.sqrt(Math.max(0, 1 - Math.pow(v, 5))), -Math.cos(a) * v * edge * 0.92]
}, (_u, v) => [blend([[0, color], [0.8, color], [1, rim]], v), v > 0.92 ? clear * 0.7 : clear])
export const inkPoolModel = once(() => puddle('#07050c', '#1a1130', 0.028))

// --- Dunas, Fimbul, Samsara, Jade, Olimpo, Quinto Sol --------------------

/** Rizos que deja el viento, de lado a lado: en círculos el montón parecía una tarta. */
const ripple = (x: number, z: number) => Math.sin(z * 34 + x * 9 + Math.sin(x * 11 + 1) * 1.6 + Math.sin(z * 7 - x * 4) * 1.5)
/** El borde se deshace en lenguas: redondo parecía una esterilla. */
const duneEdge = (a: number) => 0.80 * (1 + 0.07 * Math.sin(a * 3 + 0.8) + 0.05 * Math.sin(a * 5 + 2) + 0.04 * Math.sin(a * 9 + 1) + 0.03 * Math.sin(a * 17))
export const duneModel = once(() => surface(120, 46, (u, v) => {
  const a = u * TAU, r = v * duneEdge(a), x = -Math.sin(a) * r, z = -Math.cos(a) * r * 0.94
  // Cresta corrida hacia un lado, como las de verdad: suave por donde sopla y a pico por el otro.
  // Y un pelo por encima del resplandor de la ficha (+,008), que asomaba por el borde como una raya naranja.
  const top = 0.46 * Math.pow(1 - v, 1.35) * (1 + 0.20 * Math.sin(a + 0.6) + 0.07 * Math.sin(a * 3 + 1))
  return [x, 0.008 + top + 0.011 * ripple(x, z) * Math.min(1, (1 - v) * 3) * Math.min(1, v * 6), z]
}, (u, v) => { const a = u * TAU, r = v * duneEdge(a), crest = (ripple(-Math.sin(a) * r, -Math.cos(a) * r * 0.94) + 1) / 2; return [blend([[0, '#c39a5e'], [1, '#e2c48c']], crest)] }))
export const scarabModel = once(() => assemble(
  limb({ path: [[-0.11, 0.05, 0], [-0.02, 0.064, 0], [0.045, 0.052, 0]], radius: (u) => 0.074 * Math.pow(Math.sin(Math.PI * mix(0.10, 0.90, u)), 0.55), shade: () => ['#12604c'], flat: 0.66, sides: 14, rings: 14 }),
  limb({ path: [[0.03, 0.045, 0], [0.07, 0.052, 0], [0.105, 0.04, 0]], radius: (u) => 0.058 * Math.pow(Math.sin(Math.PI * mix(0.16, 0.92, u)), 0.5), shade: () => ['#1c7a5e'], flat: 0.7, sides: 12, rings: 10 }), ball([0.118, 0.038, 0], 0.030, '#0d3d32'),
  rod([-0.10, 0.104, 0], [0.03, 0.108, 0], 0.005, () => ['#06201a'], { sides: 5 }),
  ...[-0.06, 0, 0.06].flatMap((x) => [1, -1].map((side) => limb({ path: [[x, 0.04, 0.045 * side], [x + 0.01, 0.075, 0.10 * side], [x + 0.03, 0.0, 0.14 * side]], radius: (u) => 0.011 * (1 - u * 0.5), shade: () => ['#14110c'], sides: 5, rings: 8 }))),
))

/** Témpano tallado a golpes: caras grandes y planas, más azul donde es más grueso, nieve encima y carámbanos por abajo. */
export const iceBlockModel = once(() => {
  const shape = new IcosahedronGeometry(1, 2), at = shape.getAttribute('position'), color = new Float32Array(at.count * 4), ink = new Color()
  const square = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.42)
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), r = 1 + lump(x * 0.6, y * 0.6, z * 0.6, 5) * 0.15 + lump(x * 1.7, y * 1.7, z * 1.7, 9) * 0.05
    at.setXYZ(i, square(x) * 0.50 * r, 0.56 + square(y) * 0.68 * r, square(z) * 0.30 * r - (square(y) * 0.13))
    const high = Math.max(0, Math.min(1, (at.getY(i) + 0.1) / 1.3))
    ink.set(blend([[0, '#3f7fae'], [0.55, '#79b6da'], [1, '#c8e6f4']], high))
    color.set([ink.r, ink.g, ink.b, 1], i * 4)
  }
  shape.deleteAttribute('uv')
  shape.setAttribute('color', new BufferAttribute(color, 4))
  shape.computeVertexNormals()
  const spike = (x: number, z: number, long: number, wide: number) => limb({ path: [[x, 0.02, z], [x * 1.02, -long * 0.5, z], [x * 1.04, -long, z]], radius: (u) => wide * (1 - u * 0.96), shade: (u) => [blend([[0, '#8cc4e2'], [1, '#e4f4fb']], u)], sides: 7, rings: 6 })
  return assemble(shape, ...([[-0.36, 0.20, 0.26, 0.055], [-0.20, 0.26, 0.16, 0.045], [0.02, 0.24, 0.30, 0.060], [0.22, 0.25, 0.18, 0.045], [0.38, 0.18, 0.24, 0.050]] as const).map(([x, z, long, wide]) => spike(x, z, long, wide)))
})
/** La nieve que trae encima el témpano. */
export const snowCapModel = once(() => surface(44, 12, (u, v) => {
  const a = u * TAU, far = Math.sin(v * Math.PI * 0.5), wave = 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 9)
  return [-Math.sin(a) * far * 0.49 * wave, 1.17 + 0.15 * Math.cos(v * Math.PI * 0.5) - 0.10 * Math.max(0, v - 0.75) * 4 * (0.5 + 0.5 * Math.sin(a * 7 + 2)), -Math.cos(a) * far * 0.29 * wave - 0.14]
}, () => ['#f4f8fb']))
export const iceShardModel = once(() => gem(0.40, 0.095, 5, ['#a9d3ea', '#7fb8dc', '#dff1f9', '#6aa6cf', '#c0e0f0']))
/** Los trozos gordos del témpano. */
export const iceChunkModel = once(() => rock(19, { rough: 0.22, squash: 0.9, tints: ['#93c6e2', '#bfdff0', '#74acd2'] }))

/** La rueda del Dharma: llanta ancha con sus radios torneados, remates y cubo de ocho pétalos. */
export const wheelModel = once(() => assemble(
  hoop(0.79, 0.052, (u) => [Math.floor(u * 64) % 2 ? '#9c6a20' : '#c08a30'], { rings: 128 }), hoop(0.70, 0.020, () => ['#d2a044'], { rings: 72 }), hoop(0.855, 0.016, () => ['#d2a044'], { rings: 72 }),
  hoop(0.25, 0.030, () => ['#c48f34'], { rings: 48 }), hoop(0.17, 0.022, () => ['#8a5a1c'], { rings: 40 }), ball([0, 0, 0], 0.115, '#7a1c12'), ball([0, 0, 0.085], 0.050, '#d8a848'),
  ...Array.from({ length: 8 }, (_, i) => {
    const turn = (i / 8) * TAU
    return [
      limb({ path: [bend([0.20, 0, 0], turn), bend([0.46, 0, 0.0002], turn), bend([0.78, 0, 0], turn)], radius: (u) => 0.020 + 0.030 * Math.pow(Math.sin(Math.PI * u), 2) + 0.012 * Math.cos(u * 44) * Math.sin(Math.PI * u), shade: (u) => [u > 0.40 && u < 0.60 ? '#7a1c12' : '#b98430'], sides: 12, rings: 36 }),
      ball(bend([0.93, 0, 0], turn), 0.048, '#d2a044', 1.15), blade(0.15, 0.045, { cup: 0.4, bow: 0.1, tip: 0.6, tints: [[0, '#8a5a1c'], [1, '#d8a848']] }).rotateX(Math.PI / 2).translate(0.07, 0, 0.05).rotateZ(turn + 0.2),
    ]
  }).flat(),
))
/** Pétalo de loto: cóncavo, crema en la base y encendido en la punta. */
export const petalModel = once(() => blade(0.50, 0.165, { cup: 0.50, bow: 0.36, tip: 0.95, blunt: 0.50, tints: [[0, '#e8d28c'], [0.22, '#f4dcd6'], [0.62, '#ec9db4'], [1, '#d2386e']] }))
/** El corazón del loto: el botón dorado con sus semillas y los estambres. */
export const lotusHeartModel = once(() => assemble(
  turned(along([[0, 0.045, 0], [0.55, 0.085, 0.085], [0.75, 0.092, 0.100], [0.86, 0.078, 0.108], [1, 0, 0.104]]), () => ['#c9a83a'], 24, 12), ...Array.from({ length: 7 }, (_, i) => { const a = i ? (i / 6) * TAU : 0, r = i ? 0.048 : 0; return ball([Math.cos(a) * r, 0.108, Math.sin(a) * r], 0.012, '#7a8a2a', 0.8, 7) }),
  ...Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU, far = 0.13 + 0.03 * hash(i, 2); return limb({ path: [[Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05], [Math.cos(a) * 0.10, 0.07, Math.sin(a) * 0.10], [Math.cos(a) * far, 0.12, Math.sin(a) * far]], radius: (u) => 0.005 + (u > 0.8 ? 0.006 : 0), shade: (u) => [u > 0.78 ? '#f2c43a' : '#f0e2a0'], sides: 5, rings: 7 }) }),
))
/** Pétalo suelto de caléndula o de cerezo: el color lo pone quien lo suelta. */
export const marigoldModel = once(() => blade(0.10, 0.034, { cup: 0.4, bow: 0.3, tip: 0.6, tints: [[0, '#8a3a08'], [1, '#d9781c']] }))
export const blossomModel = once(() => blade(0.085, 0.036, { cup: 0.4, bow: 0.3, tip: 0.5, tints: [[0, '#c87a8c'], [1, '#e8c0cb']] }))

/** Rodillo del rollo, de laca roja. */
export const scrollRodModel = once(() => limb({ path: [[-0.47, 0, 0], [-0.2, 0, 0.0001], [0.2, 0, 0], [0.47, 0, 0]], radius: () => 0.040, shade: () => ['#5c100c'], sides: 20, rings: 12 }))
/** Y sus remates: anilla de oro y bola de jade. */
export const scrollCapModel = once(() => assemble(...[1, -1].flatMap((side) => [
  limb({ path: [[side * 0.40, 0, 0], [side * 0.455, 0, 0.0001], [side * 0.51, 0, 0]], radius: (u) => 0.050 + 0.010 * Math.cos(u * 25), shade: () => ['#b9852c'], sides: 18, rings: 18 }), ball([side * 0.555, 0, 0], 0.056, '#1d7a56', 1, 14), ball([side * 0.60, 0, 0], 0.020, '#b9852c'),
])))
/** La pintura: seda cruda con su orla de brocado. Mide como la carta y la sigue por detrás. */
export const scrollModel = once(() => surface(24, 36, (u, v) => [(u - 0.5) * 0.88, v * 1.05, 0.146 - v * 0.292 + 0.012 * Math.sin(v * 9)], (u, v) => {
  const side = Math.abs(u - 0.5) * 2, end = Math.min(v, 1 - v)
  return [side > 0.90 || end < 0.045 ? '#5a1512' : side > 0.85 || end < 0.065 ? '#a87a2c' : '#c9ba94']
}))
/** Un anillo del dragón: escamas por arriba, panza clara y la cresta. Encadenados hacen el cuerpo. */
export const dragonRingModel = once(() => assemble(
  surface(18, 6, (u, v) => { const a = u * TAU, r = 0.088 * (1 + 0.10 * Math.sin(v * Math.PI)); return [(v - 0.5) * 0.17, Math.cos(a) * r, Math.sin(a) * r * 0.9] }, (u, v) => [Math.abs(u - 0.5) < 0.16 ? '#a8985c' : blend([[0, '#123f30'], [0.55, '#2c7a5a'], [1, '#1a5542']], v)]),
  plate('M-.075,.075 Q-.03,.13 -.085,.205 Q.03,.16 .075,.075 Z', '#a8752a', '#d8a84c', { thick: 0.008, bevel: 0.010 }),
))
/** Su cabeza, mirando a +X: hocico, cuernos de ciervo, bigotes y melena. */
export const dragonHeadModel = once(() => {
  const jade = (u: number): Shade => [blend([[0, '#154636'], [0.5, '#2c7a5a'], [1, '#3d8f68']], u)], gold = (): Shade => ['#b8862e']
  return assemble(
    limb({ path: [[-0.14, 0, 0], [0.02, 0.035, 0], [0.16, 0.010, 0], [0.30, 0.000, 0]], radius: (u) => 0.10 * (1 - 0.42 * u) * Math.pow(Math.sin(Math.PI * mix(0.16, 0.90, u)), 0.4), shade: jade, flat: 0.92, sides: 16, rings: 26 }),
    limb({ path: [[-0.04, -0.055, 0], [0.10, -0.085, 0], [0.25, -0.075, 0]], radius: (u) => 0.050 * (1 - 0.4 * u), shade: () => ['#a8985c'], flat: 1.2, sides: 12, rings: 14 }), ball([0.29, 0.030, 0], 0.040, '#3d8f68', 0.8),
    ...[1, -1].flatMap((s) => [
      limb({ path: [[-0.03, 0.08, 0.05 * s], [-0.13, 0.19, 0.08 * s], [-0.25, 0.24, 0.10 * s], [-0.36, 0.33, 0.09 * s]], radius: (u) => 0.021 * (1 - u * 0.8), shade: gold, sides: 8, rings: 20 }), limb({ path: [[-0.17, 0.21, 0.09 * s], [-0.16, 0.29, 0.12 * s], [-0.20, 0.36, 0.13 * s]], radius: (u) => 0.014 * (1 - u * 0.8), shade: gold, sides: 7, rings: 10 }),
      limb({ path: [[0.27, 0.01, 0.045 * s], [0.38, 0.05, 0.13 * s], [0.34, -0.06, 0.22 * s], [0.18, -0.10, 0.30 * s], [0.06, -0.02, 0.34 * s]], radius: (u) => 0.011 * (1 - u * 0.85), shade: gold, sides: 6, rings: 26 }), ball([0.085, 0.085, 0.060 * s], 0.024, '#d8b23a'),
      ...[0, 1, 2, 3].map((k) => blade(0.20, 0.040, { bow: 0.1, tints: [[0, '#8a2a16'], [1, '#c98a2c']] }).rotateX(s * 1.2).rotateZ(2.5 + k * 0.28).translate(-0.08, 0.05 - k * 0.05, 0.05 * s)),
    ]),
  )
})

/** Columna estriada con su capitel jónico; el remate queda en Y=0 y el fuste baja bajo el suelo. */
export const columnModel = once(() => assemble(
  surface(144, 6, (u, v) => { const a = u * TAU, r = (0.335 - 0.03 * v) * (1 - 0.085 * Math.pow(Math.abs(Math.cos(a * 12)), 0.8)); return [-Math.sin(a) * r, -1.5 + v * 1.34, -Math.cos(a) * r] }, () => ['#c4bba9']),
  turned(along([[0, 0.31, -0.19], [0.15, 0.345, -0.180], [0.28, 0.345, -0.165], [0.36, 0.31, -0.155], [0.8, 0.42, -0.085], [1, 0.42, -0.075]]), () => ['#cfc6b4'], 48, 18), box(0.92, 0.075, 0.80, '#cfc6b4', '#d8d0c0', 0.014).translate(0, -0.075, 0),
))
/** Las volutas y el óvalo, dorados: son lo que dice «Grecia» de un vistazo. */
export const columnGiltModel = once(() => assemble(
  ...[1, -1].map((side) => limb({ path: Array.from({ length: 25 }, (_, i) => { const a = Math.PI / 2 - side * (i / 24) * TAU * 1.9, far = 0.125 * (1 - i / 27); return [side * 0.40 + Math.cos(a) * far, -0.165 + Math.sin(a) * far, 0.405] as const }), radius: (u) => 0.021 * (1 - u * 0.35), shade: () => ['#b9852c'], sides: 8, rings: 60 })),
  ...Array.from({ length: 9 }, (_, i) => ball([-0.24 + i * 0.06, -0.115, 0.415], 0.022, '#c4923a', 1.5)), hoop(0.325, 0.012, () => ['#b9852c']).rotateX(Math.PI / 2).translate(0, -0.215, 0),
))
export const laurelModel = once(() => assemble(hoop(0.52, 0.010, () => ['#7a5416']).rotateX(Math.PI / 2), ...Array.from({ length: 30 }, (_, i) => blade(0.20, 0.042, { cup: 0.3, bow: 0.18, tints: [[0, '#8a6018'], [1, '#d2a444']] }).rotateY(Math.PI / 2 + (i % 2 ? 0.55 : -0.45)).rotateX(i % 2 ? 0.3 : -0.3).translate(0, i % 3 ? 0.008 : 0.028, 0.52).rotateY((i / 30) * TAU))))

/** Un escalón de pirámide de un metro de lado: talud, tablero con greca y la escalinata por delante. */
export const tierModel = once(() => assemble(
  box(1, 0.16, 0.94, '#8f744c', '#a88a5e', 0.020), box(1.035, 0.065, 0.975, '#9c8055', '#b3966a', 0.014).translate(0, 0.158, 0), box(0.92, 0.035, 0.86, '#82683f', '#9c8055', 0.008).translate(0, 0.218, 0),
  ...[-0.38, -0.27, 0.27, 0.38].map((x) => box(0.070, 0.070, 0.985, '#7a2c1c', '#8f3a26', 0.008).translate(x, 0.045, 0)),
  ...[0, 1, 2, 3].map((step) => box(0.30, 0.060, 0.07, '#a88a5e', '#bda276', 0.008).translate(0, step * 0.060, 0.60 - step * 0.045)), ...[1, -1].map((side) => box(0.050, 0.25, 0.20, '#8f744c', '#a88a5e', 0.010).translate(side * 0.18, 0, 0.52)),
))
/** Brasero de piedra: pie, copa y el carbón dentro. */
export const brazierModel = once(() => assemble(
  turned(along([[0, 0.075, 0], [0.10, 0.078, 0.02], [0.20, 0.045, 0.04], [0.38, 0.040, 0.085], [0.52, 0.085, 0.125], [0.72, 0.120, 0.170], [0.84, 0.128, 0.185], [0.90, 0.108, 0.186], [1, 0.0, 0.160]]), (_u, v) => [v > 0.90 ? '#1c120c' : '#a8895c'], 20, 26),
  ...Array.from({ length: 8 }, (_, i) => box(0.034, 0.040, 0.02, '#8f3a26', '#a84a32', 0.006).translate(0, 0.128, 0.112).rotateY((i / 8) * TAU)),
))
/** Piedra del sol: rayos, anillos de glifos, jade y la cara con la lengua fuera. */
export const sunStoneModel = once(() => assemble(
  plate(star(16, 0.76, 0.56), '#a8701e', '#d2a044', { thick: 0.03, bevel: 0.022 }), plate(round(0.56, 40), '#7a4a14', '#b9852c', { thick: 0.07, bevel: 0.018 }),
  ...Array.from({ length: 20 }, (_, i) => box(0.075, 0.075, 0.03, '#b9852c', '#d8a848', 0.012).translate(0, 0.435, 0.055).rotateZ((i / 20) * TAU)), hoop(0.40, 0.014, () => ['#d2a044']).translate(0, 0, 0.055),
  plate(star(8, 0.38, 0.27), '#b9852c', '#e0b458', { thick: 0.11, bevel: 0.016 }), plate(round(0.245), '#1a5f4a', '#2f8a6c', { thick: 0.14, bevel: 0.014 }), plate(round(0.185), '#b9802a', '#dcae50', { thick: 0.18, bevel: 0.016 }),
  ...[1, -1].flatMap((side) => [ball([side * 0.072, 0.040, 0.105], 0.032, '#1c0f08'), limb({ path: [[side * 0.03, 0.085, 0.11], [side * 0.08, 0.10, 0.115], [side * 0.13, 0.075, 0.11]], radius: () => 0.012, shade: () => ['#dcae50'], sides: 6, rings: 10 }), ball([side * 0.215, 0.0, 0.07], 0.045, '#1a5f4a')]),
  box(0.045, 0.085, 0.03, '#dcae50', '#dcae50', 0.008).translate(0, -0.045, 0.11), box(0.115, 0.030, 0.02, '#1c0f08', '#1c0f08', 0.005).translate(0, -0.085, 0.105), plate('M-.030,-.07 L.030,-.07 L.024,-.19 L0,-.21 L-.024,-.19 Z', '#7a1c12', '#a8342a', { thick: 0.03, bevel: 0.008 }).translate(0, 0, 0.115),
))

// --- Bestiario -----------------------------------------------------------

/** Por dónde va el brazo de la bestia: de la muñeca al codo y de ahí a la tierra de la que sale. De pie y cortado por arriba parecía un tronco. */
const FORELEG: readonly Point[] = [[0, 0.11, 0.02], [0, 0.27, -0.06], [0, 0.48, -0.17], [0.01, 0.58, -0.36], [0.02, 0.42, -0.58], [0.02, 0.05, -0.70], [0.02, -0.45, -0.74]]
const forelegAt = (v: number): Point => { const s = v * (FORELEG.length - 1), i = Math.min(FORELEG.length - 2, Math.floor(s)), f = s - i, a = FORELEG[i]!, b = FORELEG[i + 1]!; return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)] }
const forelegGirth = (v: number) => mix(0.090, 0.150, Math.pow(v, 0.7)) * (1 + 0.10 * Math.sin(v * 9 + 1))
/** Zarpa delantera: antebrazo peludo, mano ancha y cuatro dedos. Pisa en Y=0 y mira hacia +Z; la otra es esta reflejada. */
export const beastPawModel = once(() => {
  const coat = (v: number, seed = 0) => blend([[0, '#9a7448'], [0.30, '#74522e'], [0.7, '#4c341e'], [1, '#2e2012']], Math.max(0, Math.min(1, v + (hash(seed, 3) - 0.5) * 0.34)))
  // El pelo son mechones que caen hacia la mano: con la piel lisa parecía un guante.
  const tufts = Array.from({ length: 150 }, (_, i) => {
    const v = Math.pow(hash(i, 1), 0.9), a = i * 2.39996, [x, y, z] = forelegAt(v), r = forelegGirth(v), [bx, by, bz] = forelegAt(Math.max(0, v - 0.16)), long = 0.10 + 0.09 * hash(i, 2)
    const fall = Math.hypot(bx - x, by - y, bz - z) || 1, out: Point = [Math.cos(a), Math.sin(a) * 0.55, Math.sin(a) * 0.84], down: Point = [(bx - x) / fall, (by - y) / fall, (bz - z) / fall]
    const from: Point = [x + out[0] * r * 0.82, y + out[1] * r * 0.82, z + out[2] * r * 0.82]
    const at = (k: number, lift: number): Point => [from[0] + (down[0] * k + out[0] * lift) * long, Math.max(0.03, from[1] + (down[1] * k + out[1] * lift) * long), from[2] + (down[2] * k + out[2] * lift) * long]
    return limb({ path: [from, at(0.5, 0.30), at(1, 0.26)], radius: (u) => (0.020 + 0.012 * hash(i, 4)) * Math.pow(1 - u * 0.96, 0.7), shade: (u) => [coat(v - 0.25 * u, i)], sides: 5, rings: 5 })
  })
  const toes = [-0.108, -0.037, 0.037, 0.108].map((x, i) => limb({
    path: [[x * 0.72, 0.085, 0.07], [x * 0.95, 0.105 - Math.abs(x) * 0.15, 0.17], [x * 1.06, 0.050, 0.262]], radius: (u) => 0.049 * Math.pow(1 - Math.pow(u, 5), 0.5) * (1 + 0.16 * Math.exp(-Math.pow((u - 0.52) / 0.16, 2))), shade: (u) => [blend([[0, coat(0.12, i)], [1, '#8f6b42']], u)], sides: 12, rings: 16,
  }))
  const knuckle = Array.from({ length: 34 }, (_, i) => { const x = (hash(i, 5) - 0.5) * 0.24, z = -0.06 + 0.24 * hash(i, 6), y = 0.155 - x * x * 2.6 - Math.max(0, z) * 0.32; return limb({ path: [[x, y - 0.02, z], [x * 1.1, y + 0.014, z + 0.05], [x * 1.16, y - 0.016, z + 0.105]], radius: (u) => 0.017 * Math.pow(1 - u * 0.95, 0.7), shade: () => [coat(0.10, i)], sides: 5, rings: 4 }) })
  return assemble(
    limb({ path: FORELEG, radius: (u) => forelegGirth(u), shade: (u) => [coat(u)], sides: 16, rings: 26 }),
    limb({ path: [[0, 0.090, -0.12], [0, 0.105, 0.0], [0, 0.080, 0.16]], radius: (u) => 0.118 * Math.sqrt(Math.sin(Math.PI * mix(0.14, 0.90, u))), flat: 1.16, shade: (u) => [blend([[0, coat(0.3)], [1, coat(0.05)]], u)], sides: 16, rings: 14 }),
    ...toes, ...knuckle, ...tufts,
  )
})
/** Las uñas, de hueso, con la punta clavada. */
export const beastClawModel = once(() => assemble(...[-0.108, -0.037, 0.037, 0.108].map((x) => limb({
  path: [[x * 1.05, 0.062, 0.255], [x * 1.10, 0.078, 0.318], [x * 1.14, 0.030, 0.372], [x * 1.15, -0.060, 0.392]], radius: (u) => 0.0205 * Math.pow(1 - u * 0.97, 0.75), shade: (u) => [blend([[0, '#4a3a26'], [0.35, '#a8946c'], [1, '#e2d6b8']], u)], flat: 1.25, sides: 9, rings: 16,
}))))

// --- Plaga, Marea, Forja, Goblins, Tercios -------------------------------

/** Mano de esqueleto que sale de la tierra y se cierra hacia +Z. */
export const boneHandModel = once(() => {
  const bone = (path: readonly Point[], thick: number) => limb({ path, radius: (u) => thick * (0.62 + 0.62 * Math.pow(Math.abs(u * 2 - 1), 3)), shade: (u) => [blend([[0, '#6a5636'], [0.25, '#a8956c'], [0.78, '#b09c74'], [1, '#70603e']], u)], sides: 9, rings: 12 })
  return assemble(
    bone([[-0.032, -0.75, 0], [-0.036, -0.35, 0], [-0.028, 0.02, 0]], 0.036), bone([[0.034, -0.75, 0.01], [0.040, -0.35, 0.012], [0.026, 0.02, 0]], 0.028), ball([-0.014, 0.022, 0.004], 0.030, '#8a7650', 0.7), ball([0.020, 0.020, 0.006], 0.024, '#8a7650', 0.7),
    ...[-1.5, -0.5, 0.5, 1.5].flatMap((i) => [
      bone([[i * 0.022, 0.02, 0], [i * 0.040, 0.09, 0.006], [i * 0.056, 0.16, 0.014]], 0.024), bone([[i * 0.056, 0.16, 0.014], [i * 0.068, 0.23, 0.030], [i * 0.076, 0.28, 0.066]], 0.022),
      bone([[i * 0.076, 0.28, 0.066], [i * 0.078, 0.29, 0.115], [i * 0.074, 0.25, 0.165]], 0.018),
    ]),
    bone([[0.03, 0.02, 0], [0.085, 0.07, 0.02], [0.130, 0.13, 0.05]], 0.023), bone([[0.130, 0.13, 0.05], [0.150, 0.18, 0.08], [0.135, 0.20, 0.13]], 0.019),
  )
})
export const tombModel = once(() => assemble(
  plate('M-.38,-.3 L-.39,.66 Q-.38,1.00 .01,1.02 Q.37,1.00 .39,.68 L.33,.55 L.38,.42 L.38,-.3 Z', '#5d6158', '#70756a', { thick: 0.11, bevel: 0.035 }), plate('M-.29,.06 L-.30,.64 Q-.28,.88 0,.90 Q.28,.88 .29,.64 L.28,.06 Z', '#4a4e46', '#3c4039', { thick: 0.125, bevel: 0.012 }),
  box(0.075, 0.44, 0.04, '#6a6f64', '#7c8176', 0.012).translate(0, 0.30, 0.085), box(0.27, 0.075, 0.04, '#6a6f64', '#7c8176', 0.012).translate(0, 0.56, 0.085), box(0.92, 0.16, 0.26, '#565a51', '#686d62', 0.03).translate(0, -0.04, 0.01),
))
/** Tapa de ataúd: tablas, cruz de hierro y clavos. Tumbada, con los pies hacia +Z. */
export const coffinLidModel = once(() => assemble(
  ...[-0.17, -0.057, 0.057, 0.17].map((x, i) => { const top = [0.34, 0.44, 0.44, 0.34][i]!, low = [-0.50, -0.52, -0.52, -0.50][i]!; return plate(polygon([[x - 0.052, low], [x + 0.052, low], [x + 0.052 + Math.sign(x) * 0.022, 0.10], [x + 0.050, top], [x - 0.050, top], [x - 0.052 + Math.sign(x) * 0.022, 0.10]]), '#4a3320', '#5d4229', { thick: 0.028, bevel: 0.009 }) }),
  box(0.50, 0.055, 0.03, '#3d2a1a', '#4e3722', 0.010).translate(0, 0.20, 0.022), box(0.44, 0.055, 0.03, '#3d2a1a', '#4e3722', 0.010).translate(0, -0.40, 0.022), box(0.045, 0.40, 0.03, '#2e2f30', '#45474a', 0.010).translate(0, -0.20, 0.038), box(0.20, 0.045, 0.03, '#2e2f30', '#45474a', 0.010).translate(0, 0.02, 0.040),
).rotateX(-Math.PI / 2))
/** Tierra removida alrededor de la fosa. */
export const moundModel = once(() => surface(60, 16, (u, v) => {
  const a = u * TAU, x = -Math.sin(a), z = -Math.cos(a), high = Math.sin(Math.PI * Math.pow(v, 0.8)) * (0.17 + 0.09 * Math.abs(lump(x * 1.9, v * 2, z * 1.9, 3)) + 0.05 * hash(Math.floor(u * 60) % 60, Math.floor(v * 16)))
  return [x * mix(0.40, 0.86, v), Math.max(0, high - 0.01), z * mix(0.42, 0.86, v) * 0.90]
}, (u, v) => [blend([[0, '#33241a'], [1, '#5a4330']], hash(Math.floor(u * 60) % 60, Math.floor(v * 16)))]))

/** Ondulación irregular de una sola dimensión: con senos, la espuma parecía la onda de una sierra. */
const wobble = (x: number, seed: number) => { const i = Math.floor(x), f = x - i; return mix(hash(i, seed), hash(i + 1, seed), f * f * (3 - 2 * f)) }
/**
 * Ola que rompe hacia la cámara: la cara es una rampa hueca, el labio se vuelca
 * solo en lo más alto y suelta jirones de espuma. Con el pie en curva y los
 * costados en punta parecía la boca de una ballena: el pie va recto, y un lado
 * cae de golpe mientras el otro se alarga, como cuando la ola va abriendo.
 */
export const waveModel = once(() => {
  const side: readonly Spot2[] = [[0, -1.20], [0.10, -0.98], [0.34, -0.74], [0.74, -0.52], [1.04, -0.35], [1.19, -0.18], [1.19, 0.03], [1.00, 0.26], [0.87, 0.20], [0.72, 0.01], [0.52, -0.07], [0.33, 0.00], [0.16, 0.14], [0.05, 0.35], [0, 0.60]]
  const swellAt = (x: number) => (x < 0 ? Math.pow(1 - Math.pow(-x, 2.8), 0.95) : (1 - x * x) * (1 - 0.38 * x))
  // Hilos de espuma que la cara se traga hacia arriba, cada uno con su largo y su grosor.
  const thread = (u: number, v: number) => {
    const at = u * 50 + 0.9 * Math.sin(v * 7 + u * 9), c = Math.floor(at), on = hash(c, 31)
    if (on < 0.34) return 0
    return Math.max(0, 1 - Math.abs(at - c - 0.5) * 2 / (0.20 + 0.50 * hash(c, 32))) * Math.min(1, Math.max(0, (v - 0.64 - 0.18 * hash(c, 33)) * 14)) * Math.min(1, Math.max(0, (0.84 + 0.20 * hash(c, 34) - v) * 9)) * (0.15 + 0.60 * on)
  }
  return surface(190, 70, (u, v) => {
    const s = v * (side.length - 1), i = Math.min(side.length - 2, Math.floor(s)), f = s - i, g = f * f * (3 - 2 * f), x = (u - 0.5) * 2
    const cap = swellAt(x), y = mix(side[i]![0], side[i + 1]![0], g), z = mix(side[i]![1], side[i + 1]![1], g), lip = Math.max(0, 1 - Math.abs(v - 0.515) * 8.5)
    const ragged = 1 + 0.15 * (wobble(u * 9, 3) - 0.5) + 0.07 * (wobble(u * 27, 4) - 0.5), drip = lip * (0.20 * Math.pow(wobble(u * 25, 5), 2) + 0.07 * wobble(u * 61, 7))
    return [x * 1.40, (y * ragged - drip + 0.018 * lump(x * 3, v * 4, 1, 2)) * cap, 0.60 - (0.60 - (z - lip * 0.20 * (1 - cap))) * (0.22 + 0.78 * cap) - 0.10 * x * x + 0.05 * (wobble(u * 14, 6) - 0.5) * v]
  }, (u, v) => {
    const torn = 0.070 * (wobble(u * 23, 1) - 0.5) + 0.045 * (wobble(u * 61, 2) - 0.5), x = Math.abs(u - 0.5) * 2
    const deep = blend([[0, '#0f4a5e'], [0.26, '#1a7282'], [0.33, '#48b4ac'], [0.375, '#e2f5ef'], [0.46, '#f8fdfb'], [0.535, '#eef8f4'], [0.565, '#a8dcd2'], [0.60, '#2f9492'], [0.66, '#1b7c80'], [0.74, '#1f8488'], [0.84, '#125e70'], [0.91, '#0e4f62'], [0.945, '#2a7c88'], [0.975, '#d2ede7'], [1, '#f4fbf8']], Math.max(0, Math.min(1, v + torn)))
    return [blend([[0, deep], [1, '#e6f6f1']], v > 0.62 ? thread(u, v) : 0), Math.min(1, v * 9) * Math.min(1, Math.max(0, 1 - x) * 7)]
  })
})
/** Lámina de agua que se queda en la losa. */
export const waterSheetModel = once(() => puddle('#15606c', '#cfeee6', 0.018, 0.62))
export const fishModel = once(() => assemble(
  limb({ path: [[-0.15, 0, 0], [0, 0.015, 0], [0.16, 0, 0]], radius: (u) => 0.042 * Math.pow(Math.sin(Math.PI * mix(0.10, 1, u)), 0.7), shade: (u) => [blend([[0, '#6f8f98'], [0.5, '#b9ccd0'], [0.9, '#8fa8b0'], [1, '#4f6c78']], u)], flat: 1.75, sides: 14, rings: 18 }),
  plate('M-.12,0 L-.25,.10 L-.205,0 L-.25,-.10 Z', '#5d7c88', '#9cb6bd', { thick: 0.006, bevel: 0.008 }), plate('M-.03,.06 L.05,.065 L-.02,.115 Z', '#5d7c88', '#9cb6bd', { thick: 0.006, bevel: 0.006 }), ball([0.10, 0.02, 0.034], 0.012, '#08161c'),
))

/** Media trampilla de acero remachado, con su franja de aviso. */
export const hatchModel = once(() => assemble(
  box(0.415, 0.050, 0.83, '#565c62', '#8a9298', 0.014), ...[-0.24, 0, 0.24].map((z) => box(0.28, 0.018, 0.16, '#4a5056', '#6f767c', 0.008).translate(-0.045, 0.045, z)),
  ...Array.from({ length: 9 }, (_, i) => box(0.075, 0.016, 0.088, i % 2 ? '#1c1d1f' : '#b9852a', i % 2 ? '#2c2e30' : '#cf9c3c', 0.005).translate(0.155, 0.046, -0.364 + i * 0.091)), ...[-0.35, -0.12, 0.12, 0.35].map((z) => ball([-0.175, 0.055, z], 0.020, '#a8aeb2', 0.6)),
))
/** Montacargas: plato de acero con aro de latón sobre un émbolo bruñido. */
export const liftModel = once(() => assemble(
  turned(along([[0, 0.40, -0.11], [0.2, 0.46, -0.09], [0.35, 0.50, -0.070], [0.6, 0.50, -0.018], [0.72, 0.45, 0], [1, 0.0, 0]]), (_u, v) => [v < 0.34 ? '#565c62' : v < 0.66 ? '#9c6c26' : '#7c848a'], 44, 24), ...Array.from({ length: 12 }, (_, i) => ball([Math.cos((i / 12) * TAU) * 0.415, 0.004, Math.sin((i / 12) * TAU) * 0.415], 0.020, '#b9852c', 0.6)),
  limb({ path: [[0, -1.5, 0], [0, -0.8, 0.0002], [0, -0.09, 0]], radius: (u) => 0.15 + (Math.floor(u * 9) % 2 ? 0 : 0.022), shade: (u) => [Math.floor(u * 9) % 2 ? '#a4acb2' : '#5d646a'], sides: 20, rings: 46 }),
))
export const gearModel = once(() => assemble(
  plate(polygon(Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * TAU, r = [0.45, 0.47, 0.37, 0.37][i % 4]!; return [Math.cos(a) * r, Math.sin(a) * r] })), '#8a5f22', '#c4923c', { thick: 0.07, bevel: 0.014 }), hoop(0.30, 0.020, () => ['#b9852c']).translate(0, 0, 0.045), hoop(0.14, 0.022, () => ['#a8742a']).translate(0, 0, 0.055),
  ...[0, 1, 2, 3, 4].map((i) => limb({ path: [bend([0.10, 0, 0.05], (i / 5) * TAU), bend([0.20, 0, 0.0502], (i / 5) * TAU), bend([0.30, 0, 0.05], (i / 5) * TAU)], radius: () => 0.026, shade: () => ['#9c6c26'], sides: 8, rings: 6 })), ball([0, 0, 0.05], 0.075, '#8f979c'), ...[0, 1, 2, 3, 4].map((i) => ball(bend([0.235, 0, 0.060], (i / 5) * TAU + 0.63), 0.022, '#c4923c')),
))

/** Cohete de feria hecho a martillazos: chapa remendada, aletas torcidas y su vara. */
export const rocketModel = once(() => assemble(
  limb({ path: [[0, -0.42, 0], [0, 0, 0.0002], [0, 0.40, 0]], radius: (u) => 0.135 + 0.006 * Math.sin(u * 40), shade: (u) => [Math.floor(u * 7) % 2 ? '#7a2016' : '#b08a34'], sides: 20, rings: 56 }), limb({ path: [[0, 0.40, 0], [0, 0.56, 0.0002], [0, 0.74, 0]], radius: (u) => 0.18 * Math.pow(1 - u, 0.9) + 0.004, shade: (u) => [u < 0.12 ? '#b08a34' : '#2c5c36'], sides: 20, rings: 16 }),
  limb({ path: [[0, -0.52, 0], [0, -0.46, 0.0002], [0, -0.40, 0]], radius: (u) => 0.12 - 0.05 * u, shade: () => ['#2c2a28'], sides: 16, rings: 8 }), ...[0, 1, 2].map((i) => plate('M.10,-.16 L.33,-.58 L.10,-.44 Z', '#2c5c36', '#5f8a54', { thick: 0.016, bevel: 0.012 }).rotateY((i / 3) * TAU + 0.3)),
  box(0.13, 0.11, 0.02, '#6a6f74', '#8f9498', 0.008).translate(0.02, 0.02, 0.135), ...[-0.3, -0.06, 0.2].flatMap((y) => [0, 1, 2, 3, 4, 5].map((i) => ball([Math.cos(i * 1.05) * 0.138, y, Math.sin(i * 1.05) * 0.138], 0.012, '#c9ccce'))), rod([0.10, -0.95, -0.08], [0.10, 0.25, -0.10], 0.020, () => ['#5d4226']),
))
export const nutModel = once(() => assemble(...[0, 1, 2, 3, 4, 5].map((i) => box(0.085, 0.045, 0.030, '#8a7a5a', '#b9a67c', 0.008).translate(0, 0, 0.066).rotateY((i / 6) * TAU))))

/** El asta de la pica, con su regatón. */
export const pikeModel = once(() => rod([0, 0, 0], [0, 2.04, 0], 0.023, (u) => [u > 0.94 ? '#4a4f54' : '#5f4226'], { sides: 10, rings: 20 }))
export const pikeHeadModel = once(() => assemble(plate('M-.050,2.06 L-.012,2.30 L0,2.44 L.012,2.30 L.050,2.06 L.018,1.98 L-.018,1.98 Z', '#9aa2a8', '#c9d0d4', { thick: 0.012, bevel: 0.014 }), limb({ path: [[0, 1.86, 0], [0, 1.93, 0.0001], [0, 2.02, 0]], radius: (u) => 0.030 * (1 - u * 0.4), shade: () => ['#7c848a'], sides: 10, rings: 8 })))
/** La cinta roja que lleva bajo el hierro. */
export const pikeRibbonModel = once(() => surface(18, 3, (u, v) => [0.02 + u * 0.34, 1.88 - u * 0.10 + (v - 0.5) * 0.075 * (1 - u * 0.4), 0.03 * Math.sin(u * 9)], () => ['#861a12']))
/** Bandera de los Tercios: el aspa de Borgoña, nudosa, sobre lienzo crudo. Cuelga del palo hacia +X. */
export const bannerModel = once(() => surface(90, 64, (u, v) => [u * 0.90, 1.28 + v * 0.70 - u * 0.05, 0], (u, v) => {
  const x = (u - 0.5) * 1.3, y = v - 0.5, knots = 0.050 + 0.030 * Math.abs(Math.sin((x - y) * 24))
  return [Math.min(Math.abs(x - y), Math.abs(x + y)) < knots && Math.abs(y) < 0.44 ? '#9a160e' : u < 0.02 || v < 0.03 || v > 0.97 ? '#a89878' : '#d2c7aa']
}))
/** Vela negra, gastada y rota por abajo, con la calavera pintada. Cuelga de la verga: la verga en Y=0. */
export const sailModel = once(() => surface(112, 96, (u, v) => {
  const x = (u - 0.5) * 2, torn = v > 0.80 ? 0.13 * wobble(u * 15, 7) + 0.07 * hash(Math.floor(u * 41), 2) : 0
  return [x * 0.64 * (1 - 0.10 * v), -v * 1.06 + torn * (v - 0.80) * 5, 0.17 * Math.sin(Math.PI * v) * (1 - x * x * 0.6)]
}, (u, v) => {
  const x = (u - 0.5) * 1.28, y = 0.46 - v * 1.02, ax = Math.abs(x)
  const head = Math.hypot(x / 0.205, (y - 0.06) / 0.175) < 1, jaw = ax < 0.115 - Math.max(0, -y - 0.14) * 0.35 && y < -0.04 && y > -0.215
  const eye = Math.hypot((ax - 0.082 - y * 0.12) / 0.056, (y - 0.03) / 0.052) < 1, nose = y < -0.035 && y > -0.095 && ax < 0.008 + (-0.035 - y) * 0.42, teeth = y < -0.135 && (Math.abs(y + 0.168) < 0.007 || Math.abs(Math.sin(x * 74)) < 0.30)
  const bone = (way: number) => { const along_ = x * 0.90 + way * (y + 0.265) * 0.42, off = Math.abs((y + 0.265) * 0.90 - way * x * 0.42); return Math.abs(along_) < 0.30 && off < 0.024 + (Math.abs(along_) > 0.255 ? 0.018 : 0) }
  // Paños cosidos, cada uno con su desteñido.
  const cloth = Math.floor(u * 7), seam = Math.abs(u * 7 - cloth - 0.5) > 0.485, faded = wobble(u * 31 + v * 4, 8) * 0.5 + wobble(v * 23 + u * 6, 9) * 0.5
  if (((head || jaw) && !eye && !nose && !teeth) || (!(head || jaw) && (bone(1) || bone(-1)))) return [faded > 0.70 ? '#8d8571' : '#d6ccb2']
  return [seam ? '#17161b' : blend([[0, '#24232b'], [1, hash(cloth, 3) > 0.5 ? '#3b3942' : '#33313a']], faded)]
}))
/** El palo y la verga de la que cuelga. */
export const mastModel = once(() => assemble(rod([0, -2.6, -0.05], [0, 0.30, -0.05], 0.045, () => ['#4f3822'], { sides: 12, rings: 24 }), limb({ path: [[-0.76, 0.02, 0], [0, 0.02, 0.0002], [0.76, 0.02, 0]], radius: (u) => 0.030 - 0.014 * Math.abs(u * 2 - 1), shade: () => ['#5d4329'], sides: 10, rings: 20 }), ...[-0.5, -0.25, 0.25, 0.5].map((x) => hoop(0.040, 0.010, () => ['#8a6c42'], { rings: 16 }).rotateY(Math.PI / 2).translate(x, 0.02, 0))))
export const poleModel = once(() => assemble(rod([0, -0.4, 0], [0, 2.02, 0], 0.024, () => ['#5a3f24'], { sides: 10, rings: 20 })))
export const finialModel = once(() => assemble(ball([0, 2.05, 0], 0.040, '#b9852c'), plate('M-.030,2.08 L0,2.22 L.030,2.08 Z', '#b9852c', '#dcae50', { thick: 0.012, bevel: 0.010 })))

// --- Corsarios, Hongos, Enanos, Centauros, Minotauros --------------------

/** Cabo de tres cordones, de un metro: cuelga del origen hacia abajo. */
export const ropeModel = once(() => surface(21, 260, (u, v) => {
  const a = u * TAU, r = 0.036 * (0.74 + 0.30 * Math.pow(Math.abs(Math.cos(1.5 * a - v * 105)), 0.6))
  return [Math.sin(a) * r + 0.003 * Math.sin(v * 7), -v, Math.cos(a) * r]
}, (u, v) => [blend([[0, '#4f3a20'], [1, '#a08556']], Math.pow(Math.abs(Math.cos(1.5 * u * TAU - v * 105)), 0.7))]))
export const coinModel = once(() => assemble(turned(along([[0, 0, -0.012], [0.35, 0.062, -0.012], [0.42, 0.064, -0.016], [0.5, 0.076, 0], [0.58, 0.064, 0.016], [0.65, 0.062, 0.012], [1, 0, 0.012]]), () => ['#b9852c'], 22, 14), ball([0, 0.010, 0], 0.030, '#c9983c', 0.35)))
/** Seta gigante: sombrero húmedo con verrugas, laminillas por debajo y su anillo. Mide un metro. */
export const mushroomModel = once(() => {
  const warts = Array.from({ length: 26 }, (_, i) => [hash(i, 1), 0.10 + 0.82 * Math.pow(hash(i, 2), 0.8), 0.030 + 0.030 * hash(i, 3)] as const)
  const cap = (v: number): Spot2 => { const a = v * Math.PI * 0.5; return [0.54 * Math.cos(a) + 0.025 * Math.sin(v * Math.PI), 0.69 + 0.35 * Math.sin(a)] }
  return assemble(
    turned(along([[0, 0.20, -0.06], [0.15, 0.165, 0.04], [0.5, 0.110, 0.36], [0.85, 0.120, 0.66], [1, 0.16, 0.74]]), (u, v) => [blend([[0, '#6f7c66'], [0.5, '#a8b39c'], [1, '#7f9c90']], v + 0.05 * Math.sin(u * TAU * 9))], 26, 18),
    turned(cap, (_u, v) => [blend([[0, '#3f9a96'], [0.12, '#1f6f78'], [0.6, '#154f62'], [1, '#0f3a50']], v)], 60, 26), ...warts.map(([u, v, size]) => { const [r, y] = cap(v); return ball([Math.cos(u * TAU) * r, y, Math.sin(u * TAU) * r], size, '#c4d8c4', 0.55, 8) }),
    surface(104, 5, (u, v) => { const a = u * TAU, r = mix(0.14, 0.545, v); return [Math.cos(a) * r, 0.70 - 0.05 * Math.sin(v * Math.PI) - 0.030 * Math.abs(Math.sin(a * 26)) * (1 - v * 0.7), Math.sin(a) * r] }, (u) => [Math.abs(Math.sin(u * TAU * 26)) > 0.5 ? '#9fc4b2' : '#3f6f68']),
    turned(along([[0, 0.125, 0.50], [0.5, 0.20, 0.47], [1, 0.215, 0.44]]), () => ['#a8b39c'], 30, 6),
  )
})

/** Puerta de los enanos: jambas de sillares, dintel y clave. */
export const gateModel = once(() => {
  const tones: readonly (readonly [string, string])[] = [['#665f54', '#7f776a'], ['#736b5f', '#8c8475'], ['#5d564c', '#766e62']]
  const stone = (i: number) => tones[i % 3]!
  return assemble(
    ...[1, -1].flatMap((side) => [0, 1, 2, 3].flatMap((row) => [box(0.20, 0.335, 0.40, ...stone(row + (side > 0 ? 1 : 0)), 0.022).translate(side * (0.58 + (row % 2) * 0.09), row * 0.345 - 0.02, 0), box(row % 2 ? 0.12 : 0.16, 0.335, 0.36, ...stone(row + 2), 0.022).translate(side * (row % 2 ? 0.52 : 0.765), row * 0.345 - 0.02, 0)])),
    box(0.58, 0.28, 0.44, ...stone(0), 0.026).translate(-0.56, 1.37, 0), box(0.58, 0.28, 0.44, ...stone(1), 0.026).translate(0.56, 1.37, 0), box(0.44, 0.13, 0.38, ...stone(2), 0.022).translate(-0.42, 1.665, 0), box(0.44, 0.13, 0.38, ...stone(1), 0.022).translate(0.42, 1.665, 0), box(1.06, 0.06, 0.34, ...stone(0), 0.018).translate(0, 1.80, 0),
  )
})
/** La clave y los herrajes, de bronce. */
export const gateCrestModel = once(() => assemble(
  plate('M-.17,1.32 L.17,1.32 L.24,1.80 L-.24,1.80 Z', '#7a5420', '#b9852c', { thick: 0.46, bevel: 0.022 }), limb({ path: [[0, 1.42, 0.25], [0, 1.56, 0.2502], [0, 1.72, 0.25]], radius: () => 0.022, shade: () => ['#c4923c'], sides: 8, rings: 8 }), box(0.26, 0.11, 0.05, '#9c6c26', '#c4923c', 0.016).translate(0, 1.62, 0.25),
  ...[1, -1].map((side) => hoop(0.07, 0.014, () => ['#9c6c26']).translate(side * 0.60, 0.95, 0.225)),
))
/** Las runas: frías son surcos negros y encendidas, oro. */
export const runesModel = once(() => {
  const rune = (x: number, y: number, kind: number) => [rod([x, y - 0.060, 0.236], [x, y + 0.060, 0.236], 0.012, () => ['#ff9c2a'], { sides: 6, rings: 3 }), rod([x, y + (kind % 2 ? 0.055 : 0.012), 0.236], [x + 0.045, y + (kind % 3 ? 0.012 : 0.055), 0.236], 0.011, () => ['#ff9c2a'], { sides: 6, rings: 3 }), ...(kind % 2 ? [rod([x, y - 0.01, 0.236], [x + 0.042, y - 0.045, 0.236], 0.010, () => ['#ff9c2a'], { sides: 6, rings: 3 })] : [])]
  return assemble(...[-0.76, -0.62, -0.48, -0.34, 0.30, 0.44, 0.58, 0.72].flatMap((x, i) => rune(x, 1.51, i)), ...[1, -1].flatMap((side) => [0.15, 0.49, 0.84, 1.18].flatMap((y, i) => rune(side * 0.63 - 0.02, y, i + 1).map((part) => part.translate(0, 0, -0.022)))))
})
/** Una hoja de la puerta: bronce repujado, bandas de hierro y aldaba. La bisagra en X=0 y abre hacia -X. */
export const doorModel = once(() => assemble(
  box(0.48, 1.34, 0.055, '#6a451c', '#8f6228', 0.014).translate(-0.24, 0, 0), ...[0.30, 0.74].flatMap((y) => [box(0.34, 0.32, 0.03, '#7c5222', '#a8742c', 0.016).translate(-0.24, y, 0.032), plate(star(8, 0.11, 0.06), '#8f6228', '#c4923c', { thick: 0.02, bevel: 0.010 }).translate(-0.24, y + 0.16, 0.055)]),
  ...[0.18, 0.66, 1.12].map((y) => box(0.46, 0.065, 0.085, '#34373a', '#55595d', 0.012).translate(-0.24, y, 0)), ...[0.21, 0.69, 1.15].flatMap((y) => [-0.06, -0.24, -0.42].map((x) => ball([x, y, 0.050], 0.022, '#b9852c'))), hoop(0.062, 0.014, () => ['#c4923c']).translate(-0.39, 0.56, 0.075),
))

/** Mata de hierba alta de la llanura. */
export const grassModel = once(() => assemble(...Array.from({ length: 13 }, (_, i) => {
  const a = i * 2.4, far = 0.015 + 0.045 * hash(i, 3), tall = 0.22 + 0.18 * hash(i, 4), lean = 0.06 + 0.10 * hash(i, 5)
  return limb({ path: [[Math.cos(a) * far, -0.03, Math.sin(a) * far], [Math.cos(a) * (far + lean * 0.3), tall * 0.55, Math.sin(a) * (far + lean * 0.3)], [Math.cos(a) * (far + lean), tall, Math.sin(a) * (far + lean)]], radius: (u) => 0.015 * Math.pow(1 - u, 0.6), shade: (u) => [blend([[0, '#3f4f1e'], [0.55, '#7f7a34'], [1, '#b39a58']], u)], flat: 0.35, sides: 6, rings: 9 })
})))
export const brickModel = once(() => assemble(box(0.415, 0.225, 0.24, '#7c4f34', '#93654a', 0.020).translate(0, -0.112, 0), box(0.425, 0.014, 0.225, '#8f8474', '#a0967f', 0.004).translate(0, -0.122, 0)))

// --- Kalevala, Colosos, Alba, Grillete, Genios, Licántropos --------------

/** Abeto nevado: pisos de ramas caídas con la nieve amontonada a rodales y el verde asomando por debajo. */
export const pineModel = once(() => assemble(rod([0, -0.1, 0], [0, 0.30, 0], 0.030, () => ['#3a2a1c']), ...[[0.14, 0.27, 0.30], [0.29, 0.22, 0.27], [0.43, 0.17, 0.25], [0.56, 0.12, 0.22], [0.67, 0.07, 0.20]].map(([y, r, tall], floor) => surface(64, 9, (u, v) => {
  const a = u * TAU, branch = Math.abs(Math.sin(a * 5.5 + floor * 1.3)), jag = 1 + (0.34 * branch + 0.18 * hash(Math.floor(u * 22), floor)) * Math.pow(1 - v, 1.5)
  return [Math.cos(a) * r! * (1 - v) * jag, y! + tall! * v - 0.16 * (jag - 1) * (1 - v) + 0.008 * hash(Math.floor(u * 64), Math.floor(v * 9) + floor), Math.sin(a) * r! * (1 - v) * jag]
}, (u, v) => {
  const lies = wobble(u * 15, 40 + floor) * 0.55 + wobble(u * 37 + v * 3, 50 + floor) * 0.45
  return [v > 0.10 + 0.50 * (1 - lies) && lies > 0.34 && v < 0.97 ? (lies > 0.52 ? '#e6eef3' : '#b4c6d3') : blend([[0, '#2d5a42'], [1, '#14291e']], Math.min(1, v * 1.6))]
}))))

/** Huevo de saurio, moteado. El borde roto de una mitad encaja con el de la otra. */
export const shellRim = (u: number) => 0.56 + 0.075 * (Math.abs(((u * 9) % 1) * 2 - 1) - 0.5) + 0.03 * Math.sin(u * TAU * 2 + 1)
const shell = (from: (u: number) => number, to: (u: number) => number, colors: readonly [string, string]) => surface(72, 26, (u, v) => {
  const w = mix(from(u), to(u), v), a = w * Math.PI, r = 0.47 * Math.sin(a) * (1 + 0.10 * Math.cos(a))
  return [-Math.sin(u * TAU) * r, 0.62 - 0.62 * Math.cos(a), -Math.cos(u * TAU) * r]
}, (u, v) => {
  const w = mix(from(u), to(u), v), speck = Math.sin(u * TAU * 5 + Math.sin(w * 13) * 2.1) * Math.sin(w * 21 + Math.sin(u * TAU * 3) * 1.7), fine = Math.sin(u * TAU * 23 + w * 9) * Math.sin(w * 67 + Math.sin(u * TAU * 7) * 3)
  return [speck > 0.42 ? '#4f3a22' : speck > 0.30 || fine > 0.80 ? '#7c6140' : blend([[0, colors[0]], [1, colors[1]]], w)]
})
export const eggLowModel = once(() => shell(() => 0.001, shellRim, ['#8f7c58', '#a8966e']))
export const eggTopModel = once(() => shell(shellRim, () => 0.999, ['#a8966e', '#b9a87e']).translate(0, -0.7, 0))
/** Trozo de cascarón, abombado. */
export const shellBitModel = once(() => surface(7, 7, (u, v) => { const x = (u - 0.5) * 2, z = (v - 0.5) * 2, r = 0.095 * (1 - 0.35 * Math.abs(x * z)) * (1 + 0.22 * Math.sin(u * 9 + v * 13)); return [x * r, 0.045 * (1 - (x * x + z * z) * 0.5), z * r] }, (u, v) => [hash(Math.floor(u * 7), Math.floor(v * 7)) > 0.72 ? '#6a5232' : '#b0a078']))

/** Eslabón de cadena, a lo alto. */
export const linkModel = once(() => limb({
  path: Array.from({ length: 29 }, (_, i) => { const a = (i / 28) * TAU; return [Math.cos(a) * 0.070, Math.sin(a) * 0.070 + Math.sign(Math.sin(a)) * 0.052 * Math.min(1, Math.abs(Math.sin(a)) * 3), 0] as const }), radius: () => 0.024, shade: () => ['#4f4d4c'], sides: 10, rings: 44,
}))
/** Bola de preso con su argolla y su costura de molde. */
export const shackleModel = once(() => assemble(ball([0, 0.19, 0], 0.19, '#35363a', 1, 22), hoop(0.192, 0.008, () => ['#45474b']).rotateX(Math.PI / 2).translate(0, 0.19, 0), limb({ path: [[0, 0.36, 0], [0, 0.385, 0.0001], [0, 0.41, 0]], radius: () => 0.040, shade: () => ['#45474b'], sides: 10, rings: 5 }), hoop(0.055, 0.019, () => ['#5d5f63']).translate(0, 0.455, 0)))

/** Lámpara de aceite: panza repujada, pitorro largo, asa y tapa. */
export const lampModel = once(() => assemble(
  turned(along([[0, 0.15, 0], [0.06, 0.165, 0.018], [0.10, 0.15, 0.032], [0.18, 0.060, 0.06], [0.28, 0.07, 0.09], [0.42, 0.22, 0.15], [0.50, 0.248, 0.185], [0.56, 0.248, 0.205], [0.70, 0.19, 0.265], [0.78, 0.115, 0.290], [0.82, 0.120, 0.300], [0.90, 0.055, 0.350], [1, 0.0, 0.375]]), (u, v) => [v > 0.48 && v < 0.58 ? (Math.sin(u * TAU * 14) > 0 ? '#1c5f74' : '#a8742a') : '#a8742a'], 42, 56),
  limb({ path: [[0.18, 0.17, 0], [0.34, 0.165, 0], [0.45, 0.255, 0], [0.57, 0.315, 0]], radius: (u) => 0.078 * (1 - u * 0.66) + (u > 0.93 ? 0.016 : 0), shade: () => ['#a8742a'], sides: 14, rings: 30 }),
  limb({ path: [[-0.20, 0.24, 0], [-0.34, 0.36, 0], [-0.48, 0.28, 0], [-0.40, 0.14, 0], [-0.27, 0.16, 0]], radius: (u) => 0.024 + 0.008 * Math.sin(u * 30), shade: () => ['#9c6a22'], sides: 9, rings: 34 }), ball([0, 0.405, 0], 0.030, '#7a1420'), hoop(0.255, 0.010, () => ['#c4923c'], { rings: 60 }).rotateX(Math.PI / 2).translate(0, 0.195, 0),
))
/** La luna, entera: su luz la pone ella. */
export const moonModel = once(() => turned((v) => [Math.sin(Math.PI * v), -Math.cos(Math.PI * v)], (u, v) => {
  const sea = lump(Math.sin(u * TAU) * Math.sin(Math.PI * v) * 0.55, Math.cos(Math.PI * v) * 0.6, Math.cos(u * TAU) * Math.sin(Math.PI * v) * 0.55, 1)
  return [blend([[0, '#8f8a7e'], [0.5, '#c4bca6'], [1, '#d8d0b8']], 0.5 + sea * 0.9)]
}, 64, 40))
