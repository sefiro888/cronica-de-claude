import * as prop from './arrivalModels'
import { into, lerp, out, ramp, soft, spring, swell } from './arrivalMotion'
import { around, chance, cloud, dust, flames, flash, gloom, hold, lamp, litCard, scatter, solid, sparks, spread, TAU, veil, wave, type Part } from './arrivalStage'
import * as v from './arrivalVeils'
import type { CreatureKind, DamageKind } from './creatureFx'
import * as m from './momentModels'

/**
 * Lo que le pasa a una carta cuando la hieren, según con qué. Antes era un aro
 * fino del color del pueblo y cuatro motas: en la auditoría el propietario pidió
 * (2 ene.) que impresionara «no por tamaño sino por estética». Cada daño hace lo
 * que haría esa materia: el fuego prende y deja tizne, el hielo brota del suelo,
 * la sombra agarra.
 *
 * El reloj empieza en 0 cuando el golpe cae, con la cifra, y se ha recogido del
 * todo en `ARRIVAL_END`. La carta está de pie en el origen y +Z es quien mira.
 */
export type HitKind = DamageKind | 'nothing'
export interface HitCue {
  /** Hacia dónde empuja el golpe, en la mesa de quien mira. Sin origen conocido, hacia arriba. */
  readonly dx: number; readonly dz: number
  /** De 0 (un rasguño) a 1. */
  readonly weight: number
  /** De qué está hecho quien lo recibe: eso es lo que salta. */
  readonly body: CreatureKind
  /** El fuego del Vacío no es naranja: quema igual, en violeta. */
  readonly cold?: boolean
}

/** Dónde pega: en mitad de la carta y por delante de su cara. */
const AT = { y: 0.56, z: 0.16 } as const
/** Sale despedido hacia donde empuja el golpe, abierto en abanico. */
const thrownBy = ({ dx, dz }: HitCue, far: number, up: number, salt = 0) => (i: number): readonly [number, number, number] => {
  const a = spread(i, 31 + salt) * 1.25, c = Math.cos(a), s = Math.sin(a), much = far * (0.35 + 0.9 * chance(i, 32 + salt))
  return [(dx * c - dz * s) * much + spread(i, 33 + salt) * far * 0.25, up * (0.25 + 0.95 * chance(i, 34 + salt)), (dx * s + dz * c) * much * 0.8 + 0.12]
}
const wound = (i: number): readonly [number, number, number] => [spread(i, 41) * 0.16, AT.y + spread(i, 42) * 0.20, AT.z]

/** Lo que salta de quien recibe el golpe. */
const bodyBits = (cue: HitCue): readonly Part[] => {
  const few = Math.round(7 + 6 * cue.weight), from = [0.12, 0.45, 0.14] as const, lean = [cue.dx * 1.1, cue.dz * 0.9] as const
  const throwing = { at: 0, reach: 0.62, leap: 0.72, gone: 1.15, from, lean } as const
  switch (cue.body) {
    case 'machine': return [scatter(prop.nutModel, few, { ...throwing, size: 0.62, rest: 0.05, matter: 'brass', made: {} })]
    case 'crystal': return [scatter(prop.iceShardModel, few + 3, { ...throwing, size: 0.42, rest: 0.05, matter: 'crystal', made: {}, shade: false })]
    case 'stone': return [scatter(prop.stoneModel, few + 2, { ...throwing, size: 0.050, matter: 'granite', made: {} })]
    case 'plant': return [
      scatter(prop.leafModel, few + 5, { ...throwing, size: 0.62, rest: 0.03, matter: 'leaf', made: {}, shade: false }),
      scatter(prop.splinterModel, 5, { ...throwing, size: 0.060, rest: 0.1, matter: 'wood', made: {} }),
    ]
    case 'spirit': return [cloud('smoke', { count: 7, from: 0, until: 0.08, life: 0.75, size: [0.16, 0.62], inks: ['#8ea6d8', '#5c6ea8', '#c8d6f4'], alpha: 0.5, start: wound, go: (i) => [cue.dx * 0.4 + spread(i, 5) * 0.4, 0.55 + 0.4 * chance(i, 6), 0.1] })]
    case 'goblin': return [scatter(prop.nutModel, 5, { ...throwing, size: 0.5, rest: 0.05, matter: 'iron', made: {} }), cloud('smoke', { count: 5, from: 0, until: 0.05, life: 0.55, size: [0.12, 0.46], inks: ['#5a4a38', '#3a3028'], alpha: 0.6, burns: true, start: wound, go: (i) => [spread(i, 5) * 0.3, 0.45, 0.1] })]
    // Gotas oscuras y pocas, que caen y se pierden: tan abstractas como siempre.
    default: return [sparks({ count: few + 9, from: 0, until: 0.03, life: 0.62, inks: ['#7a1016', '#a51c20', '#5c0c12'], alpha: 1, solid: 1, start: wound, go: thrownBy(cue, 0.9, 1.0, 50), pull: 1.9, wide: 0.026, long: 0.030, order: 7 })]
  }
}

