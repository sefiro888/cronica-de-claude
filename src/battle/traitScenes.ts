import * as prop from './arrivalModels'
import { into, lerp, out, ramp, soft, spring, swell } from './arrivalMotion'
import { around, chance, cloud, dust, flash, hold, lamp, scatter, solid, sparks, spread, TAU, veil, wave, type Part } from './arrivalStage'
import * as v from './arrivalVeils'
import * as m from './momentModels'

/**
 * Las palabras clave cuando actúan. Antes eran destellos sueltos en la mesa,
 * tapados además por el parte del duelo: el propietario marcó las siete para
 * rehacer (2 ene.). Cada una cuenta lo que hace con un objeto de verdad —la
 * Guardia planta un muro, Perforar es una lanza que cruza— y se ve a la vez en
 * la mesa y, en grande, sobre las cartas del duelo.
 *
 * La carta está de pie en el origen y +Z es quien mira. El reloj acaba en
 * `ARRIVAL_END`, igual que los golpes (ver `hitScenes.ts`).
 */
export type TraitKind = 'pierce' | 'lifelink' | 'stun' | 'guard' | 'shield' | 'swift' | 'impulse'
export interface TraitCue {
  /** Hacia dónde va, en la mesa de quien mira: al Nexo, al rival o a la casilla siguiente. */
  readonly dx: number; readonly dz: number
  /** A cuánto queda, en unidades de la escena. */
  readonly far: number
  /** Sobre las cartas grandes del duelo no hay losa que romper ni Nexo al que llegar. */
  readonly duel: boolean
}

/** Cuándo le cae el golpe al muro: quien lo use tiene que hacer que coincida con el suyo. */
export const GUARD_HIT = 0.42
/** Cuándo llega la carta a su casilla en Impulso. */
export const IMPULSE_STOP = 0.55
/** Lo que dura cada una; Guardia, Golpe veloz e Impulso van al paso de lo que acompañan. */
export const TRAIT_MS: Readonly<Record<TraitKind, number>> = { pierce: 820, lifelink: 1050, stun: 1250, guard: 900, shield: 900, swift: 620, impulse: 650 }
export const TRAIT_RIM: Readonly<Record<TraitKind, string>> = { pierce: '#ffc890', lifelink: '#ff8a8a', stun: '#fff0b4', guard: '#a8c8ff', shield: '#d4f4ff', swift: '#e8f6ff', impulse: '#ffe2b0' }

const MID = 0.56
type Spot3 = readonly [x: number, y: number, z: number]

// --- Guardia -----------------------------------------------------------------

