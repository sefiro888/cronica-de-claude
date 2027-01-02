import type { BufferGeometry } from 'three'
import type { FactionId } from '../game'
import * as prop from './arrivalModels'
import type { Matter, MatterOptions } from './arrivalMatter'
import { into, lerp, out, ramp, soft, spring, swell } from './arrivalMotion'
import { around, chance, cloud, dust, flash, gloom, hold, lamp, litCard, solid, sparks, spread, TAU, veil, wave, type Part } from './arrivalStage'
import * as v from './arrivalVeils'
import * as m from './momentModels'
import { SPELL_INSCRIPTIONS } from './spellScene'

/**
 * Los hechizos que no pegan: curar, proteger, dar fuerza, mover, esconder y
 * robar; y tres que pegan a su manera (cohetes, el peaje contra el Nexo y el
 * empujón). Antes eran una columna blanca y unos aros, iguales para los treinta
 * pueblos, y sobre el mármol no se veían: el propietario los marcó «mejorar»
 * (2 ene.). Cada uno cuenta lo que hace y trae lo de su pueblo: hojas en el
 * Bosque, monedas en los Corsarios, peces en la Marea.
 *
 * La carta está de pie en el origen y +Z es quien mira. El reloj acaba en
 * `ARRIVAL_END`, igual que los golpes (ver `hitScenes.ts`).
 */
export type AidKind = 'mend' | 'ward' | 'might' | 'stride' | 'mist' | 'gift'
export interface AidCue {
  readonly people: FactionId
  /** Sobre un Nexo no hay carta que iluminar. */
  readonly nexus: boolean
  /** De dónde viene el hechizo y a cuánto, en la mesa de quien mira. Cero: sale de ahí mismo. */
  readonly dx: number; readonly dz: number; readonly far: number
  /** Hacia dónde avanza quien lo lanza: por ahí corren las flechas. */
  readonly way: number
  /** A muchas a la vez: cada una lleva menos piezas, o la mesa entera daba un tirón. */
  readonly many: boolean
}

type Spot3 = readonly [x: number, y: number, z: number]
type Bit = readonly [model: () => BufferGeometry, matter: Matter, size: number, made?: MatterOptions]

// --- Lo de cada pueblo -------------------------------------------------------

const leaf: Bit = [prop.leafModel, 'leaf', 0.62]
const coin: Bit = [prop.coinModel, 'gold', 0.80]
const feather = (model: () => BufferGeometry): Bit => [model, 'feather', 0.26]
const shardOf = (matter: Matter, size = 0.55, made?: MatterOptions): Bit => [prop.iceShardModel, matter, size, made]
/** Lo que trae el aire de cada pueblo cuando ayuda a los suyos. */
const BITS: Readonly<Record<FactionId, Bit>> = {
  fury: [prop.slagModel, 'basalt', 0.042, { veinsBurn: 1, tweak: { cracks: [1.25, 0.16, 0.9, '#050404', 0.7] } }],
  arcane: shardOf('crystal', 0.55, { tweak: { clear: 0.8, own: 0.5 } }), nature: leaf, order: feather(prop.whiteFeather), shadow: feather(prop.blackFeather),
  void: [prop.slagModel, 'ink', 0.044, { tweak: { rim: 1.4, own: 0.5 } }], duna: [prop.scarabModel, 'gold', 0.62], fimbul: shardOf('ice', 0.62),
  samsara: [prop.petalModel, 'petal', 0.34], jade: [prop.blossomModel, 'petal', 1.5], olimpo: [prop.leafModel, 'gold', 0.58],
  sol: [prop.marigoldModel, 'petal', 1.7], bestiario: [prop.splinterModel, 'bone', 0.050], plaga: [m.bubbleModel, 'flesh', 0.040],
  marea: [prop.fishModel, 'scales', 0.46], forja: [prop.gearModel, 'brass', 0.17], goblins: [prop.nutModel, 'brass', 0.72],
  tercios: shardOf('steel', 0.46), corsarios: coin, hongos: [prop.mushroomModel, 'flesh', 0.12], enanos: [prop.slagModel, 'gold', 0.036],
  centauros: [prop.grassModel, 'leaf', 0.16], minotauros: [prop.brickModel, 'brick', 0.26], orcos: [prop.splinterModel, 'bone', 0.056],
  kalevala: feather(prop.whiteFeather), colosos: [prop.leafModel, 'leaf', 0.80], alba: [m.starModel, 'gold', 0.55],
  grillete: [prop.linkModel, 'iron', 0.72], genios: coin, licantropos: shardOf('steel', 0.50, { tweak: { rim: 0.9, own: 0.5 } }),
}
/** Con qué se protege: la mayoría levanta losas con runas; otros, lo que tienen a mano. */
type Ward = readonly [model: () => BufferGeometry, matter: Matter, size: number, rune: boolean]
const STONE: Ward = [m.wardStoneModel, 'granite', 1, true]
const SHIELD: Ward = [m.shieldModel, 'steel', 0.72, false]
const WARDS: Readonly<Partial<Record<FactionId, Ward>>> = {
  hongos: [prop.mushroomModel, 'flesh', 0.56, false], fimbul: [m.spikeModel, 'ice', 1.15, false], kalevala: [m.spikeModel, 'ice', 1.10, false],
  arcane: [m.spikeModel, 'crystal', 1.15, false], void: [m.spikeModel, 'ink', 1.15, false], order: SHIELD, alba: SHIELD, tercios: SHIELD,
  olimpo: [m.wardStoneModel, 'marble', 1, true], duna: [m.wardStoneModel, 'limestone', 1, true], sol: [m.wardStoneModel, 'limestone', 1, true],
  nature: [m.wardStoneModel, 'bark', 1, true], colosos: [m.wardStoneModel, 'bark', 1, true], forja: [m.wardStoneModel, 'iron', 1, true], grillete: [m.wardStoneModel, 'iron', 1, true],
  orcos: [m.wardStoneModel, 'wood', 1, true], minotauros: [m.wardStoneModel, 'brick', 1, true],
}
/** La tinta honda se ve sobre el mármol y la clara sobre lo oscuro: siempre van las dos. */
const inksOf = (people: FactionId): readonly [deep: string, light: string] => [SPELL_INSCRIPTIONS[people][0], SPELL_INSCRIPTIONS[people][1]]

// --- Piezas que comparten ------------------------------------------------------

