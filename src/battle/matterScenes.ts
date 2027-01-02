import type { FactionId } from '../game'
import * as prop from './arrivalModels'
import { into, lerp, out, ramp, soft, spring, swell } from './arrivalMotion'
import { around, chance, cloud, flames, flash, hold, lamp, litCard, solid, sparks, spread, TAU, veil, wave, type Part } from './arrivalStage'
import * as v from './arrivalVeils'
import type { ElementKind } from './elements'

/**
 * Dos elementos con cuerpo: la arena y el fuego del Vacío. Los demás son
 * dibujos planos (ver elementShaders.ts) y estos dos, así, parecían confeti
 * dorado y humo de colores: el propietario los marcó «más real» (2 ene.). Se
 * hacen con las mismas bocanadas y llamas que las entradas de los pueblos.
 *
 * Quien recibe está de pie en el origen y +Z es quien mira; quien ataca queda a
 * `far` en sentido contrario a `dx, dz`. El chorro sale en el instante 0.
 */
export interface MatterCue {
  readonly dx: number; readonly dz: number; readonly far: number
  /** Del frente, desde el cielo o de la nada, encima de quien lo recibe. */
  readonly way: 'jet' | 'sky' | 'burst'
  /** 0–1: cuánto pesa el golpe. */
  readonly weight: number
  /** Sobre las cartas grandes del duelo no hay losa. */
  readonly duel: boolean
  /** Uno de varios a la vez: con la mitad de piezas. */
  readonly light: boolean
}
/** Cuándo llega: quien lo use hace que coincida con el golpe de verdad. */
export const MATTER_HIT = 0.60

type Spot3 = readonly [x: number, y: number, z: number]
/** Cuánto sube la cámara lo que se aleja (ver `sparks`). */
const UPWARD = 0.81, AWAY = 0.58
const CHEST = 0.56

/** El camino del chorro y hacia dónde apunta en la pantalla. */
const pathOf = ({ dx, dz, far, way, duel }: MatterCue) => {
  // Del borde de quien ataca, a la altura de la boca: desde el centro, medio chorro tapaba su ilustración.
  const start: Spot3 = way === 'sky' ? [-0.55, 3.0, -0.5] : way === 'burst' ? [0, 0.3, 0.1] : [-dx * Math.max(0.3, far - 0.36), duel ? 0.74 : 0.66, -dz * Math.max(0.3, far - 0.2) + 0.12]
  const end: Spot3 = [0, CHEST, 0.16], lift = way === 'jet' ? 0.10 + far * 0.05 : 0
  const at = (u: number): Spot3 => [lerp(start[0], end[0], u), lerp(start[1], end[1], u) + lift * Math.sin(Math.PI * u), lerp(start[2], end[2], u)]
  const tilt = Math.atan2((end[1] - start[1]) * UPWARD - (end[2] - start[2]) * AWAY, end[0] - start[0])
  const long = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]), run: Spot3 = [(end[0] - start[0]) / (long || 1), (end[1] - start[1]) / (long || 1), (end[2] - start[2]) / (long || 1)]
  // De lado a lado del chorro, visto desde la cámara.
  return { at, tilt, run, side: [-Math.sin(tilt), Math.cos(tilt)] as const, jet: way !== 'burst' }
}

// --- Arena -------------------------------------------------------------------

/** Casi del mismo color: con claros y oscuros, cada bocanada se contaba aparte y era algodón. */
const SANDS = ['#c1935a', '#b5864a', '#cb9f66', '#a97a40']
/** El grano sí: los claros brillan al sol y los oscuros hacen que se vea sobre el mármol. */
const GRAINS = ['#fff0c8', '#8a5c26', '#e8c184', '#6e4518', '#d9a860']

/**
 * Una tormenta en miniatura: el aire arrastra la arena a ras, llega como un muro
 * revuelto, gira alrededor de la carta arañándola y deja un montón a sus pies.
 */