// --- Acero y fuerza ----------------------------------------------------------

/** Un golpe seco: fogonazo de puntas, chispas de metal que arrastran su luz y la losa que acusa el peso. */
const physical = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, turn = Math.atan2(-cue.dz * 0.8, cue.dx)
  return [
    // Dos estallidos cruzados: uno tapa y da el color, el otro deslumbra. Solo con luz, en el mármol claro no se veía.
    veil(m.burstVeil, { solid: 0.75 }, (t, i, p) => {
      const u = ramp(t, 0, 0.30 + i * 0.06)
      if (u < 1) p.at(0, AT.y, AT.z + 0.06 + i * 0.03).face(turn + i * 0.5).size((0.62 + 0.42 * w) * (0.45 + 0.75 * out(u)) * (i ? 0.62 : 1)).fade((i ? 2.6 : 1.5) * Math.pow(1 - u, 1.1))
    }, { count: 2, order: 9 }),
    flash(0, 0.72 + 0.4 * w, '#fff0cc', { y: AT.y, z: AT.z + 0.10, alpha: 1.6, long: 0.13 }),
    sparks({ count: Math.round(44 + 36 * w), from: 0, until: 0.03, life: 0.66, inks: ['#fff0c0', '#ffbe48', '#ff8420'], alpha: 2.2, solid: 0.55, start: wound, go: thrownBy(cue, 1.30 + 0.5 * w, 1.30), pull: 2.0, wide: 0.020, long: 0.070, order: 9 }),
    wave('#ffe2b0', { at: 0, reach: 0.80 + 0.45 * w, alpha: 0.7 }),
    veil(v.fissureVeil, { solid: 1 }, (t, _i, p) => p.at(0, 0.011, 0.04).turn(turn).size(0.70 + 0.34 * w).fade(1.2 * ramp(t, 0, 0.03) * (1 - soft(ramp(t, 0.9, 1.55)))), { order: 3, reveal: (t) => ramp(t, 0, 0.10) * 1.2 }),
    dust(['#a89878', '#86795f', '#cbbfa6'], { count: 11, at: 0, reach: 0.70 + 0.3 * w, alpha: 0.9, size: 0.78 }),
    lamp('#ffcf8a', 2.2, (t) => 1.9 * Math.pow(1 - ramp(t, 0, 0.36), 2)),
    ...bodyBits(cue),
  ]
}

// --- Fuego ---------------------------------------------------------------------