/** Cuándo llega lo que viene del Nexo. */
const COME = 0.24
/** El hechizo sale del Nexo en un arco de luz y se mete en la carta. */
const comet = ({ dx, dz, far, people, many }: AidCue): readonly Part[] => {
  if (far < 0.4) return []
  const [deep, light] = inksOf(people), tail = many ? 12 : 20, high = 0.55 + far * 0.13
  const at = (u: number, i: number): Spot3 => { const away = far * (1 - u), bow = Math.sin(Math.PI * u), side = bow * 0.22 * (i ? 1 : -1); return [dx * away - dz * side, lerp(0.4, 0.55, u) + high * bow, dz * away + dx * side] }
  return [
    veil(v.puffVeil, { solid: 0.55, puff: true }, (t, n, p) => {
      const i = n % 2, k = Math.floor(n / 2), head = (t / COME) * 1.35, u = head - k * 0.018 * (1 + far * 0.05)
      if (u > 0 && u < 1) p.at(...at(soft(u), i)).face().size((k ? 0.20 : 0.34) * (1 - k / tail)).ink(k < 2 ? light : deep).fade(1.5 * (1 - k / tail))
    }, { count: 2 * tail, order: 8 }),
    sparks({ count: many ? 16 : 34, from: 0.01, until: COME, life: 0.46, inks: [light, deep, '#ffffff'], alpha: 2, solid: 0.45, start: (i, _cue, birth) => at(soft(birth / COME), i % 2), go: (i) => [spread(i, 1) * 0.22, 0.10 * spread(i, 2), spread(i, 3) * 0.22], pull: 0.35, wide: 0.020, long: 0.030, order: 8 }),
  ]
}
/** Lo suyo sube dando vueltas a la carta y pasa por detrás. */
const whirl = ({ people, nexus, many }: AidCue, { count = 15, from = 0.12, until = 0.78, wide = 0.60 }: { readonly count?: number; readonly from?: number; readonly until?: number; readonly wide?: number } = {}): Part => {
  const [model, matter, size, made] = BITS[people], all = many ? Math.ceil(count * 0.55) : count, tall = nexus ? 0.95 : 1.25
  return solid(model, matter, (t, i, p) => {
    const birth = lerp(from, until, i / all), u = ramp(t, birth, birth + 0.74 + 0.16 * chance(i, 11))
    if (u <= 0 || u >= 1) return
    const a = i * 2.39996 + u * TAU * 1.15, r = lerp(wide, wide * 0.62, u) * (0.88 + 0.24 * chance(i, 12))
    p.at(Math.cos(a) * r, 0.06 + tall * out(u) * (0.75 + 0.4 * chance(i, 13)), Math.sin(a) * r * 0.9).turn(-(a + Math.PI / 2), 0.5 * Math.sin(u * 9 + i), 0.35 * Math.sin(u * 7 + i * 2)).size(size * (0.75 + 0.5 * chance(i, 14)) * Math.min(1, u * 7, (1 - u) * 4))
  }, { count: all, made, shade: false })
}
/** Motas de luz que suben con ello. */
const motes = ({ people, many }: AidCue, from: number, until: number): Part => {
  const [deep, light] = inksOf(people)
  return sparks({ count: many ? 20 : 46, from, until, life: 0.80, inks: [light, deep, '#ffffff'], alpha: 1.9, solid: 0.45, start: (i) => { const [x, z] = around(i, 0.20 + 0.36 * chance(i, 15)); return [x, 0.04 + 0.35 * chance(i, 16), z * 0.9] }, go: (i) => [spread(i, 17) * 0.12, 0.55 + 0.75 * chance(i, 18), spread(i, 19) * 0.12], wide: 0.022, long: 0.026, order: 9 })
}
const glow = (cue: AidCue, size: number, bright: number): readonly Part[] => {
  const [deep, light] = inksOf(cue.people)
  // En el Nexo todo va casi al doble de grande: con la misma luz salía un disco amarillo de borde marcado.
  return [lamp(deep, size, (t) => bright * (cue.nexus ? 0.42 : 1) * hold(t, 0.12, 0.34, 0.85, 1.5)), ...(cue.nexus ? [] : [litCard(light, 'below', (t) => 0.75 * bright * hold(t, 0.16, 0.36, 0.75, 1.35))])]
}

// --- Curar -----------------------------------------------------------------------

/** Una flor de luz se abre en la losa y dos cintas suben abrazando la carta con lo de su pueblo. */
const mend = (cue: AidCue): readonly Part[] => {
  const [deep, light] = inksOf(cue.people)
  return [
    ...comet(cue),
    veil(m.bloomVeil, { solid: 0.70, grain: [5, 5], drift: [0, -0.5], bite: 0.25 }, (t, i, p) => p.at(0, 0.014 + i * 0.006, 0).turn(t * (i ? -0.9 : 0.6) + i * 0.5).size((i ? 0.66 : 1.02) * spring(ramp(t, 0.14 + i * 0.06, 0.48 + i * 0.06)) * (1 + 0.10 * soft(ramp(t, 1.0, 1.6)))).ink(i ? light : deep).fade(1.7 * hold(t, 0.14, 0.26, 0.95, 1.55)), { count: 2, order: 4 }),
    veil(m.ribbonVeil, { solid: 0.68, grain: [14, 1], drift: [-2.2, 0], bite: 0.30 }, (t, i, p) => p.at(0, 0.02 + 0.12 * ramp(t, 0.2, 1.5), 0).turn(-t * 2.6 + i * Math.PI * (i > 1 ? 0.5 : 1)).size(i > 1 ? 1.22 : 1, i > 1 ? 0.82 : 1, i > 1 ? 1.22 : 1).ink(i % 2 ? light : deep).fade((i > 1 ? 1.2 : 2.0) * hold(t, 0.16, 0.30, 0.85, 1.40)), { count: cue.many ? 2 : 4, order: 7, reveal: (t) => ramp(t, 0.16, 0.74) * 1.3 }),
    whirl(cue),
    motes(cue, 0.18, 0.95),
    // El latido de la herida al cerrarse.
    veil(m.hoopVeil, { solid: 0.55, grain: [9, 1], bite: 0.25 }, (t, i, p) => { const at = 0.58 + i * 0.20, u = ramp(t, at, at + 0.46); if (u > 0 && u < 1) p.at(0, 0.56, 0.16).turn(Math.PI / 2).size(lerp(0.12, 0.74, out(u))).ink(i ? light : deep).fade(1.7 * Math.pow(1 - u, 1.3)) }, { count: cue.nexus ? 0 : 2, order: 8 }),
    wave(light, { at: 0.20, reach: 1.15, alpha: 0.85, count: cue.many ? 1 : 2, gap: 0.24 }),
    ...glow(cue, 2.6, 1.0),
  ]
}

// --- Proteger ---------------------------------------------------------------------

