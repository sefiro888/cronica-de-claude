import * as prop from './arrivalModels'
import { into, lerp, out, ramp, soft, swell } from './arrivalMotion'
import { chance, cloud, flames, flash, hold, lamp, litCard, solid, sparks, spread, TAU, veil, type Part } from './arrivalStage'
import * as v from './arrivalVeils'
import type { CreatureKind, DamageKind } from './creatureFx'
import * as m from './momentModels'

/**
 * Lo que le pasa a una carta cuando la hieren, según con qué. Todo ocurre **en
 * la carta**: nada brota de la losa, ni grietas, ni charcos, ni polvo. Con agujas
 * de hielo y manos saliendo del suelo, el propietario confundía un golpe con una
 * carta que entra en la mesa (2 ene.). Lo que cuenta el golpe es la cifra con su
 * símbolo (ver `DamageNumbers.tsx`); esto solo la acompaña y dura poco.
 *
 * El reloj empieza en 0 cuando el golpe cae, con la cifra. La carta está de pie
 * en el origen y +Z es quien mira.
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

/** Lo que salta de quien recibe el golpe: motas de su color que se apagan en el aire. Trozos de verdad, caían a la losa y parecían los de una entrada. */
const BODY_INKS: Readonly<Record<CreatureKind, readonly string[]>> = {
  machine: ['#ffd27a', '#c08a38', '#fff0c8'], crystal: ['#ffffff', '#bfe6ff', '#8ac4f0'], stone: ['#b8b0a0', '#8a8274', '#d8d2c4'], plant: ['#8ac850', '#4f8a2c', '#c8e890'],
  spirit: ['#c8d6f4', '#8ea6d8', '#ffffff'], goblin: ['#ffb84a', '#8a8f78', '#ff7a2c'],
  // Oscuras y pocas: tan abstractas como siempre.
  flesh: ['#7a1016', '#a51c20', '#5c0c12'],
}
const bodyBits = (cue: HitCue): Part => sparks({ count: Math.round(12 + 8 * cue.weight), from: 0, until: 0.03, life: 0.52, inks: BODY_INKS[cue.body], alpha: 1.3, solid: 1, start: wound, go: thrownBy(cue, 0.8, 0.9, 50), pull: 0.5, wide: 0.024, long: 0.030, order: 8 })

// --- Acero y fuerza ----------------------------------------------------------

/** Un golpe seco: dos tajos de luz que se cruzan sobre la carta y chispas de metal que arrastran la suya. */
const physical = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, turn = Math.atan2(-cue.dz * 0.8, cue.dx)
  return [
    // Uno tapa y da el color, el otro deslumbra. Solo con luz, en el mármol claro no se veía.
    veil(m.burstVeil, { solid: 0.75 }, (t, i, p) => {
      const u = ramp(t, 0, 0.30 + i * 0.06)
      if (u < 1) p.at(0, AT.y, AT.z + 0.06 + i * 0.03).face(turn + i * 0.5).size((0.62 + 0.42 * w) * (0.45 + 0.75 * out(u)) * (i ? 0.62 : 1)).fade((i ? 2.6 : 1.5) * Math.pow(1 - u, 1.1))
    }, { count: 2, order: 9 }),
    flash(0, 0.72 + 0.4 * w, '#fff0cc', { y: AT.y, z: AT.z + 0.10, alpha: 1.4, long: 0.13 }),
    sparks({ count: Math.round(38 + 30 * w), from: 0, until: 0.03, life: 0.50, inks: ['#fff0c0', '#ffbe48', '#ff8420'], alpha: 2.2, solid: 0.55, start: wound, go: thrownBy(cue, 1.20 + 0.5 * w, 1.20), pull: 0.9, wide: 0.020, long: 0.062, order: 9 }),
    bodyBits(cue),
  ]
}

// --- Fuego ---------------------------------------------------------------------

/** La carta prende: las llamas le lamen la ilustración y se van en pavesas. */
const fire = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, { cold } = cue, glow = cold ? '#8a3cff' : '#ff8a2c'
  return [
    flames({ count: Math.round(22 + 10 * w), from: 0, until: 0.50, life: 0.32, size: 0.36 + 0.10 * w, alpha: 1.1, rise: 0.20, cold, start: (i) => [spread(i, 11) * 0.27, 0.22 + 0.46 * chance(i, 12), 0.10 + 0.05 * chance(i, 13)] }),
    sparks({ count: Math.round(40 + 24 * w), from: 0, until: 0.45, life: 0.70, inks: cold ? ['#f4e2ff', '#c07aff', '#7a2cf0'] : ['#ffdf8a', '#ff9a2c', '#ff5a14'], alpha: 2.3, start: (i) => [spread(i, 14) * 0.30, 0.30 + 0.5 * chance(i, 15), 0.16], go: (i) => [spread(i, 16) * 0.50 + cue.dx * 0.3, 0.70 + 0.85 * chance(i, 17), spread(i, 18) * 0.2], pull: -0.15, wide: 0.014, long: 0.018, order: 9 }),
    flash(0, 0.70 + 0.3 * w, cold ? '#c89aff' : '#ffc070', { y: AT.y, z: AT.z + 0.08, alpha: 1.1, long: 0.16 }),
    litCard(glow, 'below', (t) => (2.4 + 0.5 * Math.sin(t * 63)) * ramp(t, 0, 0.05) * (1 - soft(ramp(t, 0.4, 0.9)))),
  ]
}