/** Tres escudos que se plantan hombro con hombro, paran el golpe y aguantan. */
const guard = ({ dx, dz, duel }: TraitCue): readonly Part[] => {
  // Siempre algo de cara a quien mira: de perfil, el muro era una raya.
  const face = Math.atan2(-dx, Math.max(-dz, 0) + 0.80), c = Math.cos(face), s = Math.sin(face), big = duel ? 1.06 : 1.22
  // En el duelo se planta del lado por el que llega el golpe: delante del todo tapaba la carta entera.
  const mid: Spot3 = [-dx * (duel ? 0.56 : 0.34), 0, 0.30 + Math.max(-dz, 0) * 0.12]
  const stand = (t: number, i: number): readonly [Spot3, number, number] => {
    const side = [0, -1, 1][i]!, late = i * 0.05, up = spring(ramp(t, 0.02 + late, 0.17 + late)) * (1 - into(ramp(t, 1.10 + late, 1.45 + late)))
    // El golpe lo empuja hacia atrás y el que está detrás aprieta el hombro.
    const back = (0.15 - 0.05 * Math.abs(side)) * swell(t, GUARD_HIT, GUARD_HIT + 0.26) + 0.012 * Math.sin(t * 90) * (1 - ramp(t, GUARD_HIT, GUARD_HIT + 0.3)) * (t > GUARD_HIT ? 1 : 0)
    const along = side * 0.43 * big, deep = -0.12 * Math.abs(side) - back
    return [[mid[0] + along * c + deep * s, lerp(-1.05 * big, 0.01, up), mid[2] - along * s + deep * c], face + side * 0.34, up]
  }
  const front = (out_: number, y: number): Spot3 => [mid[0] + out_ * s, y, mid[2] + out_ * c]
  const plates = (model: () => ReturnType<typeof m.shieldModel>, matter: 'steel' | 'gold') => solid(model, matter, (t, i, p) => {
    const [[x, y, z], yaw, up] = stand(t, i)
    if (up > 0.02) p.at(x, y, z).turn(yaw, -0.05 + 0.10 * swell(t, GUARD_HIT, GUARD_HIT + 0.22)).size(big * (i ? 0.92 : 1))
  }, { count: 3, made: { along: 'y', tweak: { own: 0.42, tone: 0.16, rim: 0.34 } } })
  return [
    plates(m.shieldModel, 'steel'),
    plates(m.shieldRimModel, 'gold'),
    // Al clavarse levantan polvo, uno detrás de otro.
    ...[0, 1, 2].map((i) => dust(['#a89878', '#86795f', '#cbbfa6'], { count: 6, at: 0.10 + i * 0.05, reach: 0.34, alpha: 0.8, size: 0.50, x: mid[0] + [0, -1, 1][i]! * 0.43 * c, z: mid[2] - [0, -1, 1][i]! * 0.43 * s })),
    // La luz de la orden recorre el muro cuando recibe.
    veil(m.honeyVeil, { solid: 0.55 }, (t, _i, p) => { const [x, , z] = front(0.06, 0); p.at(x, MID * big, z).turn(face, -0.05).size(1.25 * big, 1.1 * big, 1).ink('#5f9cff').fade(1.5 * (1 - soft(ramp(t, GUARD_HIT + 0.06, GUARD_HIT + 0.5)))) }, { order: 8, reveal: (t) => (t < GUARD_HIT ? 0 : ramp(t, GUARD_HIT, GUARD_HIT + 0.20) * 1.25) }),
    veil(m.burstVeil, { solid: 0.7 }, (t, i, p) => { const u = ramp(t, GUARD_HIT, GUARD_HIT + 0.26 + i * 0.05), [x, , z] = front(0.24 + i * 0.03, 0); if (u > 0 && u < 1) p.at(x, MID * big, z).face(0.3 + i * 0.6).size((i ? 0.5 : 0.86) * (0.45 + 0.8 * out(u))).fade((i ? 2.6 : 1.7) * (1 - u)) }, { count: 2, order: 9 }),
    sparks({ count: 62, from: GUARD_HIT, until: GUARD_HIT + 0.05, life: 0.62, inks: ['#fff6dc', '#ffc860', '#ff9228'], alpha: 2.4, solid: 0.55, start: (i) => front(0.22, MID * big + spread(i, 1) * 0.10), go: (i) => { const a = spread(i, 2) * 1.5, far = 0.5 + 0.9 * chance(i, 3); return [(s * Math.cos(a) + c * Math.sin(a)) * far, 0.25 + 1.1 * chance(i, 4), (c * Math.cos(a) - s * Math.sin(a)) * far * 0.8] }, pull: 1.9, wide: 0.018, long: 0.070, order: 9 }),
    wave('#8fb8ff', { at: GUARD_HIT, reach: 1.1, alpha: 0.8, count: 2 }),
    lamp('#7fb0ff', 2.8, (t) => 0.5 * hold(t, 0.05, 0.25, 0.9, 1.4) + (t > GUARD_HIT ? 1.8 * Math.pow(1 - ramp(t, GUARD_HIT, GUARD_HIT + 0.5), 2) : 0)),
  ]
}

// --- Escudo --------------------------------------------------------------------