/** La muralla se levanta a su alrededor pieza a pieza, arden las letras y una cúpula la cierra. */
const ward = (cue: AidCue): readonly Part[] => {
  const [deep, light] = inksOf(cue.people), [model, matter, size, rune] = WARDS[cue.people] ?? STONE, count = cue.many ? 5 : 7
  // Herradura abierta hacia quien mira: por delante solo asoman, o tapaban la carta que protegen.
  const stand = (t: number, i: number) => {
    const a = -Math.PI * 1.5 + ((i + 0.5) / count) * TAU, front = Math.max(0, Math.sin(a)), late = Math.abs(i - (count - 1) / 2) * 0.035
    const up = spring(ramp(t, 0.16 + late, 0.34 + late)) * (1 - into(ramp(t, 1.12 + late, 1.48 + late)))
    return { x: Math.cos(a) * 0.60, z: Math.sin(a) * 0.52, yaw: Math.atan2(Math.cos(a) * 0.60, Math.sin(a) * 0.52), low: front * 0.34, up, late }
  }
  const sole = model === m.spikeModel ? 0.30 : 0
  return [
    ...comet(cue),
    solid(model, matter, (t, i, p) => { const { x, z, yaw, low, up } = stand(t, i); if (up > 0.02) p.at(x, lerp(-0.72, sole * size - low * size, up), z).turn(yaw, rune ? 0 : 0.10 * spread(i, 21), rune ? 0 : 0.10 * spread(i, 22)).size(size * (0.92 + 0.16 * chance(i, 23))) }, { count, made: { along: 'y', tweak: { own: 0.42, rim: 0.45 } } }),
    // Las letras prenden una detrás de otra y laten con el hechizo.
    ...(rune ? [veil(m.wardRuneVeil, { solid: 0.35 }, (t, i, p) => { const { x, z, yaw, low, up, late } = stand(t, i); p.at(x, lerp(-0.72, -low, up), z).turn(yaw).size(1.05).ink(i % 2 ? light : deep).fade(2.3 * hold(t, 0.34 + late, 0.44 + late, 1.0, 1.30) * (0.8 + 0.2 * Math.sin(t * 16 + i))) }, { count, order: 7 })] : []),
    ...(cue.many ? [] : [dust(['#a89878', '#86795f', '#cbbfa6'], { count: 12, at: 0.20, reach: 0.62, alpha: 0.75, size: 0.52 })]),
    // Dos anillos suben y bajan cerrando el hueco entre las piezas.
    veil(v.ringVeil, { solid: 0.60, grain: [9, 2], drift: [0.8, 0], bite: 0.35 }, (t, i, p) => p.at(0, 0.05 + (i ? 0.62 : 0.20) * out(ramp(t, 0.36, 0.72)), 0).turn(t * (i ? -2 : 2)).size(0.70).ink(i ? light : deep).fade(1.5 * hold(t, 0.34, 0.50, 0.95, 1.40)), { count: 2, order: 6 }),
    ...(cue.nexus ? [] : [veil(m.honeyVeil, { solid: 0.55 }, (t, _i, p) => p.at(0, 0.55, 0.16).size(1.02).ink(light).fade(1.25 * (1 - soft(ramp(t, 0.70, 1.15)))), { order: 8, reveal: (t) => ramp(t, 0.40, 0.70) * 1.25 })]),
    whirl(cue, { count: 9, from: 0.34, until: 0.70, wide: 0.50 }),
    motes(cue, 0.34, 0.95),
    wave(deep, { at: 0.34, reach: 1.1, alpha: 0.9 }),
    ...glow(cue, 2.6, 0.9),
  ]
}

// --- Dar fuerza -------------------------------------------------------------------

/** Ocho filos suben del suelo, forman corona y se clavan de golpe en la carta, que revienta en luz. */
const might = (cue: AidCue): readonly Part[] => {
  const [deep, light] = inksOf(cue.people), count = cue.many ? 5 : 8, strike = 0.62
  return [
    ...comet(cue),
    solid(m.sliverModel, 'steel', (t, i, p) => {
      const late = i * 0.018, up = out(ramp(t, 0.14 + late, 0.42 + late)), close = into(ramp(t, strike - 0.10, strike)), a = (i / count) * TAU + t * 2.2, r = 0.62 * (1 - 0.72 * close)
      if (up < 0.02 || t > strike) return
      p.at(Math.cos(a) * r, lerp(-0.30, 0.66, up) + 0.16 * close, Math.sin(a) * r * 0.85).aim(-Math.cos(a) * close * 0.9, 1 - 1.2 * close, -Math.sin(a) * close * 0.9, t * 6).size(0.52 * up, 0.52, 0.52)
    }, { count, made: { tweak: { rim: 1.1, own: 0.55 } } }),
    // Cada filo deja su raya de luz al subir.
    veil(m.dashVeil, { solid: 0.5 }, (t, i, p) => { const late = i * 0.018, u = ramp(t, 0.16 + late, 0.56 + late), a = (i / count) * TAU + t * 2.2; if (u > 0 && u < 1) p.at(Math.cos(a) * 0.62, 0.36 * out(u), Math.sin(a) * 0.53).aim(0, 1, 0).size(0.9, 2.2, 1).ink(i % 2 ? light : deep).fade(1.9 * Math.sin(Math.PI * u)) }, { count, order: 7 }),
    veil(v.sunRayVeil, { solid: 0.55 }, (t, i, p) => { const u = ramp(t, strike, strike + 0.58); if (u > 0 && u < 1) p.at(0, 0.60, -0.26).face(t * (i ? -0.7 : 0.9)).size((i ? 0.44 : 0.62) * (0.5 + 0.6 * out(u))).ink(i ? '#ffffff' : light).fade(1.5 * Math.pow(1 - u, 1.1)) }, { count: cue.nexus ? 1 : 2, order: 2 }),
    veil(m.burstVeil, { solid: 0.7 }, (t, i, p) => { const u = ramp(t, strike, strike + 0.28 + i * 0.06); if (u > 0 && u < 1) p.at(0, 0.58, 0.24 + i * 0.03).face(i * 0.6).size((i ? 0.5 : 0.95) * (0.45 + 0.8 * out(u))).fade((i ? 2.4 : 1.5) * Math.pow(1 - u, 1.1)) }, { count: 2, order: 9 }),
    sparks({ count: cue.many ? 22 : 54, from: strike, until: strike + 0.05, life: 0.70, inks: [light, '#ffffff', deep], alpha: 2.2, solid: 0.5, start: () => [0, 0.58, 0.22], go: (i) => { const a = i * 2.39996, k = 0.5 + 0.9 * chance(i, 24); return [Math.cos(a) * k, Math.sin(a) * k * 0.8 + 0.25, 0.25] }, pull: 1.0, wide: 0.020, long: 0.060, order: 9 }),
    whirl(cue, { count: 10, from: 0.10, until: 0.46 }),
    motes(cue, 0.60, 1.10),
    wave(deep, { at: strike, reach: 1.25, alpha: 1.0 }),
    ...glow(cue, 2.6, 1.0),
  ]
}

// --- Mover ------------------------------------------------------------------------

