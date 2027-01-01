import type { FactionId } from '../game'
import { bladeModel } from './armoury'
import { moltenShards, pushedShards, rubbleShards } from './arrivalFloor'
import * as m from './arrivalModels'
import { CARD_TALL, into, lerp, out, ramp, ROPE, ropeSwing, soft, spring, swell, WHEEL, wheelTurn } from './arrivalMotion'
import {
  around, chance, closing, cloud, drift, dust, flames, flash, flicker, FOOT, gloom, hold, jolt, L, lamp, litCard, pairs, petals, pit, roar, scatter, solid, sparks, spread, TAU, toss, veil, wave,
  type ArrivalSet, type Choreography, type Curve, type Place, type SlabPart, type VeilPart,
} from './arrivalStage'
import * as v from './arrivalVeils'

/**
 * La puesta en escena con la que llega cada pueblo: qué piezas salen, dónde está
 * cada una en cada momento y qué deja en la losa al posarse. Las dibuja
 * `ArrivalScene.tsx` y van con el mismo reloj que la carta (`arrivalMotion.ts`).
 *
 * Todas siguen la misma receta para que parezcan de verdad: algo rompe la losa
 * que se está viendo, lo que sale tiene peso y materia, la luz cae sobre la mesa
 * y sobre la carta, y al final queda polvo o humo que se asienta.
 */

/** Alrededor de la casilla pero dejando libre el frente, que es donde está la ilustración. */
const AROUND = [0.25, 1.05, 2.05, 2.9, 3.65, 5.75] as const
/** Nieve o ceniza fina: puntos blandos que caen meciéndose. */
const flakes = (ink: string, count: number, options: { readonly from: number; readonly until: number; readonly high?: number; readonly wide?: number; readonly life?: number; readonly size?: number; readonly solid?: number; readonly alpha?: number }): VeilPart => {
  const { from, until, high = 2.0, wide = 1.15, life = 0.95, size = 0.034, solid: cover = 0.9, alpha = 0.95 } = options
  return veil(v.puffVeil, { solid: cover, puff: true }, (t, i, p) => {
    const u = (t - lerp(from, until, chance(i, 61))) / (life * (0.8 + 0.5 * chance(i, 62)))
    if (u <= 0 || u >= 1) return
    const sway = u * 8 + i * 1.7
    p.at(spread(i, 63) * wide + Math.sin(sway) * 0.10, high * (0.6 + 0.5 * chance(i, 64)) * (1 - u) + 0.02, spread(i, 65) * wide * 0.8 + Math.cos(sway) * 0.06).face().size(size * (0.6 + 0.9 * chance(i, 66))).ink(ink).fade(alpha * Math.min(1, u * 6) * Math.min(1, (1 - u) * 5) * closing(t))
  }, { count, order: 8 })
}

// --- Coreografías que comparten dos piezas de la misma cosa --------------

const rooted: Choreography = (t, i, p) => {
  const late = i * 0.022, up = out(ramp(t, 0.04 + late, 0.32 + late)), small = i > 3 ? 0.68 : 1
  p.at(0, -1.25 * (1 - up) - 1.25 * soft(ramp(t, 0.72 + late, 1.16 + late)), i > 3 ? 0.10 : -0.05).turn(AROUND[i]!, 0, 0.06 * Math.sin(t * 20 + i * 2) * (1 - ramp(t, 0.3, 0.8))).size((i % 2 ? -1 : 1) * small * 1.04, small * (0.9 + 0.1 * (i % 3)), small * 1.04)
}
const crystalAt = (t: number, i: number): readonly [number, number, number, number] => {
  const a = (i / 9) * TAU + t * 8.5 + 3.4 * into(ramp(t, 0.05, 0.42)), u = ramp(t, 0.02, 0.42), far = lerp(1.35, 0.16, into(u))
  return [Math.cos(a) * far, lerp(0.24 + (i % 3) * 0.32, 0.56, into(u)), -Math.sin(a) * far, a]
}
/** Ala de plumas: la mano lleva las largas y el brazo las cortas; plegada, todas miran al suelo. */
const winged: Choreography = (t, i, p) => {
  if (t < 0.46) return
  const side = pairs(i), k = Math.floor(i / 2), o = spring(ramp(t, 0.47, 0.74)), beat = 0.16 * Math.sin(ramp(t, 0.74, 1.3) * TAU) * (1 - ramp(t, 1.1, 1.3)), lift = lerp(1.5, 0.78, o) - beat * 0.5
  const handX = 0.15 + 0.46 * o * Math.cos(lift), handY = 0.58 + 0.46 * Math.sin(lift), hand = k < 9, u = hand ? k / 8 : (k - 9) / 7
  const angle = hand ? lerp(-1.45, lerp(1.28, -0.62, u) - beat, o) : lerp(-1.5, -0.86 - 0.34 * u - beat, o), long = hand ? lerp(0.55, 0.98 - 0.34 * u, o) : lerp(0.42, 0.60 - 0.18 * u, o)
  p.at(side * (hand ? handX : lerp(handX, 0.13, u)), hand ? handY : lerp(handY, 0.60, u), -0.24 - 0.007 * k).turn(side > 0 ? 0 : Math.PI, 0, angle).size(long, 1, 0.82)
  p.spin = Math.PI / 2 + 0.22
}
const pikes: Choreography = (t, i, p) => {
  const way = i < 4 ? -1 : 1, row = i % 4, late = row * 0.018, x = way * (0.46 + (row % 2) * 0.20), z = row < 2 ? 0.36 : -0.34
  const open = soft(ramp(t, 0.34 + late, 0.52 + late)), tap = swell(t, L + 0.02, L + 0.12) * 0.10
  p.at(x + way * 0.10 * open, -2.5 * (1 - out(ramp(t, 0.0 + late, 0.15 + late))) - 2.5 * soft(ramp(t, 0.94 + late, 1.32 + late)) + tap - 0.03, z).turn(0, z > 0 ? 0.05 : -0.05, way * lerp(0.38, -0.30, open)).size(1, 0.80, 1)
}
const standard: Choreography = (t, _i, p, { hand }) => p.at(-hand * 0.80, -2.3 * (1 - out(ramp(t, 0.02, 0.2))) - 2.3 * soft(ramp(t, 1.06, 1.42)), -0.42).turn(hand > 0 ? 0.12 : Math.PI - 0.12, 0, 0.04).size(0.95)
const columned: Choreography = (t, i, p, { card }) => {
  // La del medio sube la carta; las otras dos, más finas, hacen de templo detrás.
  if (i) p.at(pairs(i) * 0.76, 1.34 * out(ramp(t, 0.06 + i * 0.03, 0.34 + i * 0.03)) - 1.42 * into(ramp(t, 0.80 + i * 0.03, 1.16)) - 0.05, -0.34).turn(0.2 * i).size(0.42, 1, 0.42)
  else if (t < 0.74) p.at(0, (t < 0.1 ? -0.05 : card.height) + FOOT - 0.10 * ramp(t, L - 0.02, 0.72) - 0.01, -0.03).turn(0.1)
}
const gated = (t: number) => -2.05 * (1 - out(ramp(t, 0, 0.17))) - 2.1 * into(ramp(t, 0.76, 1.16))
const portal: Choreography = (t, _i, p) => p.at(Math.sin(t * 130) * 0.008 * swell(t, 0, 0.2), gated(t), -0.42).size(0.86)
/** Por dónde va el dragón: sale de la losa, rodea la carta dos veces subiendo y se pierde en el aire. */
const coil = (q: number, hand: number): readonly [number, number, number] => { const a = 2.4 + q * TAU * 1.75, far = 0.70 - 0.07 * q + 0.04 * Math.sin(q * 19); return [hand * Math.cos(a) * far, -0.28 + q * 1.62 + 0.05 * Math.sin(q * 26), -Math.sin(a) * far * 0.80] }
const dragonHead = (t: number) => 1.55 * soft(ramp(t, 0.02, 1.12)) + 0.02
const serpent = (behind: number, size: number): Choreography => (t, i, p, { hand }) => {
  const q = dragonHead(t) - (i + behind) * 0.0175
  if (q <= 0) return
  const [x, y, z] = coil(q, hand), [ax, ay, az] = coil(q + 0.012, hand), slim = behind ? lerp(1.1, 0.30, Math.pow(i / 37, 1.5)) : 1
  p.at(x, y, z).aim(ax - x, ay - y, az - z).size(size, size * slim, size * slim)
}
const graveHeat: Curve = (t) => hold(t, 0.03, 0.2, 0.7, 1.3)
/** El humo que suelta un fuego, ya por encima de las llamas. */
const fumes = (count: number, from: number, until: number, start: (i: number) => readonly [number, number, number], size: readonly [number, number] = [0.25, 0.85], tall = 1.0): VeilPart =>
  cloud('smoke', { count, from, until, life: 0.52, size, inks: ['#2c2521', '#3d342d', '#1d1815'], alpha: 0.62, start, go: (i) => [spread(i, 81) * 0.30, tall * (0.7 + 0.6 * chance(i, 82)), spread(i, 83) * 0.15], order: 6 })
/** Trozos de losa que flotan hacia la grieta y vuelven a caer en su sitio. */
const adrift: SlabPart = { kind: 'slab', shards: rubbleShards, count: 1, squared: true, place: (t, shard, i, p) => {
  if (t < 0.04 || t > 1.16) return
  const late = 0.10 * chance(i, 51), up = soft(ramp(t, 0.05 + late, 0.46 + late)) * (1 - into(ramp(t, 0.80 + late * 0.5, 1.06 + late * 0.5))), blown = swell(t, 0.78, 1.0)
  p.at(shard.x * (1 + 0.35 * up + 0.5 * blown), 0.003 + (0.10 + 0.55 * chance(i, 52)) * up + 0.03 * Math.sin(t * 9 + i) * up, shard.z * (1 + 0.2 * up + 0.5 * blown) - 0.10 * up).turn(spread(i, 53) * 1.4 * up).tip(shard.angle, (0.35 + 0.8 * chance(i, 54)) * up)
} }

/** Las zarpas salen de la tierra por detrás, caen a los lados de la carta y arañan la losa hasta que se las vuelve a tragar. */
const clawed: Choreography = (t, i, p) => {
  const late = i * 0.018, rise = out(ramp(t, 0.30 + late, 0.44 + late)), sink = into(ramp(t, 1.0 + late, 1.24 + late))
  if (rise <= 0 || sink >= 1) return
  const way = pairs(i), slam = into(ramp(t, 0.46, L - 0.005)), drag = soft(ramp(t, 0.66, 0.94)), press = Math.sin(t * 90) * swell(t, 0.64, 0.94), raised = -1.22 * (1 - slam) + 0.05 * press, c = Math.cos(raised), s = Math.sin(raised), big = 1.22
  // Gira sobre el hombro, que se queda enterrado.
  p.at(way * (0.56 - 0.03 * drag), (-0.45 + 0.45 * c - 0.74 * s) * big - 0.02 * slam - 1.35 * (1 - rise) - 0.95 * sink, 0.16 + (-0.74 - 0.45 * s * -1 + 0.74 * c) * big - 0.24 * drag).turn(way * 0.12, raised, way * 0.03 * press).size(way * big, big, big)
}
const eggMade = { veinsBurn: 1.3, burn: '#ffb648', tweak: { cracks: [3.2, 0.075, 0.6, '#3a2a16', 0.75] } } as const
const eggHeat: Curve = (t) => 1.6 * ramp(t, 0.20, 0.44) * (1 - ramp(t, 0.6, 0.95))
/** El huevo cae del cielo, bota una vez y se queda temblando. */
const eggDrop: Curve = (t) => 2.8 * (1 - into(ramp(t, 0.01, 0.15))) + 0.10 * swell(t, 0.15, 0.25)
const sunrise: Curve = (t) => lerp(-0.85, 0.98, soft(ramp(t, 0.02, 0.54)))
const moonrise: Curve = (t) => lerp(-0.9, 1.38, out(ramp(t, 0, 0.34))) - 2.4 * into(ramp(t, 0.98, 1.42))

/** De menos a más: lo que se celebra al llegar una carta. */
export type Honour = 'plain' | 'uncommon' | 'rare' | 'mythic'
/**
 * Lo que añade la rareza, con la misma luz que el resto de la escena: la poco
 * común, un resplandor; la rara, una columna de luz de su pueblo; la mítica y la
 * única, otra de oro que baja del cielo. El aro y el cilindro de antes eran dos
 * figuras planas y se comían la entrada propia. Va por detrás de la carta.
 */
export const honoursOf = (honour: Honour, own: string): readonly VeilPart[] => {
  if (honour === 'plain') return []
  const ink = honour === 'mythic' ? '#ffc860' : own, much = honour === 'mythic' ? 1 : honour === 'rare' ? 0.72 : 0.42
  const glow = lamp(ink, 3.2, (t) => 1.7 * much * hold(t, 0.34, L + 0.02, 0.72, 1.35), { z: 0 })
  const motes = sparks({ count: Math.round(34 * much), from: L - 0.06, until: 1.05, life: 0.7, inks: [ink, '#fff4d8'], alpha: 1.7, start: (i) => { const [x, z] = around(i, 0.30 + 0.26 * chance(i, 71)); return [x, 0.04, z * 0.8] }, go: (i) => [spread(i, 72) * 0.16, 0.9 + 0.7 * chance(i, 73), 0], wide: 0.017, long: 0.014 })
  if (honour === 'uncommon') return [glow, motes]
  return [glow, motes, veil(v.beamVeil, { solid: 0, grain: [5, 1.4], drift: [0.12, 0.9], bite: 0.55 }, (t, i, p) => {
    const on = hold(t, 0.22, L, 0.74, 1.25), thin = i ? 0.42 : 1
    p.at(0, -0.05, -0.20 - 0.03 * i).size((1.75 - 0.35 * ramp(t, 0.22, L)) * thin, honour === 'mythic' ? 5.2 : 3.8, 1).ink(i ? '#fff2d0' : ink).fade(on * much * (i ? 0.55 : 0.85))
  }, { count: 2, order: 2 }), litCard(ink, 'above', (t) => 0.9 * much * hold(t, 0.40, L, 0.72, 1.15))]
}
/** Impulso: el viento que trae quien puede atacar nada más llegar. */
export const HASTE: readonly VeilPart[] = [veil(v.gustVeil, { solid: 0, grain: [7, 2], drift: [-3.5, 0], bite: 0.5 }, (t, i, p) => {
  const u = ramp(t, L - 0.06 + i * 0.05, L + 0.42 + i * 0.05)
  if (u > 0 && u < 1) p.at(0, 0.03 + 0.42 * u, 0).turn(-t * 15 + i * 2.1).size(1.02 + 0.22 * u, 1.05, 0.86 + 0.2 * u).ink('#d8f2ff').fade(1.15 * Math.sin(Math.PI * u))
}, { count: 3, order: 7 })]