// --- Hielo ---------------------------------------------------------------------

/** La escarcha se cierra de golpe sobre la carta, se raja y salta en esquirlas. */
const ice = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, snap = 0.46
  return [
    veil(v.iceCrackVeil, { solid: 0.6 }, (t, i, p, { card }) => { if (t < snap + 0.34) p.on(card, 0, 0, 0.05 + i * 0.02).size(1).ink(i ? '#f0faff' : '#8fd0f8').fade((i ? 1.3 : 1.7) * ramp(t, 0, 0.04) * (1 - soft(ramp(t, snap, snap + 0.34)))) }, { count: 2, order: 8 }),
    veil(m.coldBurstVeil, { solid: 0.6 }, (t, i, p) => {
      const at = i ? snap : 0, u = ramp(t, at, at + 0.30)
      if (t >= at && u < 1) p.at(0, AT.y, AT.z + 0.08 + i * 0.03).face(0.3 + i * 0.8).size((0.60 + 0.34 * w) * (0.45 + 0.8 * out(u))).ink(i ? '#ffffff' : '#6cc4f8').fade(1.9 * Math.pow(1 - u, 1.1))
    }, { count: 2, order: 9 }),
    sparks({ count: Math.round(30 + 14 * w), from: 0, until: 0.02, life: 0.56, inks: ['#ffffff', '#a8dcff', '#5cb4f0'], alpha: 1.9, solid: 0.5, start: wound, go: thrownBy(cue, 0.95, 0.95), pull: 0.6, wide: 0.020, long: 0.040, order: 9 }),
    sparks({ count: Math.round(26 + 12 * w), from: snap, until: snap + 0.04, life: 0.60, inks: ['#ffffff', '#bce6ff', '#74c0f2'], alpha: 2.0, solid: 0.6, start: (i) => [spread(i, 58) * 0.28, 0.26 + 0.55 * chance(i, 59), 0.16], go: (i) => [spread(i, 60) * 0.9, 0.25 + 0.55 * chance(i, 61), 0.3 * chance(i, 62)], pull: 0.7, wide: 0.026, long: 0.030, order: 9 }),
    litCard('#8fd4ff', 'above', (t) => 1.6 * ramp(t, 0, 0.05) * (1 - soft(ramp(t, snap, 0.9)))),
  ]
}

// --- Veneno --------------------------------------------------------------------

/** Un salpicón espeso le da de lleno y escurre por la ilustración. */
const poison = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, threads = 9
  return [
    // Lo que le ha caído encima escurre: baja despacio, se para y vuelve a correr.
    solid(m.dripModel, 'ink', (t, i, p, { card }) => {
      const x = (i / (threads - 1) - 0.5) * 0.58 + 0.05 * spread(i, 85), top = 0.98 - 0.52 * chance(i, 86), run = soft(ramp(t, 0.02 + 0.10 * chance(i, 87), 0.62 + 0.22 * chance(i, 88))), long = (0.08 + (0.22 + 0.20 * chance(i, 89)) * run) * (1 - into(ramp(t, 0.95, 1.35)))
      p.on(card, x, top - (top - 0.10) * 0.45 * into(ramp(t, 0.5, 1.3)), 0.045).size(0.75 + 0.5 * chance(i, 90), long, 0.5)
    }, { count: threads, shade: false, made: { tweak: { rim: 0.5, shine: 1.25, own: 0.46, tone: 0.24 } } }),
    cloud('splash', { count: 7, from: 0, until: 0.02, life: 0.46, size: [0.28, 0.66 + 0.2 * w], inks: ['#8cc41c', '#5f9010', '#b4e040'], alpha: 1, start: (i) => [spread(i, 76) * 0.14, AT.y - 0.05, AT.z + 0.08], go: (i) => [cue.dx * 0.35 + spread(i, 77) * 0.50, 0.20 + 0.30 * chance(i, 78), 0.1], pull: 0.25, order: 8 }),
    sparks({ count: Math.round(24 + 12 * w), from: 0, until: 0.03, life: 0.54, inks: ['#b4e040', '#7cb818', '#d8f870'], alpha: 1.6, solid: 0.9, start: wound, go: thrownBy(cue, 0.75, 1.0, 70), pull: 0.7, wide: 0.032, long: 0.026, order: 9 }),
    sparks({ count: 18, from: 0.10, until: 0.75, life: 0.6, inks: ['#d0f850', '#98d820'], alpha: 1.5, solid: 0.4, start: (i) => [spread(i, 82) * 0.28, 0.35 + 0.45 * chance(i, 83), 0.14], go: (i) => [spread(i, 84) * 0.12, 0.40 + 0.4 * chance(i, 79), 0], wide: 0.016, long: 0.010, order: 9 }),
  ]
}