/** La carta prende: una bola que revienta, llamas que le suben por delante y por detrás, y el tizne que queda. */
const fire = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, { cold } = cue, glow = cold ? '#8a3cff' : '#ff8a2c'
  return [
    cloud('smoke', { count: 9, from: 0, until: 0.03, life: 0.60, size: [0.28, 0.78 + 0.25 * w], inks: cold ? ['#1a0f2a', '#0d0716', '#2c1a46'] : ['#3a322c', '#241e1a', '#4c4238'], alpha: 0.95, burns: !cold, start: (i) => [spread(i, 1) * 0.14, AT.y - 0.12 + spread(i, 2) * 0.18, 0.12], go: (i) => { const a = (i / 9) * TAU; return [Math.cos(a) * 0.42 + cue.dx * 0.25, 0.30 + 0.34 * Math.sin(a) + 0.25 * chance(i, 3), 0.06] }, order: 7 }),
    flames({ count: Math.round(30 + 12 * w), from: 0, until: 0.72, life: 0.34, size: 0.46 + 0.12 * w, alpha: 1.15, rise: 0.20, cold, start: (i) => { const back = i % 3 === 0; return [spread(i, 11) * 0.36, back ? 0.24 + 0.55 * chance(i, 12) : 0.03 + 0.20 * chance(i, 12), back ? -0.16 : 0.18 + 0.06 * chance(i, 13)] } }),
    sparks({ count: Math.round(46 + 26 * w), from: 0, until: 0.55, life: 0.78, inks: cold ? ['#f4e2ff', '#c07aff', '#7a2cf0'] : ['#ffdf8a', '#ff9a2c', '#ff5a14'], alpha: 2.3, start: (i) => [spread(i, 14) * 0.34, 0.15 + 0.5 * chance(i, 15), 0.16], go: (i) => [spread(i, 16) * 0.55 + cue.dx * 0.35, 0.75 + 0.95 * chance(i, 17), spread(i, 18) * 0.3], pull: -0.15, wide: 0.014, long: 0.018, order: 9 }),
    veil(v.scorchVeil, { solid: 1, grain: [7, 7], bite: 0.5 }, (t, _i, p) => p.at(0, 0.011, 0.02).turn(0.5).size(0.50 + 0.16 * w).fade(0.95 * ramp(t, 0.02, 0.10) * (1 - soft(ramp(t, 1.05, 1.6)))), { order: 3 }),
    // Las brasas de las grietas son rojas de suyo: en el fuego frío no salen.
    veil(v.crackVeil, { solid: 0, grain: [5, 3], drift: [-1.4, 0], bite: 0.35 }, (t, _i, p) => p.at(0, 0.014, 0.02).turn(1.1).size(0.52 + 0.2 * w).fade((cold ? 0 : 1.9) * ramp(t, 0, 0.05) * (1 - ramp(t, 0.55, 1.15))), { order: 3, reveal: (t) => ramp(t, 0, 0.13) * 1.2 }),
    lamp(glow, 3.0, (t) => (2.6 + 0.5 * Math.sin(t * 71) + 0.3 * Math.sin(t * 117)) * ramp(t, 0, 0.04) * (1 - soft(ramp(t, 0.55, 1.2)))),
    litCard(cold ? glow : '#ff7a20', 'below', (t) => (2.6 + 0.5 * Math.sin(t * 63)) * ramp(t, 0, 0.05) * (1 - soft(ramp(t, 0.5, 1.1)))),
  ]
}

// --- Hielo ---------------------------------------------------------------------