/** El suelo se enciende en flechas que corren hacia delante y el aire levanta la carta: otra vez en marcha. */
const stride = (cue: AidCue): readonly Part[] => {
  const [deep, light] = inksOf(cue.people), { way, many } = cue, marks = 5, turn = way < 0 ? 0 : Math.PI
  return [
    ...comet(cue),
    // Cinco flechas que se encienden en carrera, dos vueltas. Salen de delante: por detrás las tapaba la propia carta.
    veil(m.chevronVeil, { solid: 0.80, grain: [9, 9], bite: 0.15 }, (t, n, p) => {
      const i = n % marks, lap = Math.floor(n / marks), at = 0.20 + i * 0.075 + lap * 0.44, u = ramp(t, at, at + 0.48)
      if (u > 0 && u < 1) p.at(0, 0.022 + lap * 0.004, way * (-0.78 + i * 0.44 + 0.06 * u)).turn(turn).size(1.50, 1, 1.35).ink(deep).fade(2.6 * Math.sin(Math.PI * Math.pow(u, 0.6)))
    }, { count: marks * 2, order: 5 }),
    // El filo claro de cada flecha, un punto más adelante: sin él, sobre una mesa oscura se perdían.
    veil(m.chevronVeil, { solid: 0.55 }, (t, n, p) => {
      const i = n % marks, lap = Math.floor(n / marks), at = 0.23 + i * 0.075 + lap * 0.44, u = ramp(t, at, at + 0.36)
      if (u > 0 && u < 1) p.at(0, 0.030 + lap * 0.004, way * (-0.72 + i * 0.44 + 0.08 * u)).turn(turn).size(1.02, 1, 0.80).ink(light).fade(2.0 * Math.sin(Math.PI * Math.pow(u, 0.6)))
    }, { count: marks * 2, order: 5 }),
    // Un remolino a los pies que la aligera.
    veil(v.gustVeil, { solid: 0.55, grain: [7, 2], drift: [3.2, 0], bite: 0.5 }, (t, i, p) => p.at(0, 0.03 + i * 0.05, 0).turn(t * (i ? 7 : -6) + i * 2).size(1.15 + 0.25 * i, 0.85 - 0.25 * i, 1.15 + 0.25 * i).ink(i ? light : deep).fade(1.5 * hold(t, 0.14, 0.32, 0.80, 1.25)), { count: 2, order: 6 }),
    veil(v.ringVeil, { solid: 0.6, grain: [7, 2], drift: [1.4, 0], bite: 0.3 }, (t, i, p) => { const at = 0.20 + i * 0.16, u = ramp(t, at, at + 0.62); if (u > 0 && u < 1) p.at(0, 0.04 + 1.05 * soft(u), 0).turn(t * 4 + i).size(0.62 - 0.10 * u).ink(i % 2 ? light : deep).fade(1.7 * Math.sin(Math.PI * u)) }, { count: many ? 2 : 3, order: 6 }),
    veil(m.dashVeil, { solid: 0.55 }, (t, i, p) => {
      const at = 0.20 + 0.62 * chance(i, 31), u = ramp(t, at, at + 0.26), s = lerp(-0.5, 1.5, u)
      if (u > 0 && u < 1) p.at(spread(i, 32) * 0.50, 0.06 + 0.85 * chance(i, 33), way * s).aim(0, 0.05, way).size(0.55 + 0.6 * chance(i, 34), 0.7, 1).ink([light, '#ffffff', deep][i % 3]!).fade(1.9 * Math.sin(Math.PI * u))
    }, { count: many ? 9 : 22, order: 8 }),
    // Estrellas que se colocan en fila y la llaman.
    veil(v.twinkleVeil, { solid: 0.3 }, (t, i, p) => { const at = 0.16 + i * 0.07, u = ramp(t, at, at + 0.52), a = i * 1.9; if (u > 0 && u < 1) p.at(Math.cos(a) * 0.58, 0.35 + 0.85 * chance(i, 35), 0.14 + Math.sin(a) * 0.34).face(u * 1.2).size(0.48 * Math.sin(Math.PI * u)).ink(i % 2 ? light : '#ffffff').fade(2.2) }, { count: many ? 5 : 10, order: 9 }),
    whirl(cue, { count: 12, from: 0.12, until: 0.58 }),
    ...(many ? [] : [dust(['#b8a888', '#8c7c60', '#d6cab2'], { count: 10, at: 0.20, reach: 0.60, alpha: 0.6, size: 0.55 })]),
    wave(light, { at: 0.18, reach: 1.1, alpha: 0.9 }),
    ...glow(cue, 2.4, 0.9),
  ]
}

// --- Esconder ----------------------------------------------------------------------

/** La bruma entra rodando por la losa, la envuelve y dentro solo se ve el farol. */
const mist = (cue: AidCue): readonly Part[] => {
  const [, light] = inksOf(cue.people), { many, way } = cue
  const inks = ['#a9c4c2', '#8aa9a9', '#cfe0dd', '#6f9090']
  return [
    ...comet(cue),
    gloom('#16302f', 2.3, (t) => 0.55 * hold(t, 0.06, 0.35, 0.95, 1.55)),
    // Baja y espesa por detrás y a los lados; por delante, a jirones, para que la carta se siga leyendo.
    cloud('smoke', { count: many ? 12 : 20, from: 0.04, until: 0.62, life: 0.86, size: [0.34, 1.10], inks, alpha: 0.95, order: 3, start: (i) => { const a = Math.PI + (i / 20) * Math.PI + 0.2 * spread(i, 41); return [Math.cos(a) * 0.86, 0.12 + 0.16 * chance(i, 42), Math.sin(a) * 0.52] }, go: (i) => { const a = Math.PI + (i / 20) * Math.PI; return [-Math.cos(a) * 0.55, 0.22 + 0.34 * chance(i, 43), 0.16 + 0.12 * chance(i, 44)] } }),
    cloud('smoke', { count: many ? 6 : 12, from: 0.16, until: 0.80, life: 0.80, size: [0.26, 0.74], inks, alpha: 0.72, order: 8, start: (i) => [(i % 2 ? 1 : -1) * (0.72 + 0.2 * chance(i, 45)), 0.07, 0.34 + 0.12 * chance(i, 46)], go: (i) => [(i % 2 ? -1 : 1) * (0.50 + 0.3 * chance(i, 47)), 0.06 + 0.10 * chance(i, 48), 0.02] }),
    // El farol de quien la guía: se balancea dentro de la niebla.
    veil(v.puffVeil, { solid: 0.25, puff: true }, (t, i, p) => { const s = Math.sin(t * 5.4) * 0.18; p.at(0.36 + s, 0.62 + 0.05 * Math.cos(t * 5.4), 0.20).face().size(i ? 0.20 : 0.86).ink(i ? '#fff2c0' : '#ffb84c').fade((i ? 1.9 : 0.75) * hold(t, 0.22, 0.42, 0.95, 1.40)) }, { count: 2, order: 9 }),
    // Por dónde puede escabullirse.
    veil(m.chevronVeil, { solid: 0.75, grain: [9, 9], bite: 0.2 }, (t, i, p) => { const at = 0.46 + i * 0.11, u = ramp(t, at, at + 0.62); if (u > 0 && u < 1) p.at(0, 0.03, way * (0.44 + i * 0.25)).turn(way < 0 ? 0 : Math.PI).size(1.2 - i * 0.12, 1, 1.1).ink(i % 2 ? light : '#1f8f7c').fade(2.1 * Math.sin(Math.PI * Math.pow(u, 0.6))) }, { count: 3, order: 9 }),
    whirl(cue, { count: 8, from: 0.30, until: 0.70, wide: 0.52 }),
    motes(cue, 0.30, 0.90),
    lamp('#ffca70', 1.9, (t) => 0.8 * hold(t, 0.24, 0.45, 0.95, 1.45), { x: 0.3, z: 0.3 }),
  ]
}

// --- Cualquier otra ayuda ------------------------------------------------------------