/** Escamas de la cúpula: hileras al tresbolillo sobre media esfera. */
const CELLS: readonly (readonly [x: number, y: number])[] = (() => {
  const cells: [number, number][] = []
  for (let row = -2; row <= 2; row += 1) for (let column = -2; column <= 2; column += 1) cells.push([(column + (row % 2 ? 0.5 : 0)) * 0.275, row * 0.240])
  return cells.filter(([x, y]) => (x / 0.62) ** 2 + (y / 0.60) ** 2 < 1)
})()
const BREAK = 0.34
/** Placas de cristal que se cierran de golpe, encajan el impacto y revientan llevándoselo. */
const shield = ({ dx, dz }: TraitCue): readonly Part[] => {
  const face = Math.atan2(-dx, Math.max(-dz, 0) + 1.0), c = Math.cos(face), s = Math.sin(face)
  const world = (x: number, y: number, z: number): Spot3 => [x * c + z * s, y, -x * s + z * c]
  return [
    solid(m.cellModel, 'crystal', (t, i, p) => {
      const [cx, cy] = CELLS[i]!, near = Math.hypot(cx, cy), shut = out(ramp(t, 0.02 * chance(i, 1), 0.10 + 0.04 * chance(i, 1))), gone = Math.max(0, t - BREAK - near * 0.10), loose = lerp(1.9, 1, shut) + gone * (1.5 + 1.1 * chance(i, 2))
      const left = 1 - soft(ramp(gone, 0.28, 0.80)), bump = 0.07 * swell(t, 0.10 + near * 0.12, 0.28 + near * 0.12)
      const [x, y, z] = world(cx * loose, MID + cy * loose + gone * (0.55 + 0.7 * chance(i, 3)) - 2.3 * gone * gone, 0.40 - near * near * 0.42 - bump + gone * 0.5)
      if (left > 0.02 && y > 0.01) p.at(x, y, z).turn(face + cx * 1.0 + gone * 7 * spread(i, 4), -cy * 0.9 + gone * 9 * spread(i, 5), gone * 6 * spread(i, 6)).size(0.92 * Math.min(1, shut * 1.4) * left)
    }, { count: CELLS.length, shade: false, made: { tweak: { clear: 0.26, own: 0.34, rim: 1.1, tone: 0.14 } } }),
    // La onda del golpe corre de placa en placa.
    veil(m.honeyVeil, { solid: 0.6 }, (t, i, p) => { const [x, y, z] = world(0, MID, 0.24 + i * 0.03); p.at(x, y, z).turn(face).size(1.06).ink(i ? '#d8f6ff' : '#3fb4f0').fade((i ? 1.6 : 1.1) * (1 - soft(ramp(t, i ? 0.10 : 0.26, i ? 0.36 : 0.52)))) }, { count: 2, order: 8, reveal: (t) => ramp(t, 0.02, 0.24) * 1.25 }),
    veil(m.coldBurstVeil, { solid: 0.6 }, (t, i, p) => { const at = i ? BREAK : 0.02, u = ramp(t, at, at + 0.30), [x, y, z] = world(0, MID, 0.50); if (u > 0 && u < 1) p.at(x, y, z).face(i * 0.8).size((i ? 1.15 : 0.62) * (0.45 + 0.8 * out(u))).ink(i ? '#8fe0ff' : '#ffffff').fade(2.0 * Math.pow(1 - u, 1.2)) }, { count: 2, order: 9 }),
    scatter(prop.iceShardModel, 20, { at: BREAK, size: 0.40, reach: 0.95, leap: 1.10, rest: 0.05, gone: 1.35, from: [0.26, 0.45, 0.30], lean: [-dx * 0.5, 0.3], matter: 'crystal', made: { tweak: { clear: 0.6, own: 0.5 } }, shade: false }),
    sparks({ count: 54, from: BREAK, until: BREAK + 0.05, life: 0.70, inks: ['#ffffff', '#9fe6ff', '#4cb8ff'], alpha: 2.1, solid: 0.5, start: (i) => { const [x, y] = CELLS[i % CELLS.length]!; return world(x, MID + y, 0.34) }, go: (i) => { const [x, y] = CELLS[i % CELLS.length]!, k = 1.1 + 1.3 * chance(i, 7); return world(x * k * 1.6, y * k * 1.2 + 0.25, 0.4 * chance(i, 8)) }, pull: 0.9, wide: 0.018, long: 0.046, order: 9 }),
    wave('#8fdcff', { at: 0.02, reach: 1.0, alpha: 0.8 }),
    lamp('#7fd8ff', 2.6, (t) => 1.3 * hold(t, 0, 0.05, 0.10, 0.32) + (t > BREAK ? 1.9 * Math.pow(1 - ramp(t, BREAK, BREAK + 0.5), 2) : 0)),
  ]
}

// --- Aturdir -------------------------------------------------------------------