/** El hielo brota de la losa y se cierra sobre la carta; un instante después estalla en agujas. */
const ice = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, many = Math.round(13 + 3 * w), snap = 0.58
  return [
    veil(v.frostVeil, { solid: 0.95 }, (t, _i, p) => p.at(0, 0.012, 0.02).turn(0.4).size((0.74 + 0.18 * w) * out(ramp(t, 0, 0.20))).ink('#9fd4f4').fade(1.1 * ramp(t, 0, 0.06) * (1 - soft(ramp(t, 1.0, 1.6)))), { order: 3 }),
    solid(m.spikeModel, 'ice', (t, i, p) => {
      const a = (i / many) * TAU + 0.3 * spread(i, 52), far = 0.32 + 0.10 * chance(i, 53), late = 0.09 * chance(i, 54), grown = spring(ramp(t, late, late + 0.15)) * (1 - into(ramp(t, snap + 0.10 * chance(i, 55), snap + 0.30 + 0.1 * chance(i, 55))))
      if (grown < 0.02) return
      const z = Math.sin(a) * far * 0.84, ahead = z > 0.06
      // Las de delante, bajas: tapaban la ilustración entera. Las de atrás asoman por encima de la carta. Se abren hacia fuera: cerradas eran una tienda de campaña.
      const high = (0.75 + 0.60 * chance(i, 51)) * (1 + 0.25 * w) * (ahead ? 0.66 : 1.75), fat = (0.75 + 0.45 * chance(i, 57)) * (ahead ? 0.85 : 1.1)
      p.at(Math.cos(a) * far * 1.22, lerp(-0.36, 0.20, grown) * high, z).turn(i * 1.7).tip(Math.atan2(z, Math.cos(a) * far), 0.20 + 0.30 * chance(i, 56)).size(fat, high, fat)
    }, { count: many, made: { tweak: { clear: 0.72, own: 0.34, tone: 0.34 } } }),
    // La escarcha se cierra sobre la carta y se raja cuando el hielo estalla.
    veil(v.iceCrackVeil, { solid: 0.5 }, (t, _i, p, { card }) => { if (t > 0.16 && t < snap + 0.34) p.on(card, 0, 0, 0.07).size(1).ink('#bfe6ff').fade(1.5 * (1 - soft(ramp(t, snap, snap + 0.34)))) }, { order: 8, reveal: (t) => ramp(t, 0.16, snap) * 1.2 }),
    scatter(prop.iceShardModel, Math.round(15 + 6 * w), { at: snap, size: 0.52, reach: 0.95, leap: 0.95, rest: 0.05, gone: 1.55, from: [0.30, 0.40, 0.24], lean: [cue.dx * 0.7, cue.dz * 0.5], matter: 'ice', made: { tweak: { clear: 0.7 } }, shade: false }),
    cloud('dust', { count: 10, from: 0, until: 0.26, life: 1.0, size: [0.26, 0.98], inks: ['#cfe6f6', '#9cc6e4', '#e8f4fc'], alpha: 0.46, start: (i) => { const [x, z] = around(i, 0.30); return [x, 0.10, z * 0.8] }, go: (i) => { const [x, z] = around(i, 0.46); return [x, 0.16 + 0.16 * chance(i, 58), z * 0.7] } }),
    sparks({ count: 34, from: 0, until: 0.02, life: 0.66, inks: ['#ffffff', '#a8dcff', '#5cb4f0'], alpha: 1.8, solid: 0.5, start: wound, go: thrownBy(cue, 0.95, 0.95), pull: 1.3, wide: 0.020, long: 0.040, order: 9 }),
    sparks({ count: 30, from: snap, until: snap + 0.04, life: 0.72, inks: ['#ffffff', '#bce6ff', '#74c0f2'], alpha: 1.9, solid: 0.5, start: (i) => { const [x, z] = around(i, 0.30); return [x, 0.25 + 0.6 * chance(i, 59), z * 0.7 + 0.1] }, go: (i) => { const [x, z] = around(i, 0.85); return [x, 0.55 * chance(i, 60), z * 0.7] }, pull: 0.9, wide: 0.020, long: 0.026, order: 9 }),
    lamp('#6cc0ff', 2.6, (t) => 1.6 * ramp(t, 0, 0.05) * (1 - ramp(t, 0.36, 0.54)) + 1.7 * Math.pow(1 - ramp(t, snap, snap + 0.4), 2) * (t > snap ? 1 : 0)),
  ]
}

// --- Veneno --------------------------------------------------------------------