/** Una bendición sin más: baja luz, lo de su pueblo la rodea y su sello queda un momento en la losa. */
const gift = (cue: AidCue): readonly Part[] => {
  const [deep, light] = inksOf(cue.people)
  return [
    ...comet(cue),
    veil(m.sigilVeil, { solid: 0.70, grain: [4, 2], drift: [0.8, 0], bite: 0.2 }, (t, _i, p) => p.at(0, 0.02, 0).turn(0, -Math.PI / 2, t * 0.8).size(0.86 * out(ramp(t, 0.14, 0.44))).ink(deep).fade(1.9 * hold(t, 0.14, 0.26, 0.90, 1.45)), { order: 4, reveal: (t) => ramp(t, 0.12, 0.60) * 1.2 }),
    veil(v.ringVeil, { solid: 0.6, grain: [8, 2], drift: [1.0, 0], bite: 0.3 }, (t, i, p) => { const at = 0.24 + i * 0.18, u = ramp(t, at, at + 0.74); if (u > 0 && u < 1) p.at(0, lerp(1.15, 0.06, soft(u)), 0).turn(t * 3 + i).size(0.56 + 0.10 * Math.sin(Math.PI * u)).ink(i % 2 ? light : deep).fade(1.8 * Math.sin(Math.PI * u)) }, { count: cue.many ? 2 : 3, order: 6 }),
    veil(v.twinkleVeil, { solid: 0.3 }, (t, i, p) => { const at = 0.22 + i * 0.08, u = ramp(t, at, at + 0.50), a = i * 2.4; if (u > 0 && u < 1) p.at(Math.cos(a) * 0.52, 0.25 + 0.90 * chance(i, 51), 0.14 + Math.sin(a) * 0.32).face(u * 1.3).size(0.46 * Math.sin(Math.PI * u)).ink(i % 2 ? light : '#ffffff').fade(2.2) }, { count: cue.many ? 5 : 10, order: 9 }),
    whirl(cue, { count: 14 }),
    motes(cue, 0.18, 1.0),
    wave(light, { at: 0.22, reach: 1.15, alpha: 0.9, count: cue.many ? 1 : 2, gap: 0.22 }),
    ...glow(cue, 2.6, 1.0),
  ]
}

const AIDS: Readonly<Record<AidKind, (cue: AidCue) => readonly Part[]>> = { mend, ward, might, stride, mist, gift }
export const AID_KINDS = Object.keys(AIDS) as readonly AidKind[]
export const aidParts = (kind: AidKind, cue: AidCue): readonly Part[] => AIDS[kind](cue)
export const aidRim = (people: FactionId) => SPELL_INSCRIPTIONS[people][1]

// --- Robar ---------------------------------------------------------------------------

/** Las cartas salen del Nexo, se abren en abanico y se van a la mano de su dueño; las que solo se miran, vuelven. */
export const DRAW = { up: 0.34, fan: 0.78, home: 1.28 } as const
export interface DrawnPose { readonly x: number; readonly y: number; readonly z: number; readonly roll: number; readonly spin: number; readonly size: number }
/** Dónde está cada carta, desde el Nexo. `side` es hacia dónde queda quien la roba. */
export const drawnPose = (t: number, i: number, count: number, side: 1 | -1, peek: boolean): DrawnPose | undefined => {
  const late = i * 0.05, rise = out(ramp(t, 0.06 + late, DRAW.up + late)), off = soft(ramp(t, DRAW.fan + late, DRAW.home + late))
  if (rise <= 0 || off >= 1) return undefined
  const fan = i - (count - 1) / 2, x = fan * 0.66 * rise, y = lerp(0.35, 1.72 - Math.abs(fan) * 0.10, rise) + 0.04 * Math.sin(t * 7 + i), z = -0.15 * side * rise
  const spin = (1 - rise) * TAU, roll = -fan * 0.16 * rise
  return peek
    ? { x: lerp(x, 0, off), y: lerp(y, 0.35, off) + 0.5 * Math.sin(Math.PI * off), z: lerp(z, 0, off), roll, spin: spin + off * TAU, size: lerp(0.25, 1, rise) * (1 - 0.75 * off) }
    : { x: lerp(x, fan * 0.35, off), y: lerp(y, 3.1, off), z: lerp(z, 2.9 * side, off), roll: lerp(roll, 0, off), spin, size: lerp(0.25, 1, rise) * (1 - 0.35 * off) }
}
export const drawParts = (people: FactionId, count: number, side: 1 | -1, peek: boolean): readonly Part[] => {
  const [deep, light] = inksOf(people), [model, matter, size, made] = BITS[people], tail = 14
  return [
    veil(m.sigilVeil, { solid: 0.70, grain: [4, 2], drift: [0.9, 0], bite: 0.2 }, (t, _i, p) => p.at(0, 0.03, 0).turn(0, -Math.PI / 2, -t * 1.1).size(1.15 * out(ramp(t, 0, 0.30))).ink(deep).fade(1.8 * hold(t, 0, 0.12, 0.80, 1.35)), { order: 4, reveal: (t) => ramp(t, 0, 0.45) * 1.2 }),
    // Cada carta lleva detrás una claridad y deja un hilo de luz.
    veil(v.puffVeil, { solid: 0.35, puff: true }, (t, i, p) => { const at = drawnPose(t, i, count, side, peek); if (at) p.at(at.x, at.y, at.z - 0.08 * side).face().size(1.25 * at.size, 1.55 * at.size, 1).ink(deep).fade(0.85 * Math.min(1, t * 6)) }, { count, order: 2 }),
    veil(v.puffVeil, { solid: 0.50, puff: true }, (t, n, p) => {
      const i = n % count, k = Math.floor(n / count) + 1, at = drawnPose(t - k * 0.014, i, count, side, peek)
      if (at && drawnPose(t, i, count, side, peek)) p.at(at.x, at.y - 0.30 * at.size, at.z - 0.02).face().size(0.22 * (1 - k / (tail + 1))).ink(k < 4 ? light : deep).fade(1.2 * (1 - k / (tail + 1)))
    }, { count: count * tail, order: 3 }),
    solid(model, matter, (t, i, p) => {
      const birth = 0.05 + 0.40 * (i / 22), u = ramp(t, birth, birth + 0.80)
      if (u <= 0 || u >= 1) return
      const a = i * 2.39996 + u * 4, r = 0.25 + 0.75 * out(u)
      p.at(Math.cos(a) * r * 1.15, 0.45 + 3.3 * u - 2.7 * u * u, Math.sin(a) * r * 0.7).turn(-(a + Math.PI / 2), Math.sin(u * 9 + i), Math.cos(u * 8 + i * 2)).size(size * 1.55 * (0.75 + 0.5 * chance(i, 61)) * Math.min(1, u * 7, (1 - u) * 4))
    }, { count: 22, made, shade: false }),
    sparks({ count: 54, from: 0.04, until: 0.70, life: 0.80, inks: [light, '#ffffff', deep], alpha: 2.0, solid: 0.4, start: (i) => { const [x, z] = around(i, 0.34); return [x, 0.2, z * 0.8] }, go: (i) => [spread(i, 62) * 0.7, 0.9 + 1.0 * chance(i, 63), spread(i, 64) * 0.4], pull: 0.5, wide: 0.024, long: 0.030, order: 8 }),
    veil(v.twinkleVeil, { solid: 0.3 }, (t, i, p) => { const at = drawnPose(t, i % count, count, side, peek), when = DRAW.up + i * 0.055, u = ramp(t, when, when + 0.34); if (at && u > 0 && u < 1) p.at(at.x + spread(i, 65) * 0.26, at.y + spread(i, 66) * 0.36, at.z + 0.06 * side).face(u).size(0.40 * Math.sin(Math.PI * u)).ink(i % 2 ? '#ffffff' : light).fade(2.2) }, { count: 9, order: 9 }),
    wave(light, { at: 0.04, reach: 1.5, alpha: 0.9, count: 2, gap: 0.16 }),
    lamp(deep, 3.4, (t) => 1.1 * hold(t, 0, 0.20, 0.75, 1.35)),
  ]
}