/** Coscorrón: estallido en la frente y una corona de estrellas de oro que da vueltas pasando por detrás. */
const stun = (): readonly Part[] => {
  const many = 5, high = 1.10
  const orbit = (t: number, i: number, lag = 0): Spot3 => {
    const a = (i / many) * TAU - (t - lag) * 6.4, wide = 0.50 * spring(ramp(t, 0.02, 0.20)) + 0.55 * into(ramp(t, 1.28, 1.60))
    return [Math.sin(a) * wide, high + 0.055 * Math.sin((t - lag) * 9 + i * 1.3) + 0.06 * Math.cos(a) + 0.35 * into(ramp(t, 1.28, 1.60)), Math.cos(a) * wide * 0.86]
  }
  return [
    veil(m.burstVeil, { solid: 0.75 }, (t, i, p) => { const u = ramp(t, 0, 0.26 + i * 0.06); if (u < 1) p.at(0, high - 0.10, 0.26 + i * 0.03).face(0.2 + i * 0.5).size((i ? 0.62 : 1.0) * (0.45 + 0.8 * out(u))).fade((i ? 2.6 : 1.7) * Math.pow(1 - u, 1.1)) }, { count: 2, order: 9 }),
    solid(m.starModel, 'gold', (t, i, p) => {
      const grown = spring(ramp(t, 0.02 + i * 0.015, 0.16 + i * 0.015)) * (1 - soft(ramp(t, 1.34, 1.62)))
      if (grown > 0.02) p.at(...orbit(t, i)).turn(Math.sin(t * 5 + i) * 0.7, 0.1, t * 4.5 + i).size(1.18 * grown)
    }, { count: many, made: { tweak: { own: 0.62, rim: 0.5 } } }),
    // La estela dorada que deja cada una: hace que la corona se lea como un giro.
    veil(v.puffVeil, { solid: 0.35, puff: true }, (t, n, p) => {
      const i = n % many, k = Math.floor(n / many) + 1, lag = k * 0.016
      if (t > 0.10) p.at(...orbit(t, i, lag)).face().size(0.17 * (1 - k / 11)).ink('#ffc23c').fade(0.95 * (1 - k / 10) * hold(t, 0.10, 0.24, 1.25, 1.55))
    }, { count: many * 9, order: 6 }),
    veil(v.twinkleVeil, { solid: 0.2 }, (t, i, p) => { const at = 0.10 + i * 0.10, u = ramp(t, at, at + 0.26); if (u > 0 && u < 1) { const a = i * 2.4; p.at(Math.sin(a) * 0.52, high + 0.22 * spread(i, 1), 0.12 + Math.cos(a) * 0.34).face(u * 1.4).size(0.46 * Math.sin(Math.PI * u)).fade(2.3) } }, { count: 12, order: 9 }),
    // Aros flojos que se abren desde la cabeza: le da vueltas todo.
    veil(v.ringVeil, { solid: 0.45, grain: [6, 2], drift: [1.6, 0], bite: 0.5 }, (t, i, p) => { const at = 0.06 + i * 0.28, u = ramp(t, at, at + 0.55); if (u > 0 && u < 1) p.at(0, high - 0.02, 0).turn(t * 3 + i, 0.10 * Math.sin(t * 8 + i), 0.10 * Math.cos(t * 8 + i)).size(0.20 + 0.56 * out(u)).ink('#ffd97a').fade(1.25 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.1)) * (1 - u * 0.5)) }, { count: 4, order: 6 }),
    sparks({ count: 34, from: 0, until: 0.03, life: 0.60, inks: ['#fff6cc', '#ffd050', '#ffa41c'], alpha: 2.2, solid: 0.5, start: () => [0, high - 0.10, 0.24], go: (i) => { const a = i * 2.39996, r = 0.55 + 0.6 * chance(i, 3); return [Math.cos(a) * r, Math.sin(a) * r * 0.8 + 0.2, 0.2] }, pull: 0.8, wide: 0.020, long: 0.050, order: 9 }),
    lamp('#ffcf5a', 2.2, (t) => 0.9 * hold(t, 0, 0.06, 0.9, 1.5)),
  ]
}

// --- Perforar ------------------------------------------------------------------