/** Un salpicón espeso que escurre, un charco que hierve y el vaho que sube. */
const poison = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, drops = Math.round(17 + 8 * w), bubbles = 13, threads = 9
  const throwDrop = thrownBy(cue, 0.78, 1.10, 70)
  const wet = { tweak: { rim: 0.5, shine: 1.25, own: 0.46, tone: 0.24 } } as const
  return [
    solid(m.venomPoolModel, 'ink', (t, _i, p) => { const wide = (0.66 + 0.16 * w) * out(ramp(t, 0.05, 0.46)) * (1 - 0.9 * into(ramp(t, 1.05, 1.62))); p.at(0, 0.004, 0.14).turn(0.9 + 0.1 * t).size(wide * 1.12, 1.5, wide) }, { shade: false, made: wet }),
    // Lo que le ha caído encima escurre: baja despacio, se para y vuelve a correr.
    solid(m.dripModel, 'ink', (t, i, p, { card }) => {
      const x = (i / (threads - 1) - 0.5) * 0.58 + 0.05 * spread(i, 85), top = 0.98 - 0.52 * chance(i, 86), run = soft(ramp(t, 0.02 + 0.10 * chance(i, 87), 0.62 + 0.22 * chance(i, 88))), long = (0.08 + (0.22 + 0.40 * chance(i, 89)) * run) * (1 - ramp(t, 1.15, 1.5))
      p.on(card, x, top - (top - 0.10) * 0.45 * into(ramp(t, 0.5, 1.3)), 0.045).size(0.75 + 0.5 * chance(i, 90), long, 0.5)
    }, { count: threads, shade: false, made: wet }),
    solid(m.venomDropModel, 'ink', (t, i, p) => {
      const life = 0.50 + 0.24 * chance(i, 71), u = t / life
      if (u >= 1) return
      const [gx, gy, gz] = throwDrop(i), [x, y, z] = wound(i), high = y + gy * u * 0.9 - 1.75 * u * u * life, r = 0.062 * (0.5 + 0.9 * chance(i, 72))
      if (high < 0.01) return
      p.at(x + gx * u, high, z + gz * u).aim(gx, gy * 0.9 - 3.5 * u * life, gz).size(r * (0.62 + 0.25 * u), r * 0.9, r * 0.9)
    }, { count: drops, shade: false, made: wet }),
    // Hierve: cada burbuja se hincha en el charco y revienta.
    solid(m.bubbleModel, 'crystal', (t, i, p) => {
      const at = 0.20 + 0.9 * chance(i, 73), u = ramp(t, at, at + 0.22)
      if (u <= 0 || u >= 1) return
      const [x, z] = around(i, 0.16 + 0.34 * chance(i, 74)), r = (0.030 + 0.044 * chance(i, 75)) * Math.pow(u, 0.5)
      p.at(x, 0.04 + r * 0.45, 0.16 + z * 0.8).size(r)
    }, { count: bubbles, shade: false, made: { tweak: { clear: 0.55, shine: 1.5, through: 0.8 } } }),
    cloud('splash', { count: 7, from: 0, until: 0.02, life: 0.46, size: [0.30, 0.74 + 0.2 * w], inks: ['#8cc41c', '#5f9010', '#b4e040'], alpha: 1, start: (i) => [spread(i, 76) * 0.14, AT.y - 0.05, AT.z + 0.08], go: (i) => [cue.dx * 0.35 + spread(i, 77) * 0.55, 0.20 + 0.36 * chance(i, 78), 0.1], pull: 0.6, order: 8 }),
    cloud('smoke', { count: 13, from: 0.10, until: 0.85, life: 0.85, size: [0.20, 0.76], inks: ['#7aa828', '#4c7014', '#a8d450'], alpha: 0.55, start: (i) => { const [x, z] = around(i, 0.34); return [x, 0.05, 0.05 + z * 0.7] }, go: (i) => [spread(i, 79) * 0.24 + 0.10 * Math.sin(i), 0.80 + 0.45 * chance(i, 80), spread(i, 81) * 0.12] }),
    sparks({ count: 26, from: 0.05, until: 0.9, life: 0.7, inks: ['#d0f850', '#98d820'], alpha: 1.5, solid: 0.4, start: (i) => { const [x, z] = around(i, 0.44 * chance(i, 82)); return [x, 0.03, 0.10 + z * 0.8] }, go: (i) => [spread(i, 83) * 0.14, 0.50 + 0.5 * chance(i, 84), 0], wide: 0.016, long: 0.010, order: 9 }),
    lamp('#a4e02c', 2.3, (t) => (1.2 + 0.25 * Math.sin(t * 27)) * hold(t, 0, 0.08, 0.7, 1.4)),
  ]
}