const sand = (cue: MatterCue): readonly Part[] => {
  const { at, tilt, run, side, jet } = pathOf(cue), { weight: w, duel, light, dx, dz } = cue, hit = jet ? MATTER_HIT : 0.06, half = light ? 0.5 : 1
  const many = (count: number) => Math.round(count * half)
  return [
    ...(jet ? [
      // El cuerpo del chorro: estrecho al salir, ancho y roto al llegar. Corre más por el centro que por los bordes.
      veil(v.puffVeil, { solid: 1, puff: 'dust' as const, thick: 0.66 }, (t, i, p) => {
        const off = spread(i, 2), birth = lerp(0, 0.66, i / many(104)), u = ramp(t, birth, birth + 0.46 + 0.16 * Math.abs(off))
        if (u <= 0 || u >= 1) return
        const e = u * (1.45 - 0.45 * u), [x, y, z] = at(e), wide = lerp(0.05, 0.34, e) * off + 0.05 * Math.sin(u * 9 + i * 2.1)
        const big = lerp(0.16, 0.62, e) * (0.6 + 0.7 * chance(i, 5))
        // Estiradas a lo largo del viento y casi sin girar: redondas eran bolas.
        p.at(x + side[0] * wide, Math.max(0.05, y + side[1] * wide), z + 0.10 * spread(i, 3)).face(tilt + 0.5 * spread(i, 4) + (i % 2 ? Math.PI : 0)).size(big * 1.75, big * 0.82, 1).ink(SANDS[i % SANDS.length]!).fade(0.66 * Math.min(1, u * 7) * Math.pow(1 - u, 0.7))
      }, { count: many(104), order: 7 }),
      // Lo que se ve de la arena es el grano: hilos que van con el viento, unos recios y otros finísimos.
      sparks({ count: many(260), from: 0, until: 0.66, life: 0.50, inks: GRAINS, alpha: 1.5, solid: 0.95, start: (i) => { const [x, y, z] = at(0), wide = 0.10 * spread(i, 6); return [x + side[0] * wide, y + side[1] * wide, z] }, go: (i) => { const wide = 0.50 * spread(i, 7), far = (0.86 + 0.42 * chance(i, 8)) * Math.max(0.6, cue.far); return [run[0] * far + side[0] * wide, run[1] * far + side[1] * wide + 0.14, run[2] * far + 0.1 * spread(i, 9)] }, pull: 0.20, wide: 0.019, long: 0.046, order: 8 }),
    ] : []),
    // Llega y revienta contra la carta: se abre a los lados y sube por encima.
    cloud('dust', { count: many(20), from: hit, until: hit + 0.18, life: 0.46, size: [0.20, 0.70 + 0.3 * w], inks: SANDS, alpha: 0.62, order: 8, start: (i) => [spread(i, 21) * 0.34, 0.12 + 0.80 * chance(i, 22), 0.20], go: (i) => { const a = (i / many(20)) * TAU; return [Math.cos(a) * 0.72 + dx * 0.20, 0.10 + 0.42 * Math.max(0, Math.sin(a)), 0.10 + dz * 0.20] } }),
    sparks({ count: many(150), from: hit - 0.02, until: hit + 0.34, life: 0.62, inks: GRAINS, alpha: 1.5, solid: 0.95, start: (i) => [spread(i, 23) * 0.36, 0.15 + 0.85 * chance(i, 24), 0.20], go: (i) => [-dx * (0.25 + 0.55 * chance(i, 25)) + spread(i, 26) * 0.75, 0.30 + 0.85 * chance(i, 27), 0.25 * spread(i, 28) - dz * 0.3], pull: 1.9, wide: 0.020, long: 0.032, order: 9 }),
    // El remolino que la envuelve; por detrás pasa tapado por ella.
    veil(v.vortexVeil, { solid: 0.92, grain: [6, 20], drift: [3.6, 0.6], bite: 1 }, (t, i, p) => {
      const grown = out(ramp(t, hit - 0.04, hit + 0.22)), loose = ramp(t, hit + 0.34, hit + 0.72), wide = (i ? 0.50 : 0.66) * (0.5 + 0.5 * grown) * (1 + 0.5 * loose)
      if (grown > 0.02 && loose < 1) p.at(0, 0.02, 0.02).turn(-t * (i ? 15 : 21) + i * 2).size(wide, (i ? 0.72 : 0.60) * grown, wide * 0.9).fade(0.80 * (1 - loose) * grown)
    }, { count: 2, order: 6 }),
    // El montón que le queda en los pies, con sus rizos, y que el aire se va llevando.
    solid(prop.duneModel, 'sand', (t, _i, p) => { const k = spring(ramp(t, hit + 0.04, hit + 0.34)); if (k > 0.02) p.at(-dx * 0.05, duel ? -0.03 : 0, 0.10).turn(dx < 0 ? Math.PI * 0.9 : 0.1).size(0.62 * k * (1 + 0.15 * w), 0.78 * k * (1 - 0.35 * soft(ramp(t, 1.1, 1.5))), 0.34 * k).ink('#d2a468') }, { worn: (t) => ramp(t, 1.16, 1.54), shade: !duel }),
    sparks({ count: many(54), from: hit + 0.30, until: 1.34, life: 0.30, inks: GRAINS, alpha: 1, solid: 0.95, start: (i) => [spread(i, 31) * 0.46, 0.04 + 0.26 * chance(i, 32), 0.22], go: (i) => [dx * (0.3 + 0.4 * chance(i, 33)) + 0.1, 0.05 + 0.12 * chance(i, 34), 0.05], pull: 0.15, wide: 0.017, long: 0.030, order: 8 }),
    ...(duel ? [] : [
      // En la losa, una lengua de arena desde donde salió.
      veil(v.sandVeil, { solid: 0.95, grain: [9, 5], drift: [0.3, 0.5], bite: 0.6 }, (t, i, p) => { const u = i / 4, when = 0.10 + u * 0.5, [x, , z] = at(u); p.at(x * 0.96, 0.010 + i * 0.001, z).turn(i * 1.9).size(lerp(0.34, 0.66, u) * out(ramp(t, when, when + 0.25))).fade(1.0 * ramp(t, when, when + 0.1) * (1 - soft(ramp(t, 1.0, 1.5)))) }, { count: jet ? 5 : 1, order: 3 }),
      lamp('#ffd694', 2.6, (t) => 0.7 * hold(t, hit - 0.1, hit + 0.1, hit + 0.4, 1.3)),
    ]),
    litCard('#ffdca0', 'above', (t) => 0.7 * hold(t, hit - 0.05, hit + 0.1, hit + 0.4, 1.3)),
  ]
}