/** Una lanza de acero entra por delante, sale por detrás abriendo el aire y no se para hasta el Nexo. */
const pierce = ({ dx, dz, far, duel }: TraitCue): readonly Part[] => {
  const from = -1.5, entry = 0.10, home = duel ? 0.26 : 0.44, turn = Math.atan2(-dz, dx)
  // De lado cruza en diagonal para que se vea entrar por delante y salir por detrás.
  const slant = 0.42 * Math.abs(dx)
  const at = (s: number): Spot3 => [dx * s, MID + (s > 0 ? 0.30 * (s / Math.max(1, far)) : 0), dz * s + slant * (s < 0 ? -s * 0.36 : -Math.min(1, s) * 0.75)]
  const went = (t: number) => t < entry ? lerp(from, 0, ramp(t, 0, entry)) : lerp(0, far, Math.pow(ramp(t, entry, home), 0.9))
  const rings = duel ? 3 : 6
  return [
    solid(m.lanceModel, 'steel', (t, _i, p) => {
      if (t >= home) return
      const s = went(t), [x, y, z] = at(s), [nx, ny, nz] = at(s + 0.1)
      p.at(x, y, z).aim(nx - x, ny - y, nz - z, t * 46).size(duel ? 1.0 : 0.86, 1.5, 1.5)
    }, { made: { tweak: { own: 0.55, rim: 0.6 } }, heat: (t) => ramp(t, entry, home) }),
    veil(m.coneVeil, { solid: 0.45, grain: [9, 3], drift: [0, 3.4], bite: 0.55 }, (t, i, p) => {
      if (t >= home + 0.05) return
      const s = went(t) + 0.55 - i * 0.12, [x, y, z] = at(s), [nx, ny, nz] = at(s + 0.1)
      p.at(x, y, z).aim(nx - x, ny - y, nz - z, i * 1.3).size(i ? 1.15 : 0.95, i ? 0.95 : 0.80, i ? 0.95 : 0.80).ink(i ? '#a9c9ff' : '#ffb066').fade((i ? 0.72 : 1.7) * (1 - ramp(t, home - 0.06, home + 0.05)))
    }, { count: 2, order: 7 }),
    // Aros de aire que se quedan donde ha pasado.
    veil(m.hoopVeil, { solid: 0.5, grain: [8, 1], bite: 0.35 }, (t, i, p) => {
      const s = lerp(0.35, far * 0.92, i / Math.max(1, rings - 1)), when = entry + (home - entry) * (s / far), u = ramp(t, when, when + 0.40)
      if (u > 0 && u < 1) p.at(...at(s)).aim(dx, 0.1, dz - slant * 0.4).size(0.14 + 0.44 * out(u)).ink('#f4f8ff').fade(1.9 * Math.pow(1 - u, 1.3))
    }, { count: rings, order: 7 }),
    // El agujero: metal al rojo que se apaga y la carta rajada a su alrededor.
    veil(v.iceCrackVeil, { solid: 0.55 }, (t, _i, p, { card }) => { if (t > entry) p.on(card, 0, 0, 0.05).size(1).ink('#ff9a4a').fade(2.0 * (1 - soft(ramp(t, 0.35, 0.95)))) }, { order: 7, reveal: (t) => ramp(t, entry, entry + 0.16) * 1.1 }),
    veil(m.burstVeil, { solid: 0.75 }, (t, i, p) => { const u = ramp(t, entry, entry + 0.28 + i * 0.06); if (u > 0 && u < 1) p.at(0, MID, 0.24 + i * 0.03).face(turn + i * 0.6).size((i ? 0.56 : 1.05) * (0.45 + 0.8 * out(u))).fade((i ? 2.6 : 1.7) * Math.pow(1 - u, 1.1)) }, { count: 2, order: 9 }),
    // Por donde sale, un chorro de chispas que la sigue.
    sparks({ count: 66, from: entry, until: entry + 0.06, life: 0.66, inks: ['#fff2cc', '#ffb84c', '#ff7a1c'], alpha: 2.4, solid: 0.5, start: (i) => [dx * 0.34 + spread(i, 1) * 0.05, MID + spread(i, 2) * 0.10, dz * 0.20 - slant * 0.3], go: (i) => { const k = 0.7 + 1.5 * chance(i, 3), a = spread(i, 4) * 0.55; return [(dx * Math.cos(a) - dz * Math.sin(a)) * k, 0.45 * spread(i, 5) + 0.35, (dx * Math.sin(a) + dz * Math.cos(a)) * k] }, pull: 1.3, wide: 0.020, long: 0.080, order: 9 }),
    veil(m.dashVeil, { solid: 0.5 }, (t, i, p) => {
      const when = entry + 0.20 * chance(i, 6), u = ramp(t, when, when + 0.26), s = lerp(0.2, far, u), a = chance(i, 7) * TAU, r = 0.10 + 0.20 * chance(i, 8), [x, y, z] = at(s)
      if (u > 0 && u < 1) p.at(x - dz * Math.cos(a) * r, y + Math.sin(a) * r, z + dx * Math.cos(a) * r).aim(dx, 0.04, dz - slant * 0.3).size(0.55 + 0.7 * chance(i, 9), 0.8, 1).ink(i % 3 ? '#ffffff' : '#ffc890').fade(1.9 * Math.sin(Math.PI * u))
    }, { count: 18, order: 8 }),
    lamp('#ffb060', 2.2, (t) => (t > entry ? 2.0 * Math.pow(1 - ramp(t, entry, entry + 0.45), 2) : 0)),
    ...(duel ? [] : [
      veil(m.burstVeil, { solid: 0.75 }, (t, i, p) => { const u = ramp(t, home, home + 0.34 + i * 0.08), [x, y, z] = at(far); if (u > 0 && u < 1) p.at(x, y, z + 0.30 + i * 0.03).face(i * 0.7).size((i ? 0.80 : 1.45) * (0.45 + 0.8 * out(u))).fade((i ? 2.6 : 1.8) * Math.pow(1 - u, 1.1)) }, { count: 2, order: 9 }),
      sparks({ count: 50, from: home, until: home + 0.04, life: 0.70, inks: ['#fff2cc', '#ffb84c', '#ff7a1c'], alpha: 2.3, solid: 0.5, start: () => { const [x, y, z] = at(far); return [x, y, z + 0.28] }, go: (i) => { const a = i * 2.39996, k = 0.6 + 0.9 * chance(i, 10); return [Math.cos(a) * k, Math.sin(a) * k * 0.8 + 0.3, 0.3] }, pull: 1.4, wide: 0.020, long: 0.070, order: 9 }),
    ]),
  ]
}