// --- Sombra --------------------------------------------------------------------

/** Dónde sale cada mano: a los lados, hacia dónde mira, cuánto asoma y su tamaño. */
const GRIPS: readonly (readonly [x: number, z: number, yaw: number, tall: number, big: number])[] = [
  [-0.50, 0.04, Math.PI / 2 - 0.25, 0.30, 1.15], [0.50, 0.02, -Math.PI / 2 + 0.25, 0.20, 1.2], [-0.20, 0.34, Math.PI + 0.3, -0.16, 0.82], [0.24, 0.36, Math.PI - 0.35, -0.20, 0.86], [0.10, -0.20, 0.15, 0.68, 1.1],
]
/** La luz se va, y del suelo salen manos que agarran la carta y tiran de ella hacia abajo. */
const shadow = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, hands = GRIPS.length
  return [
    gloom('#030106', 2.5, (t) => 0.92 * hold(t, 0, 0.06, 0.75, 1.45)),
    solid(prop.inkPoolModel, 'ink', (t, _i, p) => { const wide = (0.58 + 0.12 * w) * out(ramp(t, 0, 0.16)) * (1 - soft(ramp(t, 0.80, 1.35))); p.at(0, 0.003, 0).turn(0.6 + t * 0.9).size(wide, 1, wide) }, { shade: false, made: { tweak: { rim: 0.8, shine: 0.55 } } }),
    // Lo negro solo se ve recortado contra algo: una claridad violeta por detrás.
    veil(v.puffVeil, { solid: 0, puff: true }, (t, _i, p) => p.at(0, 0.46, -0.28).face().size(1.5, 1.3, 1).ink('#7a3cf0').fade(0.85 * hold(t, 0, 0.10, 0.45, 0.95)), { order: 2 }),
    solid(prop.graspModel, 'ink', (t, i, p) => {
      // Dos la cogen por los lados, dos por abajo y una asoma por detrás: todas delante se juntaban en un bulto.
      const [x, z, yaw, tall, big] = GRIPS[i]!, late = i * 0.022, up = spring(ramp(t, late, 0.15 + late)) * (1 - into(ramp(t, 0.54 + late, 0.90 + late))), drag = 0.12 * swell(t, 0.26, 0.64)
      if (up < 0.02) return
      p.at(x + Math.sin(t * 17 + i) * 0.008, lerp(-0.80, tall, up) - drag, z).turn(yaw + Math.sin(t * 13 + i) * 0.10, 0.16 + 0.30 * swell(t, 0.12, 0.64), Math.sin(t * 9 + i * 1.7) * 0.08).size(big)
    }, { count: hands, made: { tweak: { rim: 1.5, own: 0.7 } } }),
    cloud('smoke', { count: 15, from: 0, until: 0.55, life: 0.70, size: [0.22, 0.84], inks: ['#1c1030', '#331c5c', '#100a1c'], alpha: 0.80, start: (i) => { const [x, z] = around(i, 0.34); return [x, 0.05, z * 0.75] }, go: (i) => [spread(i, 91) * 0.34, 0.50 + 0.45 * chance(i, 92), spread(i, 93) * 0.2] }),
    // La luz que le arrancan sube y se apaga.
    sparks({ count: Math.round(30 + 14 * w), from: 0, until: 0.60, life: 0.74, inks: ['#c89aff', '#8a4cff', '#f0e2ff'], alpha: 2.0, start: (i) => [spread(i, 94) * 0.28, 0.25 + 0.6 * chance(i, 95), 0.14], go: (i) => [spread(i, 96) * 0.40, 0.45 + 0.7 * chance(i, 97), 0], wide: 0.015, long: 0.016, order: 9 }),
    litCard('#8a4cff', 'below', (t) => 0.7 * hold(t, 0, 0.08, 0.45, 0.95)),
  ]
}