// --- Cohetes -------------------------------------------------------------------------

/** Los brazos de una palmera: repartidos por la esfera, más abiertos hacia los lados que hacia quien mira. */
const ARMS = 21
const arm = (i: number, reach: number): Spot3 => { const a = i * 2.39996, up = 1 - 2 * ((i + 0.5) / ARMS), flat = Math.sqrt(1 - up * up), k = reach * (0.86 + 0.22 * chance(i, 78)); return [Math.cos(a) * flat * k, up * k * 0.9 + 0.12, Math.sin(a) * flat * k * 0.6] }
/** Cuándo revienta cada cohete; el último, sobre la carta, justo antes de que salga su daño. */
export const ROCKETS = [0.44, 0.58, 0.80] as const
/**
 * Tres cohetes de feria salen silbando del Nexo y abren palmeras de colores;
 * el tercero baja hasta la carta. Antes eran puntos sueltos en abanico.
 */
export const fireworkParts = ({ dx, dz, far }: Pick<AidCue, 'dx' | 'dz' | 'far'>): readonly Part[] => {
  const goals: readonly Spot3[] = [[-1.10, 1.02, 0.05], [1.12, 1.22, -0.05], [0, 0.72, 0.30]]
  const SETS = [['#ff2a22', '#ffd24a', '#ff6a2a'], ['#0fb873', '#c6ff5a', '#1fd0c0'], ['#ff8a10', '#ffe06a', '#ff3a2a']] as const
  const at = (i: number, u: number): Spot3 => {
    const [gx, gy, gz] = goals[i]!, side = [-0.3, 0.3, 0][i]!, wobble = 0.05 * Math.sin(u * 26 + i * 2) * (1 - u), bow = Math.sin(Math.PI * u)
    return [lerp(dx * far + side, gx, u) + wobble, lerp(0.5, gy, u) + (i === 2 ? 1.7 : 0.5) * bow, lerp(dz * far, gz, u) + wobble]
  }
  const gone = (i: number, t: number) => ramp(t, [0, 0.07, 0.18][i]!, ROCKETS[i]!)
  const trail = (salt: number, n: number) => ({ i: n % 3, birth: (i: number) => { const u = chance(n, salt); return lerp([0, 0.07, 0.18][i]!, ROCKETS[i]!, u) } })
  return [
    solid(prop.rocketModel, 'lacquer', (t, i, p) => {
      const u = gone(i, t)
      if (u <= 0 || u >= 1) return
      const e = into(u) * 0.5 + u * 0.5, [x, y, z] = at(i, e), [nx, ny, nz] = at(i, Math.min(1, e + 0.03)), yaw = Math.atan2(nx - x, nz - z), flat = Math.hypot(nx - x, nz - z)
      // El cohete está modelado de pie: se tumba hacia donde va.
      p.at(x, y, z).turn(yaw, Math.PI / 2 - Math.atan2(ny - y, flat), 0).size(0.44)
    }, { count: 3, made: { tweak: { rough: [0.12, 0.34], rim: 0.5 } } }),
    cloud('smoke', { count: 42, from: 0, until: 1, born: (n) => { const { i, birth } = trail(71, n); return birth(i) }, life: 0.58, size: [0.10, 0.46], inks: ['#b9b2a8', '#8d877e', '#d8d2c8'], alpha: 0.70, order: 6, start: (n, _cue, birth) => at(n % 3, gone(n % 3, birth) * 0.5 + into(gone(n % 3, birth)) * 0.5), go: (n) => [spread(n, 72) * 0.16, 0.06, spread(n, 73) * 0.16] }),
    sparks({ count: 90, from: 0, until: 1, born: (n) => { const { i, birth } = trail(74, n); return birth(i) }, life: 0.34, inks: ['#fff6cc', '#ffc14a', '#ff7a1c'], alpha: 2.4, solid: 0.45, start: (n, _cue, birth) => at(n % 3, gone(n % 3, birth) * 0.5 + into(gone(n % 3, birth)) * 0.5), go: (n) => [spread(n, 75) * 0.32, -0.25 + 0.2 * spread(n, 76), spread(n, 77) * 0.32], pull: 0.5, wide: 0.020, long: 0.045, order: 8 }),
    ...ROCKETS.flatMap((when, i): readonly Part[] => {
      const [x, y, z] = goals[i]!, inks = SETS[i]!, big = i === 2 ? 1.0 : 1.25
      return [
        // La palmera: brazos largos que se abren, se doblan y caen apagándose. De día el fuego no se ve contra el
        // cielo, así que, como en una traca de verdad, cada brazo arrastra humo de su color.
        cloud('smoke', { count: 63, from: when, until: when + 0.34, life: 0.70, size: [0.09, 0.42], inks: [inks[0], inks[0], inks[2]], alpha: 0.82, order: 7, start: (n, _cue, birth) => { const [ax, ay, az] = arm(n % ARMS, big), s = ramp(birth, when, when + 0.34), far = s * (2 - s); return [x + ax * far, y + ay * far - 0.42 * s * s, z + az * far] }, go: (n) => { const [ax, ay] = arm(n % ARMS, big); return [ax * 0.14, ay * 0.06 - 0.10, 0.02] } }),
        sparks({ count: 112, from: when, until: when + 0.015, life: 0.92, inks: [inks[0], inks[1], inks[2]], alpha: 3, solid: 0.80, start: () => [x, y, z], go: (n) => { const [ax, ay, az] = n < ARMS * 4 ? arm(n % ARMS, big * (1 - 0.13 * Math.floor(n / ARMS))) : arm(n * 7 % ARMS, big * (0.35 + 0.5 * chance(n, 78))); return [ax + spread(n, 88) * 0.05, ay + spread(n, 89) * 0.05, az] }, pull: 0.90, wide: 0.034, long: 0.125, order: 9 }),
        veil(m.coldBurstVeil, { solid: 0.75 }, (t, n, p) => { const u = ramp(t, when, when + 0.30 + n * 0.06); if (u > 0 && u < 1) p.at(x, y, z + 0.06 + n * 0.02).face(n * 0.5 + i).size((n ? 0.55 : 1.05) * big * (0.4 + 0.8 * out(u))).ink(n ? '#ffffff' : inks[0]).fade((n ? 2.2 : 1.6) * Math.pow(1 - u, 1.1)) }, { count: 2, order: 9 }),
        // Chisporroteo que se queda donde acabaron las puntas.
        veil(v.twinkleVeil, { solid: 0.3 }, (t, n, p) => { const at = when + 0.34 + 0.34 * chance(n, 79 + i), u = ramp(t, at, at + 0.15), a = n * 2.39996, r = big * (0.50 + 0.45 * chance(n, 82 + i)); if (u > 0 && u < 1) p.at(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75 - 0.20, z + 0.1).face(n).size(0.40 * Math.sin(Math.PI * u)).ink(n % 2 ? inks[1] : '#ffffff').fade(2.5) }, { count: 20, order: 9 }),
        lamp(inks[0], 3.4, (t) => (t > when ? 1.5 * Math.pow(1 - ramp(t, when, when + 0.50), 2) : 0), { x: x * 0.6, z: z + 0.1 }),
      ]
    }),
    cloud('smoke', { count: 10, from: ROCKETS[2], until: ROCKETS[2] + 0.04, life: 0.70, size: [0.26, 0.92], inks: ['#9a938a', '#6e6862', '#c4bcb0'], alpha: 0.72, burns: true, start: (i) => [spread(i, 85) * 0.14, 0.62, 0.26], go: (i) => [spread(i, 86) * 0.50, 0.30 + 0.30 * chance(i, 87), 0.1] }),
  ]
}