// --- Vínculo vital -------------------------------------------------------------

/** La sangre sale de la herida, cruza el aire en un hilo vivo y quien pegó se la bebe: dos latidos y se cierra. */
const lifelink = ({ dx, dz, far, duel }: TraitCue): readonly Part[] => {
  const lift = duel ? 0.62 : 0.85, links = 96, strands = 3, drunk = 0.66
  const at = (u: number, i: number, t: number): Spot3 => {
    const sway = Math.sin(Math.PI * u), side = sway * (0.11 * Math.sin(u * 9 + i * 2.1 - t * 7) + 0.05 * Math.sin(u * 21 + i - t * 12)), up = sway * (0.09 * Math.cos(u * 8 + i * 2.1 - t * 6))
    return [dx * far * u - dz * side, lerp(MID, duel ? MID : 1.0, u) + lift * sway * (1 - 0.25 * i) + up, 0.20 * (1 - u) + dz * far * u + dx * side + 0.05 * i]
  }
  /** Por dónde va la cabeza y por dónde la cola. */
  const head = (t: number) => soft(ramp(t, 0.02, 0.44)), tail = (t: number) => into(ramp(t, 0.40, 1.02))
  const [tx, ty, tz] = at(1, 0, 0), wet = { tweak: { rim: 0.45, shine: 1.35, own: 0.42, tone: 0.16 } } as const
  return [
    // El hilo: cuentas de sangre que se tocan, más gordas donde va el pulso.
    solid(m.bloodBeadModel, 'ink', (t, n, p) => {
      const i = n % strands, k = Math.floor(n / strands) / (links - 1), a = tail(t), b = head(t)
      if (k <= a || k > b) return
      const [x, y, z] = at(k, i, t), [nx, ny, nz] = at(Math.min(1.02, k + 0.02), i, t), gap = Math.hypot(nx - x, ny - y, nz - z) / (Math.min(1.02, k + 0.02) - k) / links
      const pulse = 0.62 + 0.62 * Math.pow(Math.max(0, Math.sin(k * 24 - t * 30 + i * 2)), 2), ends = Math.min(1, (k - a) * 9 + 0.15) * (1 + 0.9 * Math.exp(-Math.pow((b - k) / 0.022, 2)) * (b < 1 ? 1 : 0))
      const thick = (duel ? 0.036 : 0.046) * pulse * ends * (i ? 0.58 : 1)
      p.at(x, y, z).aim(nx - x, ny - y, nz - z).size(gap * 1.15, thick, thick)
    }, { count: links * strands, shade: false, made: wet }),
    // Gotas sueltas que se escapan y las vuelve a atraer.
    solid(m.bloodDropModel, 'ink', (t, i, p) => {
      const when = 0.46 * chance(i, 1), u = ramp(t, when, when + 0.48)
      if (u <= 0 || u >= 1) return
      const e = soft(u), [x, y, z] = at(e, 1, t), [nx, ny, nz] = at(e + 0.02, 1, t), loose = Math.sin(Math.PI * u) * 0.26, r = 0.022 + 0.024 * chance(i, 2)
      p.at(x + loose * spread(i, 3) * Math.abs(dz), y + loose * spread(i, 4), z + loose * spread(i, 5)).aim(nx - x, ny - y, nz - z).size(r * 1.5, r, r)
    }, { count: 26, shade: false, made: wet }),
    cloud('splash', { count: 6, from: 0, until: 0.02, life: 0.42, size: [0.20, 0.62], inks: ['#9a0e18', '#6c0810', '#c02028'], alpha: 1, start: (i) => [spread(i, 6) * 0.08, MID, 0.22], go: (i) => [dx * 0.30 + spread(i, 7) * 0.30, 0.14 + 0.24 * chance(i, 8), dz * 0.2 + 0.1], pull: 0.5, order: 8 }),
    // Donde llega: late dos veces, primero rojo y luego ya de él, dorado.
    veil(v.puffVeil, { solid: 0.25, puff: true }, (t, i, p) => { const beat = drunk + i * 0.26, u = ramp(t, beat - 0.24, beat + 0.42); if (u > 0 && u < 1) p.at(tx, ty, tz - 0.30).face().size((1.2 + 0.3 * i) * (0.7 + 0.5 * out(u)) * (duel ? 1 : 0.9)).ink(i ? '#ff9a4c' : '#ff2c3c').fade(0.48 * Math.sin(Math.PI * Math.pow(u, 0.6))) }, { count: 2, order: 2 }),
    veil(m.hoopVeil, { solid: 0.45, grain: [9, 1], bite: 0.3 }, (t, i, p) => { const when = 0.40 + i * 0.13, u = ramp(t, when, when + 0.34); if (u > 0 && u < 1) p.at(tx, ty, tz + 0.18).turn(Math.PI / 2).size(lerp(0.72, 0.10, into(u))).ink(i > 1 ? '#ffb45c' : '#ff3c48').fade(2.0 * Math.sin(Math.PI * Math.pow(u, 1.3))) }, { count: 4, order: 8 }),
    sparks({ count: 44, from: drunk - 0.10, until: drunk + 0.50, life: 0.66, inks: ['#ffe0a0', '#ff8a50', '#ff3c48'], alpha: 2.2, solid: 0.35, start: (i) => { const [x, z] = around(i, 0.34); return [tx + x, ty - 0.42 + 0.3 * chance(i, 9), tz + 0.16 + z * 0.4] }, go: (i) => [spread(i, 10) * 0.16, 0.65 + 0.6 * chance(i, 11), 0], wide: 0.018, long: 0.022, order: 9 }),
  ]
}