// --- Arcano --------------------------------------------------------------------

/** Un sello se cierra en torno a la carta, los cristales que lo guardan se clavan a la vez y todo estalla en luz. */
const arcane = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, many = 7, hit = 0.19
  return [
    veil(m.sigilVeil, { solid: 0.7, grain: [4, 2], drift: [1.5, 0], bite: 0.25 }, (t, i, p) => {
      const u = ramp(t, hit, hit + 0.62), wide = lerp(1.15, 0.64, out(ramp(t, 0, hit))) + (i ? 0.20 : 0.50) * out(u)
      p.at(0, i ? 0.013 : 0.54, 0).turn((i ? -1 : 1) * (0.4 + t * 3.0), i ? 0 : 0.30, i ? 0 : 0.18).size(wide).ink('#6a94ff').fade((i ? 2.2 : 2.4) * ramp(t, 0, 0.05) * Math.pow(1 - u, 1.2))
    }, { count: 2, order: 6 }),
    solid(prop.crystalModel, 'crystal', (t, i, p) => {
      if (t > hit + 0.05) return
      const a = (i / many) * TAU + 0.5, u = into(ramp(t, 0, hit)), far = lerp(1.05, 0.15, u)
      p.at(Math.cos(a) * far, AT.y + Math.sin(a * 2) * 0.24 * (1 - u), Math.sin(a) * far * 0.85 + 0.06).aim(-Math.cos(a), -Math.sin(a * 2) * 0.24, -Math.sin(a), t * 20).size(0.95 * ramp(t, 0, 0.05))
    }, { count: many, shade: false, made: { tweak: { clear: 0.8, own: 0.5 } } }),
    scatter(prop.crystalModel, Math.round(12 + 5 * w), { at: hit, size: 0.46, reach: 0.95, leap: 1.10, rest: 0.05, gone: 1.3, from: [0.14, AT.y, 0.18], lean: [cue.dx * 0.5, cue.dz * 0.4], matter: 'crystal', made: { tweak: { clear: 0.8, own: 0.5 } }, shade: false }),
    veil(m.coldBurstVeil, { solid: 0.6 }, (t, i, p) => {
      const u = ramp(t, hit, hit + 0.34 + i * 0.06)
      if (t >= hit && u < 1) p.at(0, AT.y, AT.z + 0.10 + i * 0.03).face(0.3 + i * 0.7).size((0.64 + 0.36 * w) * (0.45 + 0.8 * out(u)) * (i ? 0.58 : 1)).ink(i ? '#f0f6ff' : '#3f78ff').fade((i ? 2.4 : 1.6) * Math.pow(1 - u, 1.1))
    }, { count: 2, order: 9 }),
    veil(v.boltVeil, { solid: 0.8 }, (t, i, p) => {
      const beat = Math.floor(t * 26), on = t > hit - 0.03 && t < 0.80 && chance(i + beat * 7, 61) > 0.36
      if (!on) return
      const a = chance(i + beat * 3, 62) * TAU, b = a + 0.9 + 1.4 * chance(i + beat * 5, 63), r = 0.50, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.5 + 0.10, y = 0.12 + 0.95 * chance(i + beat, 64), dx = Math.cos(b) * r - x, dy = 0.5 * spread(i + beat, 65), dz = Math.sin(b) * r * 0.5 + 0.10 - z
      p.at(x, y, z).aim(dx, dy, dz, beat).size(Math.hypot(dx, dy, dz), 0.8, 0.8).ink('#5f92ff').fade(2.8 * (1 - ramp(t, 0.50, 0.80)))
    }, { count: 6, order: 9 }),
    sparks({ count: Math.round(46 + 20 * w), from: hit, until: hit + 0.03, life: 0.74, inks: ['#e8f2ff', '#6ca8ff', '#5a68ff'], alpha: 2.1, solid: 0.5, start: wound, go: (i) => { const a = i * 2.39996, r = 0.50 + 0.70 * chance(i, 66); return [Math.cos(a) * r, Math.sin(a) * r * 0.9 + 0.15, 0.25 * chance(i, 67)] }, pull: 0.55, wide: 0.019, long: 0.046, order: 9 }),
    lamp('#5a98ff', 2.8, (t) => 0.9 * ramp(t, 0, hit) * (t < hit ? 1 : 0) + (t >= hit ? 2.4 * Math.pow(1 - ramp(t, hit, hit + 0.62), 1.6) : 0)),
  ]
}