// --- El peaje contra el Nexo ------------------------------------------------------------

/** Las ánimas del Nexo herido cruzan la mesa hasta el de quien cobra. */
export const tollParts = ({ dx, dz, far }: Pick<AidCue, 'dx' | 'dz' | 'far'>): readonly Part[] => {
  const many = 7, tail = 14, gone = (i: number) => 0.22 + i * 0.075, trip = 0.72
  const at = (u: number, i: number): Spot3 => { const sway = Math.sin(Math.PI * u), side = sway * (0.55 * spread(i, 101) + 0.16 * Math.sin(u * 11 + i * 2)); return [dx * far * u - dz * side, 0.55 + sway * (0.95 + 0.35 * chance(i, 102)) + 0.10 * Math.sin(u * 14 + i), dz * far * u + dx * side] }
  return [
    gloom('#030106', 2.9, (t) => 0.95 * hold(t, 0, 0.10, 0.80, 1.45)),
    solid(prop.inkPoolModel, 'ink', (t, _i, p) => { const wide = 0.92 * out(ramp(t, 0, 0.20)) * (1 - soft(ramp(t, 0.90, 1.40))); p.at(0, 0.012, 0).turn(0.6 + t * 0.9).size(wide, 1, wide) }, { shade: false, made: { tweak: { rim: 0.9, shine: 0.55 } } }),
    // Manos que trepan por el Nexo y aprietan.
    solid(prop.graspModel, 'ink', (t, i, p) => {
      const a = (i / 6) * TAU + 0.5, late = i * 0.022, up = spring(ramp(t, 0.04 + late, 0.24 + late)) * (1 - into(ramp(t, 0.72 + late, 1.08 + late))), grip = swell(t, 0.20, 0.74)
      if (up > 0.02) p.at(Math.cos(a) * (0.62 - 0.10 * grip), lerp(-0.80, 0.06, up), Math.sin(a) * (0.54 - 0.08 * grip)).turn(Math.atan2(-Math.cos(a), -Math.sin(a)) + Math.sin(t * 13 + i) * 0.10, 0.10 + 0.30 * grip, Math.sin(t * 9 + i * 1.7) * 0.08).size(0.95)
    }, { count: 6, made: { tweak: { rim: 1.6, own: 0.7 } } }),
    cloud('smoke', { count: 18, from: 0, until: 0.66, life: 0.74, size: [0.26, 0.98], inks: ['#1c1030', '#3a2068', '#100a1c'], alpha: 0.85, start: (i) => { const [x, z] = around(i, 0.50); return [x, 0.06, z * 0.8] }, go: (i) => [spread(i, 103) * 0.34, 0.60 + 0.60 * chance(i, 104), spread(i, 105) * 0.2] }),
    // Cada ánima: cabeza clara y una cola que ondea.
    veil(v.puffVeil, { solid: 0.55, puff: true }, (t, n, p) => {
      const i = n % many, k = Math.floor(n / many), u = ramp(t - k * 0.011, gone(i), gone(i) + trip)
      if (u <= 0 || u >= 1) return
      const e = soft(u), grow = Math.min(1, u * 6, (1 - u) * 8)
      p.at(...at(e, i)).face().size((k ? 0.30 * (1 - k / tail) : 0.34) * grow).ink(k < 2 ? '#f2e6ff' : k < 6 ? '#b07aff' : '#5a24b8').fade(1.7 * (1 - k / tail))
    }, { count: many * tail, order: 8 }),
    sparks({ count: 60, from: 0, until: 1, born: (n) => gone(n % many) + trip * chance(n, 106), life: 0.42, inks: ['#e6d2ff', '#9a5cff', '#6a2cd8'], alpha: 2.0, solid: 0.35, start: (n, _cue, birth) => at(soft(ramp(birth, gone(n % many), gone(n % many) + trip)), n % many), go: (n) => [spread(n, 107) * 0.18, -0.15 * chance(n, 108), spread(n, 109) * 0.18], wide: 0.018, long: 0.018, order: 8 }),
    flash(0.06, 1.6, '#8a4cff', { y: 0.5, alpha: 0.9 }),
    // Donde llegan, el pago se vuelve luz.
    veil(v.ringVeil, { solid: 0.6, grain: [9, 2], drift: [1.2, 0], bite: 0.3 }, (t, i, p) => { const when = 0.84 + i * 0.16, u = ramp(t, when, when + 0.50); if (u > 0 && u < 1) p.at(dx * far, 0.06 + 0.5 * i * u, dz * far).turn(t * 3).size(lerp(0.3, 1.25, out(u))).ink(i % 2 ? '#e6d2ff' : '#8a4cff').fade(1.8 * (1 - u)) }, { count: 3, order: 6 }),
    sparks({ count: 40, from: 0.84, until: 1.20, life: 0.44, inks: ['#ffffff', '#d8b8ff', '#9a5cff'], alpha: 2.0, solid: 0.35, start: (i) => { const [x, z] = around(i, 0.44); return [dx * far + x, 0.1, dz * far + z * 0.8] }, go: (i) => [0, 0.9 + 0.7 * chance(i, 110), 0], wide: 0.022, long: 0.026, order: 9 }),
  ]
}

// --- Empujar ---------------------------------------------------------------------------