// --- Golpe veloz e Impulso ------------------------------------------------------

/** Hojas del contorno de una carta, para su rastro. */
const ghost = (t: number, late: number, far: number) => hold(t, late, late + 0.06, late + far * 0.3, late + far)

/** No le da tiempo a prepararse a nadie: la carta deja atrás su propia silueta y el aire se rompe delante. */
const swift = ({ dx, dz, far, duel }: TraitCue): readonly Part[] => {
  const reach = Math.min(far, duel ? 3.2 : 2.2)
  return [
    // Siluetas que se quedan atrás, cada vez más flojas.
    veil(m.echoVeil, { solid: 0.35 }, (t, i, p) => { const s = 0.15 + i * 0.17; p.at(-dx * s, 0.045, -dz * s - 0.03 - i * 0.02).size(1 - i * 0.02).ink(i % 2 ? '#2f98e8' : '#5cbcf8').fade((1.15 - i * 0.20) * ghost(t, 0.02 + i * 0.025, 0.55)) }, { count: 5, order: 3 }),
    veil(m.dashVeil, { solid: 0.55 }, (t, i, p) => {
      const when = 0.44 * chance(i, 1), u = ramp(t, when, when + 0.22), s = lerp(-1.1, reach, u), side = spread(i, 2) * 0.46, y = 0.06 + 1.05 * chance(i, 3)
      if (u > 0 && u < 1) p.at(dx * s - dz * side, y, dz * s + dx * side + (dx ? 0.1 : 0)).aim(dx, 0, dz).size(0.75 + 1.1 * chance(i, 4), 0.30 + 0.62 * chance(i, 5), 1).ink(['#ffffff', '#6fd0ff', '#ffd24a'][i % 3]!).fade(2.0 * Math.sin(Math.PI * u))
    }, { count: 34, order: 8 }),
    // El aire que rompe al arrancar, en aros que se abren por el camino.
    veil(m.hoopVeil, { solid: 0.5, grain: [8, 1], bite: 0.35 }, (t, i, p) => { const when = 0.04 + i * 0.07, u = ramp(t, when, when + 0.40), s = 0.30 + i * reach * 0.26; if (u > 0 && u < 1) p.at(dx * s, MID, dz * s).aim(dx, 0, dz).size(0.22 + (0.62 - i * 0.10) * out(u)).ink('#e4f6ff').fade(1.9 * Math.pow(1 - u, 1.3)) }, { count: 4, order: 7 }),
    cloud('dust', { count: 12, from: 0, until: 0.22, life: 0.62, size: [0.22, 0.74], inks: ['#b8a888', '#948468', '#d6cab2'], alpha: 0.75, start: (i) => [-dx * 0.20 - dz * spread(i, 6) * 0.26, 0.08, -dz * 0.16 + dx * spread(i, 6) * 0.26], go: (i) => [-dx * (0.45 + 0.6 * chance(i, 7)) + spread(i, 8) * 0.14, 0.12 + 0.20 * chance(i, 9), -dz * (0.45 + 0.6 * chance(i, 7))] }),
    sparks({ count: 40, from: 0, until: 0.30, life: 0.46, inks: ['#ffffff', '#a8e6ff', '#ffe890'], alpha: 2.1, solid: 0.4, start: (i) => [-dz * spread(i, 10) * 0.34, 0.06 + 0.9 * chance(i, 11), dx * spread(i, 10) * 0.34 + 0.05], go: (i) => [-dx * (0.9 + 1.0 * chance(i, 12)), 0.18 * spread(i, 13), -dz * (0.9 + 1.0 * chance(i, 12))], wide: 0.016, long: 0.070, order: 8 }),
    lamp('#a8e4ff', 2.2, (t) => 1.1 * hold(t, 0, 0.05, 0.12, 0.45)),
  ]
}