// --- Nada ----------------------------------------------------------------------

/** El golpe no entra: un panal de luz se enciende donde da, y el arma resbala echando chispas. La carta no suelta ni una astilla. */
const nothing = (cue: HitCue): readonly Part[] => {
  const side = cue.dx > 0.2 ? 1 : cue.dx < -0.2 ? -1 : 1
  return [
    // De dentro afuera, como el agua donde cae una piedra.
    veil(m.honeyVeil, { solid: 0.8 }, (t, i, p) => p.at(0, AT.y, 0.06 + i * 0.02).turn(0, -0.22).size(1.04 + 0.06 * swell(t, 0, 0.3)).ink(i ? '#b4d4ff' : '#3f7fe0').fade((i ? 1.25 : 0.85) * ramp(t, 0, 0.02) * (1 - soft(ramp(t, i ? 0.06 : 0.46, i ? 0.42 : 1.1)))), { count: 2, order: 8, reveal: (t) => ramp(t, 0, 0.20) * 1.25 }),
    veil(m.burstVeil, { solid: 0.7 }, (t, _i, p) => { const u = ramp(t, 0, 0.24); if (u < 1) p.at(0, AT.y, 0.34).face(0.4).size(0.46 * (0.5 + 0.8 * out(u))).fade(2.3 * (1 - u)) }, { order: 9 }),
    // Chorro de chispas que resbala hacia un lado, no hacia quien se defiende.
    sparks({ count: 60, from: 0, until: 0.20, life: 0.56, inks: ['#fff6dc', '#ffc860', '#ff9228'], alpha: 2.4, solid: 0.5, start: (i) => [side * (-0.05 + 0.24 * (i / 60)), AT.y + 0.12 * (i / 60), 0.29], go: (i) => [side * (0.90 + 0.75 * chance(i, 21)), 0.60 + 0.80 * chance(i, 22), 0.15 + 0.45 * chance(i, 23)], pull: 1.9, wide: 0.018, long: 0.074, order: 9 }),
    veil(v.ringVeil, { solid: 0.4, grain: [9, 2], drift: [0.8, 0], bite: 0.3 }, (t, i, p) => { const at = i * 0.08, u = ramp(t, at, at + 0.40); if (u > 0 && u < 1) p.at(0, AT.y, 0.26).turn(0, Math.PI / 2 - 0.22).size(0.12 + 0.62 * out(u)).ink('#9cc4ff').fade(1.1 * Math.pow(1 - u, 1.3)) }, { count: 3, order: 8 }),
    lamp('#a8ccff', 2.0, (t) => 1.7 * Math.pow(1 - ramp(t, 0, 0.5), 2)),
  ]
}

const HITS: Readonly<Record<HitKind, (cue: HitCue) => readonly Part[]>> = { physical, fire, ice, poison, shadow, arcane, nothing }
export const hitParts = (kind: HitKind, cue: HitCue): readonly Part[] => HITS[kind](cue)
export const HIT_KINDS = Object.keys(HITS) as readonly HitKind[]
/** Luz en los cantos de lo que tiene cuerpo. */
export const HIT_RIM: Readonly<Record<HitKind, string>> = { physical: '#ffd9a0', fire: '#ff8a3c', ice: '#bfe8ff', poison: '#c8f060', shadow: '#9a5cff', arcane: '#9cc8ff', nothing: '#dfe8ff' }