/** Cuándo se para la carta empujada: quien lo use hace que coincida con su viaje. */
export const SHOVE_STOP = 0.50
/** Una ola la coge por detrás, se la lleva por la losa y rompe donde la suelta. `dx, dz` es hacia dónde se la lleva. */
export const shoveParts = ({ dx, dz, far }: Pick<AidCue, 'dx' | 'dz' | 'far'>): readonly Part[] => {
  const yaw = Math.atan2(dx, dz), run = (t: number) => far * soft(ramp(t, 0.02, SHOVE_STOP)), spot = (s: number, side = 0): readonly [number, number] => [dx * s + dz * side, dz * s - dx * side]
  const seas = ['#f4fbf9', '#d8eeea', '#e8f6f3']
  return [
    // La losa queda mojada por donde pasó y el agua se retira hacia atrás: por eso es una resaca.
    solid(prop.waterSheetModel, 'water', (t, i, p) => { const s = (i / 3) * far, when = SHOVE_STOP * (i / 4), wide = 0.62 * out(ramp(t, when, when + 0.20)) * (1 - soft(ramp(t, 0.95 + i * 0.08, 1.45 + i * 0.05))), [x, z] = spot(s - 0.35 * soft(ramp(t, 0.7, 1.5))); p.at(x, 0.006 + i * 0.002, z).turn(yaw + i).size(wide, 1, wide) }, { count: 4, shade: false }),
    solid(prop.waveModel, 'water', (t, _i, p) => {
      const up = out(ramp(t, 0, 0.14)), fall = into(ramp(t, SHOVE_STOP - 0.04, 0.74)), [x, z] = spot(run(t) - 0.34 + 0.62 * fall)
      if (t < 0.80) p.at(x, 0, z).turn(yaw).size(lerp(0.34, 0.56, up) * (1 + 0.25 * fall), Math.max(0.05, 0.80 * up * (1 - 0.85 * fall)), 0.60 * (1 + 0.5 * fall))
    }, { worn: (t) => ramp(t, 0.60, 0.80), made: { tweak: { grain: [13, 2.2, 8], tone: 0.22, clear: 0.95, cracks: undefined, flow: [0, -1.5, -0.6], own: 0.34 } } }),
    // Espuma hervida al pie y rociones que arranca el viento.
    cloud('splash', { count: 46, from: 0.02, until: SHOVE_STOP, life: 0.22, size: [0.16, 0.40], inks: seas, alpha: 0.95, start: (i, _cue, birth) => { const [x, z] = spot(run(birth) + 0.02, spread(i, 121) * 0.56); return [x, 0.07, z] }, go: (i) => [spread(i, 122) * 0.16 + dx * 0.1, 0.12 + 0.18 * chance(i, 123), spread(i, 124) * 0.12 + dz * 0.1], pull: 0.2 }),
    sparks({ count: 90, from: 0.03, until: SHOVE_STOP, life: 0.34, inks: ['#ffffff', '#bfe6e6', '#6cc4cc'], alpha: 1, solid: 0.85, start: (i, _cue, birth) => { const [x, z] = spot(run(birth) - 0.16, spread(i, 125) * 0.60); return [x, 0.35 + 0.45 * chance(i, 126), z] }, go: (i) => [-dx * 0.3 + spread(i, 127) * 0.35, 0.35 + 0.5 * chance(i, 128), -dz * 0.3 + spread(i, 129) * 0.3], pull: 1.1, wide: 0.022, long: 0.040 }),
    // Rompe: cortina de agua, espuma que se abre y gotas que caen alrededor.
    cloud('splash', { count: 24, from: SHOVE_STOP, until: SHOVE_STOP + 0.07, life: 0.44, size: [0.26, 0.86], inks: seas, alpha: 1, start: (i) => { const [x, z] = spot(far + 0.18, lerp(-0.55, 0.55, chance(i, 130))); return [x, 0.16, z] }, go: (i) => [dx * 0.40 + spread(i, 131) * 0.34, 0.24 + 0.72 * chance(i, 132), dz * 0.40 + spread(i, 133) * 0.3], pull: 0.55 }),
    sparks({ count: 80, from: SHOVE_STOP, until: SHOVE_STOP + 0.06, life: 0.66, inks: ['#ffffff', '#bfe6e6', '#8fd0d4'], alpha: 1, solid: 0.9, start: (i) => { const [x, z] = spot(far + 0.15, spread(i, 134) * 0.5); return [x, 0.25, z] }, go: (i) => [dx * 0.7 + spread(i, 135) * 0.9, 0.7 + 1.1 * chance(i, 136), dz * 0.7 + spread(i, 137) * 0.8], pull: 2.0, wide: 0.026, long: 0.042, order: 9 }),
    veil(v.foamVeil, { solid: 0.9, grain: [8, 8], drift: [0.25, 0.3], bite: 0.7 }, (t, _i, p) => { const [x, z] = spot(far + 0.1); p.at(x, 0.032, z).turn(yaw).size(0.25 + 0.72 * out(ramp(t, SHOVE_STOP, 0.84)) - 0.2 * soft(ramp(t, 0.9, 1.5))).fade(ramp(t, SHOVE_STOP, SHOVE_STOP + 0.08) * (1 - ramp(t, 1.0, 1.5))) }, { order: 4 }),
    veil(v.causticVeil, { solid: 0, lights: true, grain: [13, 13], drift: [0.5, 0.35], bite: 1 }, (t, _i, p) => { const [x, z] = spot(far * 0.6); p.at(x, 0.014, z).size(0.9).fade(2.4 * hold(t, 0.1, 0.4, 0.9, 1.5)) }, { order: 3 }),
    wave('#8fe6ee', { at: SHOVE_STOP, reach: 1.1, alpha: 0.8 }),
  ]
}
/** Antes de empujar, el agua se retira de debajo de la carta: así se sabe lo que viene. */
export const undertowParts = (): readonly Part[] => [
  solid(prop.waterSheetModel, 'water', (t, _i, p) => { const wide = 0.95 * out(ramp(t, 0, 0.30)) * (1 - 0.75 * soft(ramp(t, 0.60, 1.1))) * (1 - soft(ramp(t, 1.1, 1.5))); p.at(0, 0.008, 0).turn(0.4 + t * 1.2).size(wide, 1, wide) }, { shade: false }),
  veil(v.foamVeil, { solid: 0.9, grain: [7, 7], drift: [0.6, 0.2], bite: 0.6 }, (t, i, p) => { const at = 0.05 + i * 0.26, u = ramp(t, at, at + 0.62); if (u > 0 && u < 1) p.at(0, 0.028 + i * 0.004, 0).turn(-t * 3 - i).size(lerp(0.98, 0.26, soft(u))).fade(1.0 * Math.sin(Math.PI * Math.pow(u, 0.7))) }, { count: 3, order: 4 }),
  sparks({ count: 60, from: 0.02, until: 0.80, life: 0.42, inks: ['#ffffff', '#bfe6e6', '#6cc4cc'], alpha: 1, solid: 0.85, start: (i) => { const [x, z] = around(i, 0.92); return [x, 0.05, z * 0.9] }, go: (i) => { const [x, z] = around(i, 0.92); return [-x * 0.8 + z * 0.35, 0.16 + 0.30 * chance(i, 141), -z * 0.72 - x * 0.35] }, pull: 0.25, wide: 0.022, long: 0.034 }),
  cloud('splash', { count: 20, from: 0.10, until: 0.90, life: 0.34, size: [0.14, 0.40], inks: ['#f4fbf9', '#d8eeea'], alpha: 0.9, start: (i) => { const [x, z] = around(i, 0.46); return [x, 0.06, z * 0.9] }, go: (i) => [spread(i, 142) * 0.1, 0.20 + 0.22 * chance(i, 143), 0.05], pull: 0.2 }),
  lamp('#4ad8e0', 2.6, (t) => 0.8 * hold(t, 0.05, 0.30, 0.80, 1.3)),
]