// --- Sombra --------------------------------------------------------------------

/** La oscuridad la envuelve por detrás y le arranca la luz. */
const shadow = (cue: HitCue): readonly Part[] => {
  const w = cue.weight
  return [
    // Lo negro solo se ve recortado contra algo: una claridad violeta por detrás.
    veil(v.puffVeil, { solid: 0, puff: true }, (t, _i, p) => p.at(0, 0.52, -0.20).face().size(1.25, 1.3, 1).ink('#7a3cf0').fade(1.1 * hold(t, 0, 0.08, 0.40, 0.85)), { order: 2 }),
    veil(m.coldBurstVeil, { solid: 0.8 }, (t, i, p) => {
      const u = ramp(t, 0, 0.32 + i * 0.08)
      if (u < 1) p.at(0, AT.y, AT.z + 0.08 + i * 0.03).face(-0.5 + i * 0.9).size((0.62 + 0.38 * w) * (0.45 + 0.8 * out(u)) * (i ? 0.7 : 1)).ink(i ? '#d8b8ff' : '#5a22c8').fade((i ? 2.0 : 1.8) * Math.pow(1 - u, 1.1))
    }, { count: 2, order: 9 }),
    cloud('smoke', { count: 12, from: 0, until: 0.35, life: 0.58, size: [0.18, 0.60], inks: ['#1c1030', '#331c5c', '#100a1c'], alpha: 0.80, start: (i) => [spread(i, 90) * 0.26, 0.34 + 0.34 * chance(i, 89), 0.10], go: (i) => [spread(i, 91) * 0.34, 0.34 + 0.30 * chance(i, 92), spread(i, 93) * 0.1] }),
    // La luz que le arrancan sube y se apaga.
    sparks({ count: Math.round(28 + 14 * w), from: 0, until: 0.50, life: 0.70, inks: ['#c89aff', '#8a4cff', '#f0e2ff'], alpha: 2.0, start: (i) => [spread(i, 94) * 0.28, 0.30 + 0.55 * chance(i, 95), 0.14], go: (i) => [spread(i, 96) * 0.40, 0.45 + 0.7 * chance(i, 97), 0], wide: 0.015, long: 0.016, order: 9 }),
    litCard('#8a4cff', 'below', (t) => 0.9 * hold(t, 0, 0.08, 0.40, 0.85)),
  ]
}

// --- Arcano --------------------------------------------------------------------

/** Un sello se cierra en el aire en torno a la carta, sus cristales se clavan a la vez y todo estalla en luz. */
const arcane = (cue: HitCue): readonly Part[] => {
  const w = cue.weight, many = 7, hit = 0.19
  return [
    veil(m.sigilVeil, { solid: 0.7, grain: [4, 2], drift: [1.5, 0], bite: 0.25 }, (t, _i, p) => {
      const u = ramp(t, hit, hit + 0.50), wide = lerp(1.05, 0.62, out(ramp(t, 0, hit))) + 0.34 * out(u)
      p.at(0, 0.56, 0.02).turn(0.4 + t * 3.0, 0.30, 0.18).size(wide).ink('#6a94ff').fade(2.4 * ramp(t, 0, 0.05) * Math.pow(1 - u, 1.2))
    }, { order: 6 }),
    solid(prop.crystalModel, 'crystal', (t, i, p) => {
      if (t > hit + 0.05) return
      const a = (i / many) * TAU + 0.5, u = into(ramp(t, 0, hit)), far = lerp(1.05, 0.15, u)
      p.at(Math.cos(a) * far, AT.y + Math.sin(a * 2) * 0.24 * (1 - u), Math.sin(a) * far * 0.85 + 0.06).aim(-Math.cos(a), -Math.sin(a * 2) * 0.24, -Math.sin(a), t * 20).size(0.95 * ramp(t, 0, 0.05))
    }, { count: many, shade: false, made: { tweak: { clear: 0.8, own: 0.5 } } }),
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