// --- Fuego del Vacío -------------------------------------------------------------

const SOOT = ['#1a0f2a', '#0d0716', '#2c1a46']
const COLD = ['#f4e2ff', '#c07aff', '#7a2cf0', '#ff7ae0']
/** Hasta cuándo está abierta la grieta que se bebe el fuego. */
const SHUT = 1.10

/**
 * Fuego de verdad, pero de donde no hay luz: lenguas violetas de punta negra que
 * no suben, van derechas. Donde dan se abre una grieta, y las llamas, las
 * pavesas y el humo acaban dentro cuando se cierra.
 */
const voidFire = (cue: MatterCue): readonly Part[] => {
  const { at, tilt, run, side, jet } = pathOf(cue), { weight: w, light, duel } = cue, hit = jet ? MATTER_HIT - 0.04 : 0.06, half = light ? 0.5 : 1
  const many = (count: number) => Math.round(count * half), open = (t: number) => spring(ramp(t, hit, hit + 0.22)) * (1 - into(ramp(t, SHUT - 0.16, SHUT)))
  return [
    ...(jet ? [
      cloud('smoke', { count: many(34), from: 0.03, until: 0.64, life: 0.56, size: [0.14, 0.66], inks: SOOT, alpha: 0.80, order: 6, start: (i) => { const [x, y, z] = at(0.10 + 0.5 * chance(i, 41)), wide = 0.14 * spread(i, 42); return [x + side[0] * wide, y + side[1] * wide + 0.04, z - 0.05] }, go: (i) => [run[0] * cue.far * 0.42 + spread(i, 43) * 0.1, run[1] * cue.far * 0.42 + 0.22 + 0.16 * chance(i, 44), run[2] * cue.far * 0.42] }),
      // Las lenguas apuntan hacia donde van y se ensanchan: de pie, el chorro era una fila de velas.
      flames({ count: many(96), from: 0, until: 0.66, life: 0.42, size: 0.50, alpha: 1.25, cold: true, order: 7, aim: (i, age) => {
        const e = Math.min(1.04, age * (1.30 - 0.28 * age)), [x, y, z] = at(e), wide = lerp(0.02, 0.25, e) * spread(i, 45) + 0.03 * Math.sin(age * 12 + i)
        return { spot: [x + side[0] * wide, y + side[1] * wide, z + 0.08 * spread(i, 46)], face: tilt - Math.PI / 2 + 0.34 * spread(i, 47), size: lerp(0.42, 1.25, e) }
      } }),
      sparks({ count: many(110), from: 0, until: 0.66, life: 0.44, inks: COLD, alpha: 2.2, solid: 0.35, start: (i) => { const [x, y, z] = at(0), wide = 0.08 * spread(i, 48); return [x + side[0] * wide, y + side[1] * wide, z + 0.06] }, go: (i) => { const wide = 0.46 * spread(i, 49), far = (0.80 + 0.35 * chance(i, 50)) * Math.max(0.6, cue.far); return [run[0] * far + side[0] * wide, run[1] * far + side[1] * wide + 0.10, run[2] * far] }, wide: 0.014, long: 0.034, order: 8 }),
    ] : []),
    // La grieta: un pedazo de noche con sus estrellas, detrás de la carta.
    { kind: 'pit', look: { wide: 0.52, deep: 0.8, walls: ['#4a1a80', '#0c0520'], bottom: '#05020e', stars: true }, open, count: 1, order: 3, place: (_t, _i, p) => p.at(0, 0.60, -0.16).turn(0, Math.PI / 2).size(1.25 + 0.2 * w, 1, 1.52 + 0.2 * w) },
    veil(v.riftEdgeVeil, { solid: 0.45, grain: [2, 18], drift: [0, 2.2], bite: 0.5 }, (t, _i, p) => { const k = 0.52 * open(t); if (k > 0.004) p.at(0, 0.60, -0.15).turn(0, Math.PI / 2).size((1.25 + 0.2 * w) * k, 1, (1.52 + 0.2 * w) * k + 0.04).fade(0.95 + 1.5 * swell(t, SHUT - 0.18, SHUT + 0.04)) }, { order: 5 }),
    // Arde quien lo recibe: lenguas por delante, bajas, y altas por detrás.
    flames({ count: many(44), from: hit, until: SHUT - 0.10, life: 0.34, size: 0.50 + 0.12 * w, alpha: 1.2, cold: true, rise: 0.18, start: (i) => { const back = i % 3 === 0; return [spread(i, 51) * 0.40, back ? 0.22 + 0.58 * chance(i, 52) : 0.03 + 0.20 * chance(i, 52), back ? -0.10 : 0.20 + 0.05 * chance(i, 53)] } }),
    cloud('smoke', { count: many(12), from: hit, until: hit + 0.16, life: 0.60, size: [0.24, 0.84], inks: SOOT, alpha: 0.85, start: (i) => [spread(i, 54) * 0.26, 0.30 + 0.5 * chance(i, 55), 0.10], go: (i) => { const a = (i / 12) * TAU; return [Math.cos(a) * 0.44, 0.30 + 0.20 * Math.sin(a), 0.05] } }),
    // Las pavesas no suben: las chupa la grieta, dando vueltas.
    sparks({ count: many(96), from: hit + 0.02, until: SHUT - 0.20, life: 0.34, inks: COLD, alpha: 2.3, solid: 0.35, start: (i) => { const [x, z] = around(i, 0.86 + 0.2 * chance(i, 56)); return [x, 0.60 + z * 0.9, 0.24 * chance(i, 57)] }, go: (i) => { const [x, z] = around(i, 0.86); return [-x * 0.92 + z * 0.45, -z * 0.84 - x * 0.45, -0.25] }, wide: 0.014, long: 0.050, order: 9 }),
    // Y lo que arranca de la carta: esquirlas negras que se van detrás.
    solid(prop.splinterModel, 'obsidian', (t, i, p) => {
      const u = ramp(t, hit + 0.02 + 0.016 * i, hit + 0.34 + 0.014 * i), a = i * 2.4 + 2.2 * u, far = (0.34 + 0.62 * chance(i, 58)) * Math.sin(Math.PI * Math.pow(u, 0.7))
      if (u > 0 && u < 1) p.at(Math.cos(a) * far, 0.60 + Math.sin(a) * far * 0.95, 0.24 * (1 - u) - 0.1 * u).turn(u * 9 + i, u * 7, i).size((0.030 + 0.036 * chance(i, 59)) * Math.min(1, u * 8) * (1 - 0.75 * into(u)))
    }, { count: many(20), shade: false, made: { tweak: { rim: 1.5, own: 0.5 } } }),
    flash(hit, 1.5, '#b46aff', { y: CHEST, alpha: 0.9 }),
    // Al cerrarse, un chasquido de luz y nada más.
    flash(SHUT - 0.02, 1.35, '#e6c8ff', { y: 0.60, alpha: 1.6 }),
    sparks({ count: many(44), from: SHUT, until: SHUT + 0.03, life: 0.36, inks: ['#ffffff', ...COLD], alpha: 2.2, solid: 0.35, start: () => [0, 0.60, 0.16], go: (i) => { const a = i * 2.39996, k = 0.35 + 0.6 * chance(i, 60); return [Math.cos(a) * k, Math.sin(a) * k * 0.9, 0.1] }, wide: 0.014, long: 0.050, order: 9 }),
    ...(duel ? [] : [
      veil(v.scorchVeil, { solid: 1, grain: [7, 7], bite: 0.5 }, (t, _i, p) => p.at(0, 0.011, 0.02).turn(0.9).size(0.56 + 0.14 * w).fade(0.95 * ramp(t, hit, hit + 0.1) * (1 - soft(ramp(t, 1.05, 1.55)))), { order: 3 }),
      lamp('#8a3cff', 3.4, (t) => (2.0 + 0.4 * Math.sin(t * 67)) * hold(t, hit - 0.12, hit + 0.06, SHUT - 0.2, SHUT + 0.2)),
      wave('#9a4cff', { at: SHUT, reach: 1.2, alpha: 1.0 }),
    ]),
    litCard('#a24cff', 'below', (t) => (2.2 + 0.5 * Math.sin(t * 63)) * hold(t, hit - 0.02, hit + 0.08, SHUT - 0.25, SHUT + 0.1)),
  ]
}

export type MatterKind = 'sand' | 'void-fire'
const SCENES: Readonly<Record<MatterKind, (cue: MatterCue) => readonly Part[]>> = { sand, 'void-fire': voidFire }
export const MATTER_KINDS = Object.keys(SCENES) as readonly MatterKind[]
export const MATTER_RIM: Readonly<Record<MatterKind, string>> = { sand: '#ffdca0', 'void-fire': '#b46aff' }
export const matterParts = (kind: MatterKind, cue: MatterCue): readonly Part[] => SCENES[kind](cue)
/** Qué elementos tienen escena propia; los demás se dibujan con sus programas de siempre. */
export const matterSceneOf = (element: ElementKind, people?: FactionId): MatterKind | undefined => element === 'sand' ? 'sand' : element === 'fire' && people === 'void' ? 'void-fire' : undefined