export const ARRIVAL_SETS: Readonly<Record<FactionId, ArrivalSet>> = {
  // La losa se abre y la carta sube de la lava.
  fury: {
    parts: [
      veil(v.crackVeil, { solid: 0.1, grain: [5, 3], drift: [-1.4, 0], bite: 0.3 }, (t, _i, p) => p.at(0, 0.012, 0).size(1.12).fade(1.5 * ramp(t, 0, 0.05) * (1 - ramp(t, 0.95, 1.55))), { order: 3, reveal: (t) => ramp(t, 0, 0.14) * 1.2 }),
      pit({ wide: 0.36, deep: 0.55, walls: ['#4a372c', '#1a0d08'], bottom: '#180703', glow: '#ff4208' }, (t) => out(ramp(t, 0.07, 0.22)) * (1 - soft(ramp(t, 0.80, 1.05)))),
      petals(moltenShards, { at: 0.07, open: 0.16, shut: [0.76, 1.06], tilt: 1.05, push: 0.16, high: 0.05, shake: 0.05, heat: (t) => 1.2 * (1 - ramp(t, 0.85, 1.5)) }),
      lamp('#ff5a18', 4.6, (t) => 2.5 * hold(t, 0.02, 0.2, 0.72, 1.5) * flicker(t)), litCard('#ff6a1e', 'below', (t) => 2.4 * (1 - ramp(t, 0.55, 1.2)) * flicker(t)),
      // Un cerco de llamas que baja al cerrarse la losa.
      flames({ count: 30, from: 0.10, until: 0.86, size: 0.62, start: (i, _cue, birth) => { const [x, z] = around(i, 0.37 - 0.10 * ramp(birth, 0.6, 0.86)); return [x, 0.0, (birth > 0.5 ? -0.25 - 0.10 * Math.abs(z) : z) * 0.92] } }),
      fumes(14, 0.14, 0.95, (i) => { const [x, z] = around(i, 0.30); return [x, 0.55, z - 0.08] }),
      // La lava salpica al reventar: goterones y escoria.
      cloud('splash', { count: 9, from: 0.10, until: 0.30, life: 0.34, size: [0.35, 1.05], inks: ['#ff4a0a'], alpha: 1, burns: true, start: (i) => [spread(i, 2) * 0.16, 0.14, 0.05 + 0.10 * spread(i, 3)], go: (i) => [spread(i, 4) * 0.20, 0.42, 0.06], pull: 0.35 }),
      sparks({ count: 34, from: 0.09, until: 0.34, life: 0.50, inks: ['#ff5a0e', '#ff7d1a', '#ffae3a'], alpha: 1.15, start: (i) => [spread(i, 1) * 0.22, 0.08, spread(i, 3) * 0.20], go: (i) => { const [x, z] = around(i, 0.95); return [x, 0.9 + 1.1 * chance(i, 7), z * 0.8] }, pull: 1.9, wide: 0.034, long: 0.030 }),
      sparks({ count: 40, from: 0.12, until: 1.0, life: 0.62, inks: ['#ffc04a', '#ff6a1c', '#ff8f2e'], alpha: 1.6, start: (i) => [spread(i, 1) * 0.34, 0.05, spread(i, 3) * 0.26], go: (i) => [spread(i, 6) * 0.7, 1.3 + chance(i, 7) * 1.0, spread(i, 8) * 0.4], pull: 0.35, wide: 0.014, long: 0.018 }),
      scatter(m.slagModel, 18, { at: 0.09, size: 0.060, reach: 1.05, leap: 2.0, matter: 'basalt', made: { veinsBurn: 1, tweak: { cracks: [1.25, 0.13, 0.9, '#050404', 0.7] } }, heat: (t) => 1.05 * (1 - ramp(t, 0.50, 1.30)), gone: 1.5 }),
      scatter(m.stoneModel, 12, { at: 0.08, size: 0.052, reach: 0.95, leap: 1.5, gone: 1.25 }),
      dust(['#4a3d35', '#5a4a40'], { count: 12, reach: 1.0, alpha: 0.5, size: 1.0, puff: 'smoke' }),
    ],
    bursts: [],
  },
  // Los cristales levantan la gravilla de la losa, se juntan y estallan.
  arcane: {
    parts: [
      veil(v.hexVeil, { solid: 0, lights: true }, (t, i, p) => p.at(0, 0.012 + i * 0.004, 0).turn((i ? -1 : 1) * (t * 1.9 + 0.3)).size((i ? 0.66 : 1.12) * (0.5 + 0.5 * out(ramp(t, 0, 0.3)))).fade(2.6 * ramp(t, 0, 0.14) * (1 - ramp(t, 1.05, 1.55))), { count: 2, order: 3 }),
      veil(v.hexVeil, { solid: 0, grain: [4, 2], drift: [1.5, 0], bite: 0.5 }, (t, i, p) => p.at(0, 0.015 + i * 0.004, 0).turn((i ? -1 : 1) * (t * 1.9 + 0.3)).size((i ? 0.66 : 1.12) * (0.5 + 0.5 * out(ramp(t, 0, 0.3)))).fade((0.42 + 1.1 * swell(t, 0.38, 0.6)) * ramp(t, 0, 0.14) * (1 - ramp(t, 1.0, 1.5))), { count: 2, order: 3 }),
      lamp('#4a78ff', 4.0, (t) => 1.3 * hold(t, 0.02, 0.35, 0.6, 1.35) + 2.6 * swell(t, 0.40, 0.62)), litCard('#7aa0ff', 'below', (t) => 2.2 * (1 - ramp(t, 0.5, 1.0))),
      // La gravilla del suelo pierde peso y gira con ellos.
      solid(m.stoneModel, 'granite', (t, i, p) => {
        const a = i * 2.4 + t * (4 + 3 * chance(i, 1)), far = 0.35 + 0.55 * chance(i, 2), up = soft(ramp(t, 0.04 + 0.1 * chance(i, 3), 0.42)), big = 0.016 + 0.030 * chance(i, 4), high = 0.02 + (0.25 + 0.75 * chance(i, 5)) * up
        if (t < 0.42) { const near = 1 - 0.55 * into(ramp(t, 0.25, 0.42)); p.at(Math.cos(a) * far * near, high, -Math.sin(a) * far * near).turn(t * 9 + i, t * 7, i).size(big * ramp(t, 0.02, 0.08)); return }
        const b = i * 2.4 + 0.42 * (4 + 3 * chance(i, 1)), { y, run } = toss(t - 0.42, high, 0.9 + chance(i, 6), 0.012), wide = far * 0.45 + (1.1 + 1.2 * chance(i, 7)) * run
        p.at(Math.cos(b) * wide, y, -Math.sin(b) * wide).turn(run * 12 + i, run * 9, i).size(big * (1 - soft(ramp(t, 1.15, 1.45))))
      }, { count: 26, made: { floor: 'chip' } }),
      solid(m.crystalModel, 'crystal', (t, i, p) => {
        if (t < 0.42) { const [x, y, z, a] = crystalAt(t, i), u = ramp(t, 0.02, 0.42); p.at(x, y, z).turn(a + Math.PI * 0.5 * (1 + soft(u)), 0, 0.5 * (1 - u)).size(1.1 * out(ramp(t, 0.01 + i * 0.008, 0.14 + i * 0.008))); return }
        const b = (i / 9) * TAU + 7, { y, run } = toss(t - 0.42, 0.56, 0.5 + 1.5 * chance(i, 8), 0.07), far = 0.16 + (1.3 + 0.8 * chance(i, 9)) * run
        p.at(Math.cos(b) * far, y, -Math.sin(b) * far).turn(b + run * 7, run * 3, run * 9 * spread(i, 4)).size(1.05 * (1 - soft(ramp(t, 1.1, 1.42))))
      }, { count: 9, made: { tweak: { own: 0.5 } } }),
      // Chispazos que saltan de uno a otro: cada pocos instantes cambian de pareja.
      veil(v.boltVeil, { solid: 0 }, (t, i, p) => {
        const beat = Math.floor(t * 46)
        if (t < 0.10 || t > 0.50 || chance(beat, i + 3) < 0.42) return
        const time = Math.min(t, 0.419), [x, y, z] = crystalAt(time, i), [bx, by, bz] = i % 3 ? crystalAt(time, (i + 1 + Math.floor(chance(beat, i) * 3)) % 9) : [0, 0.55, 0]
        const dx = bx - x, dy = by - y, dz = bz - z, long = Math.hypot(dx, dy, dz)
        p.at(x, y, z).aim(dx, dy, dz, chance(beat, i + 9) * 6).size(long, 1, 1).fade(1.9)
      }, { count: 9, order: 8 }),
      flash(0.42, 2.3, '#7fb4ff', { alpha: 1.5, long: 0.14 }), wave('#4f8dff', { at: 0.44, reach: 1.55, count: 2, alpha: 1.1 }),
      sparks({ count: 42, from: 0.41, until: 0.50, life: 0.7, inks: ['#9fdcff', '#8a7bff', '#ffffff'], alpha: 2, start: () => [0, 0.55, 0.1], go: (i) => { const [x, z] = around(i, 1.2); return [x, spread(i, 9) * 0.8 + 0.35, z * 0.8] }, pull: 0.45, wide: 0.020 }),
    ],
    bursts: [],
  },
  // Las raíces levantan la losa, la aúpan y florecen.
  nature: {
    parts: [
      pit({ wide: 0.37, deep: 0.34, walls: ['#54402c', '#20150d'], bottom: '#150d07' }, (t) => out(ramp(t, 0.04, 0.24)) * (1 - soft(ramp(t, 0.88, 1.18)))),
      petals(pushedShards, { at: 0.04, open: 0.20, shut: [0.84, 1.20], tilt: 0.80, push: 0.12, shake: 0.05 }),
      // Una mano de raíces la sostiene por debajo y dos bejucos la sujetan por los cantos.
      solid(m.rootTrunkModel, 'bark', (t, _i, p, { card }) => { if (t > 0.05 && t < 1.0) p.at(0, (t < 0.14 ? lerp(-0.5, 0, ramp(t, 0.05, 0.14)) : card.height) + FOOT - 0.01 - 0.55 * soft(ramp(t, 0.60, 0.96)), -0.01).turn(0.5 - 0.9 * ramp(t, 0.05, 0.42)).size(lerp(0.72, 1, soft(ramp(t, 0.12, 0.34)))) }, { made: { along: 'y' } }),
      solid(m.creeperModel, 'bark', (t, i, p, { card }) => { const up = soft(ramp(t, 0.20, 0.44)) * (1 - soft(ramp(t, 0.66, 0.98))); if (up > 0.02) { p.on(card, 0, 0, 0); p.size((i ? -1 : 1) * card.scale * (1.02 + 0.10 * (1 - up)), card.scale * up, card.scale) } }, { count: 2, made: { along: 'y', tweak: { stain: ['#6f9a34', 3.4, 0.44, 0.7] } } }),
      solid(m.rootModel, 'bark', rooted, { count: 6, made: { along: 'y' } }), solid(m.rootLeavesModel, 'leaf', rooted, { count: 6 }),
      solid(m.flowerModel, 'petal', (t, i, p) => {
        const [x, z] = around(i + 2, 0.50 + 0.28 * chance(i, 2)), late = i * 0.018
        p.at(x, 0.012, z * 0.9).turn(i * 1.3).size((1.0 + 0.6 * chance(i, 5)) * spring(ramp(t, L - 0.06 + late, L + 0.14 + late)) * (1 - soft(ramp(t, 1.20, 1.52))))
      }, { count: 16 }),
      drift(m.leafModel, 18, 'leaf', { from: 0.24, until: 0.66, size: 0.85, high: 1.6, wide: 1.05, life: 0.80 }),
      scatter(m.clodModel, 16, { at: 0.06, size: 0.050, reach: 0.8, leap: 1.3, gone: 1.2, from: [0.32, 0.05, 0.28], matter: 'earth', made: {} }),
      dust(['#7a6244', '#5f4a34'], { at: 0.06, count: 12, reach: 0.75, alpha: 0.6, size: 0.85 }),
      lamp('#c8ff7a', 3.4, (t) => 1.3 * hold(t, 0.20, 0.5, 0.85, 1.45)), litCard('#d8ffa0', 'above', (t) => 0.9 * hold(t, 0.35, 0.58, 0.8, 1.3)),
      // Polen que flota a contraluz.
      sparks({ count: 40, from: 0.25, until: 0.95, life: 0.70, inks: ['#fff0a0', '#e8ff9a'], alpha: 1.5, start: (i) => [spread(i, 1) * 0.75, 0.15 + 0.6 * chance(i, 2), spread(i, 3) * 0.5], go: (i) => [spread(i, 4) * 0.4, 0.65 * chance(i, 5) + 0.1, spread(i, 6) * 0.2], wide: 0.020, long: 0.01 }),
      dust(['#8a7454', '#6b543a'], { count: 9, reach: 0.9, alpha: 0.45, size: 0.8 }),
    ],
    bursts: [],
  },
  // Baja dentro de la luz de la vidriera y abre las alas al posarse.
  order: {
    parts: [
      veil(v.roseVeil, { solid: 0, lights: true }, (t, _i, p) => p.at(0, 0.012, 0).turn(t * 0.5).size(0.60 + 0.62 * out(ramp(t, 0.02, 0.34))).fade((1.7 + 1.5 * swell(t, L - 0.04, 0.84)) * ramp(t, 0.02, 0.18) * (1 - ramp(t, 1.15, 1.6))), { order: 3 }),
      veil(v.roseVeil, { solid: 0, grain: [3, 3], drift: [0.3, 0], bite: 0.4 }, (t, _i, p) => p.at(0, 0.015, 0).turn(t * 0.5).size(0.60 + 0.62 * out(ramp(t, 0.02, 0.34))).fade((0.20 + 0.40 * swell(t, L - 0.04, 0.84)) * ramp(t, 0.02, 0.18) * (1 - ramp(t, 1.1, 1.55))), { order: 3 }),
      lamp('#ffe2a0', 4.4, (t) => 1.1 * hold(t, 0.05, 0.5, 0.9, 1.5) + 1.2 * swell(t, L - 0.02, 0.8)), litCard('#fff0cc', 'above', (t) => 1.3 * hold(t, 0.1, 0.3, 0.8, 1.3)),
      veil(v.glassVeil, { solid: 0, grain: [26, 0.9], drift: [0.1, -0.5], bite: 0.5 }, (t, _i, p) => p.at(0, 0.01, 0).turn(t * 0.35).size(1).fade(0.85 * ramp(t, 0, 0.12) * (1 - ramp(t, L, 0.95)))),
      // Resplandor detrás: las alas blancas se recortan contra él.
      veil(v.puffVeil, { solid: 0, puff: true }, (t, _i, p) => p.at(0, 0.72, -0.42).face().size(2.5, 1.9, 1).ink('#ffdf9a').fade(0.60 * hold(t, 0.44, 0.66, 0.92, 1.35)), { order: 3 }),
      solid(m.whiteFeather, 'feather', winged, { count: 32, worn: (t) => ramp(t, 0.98, 1.38) }),
      // El halo baja con ella y, al posarse, se abre y cae al suelo.
      solid(m.haloModel, 'gold', (t, _i, p, { card }) => { const u = ramp(t, L + 0.06, 1.12); p.at(0, lerp(card.height + 1.24, -0.06, into(u)) + FOOT, -0.06).turn(t * 2, 0.16 * (1 - u)).size(0.84 * spring(ramp(t, 0.08, 0.2)) + 0.9 * out(u)) }, { made: { tweak: { own: 0.9 } } }),
      drift(m.whiteFeather, 14, 'feather', { from: 0.12, until: 0.90, size: 0.24, high: 1.9, wide: 1.0, life: 0.62 }),
      sparks({ count: 36, from: 0.06, until: 0.95, life: 0.60, inks: ['#ffe9a0', '#ffffff'], alpha: 1.5, start: (i) => [spread(i, 1) * 0.5, 0.6 + 1.5 * chance(i, 2), spread(i, 3) * 0.4], go: () => [0, -0.55, 0], wide: 0.016, long: 0.02 }),
      wave('#ffe2a0', { reach: 1.5, alpha: 0.9, count: 2 }), dust(['#efe6d4', '#d8cebb'], { count: 11, reach: 0.95, alpha: 0.45, size: 0.85 }),
    ],
    bursts: [],
  },
  // Se apaga la luz, la sombra resbala y unas manos la ponen en pie.
  shadow: {
    parts: [
      gloom('#020104', 4.0, (t) => 0.88 * hold(t, 0, 0.24, 0.95, 1.5)),
      // Una claridad violeta al fondo: lo negro solo se ve recortado contra algo.
      veil(v.puffVeil, { solid: 0, puff: true }, (t, i, p) => p.at(0, i ? 0.35 : 0.60, -0.40).face().size(i ? 3.0 : 1.9, i ? 0.9 : 1.9, 1).ink(i ? '#3a1a90' : '#6a34d8').fade((i ? 0.75 : 0.60) * hold(t, 0.10, 0.40, 0.72, 1.25) * (0.9 + 0.1 * Math.sin(t * 37))), { count: 2, order: 2 }),
      solid(m.inkPoolModel, 'ink', (t, i, p, { side, card }) => {
        if (i) { const late = 0.02 + i * 0.045; p.at(0.07 * pairs(i), 0.002, side * (1.62 - i * 0.34)).turn(i * 2.1).size((0.24 + 0.07 * (i % 2)) * out(ramp(t, late, late + 0.1)) * (1 - soft(ramp(t, 0.62 + i * 0.05, 0.95 + i * 0.05))), 0.8, 0.24 + 0.05 * (i % 2)); return }
        const wide = lerp(0.35, 0.88, soft(ramp(t, 0.14, 0.52))) * ramp(t, 0.06, 0.14) * (1 - soft(ramp(t, 1.0, 1.45)))
        p.at(0, 0.003, card.z * 0.9).turn(0.6 + t * 0.5).size(wide, 1, wide)
      }, { count: 5, shade: false, made: { tweak: { rim: 0.7, shine: 0.55 } } }),
      // Manos que la agarran por los bordes y la levantan.
      solid(m.graspModel, 'ink', (t, i, p) => {
        const a = [0.15, 0.95, 2.2, 3.0, 3.75, 5.65][i]!, late = i * 0.02, up = spring(ramp(t, 0.24 + late, 0.48 + late)) * (1 - soft(ramp(t, 0.82 + late, 1.20 + late))), low = i > 3 ? 0.62 : 1
        p.at(Math.cos(a) * 0.55, lerp(-0.80, 0.34 * low, up), -Math.sin(a) * 0.44).turn(Math.atan2(-Math.cos(a), Math.sin(a)) + Math.sin(t * 11 + i) * 0.22, 0.30 + 0.22 * Math.sin(t * 13 + i * 1.7) * (1 - ramp(t, 0.6, 0.9)), Math.sin(t * 9 + i * 1.7) * 0.10).size(1.42 * low)
      }, { count: 6, made: { tweak: { rim: 2.4, own: 0.6 } } }),
      cloud('smoke', { count: 30, from: 0.06, until: 0.90, life: 0.58, size: [0.30, 1.10], inks: ['#2c1a4c', '#452a78', '#160e26'], alpha: 0.80, start: (i, { path }, birth) => { const [x, z] = around(i, 0.42); return [x, 0.05, (birth < 0.36 ? path(birth).z : 0) + z * 0.8] }, go: (i) => [spread(i, 5) * 0.45, 0.45 + 0.5 * chance(i, 7), spread(i, 6) * 0.25] }),
      drift(m.blackFeather, 15, 'feather', { from: 0.34, until: 0.74, size: 0.26, high: 1.45, wide: 1.1, life: 0.72, made: { tweak: { rim: 1.1 } } }),
      // Ojos que se abren un momento en el humo.
      veil(v.puffVeil, { solid: 0, puff: true }, (t, i, p) => {
        const k = Math.floor(i / 2), at = 0.26 + k * 0.10, [x, y, z] = ([[-0.72, 0.42, 0.05], [0.66, 0.80, -0.30], [0.78, 0.26, 0.22], [-0.56, 0.98, -0.34]] as const)[k]!
        const open = hold(t, at, at + 0.05, at + 0.24, at + 0.32)
        if (open > 0) p.at(x + pairs(i) * 0.042, y, z).face(pairs(i) * -0.35).size(0.070, 0.032 * open, 1).ink('#d8b0ff').fade(2.6 * open)
      }, { count: 8, order: 9 }),
      sparks({ count: 40, from: 0.20, until: 1.0, life: 0.60, inks: ['#b07aff', '#7a3cff', '#e0c8ff'], alpha: 1.5, start: (i) => { const [x, z] = around(i, 0.50 + 0.2 * chance(i, 2)); return [x, 0.05, z * 0.8] }, go: (i) => [spread(i, 4) * 0.3, 0.8 + 0.6 * chance(i, 5), 0], wide: 0.015, long: 0.016 }),
      lamp('#7a3cff', 3.4, (t) => 2.1 * hold(t, 0.12, 0.45, 0.7, 1.2)), litCard('#8a5cff', 'below', (t) => 1.6 * hold(t, 0.3, 0.5, 0.7, 1.15)),
    ],
    bursts: [],
  },
  // Se abre una grieta al espacio que se traga trozos de la losa; la carta la cruza y se cierra de golpe.
  void: {
    parts: [
      pit({ wide: 0.36, deep: 1.1, walls: ['#2a1048', '#07030f'], bottom: '#04010c', stars: true }, (t) => out(ramp(t, 0.05, 0.28)) * (1 - soft(ramp(t, 0.84, 1.08)))),
      adrift,
      { kind: 'pit', look: { wide: 0.52, deep: 0.8, walls: ['#4a1a80', '#0c0520'], bottom: '#05020e', stars: true }, open: (t) => spring(ramp(t, 0.03, 0.22)) * (1 - into(ramp(t, 0.62, 0.78))), count: 1, order: 3, place: (_t, _i, p) => p.at(0, 0.80, -0.28).turn(0, Math.PI / 2).size(0.92, 1, 1.50) },
      veil(v.riftEdgeVeil, { solid: 0, grain: [2, 18], drift: [0, 2.2], bite: 0.5 }, (t, _i, p) => { const open = 0.52 * spring(ramp(t, 0.03, 0.22)) * (1 - 0.97 * into(ramp(t, 0.62, 0.78))); p.at(0, 0.80, -0.27).turn(0, Math.PI / 2).size(0.92 * open, 1, 1.50 * open + 0.05).fade((1.5 + 1.6 * ramp(t, 0.66, 0.77)) * (1 - ramp(t, 0.76, 0.86))) }, { order: 5 }),
      solid(m.splinterModel, 'obsidian', (t, i, p) => {
        const a = i * 2.4, tilt = spread(i, 5), far = 0.85 + 0.75 * chance(i, 6), big = 0.030 + 0.045 * chance(i, 7)
        if (t < 0.77) { const u = ramp(t, 0.02 + i * 0.018, 0.34 + i * 0.020), near = 1 - into(u), b = a + 2.2 * u; if (u > 0 && u < 1) p.at(Math.cos(b) * far * near, 0.80 + tilt * 0.75 * near, -0.28 + Math.sin(b) * far * 0.8 * near + 0.3 * swell(u, 0, 1)).turn(u * 9 + i, u * 7, i).size(big * Math.min(1, u * 6) * (1 - 0.7 * into(u))); return }
        const { y, run } = toss(t - 0.77, 0.80 + tilt * 0.2, 0.6 + 1.4 * chance(i, 8), 0.02)
        p.at(Math.cos(a) * far * 1.7 * run, y, -0.2 + Math.sin(a) * far * 1.4 * run).turn(run * 13 + i, run * 11, i).size(big * (1 - soft(ramp(t, 1.2, 1.5))))
      }, { count: 22 }),
      sparks({ count: 40, from: 0.05, until: 0.66, life: 0.24, inks: ['#e6ccff', '#8fb8ff', '#b070ff'], alpha: 1.6, start: (i) => { const [x, z] = around(i, 1.0); return [x, 0.80 + z * 0.9, 0.10 + 0.3 * chance(i, 2)] }, go: (i) => { const [x, z] = around(i, 1.0); return [-x * 0.95, -z * 0.85, -0.35] }, wide: 0.014, long: 0.055 }),
      flash(0.78, 2.0, '#d8a8ff', { y: 0.80, alpha: 1.9 }), wave('#9a4cff', { at: 0.78, reach: 1.6, count: 2, alpha: 1.1 }),
      lamp('#8a3cff', 4.0, (t) => 1.6 * hold(t, 0.03, 0.25, 0.6, 0.78) + 3.2 * swell(t, 0.75, 0.98)), litCard('#b07aff', 'above', (t) => 1.5 * hold(t, 0.2, 0.4, 0.7, 1.0)),
      dust(['#2a2034', '#3a2c4a'], { at: 0.80, count: 10, reach: 1.0, alpha: 0.5, size: 0.85 }),
    ],
    bursts: [],
  },
  // El torbellino la desentierra y la arena le escurre por los hombros.
  duna: {
    parts: [
      veil(v.sandVeil, { solid: 0.95, grain: [9, 5], drift: [0.3, 0.5], bite: 0.6 }, (t, _i, p) => p.at(0, 0.011, 0).size(1.2 * out(ramp(t, 0.02, 0.3))).fade(1.1 * (1 - ramp(t, 1.1, 1.6))), { order: 3 }),
      solid(m.duneModel, 'sand', (t, _i, p, { hand }) => p.at(0, -0.56 * (1 - out(ramp(t, 0.02, 0.16))) - 0.60 * soft(ramp(t, 0.74, 1.24)), 0).size(hand * 1.06, 1.06, 1.06)),
      veil(v.vortexVeil, { solid: 0.9, grain: [6, 20], drift: [3.4, 0.6], bite: 1 }, (t, i, p) => {
        const loose = ramp(t, 0.46, 0.84), wide = (i ? 0.72 : 1.02) * (0.45 + 0.55 * out(ramp(t, 0.02, 0.2))) * (1 + 0.6 * loose)
        p.at(0, 0.03, 0).turn(-t * (i ? 15 : 22) + i * 2).size(wide, (i ? 1.12 : 0.95) * out(ramp(t, 0.02, 0.24)), wide).fade(0.85 * (1 - loose))
      }, { count: 2, order: 6 }),
      cloud('dust', { count: 30, from: 0.04, until: 0.62, life: 0.42, size: [0.35, 0.95], inks: ['#d8b47a', '#c09458', '#ecd2a0'], alpha: 0.55, start: (i, _cue, birth) => { const a = birth * 26 + i; return [Math.cos(a) * 0.72, 0.10 + chance(i, 4) * 1.2, Math.sin(a) * 0.62] }, go: (i) => { const [x, z] = around(i, 0.5); return [x, 0.18, z * 0.8] } }),
      // Granos sueltos que giran con el viento.
      sparks({ count: 80, from: 0.04, until: 0.62, life: 0.26, inks: ['#f4dcae', '#d8b070', '#a87c44'], alpha: 1, solid: 1, start: (i, _cue, birth) => { const a = -birth * 24 + i * 2.1, far = 0.45 + 0.45 * chance(i, 5); return [Math.cos(a) * far, 0.05 + 1.5 * chance(i, 6), Math.sin(a) * far * 0.85] }, go: (i) => { const a = i * 2.1; return [Math.sin(a) * 0.8, 0.12, -Math.cos(a) * 0.7] }, wide: 0.010, long: 0.045 }),
      // Y los que le escurren a la carta mientras sube.
      sparks({ count: 110, from: 0.20, until: 1.02, life: 0.34, inks: ['#f0d49c', '#d8b070', '#c09458'], alpha: 1, solid: 1, start: (i, { path }, birth) => { const at = path(Math.min(birth, 1)); return [at.x + (i % 3 ? pairs(i) * (0.24 + 0.14 * chance(i, 7)) : spread(i, 7) * 0.37), Math.max(0.1, at.height + 0.30 + 0.78 * chance(i, 8)), 0.12] }, go: (i) => [spread(i, 9) * 0.08, -0.12, 0.08], pull: 1.1, wide: 0.010, long: 0.032 }),
      // Los escarabajos salen corriendo del montón y se entierran más allá.
      solid(m.scarabModel, 'chitin', (t, i, p) => {
        const late = i * 0.03, u = ramp(t, L + late, 1.20 + late), a = [0.15, 0.8, 1.6, 2.5, 3.3, 4.3, 5.0, 5.7][i]!
        if (u <= 0 || u >= 1) return
        const far = 0.30 + 1.05 * u
        p.at(Math.cos(a) * far, 0.02 + Math.max(0, 0.24 - far * 0.35) - 0.16 * soft(ramp(u, 0.86, 1)), -Math.sin(a) * far).turn(a + Math.sin(u * 60) * 0.18, 0, Math.sin(u * 90) * 0.05).size(1.05)
      }, { count: 8 }),
      lamp('#ffcf8a', 3.2, (t) => 0.9 * hold(t, 0.1, 0.4, 0.8, 1.4)), dust(['#d8b47a', '#b88c50'], { count: 15, reach: 1.15, alpha: 0.7, size: 1.0 }),
    ],
    bursts: [],
  },
  // Cae dentro de un témpano, raja la losa y el hielo revienta.
  fimbul: {
    parts: [
      solid(m.iceBlockModel, 'ice', (t, _i, p, { card }) => { if (t < 0.72) p.on(card, 0, -0.02, 0).turn(0, 0, Math.sin(t * 190) * 0.025 * swell(t, L, 0.74)).size(1.02 * out(ramp(t, 0.01, 0.1))) }),
      solid(m.snowCapModel, 'sand', (t, _i, p, { card }) => { if (t < 0.72) p.on(card, 0, -0.02, 0).turn(0, 0, Math.sin(t * 190) * 0.025 * swell(t, L, 0.74)).size(1.02 * out(ramp(t, 0.01, 0.1))) }, { made: { tweak: { own: 0.55, tone: 0.06 } } }),
      veil(v.iceCrackVeil, { solid: 0 }, (t, _i, p, { card }) => { if (t > L && t < 0.73) p.on(card, 0, 0, 0.34).size(1.1).fade(2.2) }, { order: 8, reveal: (t) => ramp(t, L, 0.71) * 1.2 }),
      jolt(rubbleShards, { high: 0.95, shut: [1.0, 1.32], tilt: 0.24 }),
      veil(v.frostVeil, { solid: 0.85 }, (t, _i, p) => p.at(0, 0.012, 0).turn(0.2).size(0.66 * out(ramp(t, 0.02, 0.4)) + 0.66 * out(ramp(t, L, 0.78))).fade((0.55 + 0.5 * ramp(t, L, 0.66)) * ramp(t, 0.02, 0.16) * (1 - ramp(t, 1.2, 1.65))), { order: 3 }),
      solid(m.iceShardModel, 'ice', (t, i, p) => {
        if (t < 0.72) return
        const a = i * 2.4, { y, run } = toss(t - 0.72, 0.15 + 1.0 * chance(i, 2), 0.9 + 1.9 * chance(i, 3), 0.05)
        p.at(Math.cos(a) * (0.25 + (0.9 + 1.7 * chance(i, 4)) * run), y, 0.10 + Math.sin(a) * (0.12 + (0.7 + 1.5 * chance(i, 5)) * run)).turn(a + run * 9, run * 12 * spread(i, 6), run * 10).size((0.5 + 1.0 * chance(i, 7)) * (1 - soft(ramp(t, 1.24, 1.56))))
      }, { count: 26 }),
      solid(m.iceChunkModel, 'ice', (t, i, p) => {
        if (t < 0.72) return
        const a = i * 2.4 + 1, big = 0.06 + 0.10 * chance(i, 12), { y, run } = toss(t - 0.72, 0.2 + 0.8 * chance(i, 13), 0.5 + 1.2 * chance(i, 14), big * 0.5)
        p.at(Math.cos(a) * (0.30 + (0.6 + 0.9 * chance(i, 15)) * run), y, 0.06 + Math.sin(a) * (0.2 + (0.5 + 0.8 * chance(i, 16)) * run)).turn(a + run * 6, run * 7, run * 5).size(big * (1 - soft(ramp(t, 1.24, 1.56))))
      }, { count: 14 }),
      flash(0.72, 1.9, '#a8dcff', { alpha: 1.0, long: 0.12 }), lamp('#8ac8ff', 3.8, (t) => 0.9 * hold(t, 0.1, 0.5, 0.9, 1.5) + 2.0 * swell(t, 0.70, 0.90)), litCard('#b8e4ff', 'above', (t) => 1.1 * hold(t, 0.55, 0.72, 0.85, 1.25)),
      // Vaho helado a ras de suelo y nieve en polvo cuando revienta.
      cloud('smoke', { count: 22, from: 0.05, until: 0.88, life: 0.66, size: [0.45, 1.25], inks: ['#d6e6f2', '#b4cce0', '#eef6fb'], alpha: 0.42, start: (i) => { const [x, z] = around(i, 0.5); return [x, 0.10, z * 0.9] }, go: (i) => { const [x, z] = around(i, 0.45); return [x, 0.05, z * 0.8] } }),
      cloud('dust', { count: 14, from: 0.71, until: 0.75, life: 0.40, size: [0.26, 0.95], inks: ['#ffffff', '#dcebf6', '#c4dcee'], alpha: 0.46, start: (i) => [spread(i, 31) * 0.38, 0.15 + 0.95 * chance(i, 32), 0.05], go: (i) => [spread(i, 33) * 1.0, 0.25 * chance(i, 34), 0.25 + 0.4 * chance(i, 35)], pull: 0.25 }),
      sparks({ count: 70, from: 0.71, until: 0.76, life: 0.6, inks: ['#ffffff', '#c8ecff'], alpha: 1.5, solid: 0.4, start: (i) => [spread(i, 1) * 0.35, 0.2 + chance(i, 2) * 0.9, 0.2], go: (i) => [spread(i, 3) * 1.5, 0.5 * chance(i, 4) + 0.2, 0.3 + 0.7 * chance(i, 5)], pull: 1.5, wide: 0.013 }),
      flakes('#f2f8fc', 54, { from: 0.0, until: 0.85, life: 0.72, size: 0.026 }), dust(['#e4eef6', '#c4d8e8'], { count: 12, reach: 1.15, alpha: 0.42, size: 0.95 }),
    ],
    bursts: [],
  },
  // La rueda de oro la baja como una noria y el loto se abre donde va a pisar.
  samsara: {
    parts: [
      solid(m.wheelModel, 'gold', (t, _i, p, { hand }) => {
        const a = t < L ? hand * wheelTurn(t) : -hand * 1.5 * out(ramp(t, L, 1.15))
        p.at(0, WHEEL.radius + FOOT - 1.95 * (1 - out(ramp(t, 0, 0.14))) - 1.95 * into(ramp(t, 0.86, 1.22)), -0.26).turn(0, 0, a)
      }, { made: { tweak: { own: 0.5 } } }),
      veil(v.mandalaVeil, { solid: 0, lights: true }, (t, _i, p, { hand }) => p.at(0, 0.012, 0.15).turn(hand * (t * 2.2)).size(1.25 * (0.6 + 0.4 * out(ramp(t, 0, 0.3))), 1, 1.1 * (0.6 + 0.4 * out(ramp(t, 0, 0.3)))).fade(2.3 * hold(t, 0.03, 0.3, 0.9, 1.5)), { order: 3 }),
      veil(v.sunRayVeil, { solid: 0, grain: [3, 3], drift: [-1, 0], bite: 0.5 }, (t, _i, p) => p.at(0, WHEEL.radius, -0.34).turn(0, 0, t * 0.9).size(1.15).fade(0.7 * ramp(t, 0.06, 0.3) * (1 - ramp(t, 0.7, 1.1))), { order: 3 }),
      // Tres vueltas de pétalos: las de fuera se tumban y las de dentro se quedan medio cerradas.
      solid(m.petalModel, 'petal', (t, i, p) => {
        const ring = i < 10 ? 0 : i < 18 ? 1 : 2, k = i - [0, 10, 18][ring]!, a = (k / [10, 8, 6][ring]!) * TAU + [0, 0.35, 0.1][ring]!, open = out(ramp(t, 0.42 + ring * 0.05, 0.72 + ring * 0.06)), late = 0.02 * ring
        p.at(Math.cos(a) * 0.10, 0.012 + 0.006 * ring, -Math.sin(a) * 0.10).turn(a, 0, lerp(1.38, [-0.05, 0.34, 0.72][ring]!, open)).size([1.34, 1.10, 0.82][ring]! * out(ramp(t, 0.34 + late, 0.56 + late)) * (1 - soft(ramp(t, 1.20, 1.54))))
      }, { count: 24 }),
      solid(m.lotusHeartModel, 'petal', (t, _i, p) => p.at(0, 0.0, 0).size(1.5 * out(ramp(t, 0.40, 0.60)) * (1 - soft(ramp(t, 1.16, 1.50)))), { made: { tweak: { own: 0.6 } } }),
      drift(m.marigoldModel, 30, 'petal', { from: 0.05, until: 0.80, size: 0.95, high: 1.9, wide: 1.1, life: 0.72 }),
      sparks({ count: 50, from: 0.06, until: 0.85, life: 0.5, inks: ['#ffdc7d', '#ffb04a', '#fff0c8'], alpha: 1.7, start: (i, { hand }, birth) => { const a = birth * 13 * hand + i * 0.8; return [Math.sin(a) * 0.84, WHEEL.radius + Math.cos(a) * 0.84, -0.18] }, go: (i, { hand }) => { const a = i * 0.8; return [Math.cos(a) * 0.5 * hand, -Math.sin(a) * 0.4, 0.25] }, pull: 0.8, wide: 0.014 }),
      // Incienso: dos hilos que suben a los lados.
      cloud('smoke', { count: 24, from: 0.04, until: 0.90, life: 0.72, size: [0.10, 0.60], inks: ['#b8ac9c', '#cfc4b4'], alpha: 0.38, start: (i) => [pairs(i) * 0.66, 0.06, 0.16], go: (i) => [pairs(i) * 0.10 + spread(i, 2) * 0.16, 1.25, -0.1] }),
      lamp('#ffae42', 4.0, (t) => 1.1 * hold(t, 0.05, 0.3, 0.85, 1.5) + 1.0 * swell(t, L, 0.8)), litCard('#ffcf80', 'above', (t) => 1.0 * hold(t, 0.1, 0.3, 0.75, 1.2)),
      wave('#ffc860', { reach: 1.5, count: 2, gap: 0.09, alpha: 0.7 }),
    ],
    bursts: [],
  },
  // Un dragón de jade rodea el rollo mientras la pintura se despliega.
  jade: {
    parts: [
      solid(m.scrollModel, 'silk', (t, _i, p, { card }) => { if (t > 0.10 && t < 0.86) p.on(card, 0, 0, -0.035).size(1.02 * card.scale, Math.max(0.02, card.stretch * 1.02), 1) }, { worn: (t) => ramp(t, L + 0.04, 0.84) }),
      ...(['lacquer', 'gold'] as const).map((matter, cap) => solid(cap ? m.scrollCapModel : m.scrollRodModel, matter, (t, i, p, { card }) => {
        const open = t < 0.14 ? 0.05 : card.stretch, high = t < 0.14 ? 0.66 + CARD_TALL * 0.95 : card.height, gone = soft(ramp(t, 0.70, 0.98))
        p.at(i ? 0.3 * gone : -0.3 * gone, high + FOOT + (i ? CARD_TALL * open + 0.02 : 0) + (i ? 0.6 : -0.3) * gone, (i ? -0.146 * open : 0.146) + 0.02).turn(0, t * 9 * (1 - ramp(t, 0.42, L)), gone * (i ? -2 : 1)).size(0.92 * spring(ramp(t, 0.02, 0.13)) * (1 - gone))
      }, { count: 2 })),
      solid(m.dragonRingModel, 'scales', serpent(1, 1), { count: 38, worn: (t) => ramp(t, 0.98, 1.42) }), solid(m.dragonHeadModel, 'scales', serpent(0, 1.15), { worn: (t) => ramp(t, 0.98, 1.42) }),
      // Nubes de buen augurio a sus pies: bocanadas con cuerpo, no recortes.
      cloud('dust', { count: 26, from: 0.0, until: 0.85, life: 0.8, size: [0.35, 0.95], inks: ['#e6f0ea', '#c8ded2', '#f4f8f2'], alpha: 0.80, start: (i) => { const [x, z] = around(i, 0.62); return [x, 0.10, z * 0.85] }, go: (i) => { const [x, z] = around(i, 0.28); return [x, 0.14 + 0.18 * chance(i, 3), z] } }),
      veil(v.ensoVeil, { solid: 1, grain: [3, 26], bite: 0.45 }, (t, _i, p) => p.at(0, 0.013, 0).turn(-0.4).size(1.18).fade(1.2 * (1 - ramp(t, 1.25, 1.65))), { order: 3, reveal: (t) => ramp(t, L - 0.10, 0.92) * 1.15 }),
      drift(m.blossomModel, 24, 'petal', { from: 0.10, until: 0.85, size: 0.95, high: 1.8, wide: 1.15, life: 0.9 }),
      sparks({ count: 34, from: 0.06, until: 1.0, life: 0.5, inks: ['#ffe08a', '#8df0c0'], alpha: 1.7, start: (_i, { hand }, birth) => { const [x, y, z] = coil(Math.max(0, dragonHead(birth) - 0.05), hand); return [x, Math.max(0.05, y), z] }, go: (i) => [spread(i, 3) * 0.3, -0.15, spread(i, 4) * 0.3], pull: 0.4, wide: 0.018, long: 0.03 }),
      lamp('#7af0b8', 3.4, (t) => 0.9 * hold(t, 0.05, 0.4, 0.8, 1.4)), litCard('#d0ffe4', 'above', (t) => 0.7 * hold(t, 0.2, 0.5, 0.75, 1.2)),
    ],
    bursts: [],
  },
  // Una columna levanta la losa, le cae el rayo encima y todo el templo se hunde.
  olimpo: {
    parts: [
      pit({ wide: 0.37, deep: 0.5, walls: ['#8a8070', '#2c2822'], bottom: '#1c1916' }, (t) => out(ramp(t, 0.05, 0.16)) * (1 - soft(ramp(t, 0.76, 1.0)))),
      petals(pushedShards, { at: 0.05, open: 0.14, shut: [0.74, 1.04], tilt: 0.75, push: 0.17, shake: 0.03 }),
      solid(m.columnModel, 'marble', columned, { count: 3 }), solid(m.columnGiltModel, 'gold', columned, { count: 3 }),
      solid(m.laurelModel, 'gold', (t, _i, p) => { const u = ramp(t, 0.46, 0.88); if (u > 0) p.at(0, lerp(1.85, 0.035, into(u)) - 0.16 * soft(ramp(t, 1.28, 1.52)), 0).turn(u * 3.2).size(lerp(0.5, 1.30, soft(u))) }, { made: { tweak: { own: 0.6 } } }),
      scatter(m.stoneModel, 16, { at: L, size: 0.055, reach: 1.05, leap: 1.0, gone: 1.4, matter: 'marble', made: {} }), scatter(m.stoneModel, 9, { at: 0.06, size: 0.050, reach: 0.8, leap: 1.2, gone: 1.1 }),
      lamp('#cfe0ff', 5.4, (t) => 4.2 * swell(t, 0.43, 0.60) * (0.7 + 0.3 * Math.sin(t * 240)) + 0.8 * hold(t, 0.5, 0.65, 0.9, 1.4)), litCard('#dce8ff', 'above', (t) => 2.4 * swell(t, 0.43, 0.66)),
      flash(0.45, 2.1, '#dfe8ff', { y: 1.7, z: 0.1, alpha: 1.6, long: 0.12 }),
      sparks({ count: 40, from: 0.45, until: 0.52, life: 0.5, inks: ['#ffffff', '#a8c8ff', '#ffe28a'], alpha: 2, start: () => [0, 1.9, 0], go: (i) => { const [x, z] = around(i, 1.3); return [x, 0.3 + 0.7 * chance(i, 3), z] }, pull: 1.6, wide: 0.018 }),
      dust(['#d6cdbc', '#b8ae9c'], { at: 0.06, count: 12, reach: 0.75, alpha: 0.75, size: 0.90 }), dust(['#d6cdbc', '#b8ae9c'], { count: 14, reach: 1.1, alpha: 0.85, size: 1.05 }),
      wave('#ffe39a', { reach: 1.5 }),
    ],
    bursts: [{ element: 'lightning', shape: 'sky', from: 0.34, at: 0.45, until: 0.92, weight: 0.9, strength: 1, flash: 0.6 }],
  },
  // Una pirámide rompe el suelo escalón a escalón y detrás sale el sol.
  sol: {
    parts: [
      pit({ wide: 0.40, deep: 0.5, square: true, walls: ['#7a6444', '#2a2014'], bottom: '#1a130b' }, (t) => out(ramp(t, 0.07, 0.16)) * (1 - soft(ramp(t, 0.66, 0.90)))),
      petals(rubbleShards, { at: 0.07, open: 0.12, shut: [0.66, 0.98], tilt: 0.85, push: 0.30, high: 0.06 }),
      solid(m.tierModel, 'limestone', (t, i, p) => {
        const wide = [1.16, 0.90, 0.66][i]!, up = spring(ramp(t, 0.10 + i * 0.10, 0.19 + i * 0.10)), down = into(ramp(t, 0.47, L + 0.05))
        if (down >= 1 || t < 0.10 + i * 0.10) return
        p.at(0, lerp(-0.34, i * 0.25, up) * (1 - down) - 0.34 * down, 0).size(wide, 1, wide * 0.96)
      }, { count: 3, squared: true, made: { tweak: { tone: 0.16, pores: [22, 0.72, 0.6], stain: ['#5a4a2c', 2.2, 0.66, 0.35] } } }),
      solid(m.sunStoneModel, 'gold', (t, _i, p) => p.at(0, lerp(-0.9, 1.36, out(ramp(t, 0.12, 0.42))) - 0.42 * soft(ramp(t, 0.5, 0.7)) - 1.95 * into(ramp(t, 0.88, 1.26)), -0.46).turn(0, 0, 0.5 * Math.sin(t * 2.4)).size(0.94), { made: { tweak: { own: 0.55 } } }),
      veil(v.sunRayVeil, { solid: 0, grain: [2, 3], drift: [-1.8, 0], bite: 0.5 }, (t, i, p) => p.at(0, lerp(-0.9, 1.36, out(ramp(t, 0.12, 0.42))) - 0.42 * soft(ramp(t, 0.5, 0.7)), -0.54).turn(0, 0, (i ? -1 : 1) * t * 1.3 + i * 0.2).size(1.15 + 0.5 * swell(t, 0.36, 0.7)).fade(1.3 * ramp(t, 0.28, 0.44) * (1 - ramp(t, 0.78, 1.10))), { count: 2, order: 3 }),
      // Dos braseros a los lados de la escalinata.
      solid(m.brazierModel, 'limestone', (t, i, p) => p.at(pairs(i) * 0.62, lerp(-0.30, 0, spring(ramp(t, 0.12 + i * 0.03, 0.24 + i * 0.03))) - 0.34 * soft(ramp(t, 0.92, 1.18)), 0.46).size(1.15), { count: 2, made: { tweak: { tone: 0.18, stain: ['#6b4f2e', 2.4, 0.66, 0.3] } } }),
      flames({ count: 20, from: 0.20, until: 0.78, size: 0.38, start: (i) => [pairs(i) * 0.62 + 0.05 * spread(i, 2), 0.20, 0.46] }),
      scatter(m.stoneModel, 16, { at: 0.08, size: 0.055, reach: 0.9, leap: 1.3, gone: 1.2 }), scatter(m.stoneModel, 12, { at: L, size: 0.050, reach: 0.9, leap: 0.8, gone: 1.3, matter: 'limestone', made: {} }),
      flash(0.46, 2.2, '#ffcf58', { y: 1.2, z: -0.3, alpha: 1.2 }), lamp('#ffb84a', 4.6, (t) => 1.9 * hold(t, 0.28, 0.46, 0.75, 1.3) * flicker(t)), litCard('#ffd88a', 'above', (t) => 1.3 * hold(t, 0.28, 0.46, 0.75, 1.2)),
      sparks({ count: 36, from: 0.3, until: 1.0, life: 0.7, inks: ['#ffd24a', '#ff8a2a'], alpha: 1.8, start: (i) => [spread(i, 1) * 0.7, 0.3 + chance(i, 2) * 0.9, -0.2], go: (i) => [spread(i, 3) * 0.5, 0.7, 0.3], wide: 0.020, long: 0.03 }),
      dust(['#b89a6c', '#8f744c'], { at: 0.09, count: 13, reach: 0.9, alpha: 0.85, size: 0.95 }), dust(['#b89a6c', '#8f744c'], { count: 12, reach: 1.1, alpha: 0.8, size: 1.0 }),
    ],
    bursts: [],
  },
  // Salta desde su lado, clava las garras y ruge.
  bestiario: {
    parts: [
      veil(v.pawVeil, { solid: 1 }, (t, i, p, { side }) => { const late = i * 0.022; p.at(0.15 * pairs(i), 0.012, side * (2.42 - i * 0.17)).turn(side > 0 ? 0 : Math.PI).size(t > late ? 1 : 0).fade(ramp(t, late, late + 0.03) * (1 - ramp(t, 0.9, 1.35))) }, { count: 4, order: 3 }),
      jolt(rubbleShards, { high: 0.80, shut: [1.05, 1.38], tilt: 0.26 }),
      solid(m.beastPawModel, 'fur', clawed, { count: 2, made: { along: 'y', tweak: { own: 0.50, tone: 0.42 } } }), solid(m.beastClawModel, 'bone', clawed, { count: 2, made: { along: 'y', tweak: { own: 0.6, shine: 0.7 } } }),
      // La tierra que apartan al salir, detrás.
      scatter(m.clodModel, 14, { at: 0.32, size: 0.050, reach: 0.55, leap: 1.1, gone: 0.95, from: [0.52, 0.05, 0.10], lean: [0, -0.7], matter: 'earth', made: {} }),
      // Los surcos se abren según arrastra las uñas.
      veil(v.gougeVeil, { solid: 1 }, (t, i, p) => p.at(pairs(i) * 0.57, 0.030, 0.50).turn(Math.PI + pairs(i) * 0.12).size(0.52, 1, 0.32).fade(1 - ramp(t, 1.20, 1.55)), { count: 2, order: 4, reveal: (t) => (0.18 * ramp(t, L - 0.01, L + 0.02) + 0.90 * soft(ramp(t, 0.66, 0.90))) * 1.1 }),
      // Esquirlas y chispas que arrancan.
      sparks({ count: 44, from: 0.67, until: 0.88, life: 0.24, inks: ['#ffe0a0', '#ffb868', '#fff4d8'], alpha: 1.7, start: (i) => [pairs(i) * 0.58 + ((i >> 1) % 4 - 1.5) * 0.09, 0.04, 0.64 - 0.26 * (i / 44)], go: (i) => [spread(i, 6) * 0.30, 0.55 * chance(i, 7) + 0.1, 0.25 + 0.35 * chance(i, 8)], pull: 0.8, wide: 0.013, long: 0.040 }),
      cloud('dust', { count: 12, from: 0.10, until: 0.15, life: 0.50, size: [0.35, 0.95], inks: ['#a08862', '#7d6848'], alpha: 0.85, start: (i, { side }) => [spread(i, 1) * 0.25, 0.08, side * 2.15], go: (i) => [spread(i, 2) * 0.55, 0.25, spread(i, 3) * 0.4] }),
      solid(m.grassModel, 'leaf', (t, i, p) => { const [x, z] = around(i, 0.62 + 0.20 * chance(i, 1)), late = i * 0.010, flat = 1 - 0.55 * swell(t, L, L + 0.30); p.at(x, 0, z * 0.9).turn(i * 1.7).tip(Math.atan2(z, x), -0.9 * swell(t, L, L + 0.34)).size(spring(ramp(t, 0.10 + late, 0.34 + late)) * (1 - soft(ramp(t, 1.20, 1.55))) * 1.05, flat * spring(ramp(t, 0.10 + late, 0.34 + late)) * (1 - soft(ramp(t, 1.20, 1.55))) * 1.05, 1.05) }, { count: 14, made: { sway: [0.5, 5, 22, 'y'] } }),
      scatter(m.clodModel, 20, { at: L, size: 0.048, reach: 1.25, leap: 1.5, gone: 1.35, matter: 'earth', made: {} }), scatter(m.stoneModel, 12, { at: L, size: 0.055, reach: 1.15, leap: 1.3, gone: 1.35 }),
      drift(m.leafModel, 16, 'leaf', { from: L - 0.05, until: 0.80, size: 0.85, high: 1.1, wide: 1.25, life: 0.75 }),
      dust(['#a08862', '#7d6848', '#b8a078'], { count: 18, reach: 1.25, alpha: 0.95, size: 1.15 }), roar('#ffe2b0', 0.74, 0.34), lamp('#ffcf7a', 3.8, (t) => 1.5 * hold(t, L, 0.66, 0.8, 1.3)),
    ],
    bursts: [],
  },
  // La tumba se abre, salta la tapa y salen manos con él.
  plaga: {
    parts: [
      { ...pit({ wide: 0.41, deep: 0.75, square: true, walls: ['#54402e', '#1c130c'], bottom: '#0d0905', glow: '#4a6a12' }, (t) => out(ramp(t, 0.02, 0.14)) * (1 - soft(ramp(t, 1.0, 1.28)))), place: (_t: number, _i: number, p: Place) => p.at(0, 0.002, 0).size(0.74, 1, 1) },
      petals(rubbleShards, { at: 0.02, open: 0.12, shut: [0.98, 1.34], tilt: 0.60, push: 0.22 }),
      solid(m.moundModel, 'earth', (t, _i, p) => p.at(0, -0.30 * (1 - out(ramp(t, 0.03, 0.16))) - 0.32 * soft(ramp(t, 0.98, 1.36)), 0).size(1.0)),
      // La tapa del ataúd sale volando hacia el lado libre.
      solid(m.coffinLidModel, 'wood', (t, _i, p, { hand }) => {
        if (t < 0.07) return
        const { y, run } = toss(t - 0.09, 0.02, t < 0.09 ? 0 : 1.35, 0.06), way = -hand
        p.at(way * (0.10 + 2.0 * run), Math.max(0.05, y) - 0.5 * soft(ramp(t, 1.10, 1.40)), 0.12 + 0.5 * run).turn(way * run * 1.6, 0.05 + 0.10 * ramp(t, 0.5, 0.7), -way * run * 6.4)
      }, { made: { along: 'y' } }),
      solid(m.tombModel, 'granite', (t, _i, p) => p.at(0.02, -1.4 * (1 - spring(ramp(t, 0.0, 0.15))) - 0.78 * soft(ramp(t, 0.96, 1.30)), -0.44).turn(0.05, -1.05 * into(ramp(t, L + 0.02, 0.98)), 0.07)),
      solid(m.boneHandModel, 'bone', (t, i, p) => {
        const [x, z, yaw, s] = ([[-0.56, 0.26, 0.5, 1.25], [0.58, 0.20, -0.5, 1.35], [-0.34, 0.50, 0.25, 1.0], [0.30, 0.52, -0.2, 0.95], [0.72, -0.18, -0.9, 1.05], [-0.74, -0.14, 0.9, 1.1]] as const)[i]!, late = i * 0.03
        const up = out(ramp(t, 0.06 + late, 0.22 + late)) * (1 - soft(ramp(t, 0.70 + late * 0.6, 1.02 + late * 0.6)))
        p.at(x, -0.66 * (1 - up) - 0.02, z).turn(yaw + Math.sin(t * 17 + i * 2) * 0.28 * (1 - ramp(t, 0.5, 0.7)), 0.16 + 0.22 * Math.sin(t * 13 + i), -Math.sign(x) * -0.20).size(s)
      }, { count: 6 }),
      cloud('smoke', { count: 28, from: 0.03, until: 1.0, life: 0.68, size: [0.35, 1.15], inks: ['#6f8a30', '#4c6422', '#94a84a'], alpha: 0.72, start: (i) => { const [x, z] = around(i, 0.42); return [x, 0.06, z * 0.9] }, go: (i) => [spread(i, 2) * 0.55, 0.55 * chance(i, 4) + 0.12, spread(i, 3) * 0.4] }),
      // Moscas.
      veil(v.puffVeil, { solid: 1, puff: true }, (t, i, p) => { const a = t * (16 + 9 * chance(i, 1)) + i * 2, far = 0.28 + 0.40 * chance(i, 2) + 0.06 * Math.sin(t * 37 + i); p.at(Math.cos(a) * far, 0.35 + 0.85 * chance(i, 3) + 0.10 * Math.sin(t * 29 + i * 3), Math.sin(a) * far * 0.8).face(a).size(0.034, 0.022, 1).ink('#0c0d07').fade(hold(t, 0.22, 0.4, 1.0, 1.4)) }, { count: 18, order: 8 }),
      scatter(m.clodModel, 20, { at: 0.07, size: 0.052, reach: 0.95, leap: 1.4, gone: 1.3, matter: 'earth', made: {} }),
      lamp('#9ac832', 3.0, (t) => 1.5 * graveHeat(t) * (0.9 + 0.1 * Math.sin(t * 40))), litCard('#a8d848', 'below', (t) => 1.7 * graveHeat(t)),
      dust(['#5d4a36', '#463626'], { at: 0.07, count: 12, reach: 0.9, alpha: 0.85, size: 0.95 }),
    ],
    bursts: [],
  },
  // La trae una ola de verdad, que rompe delante y deja la losa inundada.
  marea: {
    parts: [
      solid(m.waterSheetModel, 'water', (t, _i, p) => { const wide = 1.35 * out(ramp(t, 0.44, 0.80)) - 1.4 * soft(ramp(t, 1.05, 1.52)); p.at(0, 0.004, 0.06).turn(0.4).size(wide, 1.4, wide) }, { shade: false }),
      // Sube y baja con la carta, que va en la cresta; al romper se adelanta y se deshace en espuma.
      solid(m.waveModel, 'water', (t, _i, p, { card, hand }) => {
        const broken = into(ramp(t, 0.40, 0.68)), grow = out(ramp(t, 0.02, 0.24))
        if (t < 0.68) p.at(card.x * 0.9, 0, card.z + 0.03 + 0.62 * broken).turn(-0.16 * hand).size(hand * lerp(0.60, 1, grow) * (1 + 0.20 * broken), t < 0.1 ? lerp(0.10, 0.62, out(ramp(t, 0.02, 0.1))) : Math.max(0.05, card.height / 0.94), lerp(0.7, 1, grow) * (1 + 0.35 * broken))
      }, { worn: (t) => ramp(t, 0.535, 0.66), made: { tweak: { grain: [13, 2.2, 8], tone: 0.22, clear: 0.95, cracks: undefined, flow: [0, -1.5, -0.6], own: 0.34 } } }),
      veil(v.causticVeil, { solid: 0, lights: true, grain: [13, 13], drift: [0.5, 0.35], bite: 1 }, (t, _i, p) => p.at(0, 0.012, 0).size(1.15).fade(2.6 * hold(t, 0.1, 0.5, 1.0, 1.6)), { order: 3 }),
      veil(v.foamVeil, { solid: 0.9, grain: [8, 8], drift: [0.25, 0.3], bite: 0.7 }, (t, _i, p) => p.at(0, 0.030, 0.05).turn(0.4).size(0.35 + 1.20 * out(ramp(t, 0.50, 0.86)) - 0.22 * soft(ramp(t, 0.9, 1.4))).fade(1.0 * ramp(t, 0.50, 0.58) * (1 - ramp(t, 1.0, 1.5))), { order: 4 }),
      // Espuma hervida al pie y rociones que arranca el viento de la cresta.
      cloud('splash', { count: 64, from: 0.03, until: 0.60, life: 0.15, size: [0.26, 0.46], inks: ['#f4fbf9', '#d8eeea', '#e8f6f3'], alpha: 0.95, start: (i, { path, hand }, birth) => { const at = path(birth), x = spread(i, 21), grow = lerp(0.62, 1, out(ramp(birth, 0.02, 0.24))); return [at.x * 0.9 + x * 1.25 * grow, 0.06, at.z + 0.46 * grow - 0.12 * x * x + x * 0.16 * hand + 0.66 * into(ramp(birth, 0.40, 0.68))] }, go: (i) => [spread(i, 22) * 0.10, 0.05, 0.60] }),
      sparks({ count: 120, from: 0.08, until: 0.54, life: 0.22, inks: ['#ffffff', '#e2f3f0', '#bfe6e6'], alpha: 0.9, solid: 0.8, start: (i, { path, hand }, birth) => { const at = path(birth), x = spread(i, 7) * 0.9; return [at.x * 0.9 + x * 1.35 * hand, 1.10 * (birth < 0.1 ? 0.5 : Math.max(0.05, at.height / 0.94)) * (x < 0 ? Math.pow(1 - Math.pow(-x, 2.8), 0.95) : (1 - x * x) * (1 - 0.38 * x)), at.z + 0.10 - 0.10 * x * x + x * 0.16] }, go: (i) => [spread(i, 8) * 0.35, 0.34 + 0.3 * chance(i, 9), -0.55 * chance(i, 10)], pull: 0.6, wide: 0.012, long: 0.030 }),
      cloud('splash', { count: 30, from: 0.53, until: 0.64, life: 0.42, size: [0.40, 1.05], inks: ['#f4fbf9', '#d8eeea'], alpha: 1, start: (i) => [lerp(-1.05, 1.05, chance(i, 1)), 0.20, 0.50 + 0.25 * chance(i, 6)], go: (i) => [spread(i, 2) * 0.5, 0.55 * chance(i, 3) + 0.15, 0.35], pull: 0.45 }),
      sparks({ count: 110, from: 0.10, until: 0.68, life: 0.44, inks: ['#ffffff', '#bfe6e6', '#8fd0d4'], alpha: 1, solid: 0.9, start: (i, { path }, birth) => { const at = path(Math.min(birth, L)); return [at.x * 0.9 + spread(i, 1) * 0.9, 0.45 + 0.7 * chance(i, 5) * (1 - ramp(birth, 0.5, 0.64)), at.z + 0.40] }, go: (i) => [spread(i, 2) * 0.9, 0.6 + 0.8 * chance(i, 3), 0.25 + 0.5 * chance(i, 4)], pull: 1.9, wide: 0.013, long: 0.032 }),
      // Peces que se quedan fuera del agua y vuelven a saltar.
      solid(m.fishModel, 'scales', (t, i, p) => {
        const late = i * 0.05, u = ramp(t, 0.54 + late, 0.98 + late), way = [1, -1, 1, -1][i]!
        if (u <= 0 || u >= 1) return
        p.at(way * lerp(0.15, 0.95 + i * 0.1, u), 0.02 + (0.95 - i * 0.16) * 4 * u * (1 - u), lerp(0.30, 0.60 - i * 0.30, u)).turn(way > 0 ? -0.3 : Math.PI + 0.3, 0, lerp(1.1, -1.2, u) + Math.sin(u * 40) * 0.12).size(1.15)
      }, { count: 4 }),
      lamp('#4ad8e0', 3.8, (t) => 0.9 * hold(t, 0.1, 0.5, 0.9, 1.5)), litCard('#b8fff4', 'below', (t) => 0.8 * hold(t, 0.1, 0.3, 0.6, 1.1)),
    ],
    bursts: [],
  },
  // Se abre la trampilla del taller y el montacargas la sube entre engranajes.
  forja: {
    parts: [
      pit({ wide: 0.405, deep: 0.95, square: true, walls: ['#4c443c', '#1c130d'], bottom: '#0c0705', glow: '#b8480f' }, (t) => (t > 0.02 && t < 1.08 ? 1 : 0)),
      solid(m.hatchModel, 'steel', (t, i, p) => { const open = soft(ramp(t, 0.03, 0.17)) * (1 - soft(ramp(t, 0.88, 1.06))); p.at(pairs(i) * (0.208 + 0.43 * open), 0.004 + 0.02 * ramp(t, 0, 0.03) - 0.10 * ramp(t, 1.14, 1.3), 0).turn(i ? 0 : Math.PI) }, { count: 2, squared: true }),
      solid(m.liftModel, 'steel', (t, _i, p, { card }) => { if (t > 0.05 && t < 1.06) p.at(0, (t < 0.12 ? -1.18 : card.height) + 0.012 - 0.35 * soft(ramp(t, 0.80, 1.02)), 0).size(0.76, 1, 0.76) }),
      solid(m.gearModel, 'brass', (t, i, p, { card }) => {
        const small = i > 1, x = small ? 0.94 : 0.66, turn = card.height * 5.5 + (t > L ? (t - L) * 9 : 0)
        p.at(pairs(i) * x, lerp(-0.62, small ? 0.34 : 0.10, out(ramp(t, 0.02 + (small ? 0.03 : 0), 0.15))) - 1.0 * soft(ramp(t, 0.72, 0.98)), small ? -0.34 : -0.24).turn(0, 0, pairs(i) * (small ? -turn * 1.6 + 0.1 : turn)).size(small ? 0.62 : 1.02)
      }, { count: 4 }),
      // Chorros de vapor por los lados a cada golpe de pistón.
      cloud('dust', { count: 34, from: 0.12, until: 0.66, life: 0.42, size: [0.16, 0.85], inks: ['#dcd8d0', '#c4bfb6', '#f0ede6'], alpha: 0.72, start: (i) => [pairs(i) * 0.44, 0.08, 0.24 * spread(i, 1)], go: (i) => [pairs(i) * (0.6 + 0.45 * chance(i, 2)), 0.35 + 0.5 * chance(i, 3), 0.25 * spread(i, 4)] }),
      sparks({ count: 60, from: 0.13, until: 0.72, life: 0.34, inks: ['#ffe08a', '#ffb03a', '#ff7a1c'], alpha: 2.2, start: (i) => [pairs(i) * 0.66, 0.30, -0.10], go: (i) => [pairs(i) * -0.5 * chance(i, 5) + 0.4 * spread(i, 6), 0.9 * chance(i, 7), 0.55], pull: 1.1, wide: 0.014, long: 0.055 }),
      lamp('#ff8a30', 3.8, (t) => 1.7 * hold(t, 0.03, 0.16, 0.8, 1.1) * flicker(t)), litCard('#ff9a48', 'below', (t) => 2.0 * hold(t, 0.1, 0.2, 0.55, 1.0) * flicker(t)),
      cloud('dust', { count: 14, from: L, until: L + 0.05, life: 0.55, size: [0.35, 1.05], inks: ['#dcd8d0', '#b4aea4'], alpha: 0.8, start: (i) => { const [x, z] = around(i, 0.3); return [x, 0.08, z] }, go: (i) => { const [x, z] = around(i, 0.85); return [x, 0.22, z * 0.9] } }),
    ],
    bursts: [],
  },
  // Llega atada a un cohete que revienta contra el suelo.
  goblins: {
    parts: [
      solid(m.rocketModel, 'lacquer', (t, _i, p, { card }) => { if (t > 0.04 && t < L) p.on(card, 0, 0.5, -0.20).size(1.0) }, { made: { tweak: { rough: [0.25, 0.6], relief: 0.006, stain: ['#1c1612', 4.2, 0.54, 0.7] } } }),
      cloud('smoke', { count: 40, from: 0.05, until: L, life: 0.62, size: [0.20, 0.80], inks: ['#8d857a', '#b4aa9c', '#6a6359'], alpha: 0.90, start: (_i, { path }, birth) => { const at = path(birth - 0.02); return [at.x, at.height + 0.30, at.z] }, go: (i) => [spread(i, 1) * 0.28, 0.20, spread(i, 2) * 0.2] }),
      flames({ count: 30, from: 0.06, until: L, life: 0.11, size: 0.46, start: (i, { path }, birth) => { const at = path(birth - 0.008); return [at.x + spread(i, 3) * 0.06, at.height + 0.14, at.z + 0.05] }, order: 8 }),
      sparks({ count: 50, from: 0.06, until: L, life: 0.34, inks: ['#fff0a0', '#ffb02e', '#ff6a1c'], alpha: 2.2, start: (_i, { path }, birth) => { const at = path(birth); return [at.x, at.height + 0.25, at.z] }, go: (i) => [spread(i, 5) * 0.9, spread(i, 6) * 0.8, spread(i, 7) * 0.4], pull: 0.7, wide: 0.018 }),
      // La bola de fuego y el hongo de humo.
      flash(L, 2.9, '#ffb040', { y: 0.35, alpha: 1.9, long: 0.15 }), flames({ count: 26, from: L, until: L + 0.07, life: 0.27, size: 1.0, alpha: 1.3, start: (i) => { const [x, z] = around(i, 0.14 + 0.34 * chance(i, 5)); return [x, 0.0, z * 0.9] } }),
      cloud('smoke', { count: 18, from: L + 0.06, until: L + 0.22, life: 0.66, size: [0.50, 1.30], inks: ['#3d372f', '#5a5248', '#2c2822'], alpha: 0.95, start: (i) => [spread(i, 6) * 0.35, 0.45, -0.25], go: (i) => [spread(i, 7) * 0.9, 1.15, -0.35 + spread(i, 8) * 0.3] }),
      jolt(rubbleShards, { high: 1.25, shut: [1.1, 1.42], tilt: 0.34 }), veil(v.scorchVeil, { solid: 1, grain: [7, 7], bite: 0.5 }, (t, _i, p) => p.at(0, 0.034, 0).size(1.0).fade(ramp(t, L, L + 0.04) * (1 - ramp(t, 1.15, 1.6))), { order: 4 }),
      // El cohete sale dando tumbos, y sus tuercas y astillas con él.
      solid(m.rocketModel, 'lacquer', (t, _i, p, { hand }) => { if (t < L) return; const { y, run } = toss(t - L, 0.35, 2.3, 0.10); p.at(-hand * 2.1 * run, y - 0.62 * soft(ramp(t, 1.26, 1.54)), -0.3 * run).turn(0.5, 0, hand * run * 11 + 1.6).size(0.72) }, { made: { tweak: { rough: [0.35, 0.7], relief: 0.01, stain: ['#14100d', 3.2, 0.34, 0.9] } } }),
      scatter(m.nutModel, 18, { at: L, size: 1.25, reach: 1.45, leap: 1.9, gone: 1.6, rest: 0.02, matter: 'brass', made: {} }), scatter(m.splinterModel, 14, { at: L, size: 0.045, reach: 1.4, leap: 1.9, gone: 1.45, matter: 'wood', made: { tweak: { tone: 0.7, own: 0.05 } } }),
      lamp('#ff9a3a', 6.0, (t) => 0.7 * hold(t, 0.06, 0.2, 0.5, L) + 4.6 * swell(t, L - 0.01, 0.86) * flicker(t)), litCard('#ffb060', 'below', (t) => 2.8 * swell(t, L, 0.86)),
    ],
    bursts: [],
  },
  // Pasa entre picas cruzadas y la saluda una descarga de mosquetes.
  tercios: {
    parts: [
      solid(m.pikeModel, 'wood', pikes, { count: 8, made: { along: 'y' } }), solid(m.pikeHeadModel, 'steel', pikes, { count: 8 }), solid(m.pikeRibbonModel, 'cloth', pikes, { count: 8, made: { sway: [0.35, 9, 26, 'x'] }, shade: false }),
      solid(m.poleModel, 'wood', standard, { made: { along: 'y' } }), solid(m.finialModel, 'gold', standard), solid(m.bannerModel, 'cloth', standard, { made: { sway: [0.13, 7.5, 16, 'x'], tweak: { tone: 0.05, stain: ['#6b5a3a', 1.5, 0.68, 0.30] } } }),
      cloud('dust', { count: 18, from: 0.15, until: 0.56, life: 0.5, size: [0.22, 0.70], inks: ['#b0a080', '#948466'], alpha: 0.75, start: (i, { path }, birth) => [spread(i, 1) * 0.28, 0.06, path(birth).z], go: (i) => [spread(i, 2) * 0.35, 0.12, spread(i, 3) * 0.2] }),
      // La descarga: fogonazo, pólvora blanca y tacos ardiendo.
      // Lenguas de fuego que salen de lado, una por boca, y se apagan enseguida.
      veil(v.puffVeil, { solid: 0.3, puff: 'flame', thick: 1.2 }, (t, i, p) => {
        const at = L - 0.01 + Math.floor(i / 2) * 0.014, u = ramp(t, at, at + 0.10), way = pairs(i)
        if (u > 0 && u < 1) p.at(way * (0.74 + 0.20 * u), 0.46 + 0.09 * Math.floor(i / 2), -0.05 + 0.06 * (i % 3)).face(-way * Math.PI / 2 + 0.10 * spread(i, 4)).size(0.26 + 0.10 * u, 0.55 + 0.45 * u, 1).fade(1.2 * Math.pow(1 - u, 0.8))
      }, { count: 8, order: 8 }),
      cloud('dust', { count: 34, from: L + 0.01, until: L + 0.14, life: 0.60, size: [0.22, 0.86], inks: ['#cfcabf', '#b4aea2', '#dedad0'], alpha: 0.66, start: (i) => [pairs(i) * (0.60 + 0.25 * chance(i, 3)), 0.34 + 0.42 * chance(i, 4), -0.08 + 0.2 * spread(i, 7)], go: (i) => [pairs(i) * (0.15 + 1.45 * chance(i, 5)), 0.10 + 0.45 * chance(i, 8), 0.55 * spread(i, 6)] }),
      sparks({ count: 36, from: L, until: L + 0.05, life: 0.42, inks: ['#ffe08a', '#ff9a3a'], alpha: 2.2, start: (i) => [pairs(i) * 0.70, 0.60, 0], go: (i) => [pairs(i) * (0.9 + 0.7 * chance(i, 7)), 0.35 * spread(i, 8), 0.5 * spread(i, 9)], pull: 0.9, wide: 0.016 }),
      flash(L, 1.3, '#ffcf80', { x: -0.72, y: 0.62, alpha: 1.5, long: 0.1 }), flash(L + 0.02, 1.3, '#ffcf80', { x: 0.72, y: 0.62, alpha: 1.5, long: 0.1 }),
      lamp('#ffc070', 4.6, (t) => 3.0 * swell(t, L - 0.01, L + 0.20)), litCard('#ffd8a0', 'above', (t) => 1.6 * swell(t, L - 0.01, L + 0.22)), dust(['#b0a080', '#948466'], { count: 12, reach: 0.95, alpha: 0.8 }),
    ],
    bursts: [],
  },
  // Se descuelga de un cabo bajo la vela negra y cae con el agua del abordaje.
  corsarios: {
    parts: [
      ...([[m.mastModel, 'wood', { along: 'y' }], [m.sailModel, 'cloth', { sway: [0.10, 5, 13, 'y'], tweak: { own: 0.10 } }]] as const).map(([made, matter, look]) => solid(made, matter, (t, _i, p, { hand }) => p.at(-hand * 0.06, lerp(-1.3, 1.62, out(ramp(t, 0, 0.22))) - 3.0 * into(ramp(t, 0.86, 1.26)), -0.52).turn(-0.10 * hand, 0, 0.05 * Math.sin(t * 6)).size(1.05), { made: look })),
      solid(m.ropeModel, 'rope', (t, _i, p, { hand }) => {
        // Al soltarlo sigue balanceándose y lo recogen desde arriba.
        const swing = t < ROPE.until ? ropeSwing(t, hand) : ropeSwing(ROPE.until, hand) - hand * 0.55 * Math.sin(ramp(t, ROPE.until, 0.95) * Math.PI * 0.8)
        if (t < 1.08) p.at(hand * ROPE.x, ROPE.y + FOOT + 3.4 * into(ramp(t, 0.64, 1.06)), -0.08).turn(0, 0, swing).size(0.95, ROPE.long - CARD_TALL + 0.16, 0.95)
      }, { made: { along: 'y' } }),
      cloud('smoke', { count: 26, from: 0, until: 0.8, life: 0.95, size: [0.55, 1.35], inks: ['#7f9a94', '#a4bab4', '#5f7a76'], alpha: 0.50, start: (i) => { const [x, z] = around(i, 0.75); return [x, 0.12, z * 0.85] }, go: (i) => [spread(i, 2) * 0.6, 0.08, spread(i, 3) * 0.3] }),
      solid(m.waterSheetModel, 'water', (t, _i, p) => { const wide = 1.05 * out(ramp(t, L, 0.80)) - 1.1 * soft(ramp(t, 1.05, 1.5)); p.at(0, 0.004, 0.04).turn(1.4).size(wide, 1.2, wide) }, { shade: false }),
      cloud('splash', { count: 18, from: L, until: L + 0.05, life: 0.46, size: [0.35, 0.95], inks: ['#e8f4f0', '#c4dcd8'], alpha: 1, start: (i) => { const [x, z] = around(i, 0.24); return [x, 0.20, z + 0.1] }, go: (i) => { const [x, z] = around(i, 0.6); return [x, 0.40 + 0.25 * chance(i, 3), z * 0.9] }, pull: 0.35 }),
      sparks({ count: 54, from: L, until: L + 0.06, life: 0.52, inks: ['#ffffff', '#b8dcd6', '#8fbfb8'], alpha: 1, solid: 0.9, start: () => [0, 0.08, 0.1], go: (i) => { const [x, z] = around(i, 1.1); return [x, 0.8 + 0.8 * chance(i, 4), z * 0.9] }, pull: 1.9, wide: 0.018, long: 0.035 }),
      scatter(m.coinModel, 24, { at: L, size: 0.95, reach: 1.25, leap: 1.5, gone: 1.6, rest: 0.03, matter: 'gold', made: {} }),
      lamp('#9fe0cc', 3.6, (t) => 0.7 * hold(t, 0.1, 0.5, 0.9, 1.4)),
    ],
    bursts: [],
  },
  // Una seta rompe la losa, la hunde con su peso y la lanza.
  hongos: {
    parts: [
      pit({ wide: 0.30, deep: 0.3, walls: ['#4a4034', '#1c1712'], bottom: '#120e0a' }, (t) => out(ramp(t, 0.03, 0.18)) * (1 - soft(ramp(t, 0.72, 1.0)))),
      petals(pushedShards, { at: 0.03, open: 0.16, shut: [0.70, 1.04], tilt: 0.55, push: 0.07 }),
      solid(m.mushroomModel, 'flesh', (t, _i, p, { card }) => {
        const grow = out(ramp(t, 0.06, 0.33)), gone = soft(ramp(t, 0.54, 0.74)), shiver = Math.sin(ramp(t, 0.38, 0.60) * TAU * 1.5) * 0.14 * (1 - ramp(t, 0.38, 0.60))
        const high = t < 0.12 ? 0.10 * ramp(t, 0.03, 0.12) : t < 0.38 ? Math.max(0.1, (card.height + 0.03) / 1.04) : Math.min(0.70 + shiver, t > 0.48 ? Math.max(0.05, card.height * 0.9) : 1)
        p.at(0, -0.05 - 0.1 * gone, -0.03).size((0.35 + 0.72 * grow) * (1 + (0.78 - Math.min(0.78, high)) * 0.25 * ramp(t, 0.3, 0.36)) * (1 - gone), high * (1 - gone), (0.35 + 0.72 * grow) * (1 - gone))
      }),
      solid(m.mushroomModel, 'flesh', (t, i, p) => { const [x, z] = around(i + 1, 0.56 + 0.34 * chance(i, 1)), late = i * 0.016, s = (0.15 + 0.22 * chance(i, 2)) * spring(ramp(t, 0.40 + late, 0.62 + late)) * (1 - soft(ramp(t, 1.28, 1.6))); p.at(x, 0, z * 0.9).turn(i, 0, 0.20 * spread(i, 3)).size(s, s * (0.9 + 0.5 * chance(i, 4)), s) }, { count: 12, made: { tweak: { through: 0.85 } } }),
      veil(v.myceliumVeil, { solid: 0, grain: [5, 1], drift: [-2.4, 0], bite: 0.55 }, (t, _i, p) => p.at(0, 0.014, 0).size(1.28).fade(1.7 * (1 - ramp(t, 1.15, 1.65))), { order: 3, reveal: (t) => ramp(t, 0, 0.55) * 1.2 }),
      // Al lanzarla suelta la nube de esporas.
      cloud('smoke', { count: 20, from: 0.37, until: 0.46, life: 0.75, size: [0.30, 1.05], inks: ['#3f8a84', '#5fb0a4', '#2c6a70'], alpha: 0.72, start: (i) => { const [x, z] = around(i, 0.40); return [x, 0.62, z * 0.8] }, go: (i) => { const [x, z] = around(i, 0.65); return [x, 0.10 + 0.4 * chance(i, 2), z * 0.8] } }),
      sparks({ count: 70, from: 0.30, until: 1.0, life: 0.95, inks: ['#9fffe9', '#58e0d0', '#e6fff8'], alpha: 1.9, start: (i) => [spread(i, 1) * 0.7, 0.35 + 0.5 * chance(i, 2), spread(i, 3) * 0.55], go: (i) => [spread(i, 4) * 0.7, 0.95 * chance(i, 5) + 0.1, spread(i, 6) * 0.4], wide: 0.022, long: 0.008 }),
      lamp('#3ce8cc', 4.0, (t) => 1.5 * hold(t, 0.1, 0.4, 0.9, 1.55)), litCard('#6af0dc', 'below', (t) => 1.5 * hold(t, 0.1, 0.35, 0.7, 1.2)),
      scatter(m.clodModel, 12, { at: 0.05, size: 0.042, reach: 0.7, leap: 1.0, gone: 1.1, matter: 'earth', made: {} }), dust(['#5f5648', '#4a4236'], { at: 0.05, count: 9, reach: 0.6, alpha: 0.6, size: 0.7 }), dust(['#6a8a80', '#4f6f68'], { count: 11, reach: 0.9, alpha: 0.6 }),
    ],
    bursts: [],
  },
  // La puerta de la montaña sube del suelo, se encienden las runas y sale a la luz.
  enanos: {
    parts: [
      jolt(rubbleShards, { at: 0.02, high: 0.42, shut: [0.60, 0.95], tilt: 0.16 }),
      solid(m.gateModel, 'granite', portal), solid(m.gateCrestModel, 'brass', portal), solid(m.runesModel, 'basalt', portal, { made: { embers: true, burn: '#ffb03a' }, heat: (t) => 2.2 * hold(t, 0.12, 0.30, 0.8, 1.1) * (0.9 + 0.1 * Math.sin(t * 50)), shade: false }),
      solid(m.doorModel, 'brass', (t, i, p) => { const way = pairs(i), open = out(ramp(t, 0.17, 0.38)); p.at(way * 0.415, gated(t), -0.26).turn(way * 2.05 * open).size(way * 0.86, 0.86, 0.86) }, { count: 2 }),
      veil(v.doorwayVeil, { solid: 0, grain: [5, 2], drift: [0.3, 0.8], bite: 0.35 }, (t, _i, p) => p.at(0, gated(t) + 0.01, -0.40).size(0.86).fade(1.6 * ramp(t, 0.18, 0.32) * (1 - ramp(t, 0.66, 0.90)))),
      veil(v.doorSpillVeil, { solid: 0, lights: true }, (t, _i, p) => p.at(0, 0.012, -0.40).size(0.55 + 0.45 * out(ramp(t, 0.17, 0.40)), 1, 1.15).ink('#ffa240').fade(3.4 * ramp(t, 0.18, 0.34) * (1 - ramp(t, 0.70, 1.05)) * flicker(t)), { order: 3 }),
      cloud('dust', { count: 30, from: 0.01, until: 0.16, life: 0.36, size: [0.25, 0.90], inks: ['#a0947e', '#837862', '#b6aa92'], alpha: 0.80, start: (i) => [lerp(-0.85, 0.85, chance(i, 6)), 0.06, -0.32 + 0.16 * chance(i, 1)], go: (i) => [spread(i, 2) * 0.55, 0.20 * chance(i, 3), 0.20 * spread(i, 4)] }),
      cloud('dust', { count: 20, from: 0.80, until: 1.0, life: 0.55, size: [0.35, 0.95], inks: ['#a0947e', '#837862'], alpha: 0.80, start: (i) => [lerp(-0.80, 0.80, chance(i, 6)), 0.08, -0.36], go: (i) => [spread(i, 2) * 0.3, 0.22, -0.1] }),
      // Polvo que cae del dintel y pavesas de la fragua de dentro.
      sparks({ count: 44, from: 0.16, until: 0.85, life: 0.60, inks: ['#ffd873', '#ffb14a', '#ff8a2a'], alpha: 2, start: (i) => [spread(i, 3) * 0.36, 0.15 + 0.9 * chance(i, 4), -0.35], go: (i) => [spread(i, 5) * 0.6, 0.35, 0.9], wide: 0.016, long: 0.03 }),
      scatter(m.stoneModel, 14, { at: 0.03, size: 0.050, reach: 0.75, leap: 0.9, gone: 1.1, from: [0.45, 0.06, 0.10] }), lamp('#ffae58', 2.6, (t) => 0.8 * hold(t, 0.2, 0.4, 0.8, 1.2), { z: 0.5 }), dust(['#b0a48c', '#8d826c'], { reach: 0.95, alpha: 0.8 }),
    ],
    bursts: [],
  },
  // Galope, encabritada y pisotón.
  centauros: {
    parts: [
      veil(v.hoofVeil, { solid: 1 }, (t, i, p, { side }) => { const stride = Math.floor(i / 4), when = 0.04 + (0.40 * stride) / 3, z = 2.9 * (1 - stride / 3) + (i % 4 < 2 ? 0.14 : -0.16); p.at(0.13 * pairs(i), 0.012, side * (z + 0.10 * pairs(i))).turn(side > 0 ? 0 : Math.PI).size(1.05).fade(ramp(t, when, when + 0.02) * (1 - ramp(t, 0.85 + stride * 0.08, 1.3 + stride * 0.08))) }, { count: 12, order: 3 }),
      jolt(rubbleShards, { high: 0.85, shut: [1.02, 1.36], tilt: 0.26 }),
      cloud('dust', { count: 44, from: 0.04, until: 0.46, life: 0.40, size: [0.20, 0.88], inks: ['#bfa87c', '#9c855c', '#d8c69c'], alpha: 0.66, start: (i, { path, side }, birth) => [pairs(i) * (0.14 + 0.16 * chance(i, 1)), 0.07, path(birth).z + side * 0.28], go: (i, { side }) => [pairs(i) * (0.20 + 0.55 * chance(i, 2)), 0.10 + 0.25 * chance(i, 3), side * 0.25 * chance(i, 4)] }),
      // Terrones y chispas de herradura que salen hacia atrás.
      sparks({ count: 50, from: 0.05, until: 0.46, life: 0.42, inks: ['#4a3826', '#6b543a', '#33261a'], alpha: 1, solid: 1, start: (i, { path, side }, birth) => [spread(i, 5) * 0.2, 0.05, path(birth).z + side * 0.1], go: (i, { side }) => [spread(i, 6) * 0.7, 0.7 + 0.7 * chance(i, 7), side * (0.3 + 0.7 * chance(i, 8))], pull: 1.6, wide: 0.034, long: 0.012 }),
      sparks({ count: 40, from: L, until: L + 0.03, life: 0.36, inks: ['#ffe9a8', '#ffb04a'], alpha: 2, start: (i) => [pairs(i) * 0.15, 0.04, 0.16], go: (i) => { const [x, z] = around(i, 1.1); return [x, 0.5 * chance(i, 3), z * 0.9] }, pull: 0.7, wide: 0.014 }),
      solid(m.grassModel, 'leaf', (t, i, p, { side }) => { const near = i < 10, [x, z] = near ? around(i, 0.66 + 0.16 * chance(i, 1)) : [pairs(i) * (0.34 + 0.12 * chance(i, 2)), side * (0.9 + 0.22 * (i - 10))], late = near ? 0.10 + i * 0.01 : 0.02 + (17 - i) * 0.03, s = 1.1 * spring(ramp(t, late, late + 0.2)) * (1 - soft(ramp(t, 1.20, 1.55))); p.at(x, 0, z * (near ? 0.9 : 1)).turn(i * 1.7).tip(Math.atan2(z, x), -0.8 * swell(t, near ? L : late + 0.05, near ? L + 0.34 : late + 0.35)).size(s) }, { count: 18, made: { sway: [0.45, 5, 20, 'y'] } }),
      scatter(m.clodModel, 20, { at: L, size: 0.045, reach: 1.3, leap: 1.5, gone: 1.35, matter: 'earth', made: {} }), scatter(m.stoneModel, 12, { at: L, size: 0.050, reach: 1.2, leap: 1.3, gone: 1.35 }),
      dust(['#bfa87c', '#9c855c', '#d8c69c'], { count: 20, reach: 1.45, alpha: 0.80, size: 1.0 }), lamp('#ffdc9a', 3.4, (t) => 0.7 * hold(t, L, 0.66, 0.85, 1.3)),
    ],
    bursts: [],
  },
  // Sube el muro del laberinto y lo atraviesa de una embestida.
  minotauros: {
    parts: [
      solid(m.brickModel, 'brick', (t, i, p, { side }) => {
        const pair = Math.floor(i / 7), even = i % 7 < 4, row = pair * 2 + (even ? 0 : 1), place = even ? (i % 7) - 1.5 : (i % 7) - 5, x = place * 0.43, y = 0.125 + row * 0.236, z = side * 0.42, hit = 0.535
        if (t < hit) { const late = row * 0.028; p.at(x, y - 1.55 * (1 - out(ramp(t, 0.01 + late, 0.16 + late))), z + side * 0.05 * into(ramp(t, 0.50, hit)) * (1 - Math.abs(place) / 2)).turn(0.03 * spread(i, 1)); return }
        const { y: high, run } = toss(t - hit, y, 0.7 + 2.3 * chance(i, 2), 0.1)
        p.at(x + (x * 2.6 + spread(i, 3) * 0.8) * run, high - 0.3 * soft(ramp(t, 1.24, 1.52)), z - side * (1.0 + 2.5 * chance(i, 4)) * run).turn(run * 7 * spread(i, 5), run * 13 * spread(i, 6), run * 8 * spread(i, 7)).size(1 - 0.5 * soft(ramp(t, 1.24, 1.55)))
      }, { count: 21 }),
      solid(m.stoneModel, 'brick', (t, i, p, { side }) => { const hit = 0.535; if (t < hit) return; const big = 0.018 + 0.040 * chance(i, 1), { y, run } = toss(t - hit, 0.1 + 1.1 * chance(i, 2), 0.6 + 2.0 * chance(i, 3), big * 0.5); p.at(spread(i, 4) * (0.6 + 1.6 * run), y, side * (0.40 - (0.8 + 2.6 * chance(i, 5)) * run)).turn(run * 15, run * 12, i).size(big * (1 - soft(ramp(t, 1.2, 1.45)))) }, { count: 34, made: { tweak: { tone: 0.5 } } }),
      cloud('dust', { count: 26, from: 0.53, until: 0.58, life: 0.46, size: [0.50, 1.35], inks: ['#b8967a', '#94735a', '#cfae90'], alpha: 0.95, start: (i, { side }) => [pairs(i) * (0.25 + 0.60 * chance(i, 1)), 0.15 + 0.85 * chance(i, 2), side * 0.30], go: (i, { side }) => [pairs(i) * (0.45 + 0.7 * chance(i, 3)), 0.30, -side * 0.5 * chance(i, 4)] }),
      cloud('dust', { count: 22, from: 0.20, until: 0.55, life: 0.45, size: [0.25, 0.80], inks: ['#b8967a', '#94735a'], alpha: 0.85, start: (i, { path }, birth) => [spread(i, 5) * 0.2, 0.08, path(birth).z], go: (i) => [spread(i, 6) * 0.45, 0.2, 0] }),
      cloud('dust', { count: 16, from: 0.02, until: 0.18, life: 0.5, size: [0.30, 0.85], inks: ['#b8967a', '#94735a'], alpha: 0.85, start: (i, { side }) => [lerp(-0.85, 0.85, i / 15), 0.06, side * 0.46], go: (i) => [spread(i, 7) * 0.2, 0.2, 0.1] }),
      jolt(rubbleShards, { high: 0.70, shut: [1.0, 1.34], tilt: 0.22 }), flash(0.55, 1.7, '#ffdca0', { y: 0.5, alpha: 1.1 }),
      sparks({ count: 40, from: 0.535, until: 0.57, life: 0.4, inks: ['#ffe9c0', '#e0b080'], alpha: 1.3, solid: 0.6, start: (i, { side }) => [spread(i, 1) * 0.5, 0.2 + 0.8 * chance(i, 2), side * 0.4], go: (i, { side }) => [spread(i, 3) * 1.3, 0.5 * chance(i, 4), -side * (0.4 + 0.9 * chance(i, 5))], pull: 1.0, wide: 0.016 }),
      lamp('#ffd49a', 3.6, (t) => 1.1 * swell(t, 0.52, 0.9)), dust(['#b8967a', '#94735a'], { count: 14, reach: 1.25, alpha: 0.9, size: 1.05 }),
    ],
    bursts: [],
  },
  // Dos hachas se clavan en aspa y cae a plomo entre ellas.
  orcos: {
    parts: [
      solid(() => bladeModel('axe'), 'steel', (t, i, p) => {
        const way = pairs(i), u = ramp(t, 0.02 + i * 0.03, 0.24 + i * 0.03), planted = way > 0 ? -2.16 : -0.98
        if (t < L) { p.at(way * (0.34 + 2.2 * (1 - u)), 0.98 + 1.1 * (1 - into(u)), 0.36).turn(0, 0, planted + way * (1 - u) * TAU * 1.25 + Math.sin(t * 160) * 0.05 * swell(t, 0.24, 0.36)).size(1.12); return }
        // El golpe de la carta las arranca y las echa a los lados.
        const { y, run } = toss(t - L, 0.95, 1.5, 0.10)
        p.at(way * (0.34 + 2.3 * run), y - 0.34 * soft(ramp(t, 1.26, 1.54)), 0.36 - 0.3 * run).turn(0.2 * way * run, -1.5 * soft(ramp(run, 0.16, 0.48)), planted - way * run * 3.4).size(1.12)
      }, { count: 2, made: { tweak: { own: 0.25 } } }),
      jolt(rubbleShards, { high: 1.35, shut: [1.10, 1.44], tilt: 0.38, heat: (t) => 0.5 * (1 - ramp(t, 0.9, 1.4)) }),
      veil(v.fissureVeil, { solid: 1 }, (t, _i, p) => p.at(0, 0.013, 0).turn(0.7).size(1.25).fade(1 - ramp(t, 1.1, 1.55)), { order: 3, reveal: (t) => ramp(t, L - 0.01, 0.68) * 1.2 }),
      veil(v.crackVeil, { solid: 0, grain: [5, 3], drift: [-1, 0], bite: 0.5 }, (t, _i, p) => p.at(0, 0.014, 0).turn(0.7).size(1.25).fade(1.9 * (1 - ramp(t, 0.85, 1.4))), { order: 3, reveal: (t) => ramp(t, L - 0.01, 0.68) * 1.2 }),
      flash(0.27, 1.1, '#ffe0a0', { y: 0.42, z: 0.42, alpha: 2, long: 0.1 }),
      sparks({ count: 40, from: 0.25, until: 0.30, life: 0.34, inks: ['#fff0c0', '#ffc04a', '#ff8a2a'], alpha: 2.3, start: () => [0, 0.42, 0.42], go: (i) => { const a = i * 2.4; return [Math.cos(a) * 0.9, Math.sin(a) * 0.7 + 0.3, 0.2] }, pull: 0.9, wide: 0.014, long: 0.055 }),
      flames({ count: 24, from: L, until: L + 0.22, life: 0.34, size: 0.60, start: (i) => { const [x, z] = around(i, 0.52 + 0.10 * chance(i, 5)); return [x, 0.0, z * 0.9] } }),
      scatter(m.stoneModel, 24, { at: L, size: 0.065, reach: 1.35, leap: 1.7, gone: 1.45 }), dust(['#6a5a4c', '#4c3f35', '#80705f'], { count: 20, reach: 1.35, alpha: 1, size: 1.25 }),
      sparks({ count: 40, from: L, until: 1.05, life: 0.62, inks: ['#ffb45c', '#ff6a2a'], alpha: 2, start: (i) => [spread(i, 1) * 0.7, 0.08, spread(i, 2) * 0.6], go: (i) => [spread(i, 3) * 0.4, 0.9 + 0.7 * chance(i, 4), 0], wide: 0.018, long: 0.03 }),
      lamp('#ff6a2a', 4.8, (t) => 3.4 * swell(t, L - 0.01, 1.25) * flicker(t)), litCard('#ff8a48', 'below', (t) => 2.2 * swell(t, L, 1.15)),
    ],
    bursts: [],
  },
  // Baja de la aurora entre abetos nevados mientras suenan las cuerdas.
  kalevala: {
    parts: [
      veil(v.auroraVeil, { solid: 0, grain: [34, 1.1], drift: [1.1, 0.15], bite: 0.7 }, (t, i, p) => p.at([0, -0.40, 0.46][i]!, 0.02, [-0.40, -0.62, -0.80][i]!).turn([0.05, 0.3, -0.28][i]! + 0.06 * Math.sin(t * 5 + i * 2)).size([0.92, 0.84, 0.88][i]!, [1.0, 1.25, 1.12][i]!, 1).fade(1.5 * ramp(t, 0.01 + i * 0.03, 0.2 + i * 0.03) * (1 - ramp(t, 0.85 + i * 0.08, 1.45 + i * 0.08))), { count: 3, order: 5 }),
      lamp('#3cf0a0', 4.4, (t) => 1.5 * hold(t, 0.03, 0.3, 0.9, 1.5) * (0.8 + 0.2 * Math.sin(t * 7)), { x: -0.35 }), lamp('#8a5cff', 4.0, (t) => 1.3 * hold(t, 0.06, 0.35, 0.9, 1.5) * (0.8 + 0.2 * Math.sin(t * 7 + 2)), { x: 0.5 }), litCard('#a8ffd8', 'above', (t) => 1.1 * hold(t, 0.1, 0.35, 0.8, 1.3)),
      solid(m.pineModel, 'leaf', (t, i, p) => { const [x, z, s] = ([[-0.66, -0.20, 0.95], [0.64, -0.26, 1.10], [-0.44, -0.52, 1.20], [0.38, -0.56, 1.05], [0.88, 0.10, 0.70], [-0.90, 0.14, 0.72], [-0.70, 0.46, 0.48], [0.72, 0.48, 0.50]] as const)[i]!, late = i * 0.018; p.at(x, -0.95 * s * (1 - out(ramp(t, 0.03 + late, 0.24 + late))) - 1.0 * s * soft(ramp(t, 0.96 + late, 1.34 + late)), z).turn(i * 1.3, 0, 0.03 * Math.sin(t * 12 + i)).size(s) }, { count: 8, made: { tweak: { rough: [0.7, 0.95], shine: 0.15, through: 0.1 } } }),
      // Cinco cuerdas que vibran y se apagan de una en una.
      veil(v.stringVeil, { solid: 0 }, (t, i, p) => { const late = 0.12 + i * 0.05, ring_ = 1 - ramp(t, L, 1.15); p.at((i - 2) * 0.235 + Math.sin(t * 190 + i * 2) * 0.012 * ring_, 0.02, -0.24).size(1, 2.2, 1).fade(1.5 * hold(t, late, late + 0.06, 0.70 + i * 0.05, 1.0 + i * 0.05)) }, { count: 5, order: 8 }),
      sparks({ count: 50, from: 0.08, until: 1.0, life: 0.7, inks: ['#9dffcf', '#c2a0ff', '#ffffff'], alpha: 1.8, start: (i, { path }, birth) => { const at = path(Math.min(birth, L)); return [at.x + spread(i, 1) * 0.5, at.height + chance(i, 2), 0.1] }, go: (i) => [spread(i, 3) * 0.35, 0.30, 0], wide: 0.018, long: 0.02 }),
      flakes('#eef6fa', 54, { from: 0.0, until: 1.0, high: 2.3, wide: 1.3 }), wave('#8dffd0', { reach: 1.5, alpha: 0.8, count: 3, gap: 0.10 }), dust(['#dfeaf2', '#bccfde'], { count: 13, reach: 1.0, alpha: 0.75, size: 0.95 }),
    ],
    bursts: [],
  },
  // Cae un huevo, se resquebraja por la luz de dentro y rompe a nacer.
  colosos: {
    parts: [
      jolt(rubbleShards, { at: 0.155, high: 0.75, shut: [0.50, L - 0.01], tilt: 0.22 }), jolt(rubbleShards, { high: 0.80, shut: [1.06, 1.40], tilt: 0.26 }),
      veil(v.trackVeil, { solid: 1 }, (t, _i, p, { side }) => p.at(0, 0.030, side * 0.16).turn(side > 0 ? 0 : Math.PI).size(1.15).fade(ramp(t, L, L + 0.03) * (1 - ramp(t, 1.15, 1.5))), { order: 4 }),
      solid(m.eggLowModel, 'shell', (t, _i, p) => { const sway = Math.sin(t * 46) * 0.13 * ramp(t, 0.20, 0.42) * (t < 0.44 ? 1 : 0), burst = ramp(t, 0.44, 0.52); p.at(0, eggDrop(t) - 0.85 * soft(ramp(t, 0.84, 1.22)), 0).turn(0.3, 0, sway).size(0.98 * (1 + 0.10 * burst), 0.98 * (1 - 0.14 * burst), 0.98) }, { made: eggMade, heat: eggHeat }),
      solid(m.eggTopModel, 'shell', (t, _i, p, { hand }) => {
        const sway = Math.sin(t * 46) * 0.13 * ramp(t, 0.20, 0.42)
        if (t < 0.44) { p.at(-Math.sin(sway) * 0.69, eggDrop(t) + Math.cos(sway) * 0.69, 0).turn(0.3, 0, sway).size(0.98); return }
        const { y, run } = toss(t - 0.44, 0.69, 2.3, 0.12); p.at(-hand * 2.1 * run, y - 0.9 * soft(ramp(t, 1.08, 1.38)), -1.0 * run).turn(0.3, run * 3.2, hand * run * 6.4).size(0.98)
      }, { made: eggMade, heat: eggHeat }),
      veil(v.seamVeil, { solid: 0 }, (t, _i, p) => { if (t < 0.47) { const sway = Math.sin(t * 46) * 0.13 * ramp(t, 0.20, 0.42); p.at(0, eggDrop(t), 0).turn(0.3, 0, sway).size(0.99).fade(2.8 * ramp(t, 0.24, 0.43)) } }, { order: 6 }),
      flash(0.45, 2.1, '#ffdf90', { y: 0.62, alpha: 1.8 }), lamp('#ffc860', 4.2, (t) => 1.7 * ramp(t, 0.22, 0.43) * (1 - ramp(t, 0.43, 0.6)) + 2.6 * swell(t, 0.42, 0.95)), litCard('#ffe0a0', 'below', (t) => 2.0 * (1 - ramp(t, 0.5, 0.95))),
      scatter(m.shellBitModel, 26, { at: 0.44, size: 1.25, reach: 1.25, leap: 1.5, rest: 0.03, gone: 1.5, from: [0.34, 0.5, 0.3], matter: 'shell', made: {} }),
      sparks({ count: 40, from: 0.43, until: 0.50, life: 0.5, inks: ['#fff0c0', '#ffc860'], alpha: 2, start: () => [0, 0.60, 0.1], go: (i) => { const [x, z] = around(i, 1.2); return [x, 0.6 * spread(i, 3) + 0.3, z * 0.8] }, pull: 0.9, wide: 0.016 }),
      dust(['#a08a66', '#7f6a4a'], { at: 0.155, count: 16, reach: 1.1, alpha: 0.9, size: 1.1 }), dust(['#a08a66', '#7f6a4a'], { count: 16, reach: 1.2, alpha: 0.9, size: 1.1 }), roar('#ffe6b8', 0.72, 0.5),
    ],
    bursts: [],
  },
  // Sube con el sol y las espadas del juramento se clavan a su alrededor.
  alba: {
    parts: [
      veil(v.dawnVeil, { solid: 0.72 }, (t, _i, p) => p.at(0, sunrise(t), -0.52).size(1.06).fade(1.15 * ramp(t, 0.02, 0.1) * (1 - ramp(t, 0.92, 1.45))), { order: 3 }),
      veil(v.dawnRayVeil, { solid: 0, grain: [2, 3], drift: [-1, 0], bite: 0.5 }, (t, _i, p) => p.at(0, sunrise(t), -0.56).turn(0, 0, t * 0.45).size(0.95 + 0.30 * swell(t, 0.3, 1)).fade(1.15 * ramp(t, 0.06, 0.3) * (1 - ramp(t, 0.86, 1.4))), { order: 2 }),
      veil(v.horizonVeil, { solid: 0 }, (t, i, p) => p.at(0, 0.02, i ? 0.18 : -0.46).size(0.08 + 0.85 * out(ramp(t, i ? L : 0.0, i ? 0.8 : 0.26)), 1, i ? 1.6 : 1.3).fade((i ? 1.2 : 1.6) * ramp(t, i ? L : 0, i ? L + 0.03 : 0.05) * (1 - ramp(t, i ? 0.8 : 0.62, i ? 1.15 : 1.0))), { count: 2, order: 4 }),
      // La luz rasante entra por detrás y se alarga sobre las losas.
      veil(v.dawnSpillVeil, { solid: 0, lights: true }, (t, _i, p) => p.at(0, 0.012, 0).size(1 + 0.15 * ramp(t, 0.1, 0.8), 1, 0.6 + 0.5 * out(ramp(t, 0.06, 0.6))).ink('#ffb060').fade(3.0 * hold(t, 0.06, 0.45, 0.9, 1.5)), { order: 3 }),
      lamp('#ffa850', 5.0, (t) => 1.3 * hold(t, 0.05, 0.5, 0.9, 1.5)), litCard('#ffdca0', 'above', (t) => 1.1 * hold(t, 0.2, 0.55, 0.85, 1.3)),
      solid(() => bladeModel('sword'), 'steel', (t, i, p) => {
        const [x, z, tilt] = ([[-0.60, 0.24, 0.10], [0.60, 0.24, -0.10], [-0.78, -0.16, 0.05], [0.78, -0.16, -0.05], [-0.50, -0.48, 0.03], [0.50, -0.48, -0.03]] as const)[i]!, late = i * 0.02, u = ramp(t, 0.34 + late, L - 0.10 + late)
        if (u > 0) p.at(x, lerp(3.4, 0.80, into(u)) - 1.05 * soft(ramp(t, 1.08 + late * 0.6, 1.42 + late * 0.6)), z).turn(0.35 * Math.sign(-x), 0, -Math.PI / 2 + tilt + Math.sin(t * 120) * 0.05 * swell(t, L - 0.10 + late, L + 0.06 + late)).size(0.74)
      }, { count: 6, made: { tweak: { own: 0.35 } } }),
      // Cada una salta su chispa al clavarse.
      sparks({ count: 72, from: L - 0.10, until: L + 0.01, life: 0.32, inks: ['#fff6d8', '#ffd070'], alpha: 2.2, start: (i) => { const k = Math.floor(i / 12), [x, z] = ([[-0.60, 0.24], [0.60, 0.24], [-0.78, -0.16], [0.78, -0.16], [-0.50, -0.48], [0.50, -0.48]] as const)[k]!; return [x, 0.04, z] }, go: (i) => { const [x, z] = around(i, 0.5); return [x, 0.5 * chance(i, 3) + 0.1, z] }, pull: 0.7, wide: 0.013 }),
      sparks({ count: 50, from: 0.10, until: 1.05, life: 0.85, inks: ['#ffe9a8', '#ffb080', '#ffffff'], alpha: 1.8, start: (i) => [spread(i, 1) * 0.95, 0.05 + 0.3 * chance(i, 2), spread(i, 3) * 0.45], go: (i) => [spread(i, 4) * 0.25, 1.15, 0], wide: 0.020, long: 0.02 }),
      wave('#ffd890', { reach: 1.6, count: 2, alpha: 1 }), dust(['#c8b090', '#a08a6c'], { count: 12, reach: 1.0, alpha: 0.6 }),
    ],
    bursts: [],
  },
  // La bajan encadenada; la bola parte la losa y los eslabones saltan.
  grillete: {
    parts: [
      solid(m.linkModel, 'iron', (t, i, p, { card }) => {
        const way = i < 13 ? -1 : 1, step = i % 13, snap = 0.64
        const cx = card.x + way * 0.29 * Math.cos(card.roll) - CARD_TALL * 0.98 * Math.sin(card.roll), cy = card.height + FOOT + CARD_TALL * 0.98 * Math.cos(card.roll) + way * 0.29 * Math.sin(card.roll)
        const x = cx + way * step * 0.018, y = cy + 0.05 + step * 0.172, turn = step % 2 ? Math.PI / 2 : 0.12
        if (t < snap) { if (t > 0.02) p.at(x + 0.012 * Math.sin(t * 60 + step), y, -0.12).turn(turn, 0, way * 0.08); return }
        // Los de arriba los recogen; los de abajo caen y se amontonan.
        if (step > 6) { const s = t - snap; if (s < 0.34) p.at(x + way * 0.5 * s, y + 8 * s, -0.12).turn(turn, 0, Math.sin(t * 40 + step) * 0.4); return }
        const { y: high, run } = toss(t - snap, y, 0.2 + 1.5 * chance(i, 2), 0.035)
        p.at(x + (way * 0.5 + spread(i, 3) * 1.1) * run, high - 0.24 * soft(ramp(t, 1.26, 1.56)), -0.12 + (0.5 + 1.0 * chance(i, 4)) * run).turn(i + run * 9, Math.PI / 2 * Math.min(1, run * 3), run * 9)
      }, { count: 26 }),
      solid(m.shackleModel, 'iron', (t, _i, p, { hand }) => { const u = ramp(t, 0.36, L - 0.03), { y, run } = toss(Math.max(0, t - L + 0.03), 0, 0.55, 0); if (t > 0.34) p.at(-hand * (0.64 + 0.5 * run), 3.2 * (1 - into(u)) + (u < 1 ? 0 : Math.max(0, y)) - 0.55 * soft(ramp(t, 1.28, 1.56)), 0.24).turn(0, 0, hand * run * 2.2).size(0.96) }),
      jolt(rubbleShards, { at: L - 0.03, high: 1.0, shut: [1.06, 1.40], tilt: 0.28 }), veil(v.fissureVeil, { solid: 1 }, (t, _i, p, { hand }) => p.at(-hand * 0.5, 0.013, 0.2).size(0.95).fade(1 - ramp(t, 1.1, 1.5)), { order: 3, reveal: (t) => ramp(t, L - 0.03, 0.66) * 1.2 }),
      sparks({ count: 70, from: 0.635, until: 0.67, life: 0.40, inks: ['#fff0c0', '#ffb04a', '#ff6a2a'], alpha: 2.4, start: (i) => [pairs(i) * 0.3, 1.06, 0], go: (i) => { const a = i * 2.4; return [Math.cos(a) * 0.9, Math.sin(a) * 0.7 + 0.2, 0.3] }, pull: 1.2, wide: 0.014, long: 0.055 }),
      flash(0.645, 1.1, '#ffc08a', { x: -0.3, y: 1.06, z: 0.05, alpha: 1.9, long: 0.1 }), flash(0.645, 1.1, '#ffc08a', { x: 0.3, y: 1.06, z: 0.05, alpha: 1.9, long: 0.1 }),
      cloud('smoke', { count: 22, from: 0.06, until: 0.85, life: 0.72, size: [0.40, 1.10], inks: ['#2a1c1c', '#3c2624', '#1c1414'], alpha: 0.72, start: (i) => { const [x, z] = around(i, 0.55); return [x, 0.10, z * 0.85] }, go: (i) => [spread(i, 2) * 0.45, 0.40, 0] }),
      scatter(m.stoneModel, 18, { at: L - 0.03, size: 0.055, reach: 1.15, leap: 1.4, gone: 1.4 }), lamp('#ff5a3a', 3.6, (t) => 0.8 * hold(t, 0.1, 0.4, 0.8, 1.4) + 1.6 * swell(t, 0.62, 0.86)), litCard('#ff8a6a', 'above', (t) => 1.5 * swell(t, 0.60, 0.95)),
      dust(['#75675c', '#564a42'], { at: L - 0.02, count: 17, reach: 1.2, alpha: 0.95, size: 1.1 }),
    ],
    bursts: [],
  },
  // Sale en espiral del pitorro de la lámpara, hecha humo.
  genios: {
    parts: [
      solid(m.lampModel, 'brass', (t, _i, p, { hand }) => {
        const pour = soft(ramp(t, 0.08, 0.18)) * (1 - soft(ramp(t, 0.5, 0.7))), drop = 0.9 * (1 - into(ramp(t, 0, 0.07)))
        p.at(hand * 0.66, 0.02 + drop + Math.abs(Math.sin(t * 50)) * 0.025 * (1 - ramp(t, 0.3, 0.5)) - 0.55 * soft(ramp(t, 1.0, 1.3)), 0.34).turn(hand > 0 ? Math.PI - 0.2 : 0.2, 0, -0.24 * pour).size(0.90)
      }, { made: { tweak: { own: 0.25 } } }),
      // El hilo de humo que va del pitorro a la carta y la envuelve.
      cloud('smoke', { count: 60, from: 0.08, until: 0.62, life: 0.46, size: [0.16, 0.85], inks: ['#2c5cc8', '#4a2cb8', '#7a34c8', '#3a78d8'], alpha: 1.0, start: (i, { hand }, birth) => { const u = ramp(birth, 0.12, 0.5), a = u * TAU * 1.5; return [hand * 0.20 * (1 - u) + hand * 0.34 * u * Math.cos(a), 0.30 + 0.75 * u, 0.30 * (1 - u) + 0.28 * u * Math.sin(a) + 0.02 * (i % 3)] }, go: (i) => [spread(i, 1) * 0.28, 0.28, spread(i, 2) * 0.18] }),
      veil(v.genieVeil, { solid: 0.2, grain: [9, 2], drift: [-2.6, 0], bite: 0.6 }, (t, i, p) => p.at(0, 0.02, 0).turn(-t * 10 + i * Math.PI).size(1.05, 0.95, 1.05).fade(1.2 * (1 - ramp(t, 0.56, 0.9))), { count: 2, order: 6, reveal: (t) => ramp(t, 0.10, 0.44) * 1.2 }),
      cloud('smoke', { count: 24, from: L - 0.03, until: L + 0.06, life: 0.75, size: [0.45, 1.30], inks: ['#4a2cb8', '#2c5cc8', '#7a34c8'], alpha: 0.95, start: (i) => { const [x, z] = around(i, 0.28); return [x, 0.12, z] }, go: (i) => { const [x, z] = around(i, 0.95); return [x, 0.28 * chance(i, 3) + 0.08, z * 0.85] } }),
      // Oro que llueve: lo primero que se le pide.
      solid(m.coinModel, 'gold', (t, i, p) => { const late = 0.30 + 0.30 * chance(i, 1); if (t < late) return; const [x, z] = around(i, 0.35 + 0.55 * chance(i, 2)), { y, run } = toss(t - late, 1.5 + 0.5 * chance(i, 3), 0.1, 0.016); p.at(x * (1 + 0.5 * run), y - 0.06 * soft(ramp(t, 1.35, 1.58)), z * (1 + 0.5 * run)).turn(i + run * 8, run * 15 * spread(i, 4), run * 12).size(0.95 * (1 - soft(ramp(t, 1.38, 1.6)))) }, { count: 26 }),
      veil(v.twinkleVeil, { solid: 0 }, (t, i, p) => { const at = 0.20 + i * 0.055, u = ramp(t, at, at + 0.3); if (u > 0 && u < 1) p.at(spread(i, 1) * 0.85, 0.15 + 1.2 * chance(i, 2), 0.26 + 0.1 * spread(i, 3)).face(u * 1.4).size(0.50 * Math.sin(Math.PI * u) * (0.5 + 0.8 * chance(i, 4))).fade(2.2) }, { count: 18, order: 9 }),
      sparks({ count: 50, from: 0.10, until: 0.85, life: 0.6, inks: ['#ffe08a', '#b89cff', '#8ac0ff'], alpha: 1.9, start: (i, { hand }, birth) => { const u = ramp(birth, 0.12, 0.5), a = u * TAU * 1.5; return [hand * 0.34 * u * Math.cos(a) + hand * 0.2 * (1 - u), 0.32 + 0.8 * u, 0.3 * Math.cos(i)] }, go: (i) => [spread(i, 5) * 0.5, 0.25, spread(i, 6) * 0.3], pull: 0.4, wide: 0.018, long: 0.025 }),
      lamp('#6a4cff', 4.4, (t) => 1.7 * hold(t, 0.08, 0.35, 0.8, 1.4)), lamp('#ffc050', 2.4, (t) => 1.0 * hold(t, 0.3, 0.6, 1.0, 1.5)), litCard('#9a84ff', 'below', (t) => 1.9 * hold(t, 0.2, 0.4, 0.65, 1.15)),
    ],
    // Sin materia suelta: el humo del juego es gris y apagaba los colores de la lámpara.
    bursts: [],
  },
  // Sale la luna entre nubes, rasga el aire y aúlla.
  licantropos: {
    parts: [
      gloom('#03050c', 4.2, (t) => 0.70 * hold(t, 0, 0.22, 0.9, 1.5)),
      veil(v.moonHaloVeil, { solid: 0 }, (t, _i, p, { hand }) => p.at(hand * 0.24, moonrise(t), -0.66).size(1.25).fade(1.2 * hold(t, 0.02, 0.2, 0.95, 1.3)), { order: 3 }),
      solid(m.moonModel, 'moon', (t, _i, p, { hand }) => p.at(hand * 0.24, moonrise(t), -0.90).turn(0.4 + t * 0.15, 0.25, 0.1).size(0.52), { shade: false }),
      cloud('smoke', { count: 14, from: 0.02, until: 0.75, life: 1.0, size: [0.55, 0.95], inks: ['#1c2234', '#2c3550', '#151a28'], alpha: 0.80, start: (i, { hand }) => [hand * 0.24 - 0.9 + 0.5 * chance(i, 1), 0.95 + 0.55 * chance(i, 2), -0.42], go: (i) => [1.0 + 0.5 * chance(i, 3), 0.05, 0] , order: 4 }),
      lamp('#8fa8ff', 5.0, (t) => 1.8 * hold(t, 0.05, 0.35, 0.95, 1.5)), litCard('#c0d0ff', 'above', (t) => 1.2 * hold(t, 0.35, 0.55, 0.9, 1.3)),
      veil(v.ripEdgeVeil, { solid: 0, grain: [22, 3], drift: [-2, 0], bite: 0.35 }, (t, _i, p, { hand }) => p.at(0, 0.62, 0.31).turn(0, -0.3, hand * 0.12).size(hand * (1.02 + 0.25 * ramp(t, 0.36, 0.5)), 1.02, 1).fade(2.6 * (1 - ramp(t, 0.44, 0.66))), { order: 9, reveal: (t) => ramp(t, 0.22, 0.38) * 1.2 }),
      veil(v.ripVeil, { solid: 1 }, (t, _i, p, { hand }) => p.at(0, 0.62, 0.30).turn(0, -0.3, hand * 0.12).size(hand * (1.02 + 0.25 * ramp(t, 0.36, 0.5)), 1.0, 1).fade(1 - ramp(t, 0.44, 0.66)), { order: 8, reveal: (t) => ramp(t, 0.24, 0.40) * 1.2 }),
      // Niebla baja de bosque.
      cloud('smoke', { count: 30, from: 0, until: 0.95, life: 0.95, size: [0.55, 1.35], inks: ['#4a5674', '#333c58', '#64718f'], alpha: 0.52, start: (i) => { const [x, z] = around(i, 0.75); return [x, 0.12, z * 0.85] }, go: (i) => [spread(i, 1) * 0.55, 0.08, 0] }),
      sparks({ count: 40, from: 0.34, until: 0.44, life: 0.42, inks: ['#ff5040', '#ffb090', '#ffffff'], alpha: 2, start: (i) => [spread(i, 2) * 0.45, 0.25 + 0.8 * chance(i, 3), 0.32], go: (i, { hand }) => [-hand * 0.7 * chance(i, 4) + 0.2 * spread(i, 6), spread(i, 5) * 0.5, 0.35], pull: 0.5, wide: 0.014, long: 0.055 }),
      jolt(rubbleShards, { high: 0.45, shut: [0.98, 1.30], tilt: 0.18 }), scatter(m.stoneModel, 14, { at: L, size: 0.048, reach: 1.05, leap: 1.1, gone: 1.3 }), dust(['#6a7088', '#4c5268'], { count: 14, reach: 1.1, alpha: 0.75, size: 1.0 }), roar('#d0dcff', 0.68, 0.6),
    ],
    bursts: [],
  },
}