/** Sale disparada nada más pisar la mesa: el rastro de la carrera se queda en la losa y el polvo la persigue. */
const impulse = ({ dx, dz, far }: TraitCue): readonly Part[] => {
  const pass = (s: number) => IMPULSE_STOP * soft(s), steps = Math.max(5, Math.round(far * 4))
  const wake = (i: number) => (i + 0.5) / steps
  return [
    veil(m.echoVeil, { solid: 0.35 }, (t, i, p) => { const s = 0.06 + i * 0.19, when = pass(s); p.at(dx * far * s, 0.045, dz * far * s - 0.02).size(1).ink(i % 2 ? '#ff8a24' : '#ffb64c').fade(1.15 * ghost(t, when + 0.03, 0.42)) }, { count: 5, order: 3 }),
    // Surcos de la carrera, encendidos mientras está caliente.
    veil(v.stripVeil, { solid: 0.75, grain: [3, 9], drift: [0, -2], bite: 0.35 }, (t, i, p) => { const side = (i ? 1 : -1) * 0.16, s = ramp(t, 0.02, IMPULSE_STOP); if (s > 0.02) p.at(dx * far * s * 0.5 - dz * side, 0.014, dz * far * s * 0.5 + dx * side).turn(Math.atan2(-dz, dx)).size((far * s) / 8.4, 1, 0.15).ink('#ff6a10').fade(2.6 * (1 - soft(ramp(t, 0.5, 1.15)))) }, { count: 2, order: 3 }),
    cloud('dust', { count: steps * 2, from: 0, until: 1, life: 0.66, born: (i) => pass(wake(i % steps)) + 0.01, size: [0.24, 0.86], inks: ['#a8926c', '#7c6a4c', '#c8b896'], alpha: 1, start: (i) => { const s = wake(i % steps) * far, side = spread(i, 1) * 0.22; return [dx * s - dz * side, 0.06, dz * s + dx * side] }, go: (i) => [-dx * 0.34 + spread(i, 2) * 0.24, 0.14 + 0.24 * chance(i, 3), -dz * 0.34 + spread(i, 4) * 0.18] }),
    scatter(prop.stoneModel, 12, { at: 0.03, size: 0.040, reach: 0.55, leap: 0.72, gone: 1.0, from: [0.16, 0.05, 0.14], lean: [-dx * 1.1, -dz * 1.1] }),
    veil(m.dashVeil, { solid: 0.55 }, (t, i, p) => {
      const when = 0.02 + (IMPULSE_STOP - 0.10) * chance(i, 5), u = ramp(t, when, when + 0.20), s = lerp(-0.3, 0.7, u) + far * soft(ramp(when, 0, IMPULSE_STOP)), side = spread(i, 6) * 0.44
      if (u > 0 && u < 1) p.at(dx * s - dz * side, 0.05 + 0.95 * chance(i, 7), dz * s + dx * side + 0.05).aim(dx, 0, dz).size(0.55 + 0.6 * chance(i, 8), 0.40 + 0.62 * chance(i, 9), 1).ink(['#ffffff', '#ffb648', '#ff8a24'][i % 3]!).fade(2.0 * Math.sin(Math.PI * u))
    }, { count: 30, order: 8 }),
    sparks({ count: 46, from: 0, until: 1, born: (i) => pass(i / 46), life: 0.44, inks: ['#fff0c4', '#ffbe50', '#ff8a24'], alpha: 2.1, solid: 0.45, start: (i) => { const s = (i / 46) * far, side = (i % 2 ? 1 : -1) * 0.16; return [dx * s - dz * side, 0.03, dz * s + dx * side] }, go: (i) => [-dx * (0.5 + 0.7 * chance(i, 10)), 0.30 + 0.45 * chance(i, 11), -dz * (0.5 + 0.7 * chance(i, 10))], pull: 1.2, wide: 0.017, long: 0.060, order: 8 }),
    flash(0.02, 0.7, '#ffe2a0', { y: 0.20, alpha: 1.0 }),
    dust(['#b8a888', '#8c7c60', '#d6cab2'], { count: 9, at: IMPULSE_STOP, reach: 0.55, alpha: 0.8, size: 0.62, x: dx * far, z: dz * far }),
  ]
}

const TRAITS: Readonly<Record<TraitKind, (cue: TraitCue) => readonly Part[]>> = { pierce, lifelink, stun, guard, shield, swift, impulse }
export const traitParts = (kind: TraitKind, cue: TraitCue): readonly Part[] => TRAITS[kind](cue)
export const TRAIT_KINDS = Object.keys(TRAITS) as readonly TraitKind[]
