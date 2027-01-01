import { CatmullRomCurve3, Vector3 } from 'three'
import type { SpectacleId } from './emblematicSpells'
import * as prop from './arrivalModels'
import { into, lerp, out, ramp, soft, spring } from './arrivalMotion'
import { chance, cloud, gloom, hold, lamp, pairs, solid, sparks, spread, TAU, veil, type Curve, type Part } from './arrivalStage'
import * as v from './arrivalVeils'
import * as m from './spectacleModels'

/**
 * Los conjuros que barren la mesa entera (Fimbul, Jade y Marea no tenían hechizo
 * estrella; el propietario lo pidió el 1 ene.). Hechos con las mismas piezas que
 * las entradas de los pueblos, pero del tamaño del tablero: algo cruza de quien
 * lo lanza al otro lado, alcanza a cada herido a su paso y se retira.
 *
 * El reloj va de 0 a 1 mientras dura el suceso y sigue hasta `ARRIVAL_END`: la
 * resaca se lleva el agua mientras ya salen los números del daño. El origen es
 * el centro de la mesa y +Z queda siempre hacia quien mira.
 */
export interface SpectacleSite { readonly x: number; readonly z: number; readonly high: number }
export interface SpectacleCue {
  /** 1 si lo lanza quien mira; -1 si viene de enfrente. */
  readonly side: 1 | -1
  /** Dónde está cada pieza a la que alcanza. */
  readonly sites: readonly SpectacleSite[]
}
/** Un frente que cruza la mesa a paso constante, y cuándo pasa por cada sitio. */
const crossing = (side: number, from: number, to: number, a: number, b: number) => ({
  z: (t: number) => side * lerp(from, to, ramp(t, a, b)),
  when: (z: number) => a + (b - a) * ramp(side * z, from, to),
})
/** Franjas que aparecen detrás del frente y se van apagando. */
const ROWS = 8
const row = (i: number) => (i - (ROWS - 1) / 2) * 0.92

// --- Marea Viva: «La luna tira y el mar obedece» ---------------------------

const marea = ({ side: s, sites }: SpectacleCue): readonly Part[] => {
  const run = crossing(s, 5.6, -4.5, 0.02, 0.95), yaw = s > 0 ? Math.PI : 0, far = -s * 4.0
  const grow: Curve = (t) => lerp(0.34, 1, soft(ramp(t, 0.02, 0.40))), broken: Curve = (t) => into(ramp(t, 0.87, 1.04))
  const crest = (x: number, t: number) => m.TIDE_HIGH * m.tideAt(x) * grow(t)
  const hit = sites.map(({ z }) => run.when(z)), at = (i: number) => sites[i % sites.length]!
  return [
    gloom('#04161c', 13, (t) => 0.50 * hold(t, 0, 0.22, 0.95, 1.5)),
    veil(v.moonHaloVeil, { solid: 0 }, (t, _i, p) => p.at(-2.7, lerp(1.2, 3.5, out(ramp(t, 0, 0.34))), -4.9).size(1.5).fade(1.3 * hold(t, 0.02, 0.25, 1.1, 1.55)), { order: 3 }),
    solid(prop.moonModel, 'moon', (t, _i, p) => p.at(-2.7, lerp(1.2, 3.5, out(ramp(t, 0, 0.34))) - 4.5 * into(ramp(t, 1.15, 1.62)), -5.2).turn(0.4 + t * 0.12, 0.25, 0.1).size(0.60), { shade: false }),
    lamp('#8fe6d8', 12, (t) => 0.9 * hold(t, 0.05, 0.35, 1.0, 1.55), { z: 0 }),
    solid(m.tideModel, 'water', (t, _i, p) => {
      // Al romper se desploma; deshecha a mordiscos parecía papel rasgado.
      if (t > 0.02 && t < 1.07) p.at(0, -0.10 * broken(t), run.z(t)).turn(yaw).size(1, grow(t) * (1 - 0.90 * broken(t)), lerp(0.85, 1, grow(t)) * (1 + 0.35 * broken(t)))
    }, { worn: (t) => 0.9 * ramp(t, 1.02, 1.07), made: { tweak: { grain: [7, 2.0, 5], tone: 0.24, clear: 0.95, cracks: undefined, flow: [0, -1.6, -0.6], own: 0.36, through: 0.75 } } }),
    // Lo que arrastra detrás: poco fondo, encaje de espuma y una resaca que se lo lleva.
    solid(m.runoffModel, 'water', (t, _i, p) => {
      if (t > 0.05 && t < 1.55) p.at(0, 0.002, run.z(t) + s * (1.55 + 1.5 * soft(ramp(t, 1.0, 1.5)))).turn(yaw).size(1, 1 - 0.8 * ramp(t, 1.0, 1.5), 1)
    }, { shade: 'catch', worn: (t) => ramp(t, 1.02, 1.5), made: { tweak: { clear: 0.80, flow: [0.2, 0, -1.4], tone: 0.20 } } }),
    veil(v.stripVeil, { solid: 0.9, grain: [8, 8], drift: [0.25, 0.3], bite: 0.72 }, (t, i, p) => {
      const on = run.when(row(i)) + 0.06
      p.at(0, 0.040 + i * 0.0006, row(i)).fade(0.95 * ramp(t, on, on + 0.09) * (1 - ramp(t, on + 0.22, on + 0.72)))
    }, { count: ROWS, order: 4 }),
    veil(v.stripVeil, { solid: 0, lights: true, grain: [13, 13], drift: [0.5, 0.35], bite: 1 }, (t, i, p) => {
      const on = run.when(row(i))
      p.at(0, 0.014, row(i)).ink('#a8fff2').fade(2.2 * ramp(t, on, on + 0.1) * (1 - ramp(t, 1.05, 1.6)))
    }, { count: ROWS, order: 3 }),
    // Espuma hervida al pie, rociones que arranca el viento de la cresta y bruma detrás.
    cloud('splash', { count: 110, from: 0.05, until: 0.92, life: 0.15, size: [0.38, 0.66], inks: ['#f4fbf9', '#d8eeea', '#e8f6f3'], alpha: 0.95, start: (i, _c, b) => [spread(i, 21) * 4.2, 0.08, run.z(b) - s * (0.55 + 0.45 * grow(b)) + 0.5 * s * Math.pow(spread(i, 21), 2)], go: (i) => [spread(i, 22) * 0.2, 0.08, -s * 1.5] }),
    sparks({ count: 340, from: 0.06, until: 0.95, life: 0.26, inks: ['#ffffff', '#e2f3f0', '#bfe6e6'], alpha: 0.95, solid: 0.8, start: (i, _c, b) => { const x = spread(i, 7) * 4.1; return [x, crest(x, b), run.z(b) - s * 0.25] }, go: (i) => [spread(i, 8) * 0.5, 0.25 + 0.65 * chance(i, 9), s * (0.1 + 1.0 * chance(i, 10))], pull: 1.0, wide: 0.014, long: 0.034 }),
    cloud('dust', { count: 46, from: 0.10, until: 0.92, life: 0.30, size: [0.35, 1.15], inks: ['#eaf8f5', '#cfe8e6', '#b4d8d8'], alpha: 0.36, start: (i, _c, b) => { const x = spread(i, 11) * 3.9; return [x, crest(x, b) * 0.92, run.z(b)] }, go: (i) => [spread(i, 12) * 0.5, 0.25 * chance(i, 13), s * (0.6 + 0.9 * chance(i, 14))] }),
    // Cada herido levanta su propio golpe de mar.
    ...(sites.length ? [
      cloud('dust', { count: 6 * sites.length, from: 0, until: 0, born: (i) => hit[i % sites.length]! - 0.03 + 0.06 * chance(i, 61), life: 0.44, size: [0.35, 1.05], inks: ['#ffffff', '#e6f5f2', '#cfeae6'], alpha: 0.55, start: (i) => [at(i).x + spread(i, 62) * 0.34, at(i).high + 0.15 + 0.4 * chance(i, 63), at(i).z + s * 0.15], go: (i) => [spread(i, 64) * 0.8, 0.5 + 0.8 * chance(i, 65), -s * 0.6 * chance(i, 66)], pull: 0.9, order: 8 }),
      cloud('splash', { count: 4 * sites.length, from: 0, until: 0, born: (i) => hit[i % sites.length]! - 0.03 + 0.06 * chance(i, 31), life: 0.46, size: [0.45, 1.25], inks: ['#f6fcfa', '#d8eeea', '#c2e4e0'], alpha: 1, start: (i) => [at(i).x + spread(i, 32) * 0.40, at(i).high + 0.15 + 0.5 * chance(i, 33), at(i).z + s * 0.15], go: (i) => [spread(i, 34) * 0.9, 0.65 + 0.85 * chance(i, 35), -s * 0.7 * chance(i, 36)], pull: 1.0, order: 8 }),
      sparks({ count: 34 * sites.length, from: 0, until: 0, born: (i) => hit[i % sites.length]! - 0.02 + 0.07 * chance(i, 37), life: 0.52, inks: ['#ffffff', '#c8ece8', '#8fd8cc'], alpha: 1, solid: 0.85, start: (i) => [at(i).x + spread(i, 38) * 0.35, at(i).high + 0.3 + 0.6 * chance(i, 39), at(i).z], go: (i) => [spread(i, 40) * 1.5, 1.1 + 1.6 * chance(i, 41), spread(i, 42) * 1.0 - s * 0.4], pull: 2.6, wide: 0.016, long: 0.034 }),
    ] : []),
    // Rompe contra el otro extremo y cae en lluvia sobre las últimas filas.
    cloud('splash', { count: 40, from: 0.86, until: 1.0, life: 0.44, size: [0.45, 1.45], inks: ['#f8fdfc', '#dff2ee', '#c6e6e2'], alpha: 0.9, start: (i) => [(((i * 0.618034) % 1) * 2 - 1) * 4.2, 0.1 + 0.5 * chance(i, 52), far], go: (i) => [spread(i, 53) * 0.7, 0.9 + 1.7 * Math.pow(chance(i, 54), 1.6), s * (0.1 + 1.0 * chance(i, 55))], pull: 1.5, order: 8 }),
    cloud('dust', { count: 44, from: 0.86, until: 1.02, life: 0.42, size: [0.4, 1.35], inks: ['#ffffff', '#eef8f6', '#d8efeb'], alpha: 0.46, start: (i) => [spread(i, 46) * 4.2, 0.1 + 0.4 * chance(i, 47), far], go: (i) => [spread(i, 48) * 0.6, 0.7 + 1.3 * chance(i, 49), s * (0.2 + 1.1 * chance(i, 50))], pull: 1.1, order: 8 }),
    sparks({ count: 340, from: 0.86, until: 1.02, life: 0.62, inks: ['#ffffff', '#d4f0ec', '#a8e0d8'], alpha: 1, solid: 0.85, start: (i) => [spread(i, 56) * 4.1, 0.4, far], go: (i) => [spread(i, 57) * 1.0, 1.5 + 2.6 * chance(i, 58), s * (0.3 + 2.4 * chance(i, 59))], pull: 4.2, wide: 0.017, long: 0.034 }),
    // Peces que la ola lleva dentro y saltan por encima.
    solid(prop.fishModel, 'scales', (t, i, p) => {
      const a = 0.26 + i * 0.075, u = ramp(t, a, a + 0.30), x = [-2.4, 1.3, -0.6, 2.7, -3.1, 0.5, 1.9][i]!
      if (u <= 0 || u >= 1) return
      const way = pairs(i)
      p.at(x + way * 0.9 * u, crest(x, a) * (1 - u * 0.9) + 1.05 * 4 * u * (1 - u) * 0.7, run.z(a) + s * 1.5 * u).turn(way > 0 ? -0.5 * s : Math.PI + 0.5 * s, 0, lerp(1.0, -1.25, u) + Math.sin(u * 40) * 0.12).size(1.7)
    }, { count: 7 }),
  ]
}

// --- Inundación del Río: «Se le puso nombre de dolor: el Pesar de China» ---

/** Lo grande que es el dragón, la distancia entre tramos y cuántos lleva. Más pequeño se perdía entre las cartas. */
const BULK = 1.28, LINK = 0.115 * BULK, LINKS = 56
/** Por dónde nada: sale por el lado de quien lo llama, se lanza sobre cada enemigo y se zambulle al otro lado. */
const swim = (s: number, sites: readonly SpectacleSite[]) => {
  const rows = [...sites].sort((a, b) => s * (b.z - a.z) || a.x - b.x)
  let way = rows[0] && rows[0].x > 0 ? -1 : 1, last = NaN
  // Fila a fila y de ida y vuelta, como quien siega: saltando de un lado a otro se enredaba en sí mismo.
  const bands = new Map<number, SpectacleSite[]>()
  for (const site of rows) { const key = Math.round(site.z * 100); bands.set(key, [...(bands.get(key) ?? []), site]) }
  const course = [...bands.values()].flatMap((band) => { const list = [...band].sort((a, b) => (a.x - b.x) * way); way *= -1; return list })
  const stops = [new Vector3(0.2, -1.4, s * 4.9), new Vector3(-0.3, 0.5, s * 4.5), new Vector3(-0.9, 1.75, s * 3.4), new Vector3(0.9, 1.45, s * 2.2)], marks: number[] = []
  for (const site of course) {
    const from = stops.at(-1)!
    // Entre uno y otro se encabrita y vuelve a caer.
    stops.push(new Vector3((from.x + site.x) / 2 + (Number.isNaN(last) ? 0.3 : 0.25 * Math.sign(site.x - last || 1)), site.high + 1.55, (from.z + site.z) / 2 + s * 0.15))
    marks.push(stops.length)
    stops.push(new Vector3(site.x, site.high + 0.58, site.z + 0.10))
    last = site.x
  }
  const end = stops.at(-1)!
  stops.push(new Vector3(end.x * 0.5 + 0.7, 1.75, Math.min(s * end.z - 0.5, -3.0) * s), new Vector3(end.x * 0.3, 0.35, -s * 4.35), new Vector3(end.x * 0.25, -1.3, -s * 4.7), new Vector3(end.x * 0.2, -9, -s * 5))
  const curve = new CatmullRomCurve3(stops, false, 'centripetal'), fine = 40 * (stops.length - 1)
  const spots = Array.from({ length: fine + 1 }, (_, i) => curve.getPoint(i / fine)), run = [0]
  for (let i = 1; i <= fine; i += 1) run.push(run[i - 1]! + spots[i]!.distanceTo(spots[i - 1]!))
  // La zambullida final (el último tramo) no cuenta: solo es para que el cuerpo acabe de pasar.
  const total = run[40 * (stops.length - 2)]!, spot = new Vector3()
  const where = (d: number): Vector3 | undefined => {
    if (d < 0 || d > run[fine]!) return undefined
    let low = 0, high = fine
    while (high - low > 1) { const mid = (low + high) >> 1; if (run[mid]! <= d) low = mid; else high = mid }
    return spot.copy(spots[low]!).lerp(spots[high]!, (d - run[low]!) / Math.max(1e-6, run[high]! - run[low]!))
  }
  return { where, total, course, reach: marks.map((k) => run[40 * k]!) }
}
const jade = ({ side: s, sites }: SpectacleCue): readonly Part[] => {
  const flood = crossing(s, 5.4, -4.4, 0.0, 0.62), yaw = s > 0 ? Math.PI : 0, far = -s * 4.3
  const { where, total, course, reach } = swim(s, sites)
  const start = 0.10, end = 1.0, head: Curve = (t) => (t < end ? total * ramp(t, start, end) : total + (total / (end - start)) * (t - end))
  const when = (d: number) => start + (end - start) * (d / total), hit = reach.map(when), at = (i: number) => course[i % course.length]!
  const swims = (behind: number, size: number, offset = 0) => (t: number, i: number, p: Parameters<Extract<Part, { kind: 'solid' }>['place']>[2]) => {
    const d = head(t) - (i + behind) * LINK, here = where(d)
    if (!here) return
    const x = here.x, y = here.y, z = here.z, ahead = where(d + 0.06)
    if (!ahead) return
    const k = i / LINKS, girth = behind ? 1.06 * Math.pow(1 - k, 0.55) * (0.85 + 0.15 * Math.min(1, i / 5)) : 1
    p.at(x, y + offset, z).aim(ahead.x - x, ahead.y - y, ahead.z - z, behind ? 0 : 0.10 * Math.sin(t * 40)).size(size * (behind ? 1.1 : 1), size * girth, size * girth)
  }
  const wake = (b: number): readonly [number, number, number] => { const here = where(Math.max(0, head(b) - 1.2 * chance(Math.floor(b * 997), 5))); return here ? [here.x, Math.max(0.05, here.y), here.z] : [0, -1, 0] }
  return [
    gloom('#1a1206', 13, (t) => 0.46 * hold(t, 0, 0.2, 0.95, 1.5)), lamp('#ffdf9a', 12, (t) => 0.7 * hold(t, 0.1, 0.4, 0.95, 1.5), { z: 0 }),
    solid(m.floodModel, 'water', (t, _i, p) => {
      const ebb = soft(ramp(t, 1.0, 1.58))
      if (t < 1.58) p.at(0, 0.002, flood.z(t) - s * 1.2 * ebb).turn(yaw).size(1, (0.55 + 0.45 * ramp(t, 0, 0.2)) * (1 - 0.88 * ebb), 1)
    }, { shade: 'catch', worn: (t) => ramp(t, 1.08, 1.56), made: { tweak: { clear: 0.95, grain: [4.5, 3, 2.0], flow: [0.3, 0, -3.0], tone: 0.26, cracks: [2.3, 0.24, -0.25, '#fbf3e0', 0.46], streak: [1.4, 1, 0.45], relief: 0.016, rough: [0.05, 0.22], shine: 2.1, through: 0.34 } } }),
    cloud('splash', { count: 90, from: 0.0, until: 0.60, life: 0.16, size: [0.34, 0.72], inks: ['#f4ead0', '#dcc69a', '#c2a468'], alpha: 0.95, start: (i, _c, b) => [spread(i, 1) * 4.2, 0.10, flood.z(b) - s * 0.25], go: (i) => [spread(i, 2) * 0.3, 0.22 * chance(i, 3), -s * 2.4] }),
    // Lo que el río se ha llevado por delante.
    solid(m.driftwoodModel, 'bark', (t, i, p) => {
      const lag = 0.5 + 3.2 * chance(i, 4), z = flood.z(t) + s * lag - s * 1.9 * ramp(t, 0.62, 1.4), x = (i / 6 - 0.42) * 7 + 0.3 * Math.sin(t * 5 + i), sunk = soft(ramp(t, 1.1, 1.4))
      if (t < 1.4) p.at(x, 0.10 + 0.05 * Math.sin(t * 17 + i * 2) - 0.3 * sunk, z).turn(i * 1.3 + t * spread(i, 5) * 3, 0.10 * Math.sin(t * 13 + i), 0.22 * Math.sin(t * 15 + i * 3)).size(0.75 + 0.5 * chance(i, 6))
    }, { count: 6, made: { along: 'y' } }),
    solid(m.riverRingModel, 'water', swims(1.6, BULK), { count: LINKS, made: { chain: 0.115, tweak: { clear: 0.97, grain: [3, 8, 8], flow: [-2.6, 0, 0], tone: 0.36, cracks: [4.6, 0.15, -0.5, '#f6eed8', 0.55], streak: [0.35, 1, 1], own: 0.42, relief: 0.018, shine: 1.7 } } }),
    solid(m.riverHeadModel, 'water', swims(0, 1.28 * BULK), { made: { tweak: { clear: 0.98, grain: [4, 8, 8], flow: [-1.6, 0, 0], tone: 0.30, cracks: [5, 0.11, -0.4, '#f6eed8', 0.38], streak: [0.45, 1, 1], own: 0.46, relief: 0.012, shine: 1.6 } } }),
    solid(m.riverEyeModel, 'crystal', swims(0, 1.28 * BULK), { shade: false, made: { tweak: { own: 3.4, clear: 0.98 } } }),
    // Chorros que le caen del cuerpo y salpicaduras por donde roza el agua.
    sparks({ count: 260, from: 0.14, until: 1.05, life: 0.42, inks: ['#f6ecd2', '#d8bf8c', '#b8d0a0'], alpha: 1, solid: 0.85, start: (_i, _c, b) => wake(b), go: (i) => [spread(i, 7) * 0.7, 0.35 * chance(i, 8), spread(i, 9) * 0.7], pull: 1.8, wide: 0.018, long: 0.034 }),
    cloud('splash', { count: 44, from: 0.12, until: 1.0, life: 0.30, size: [0.22, 0.6], inks: ['#f4ead0', '#e0cda4'], alpha: 0.8, start: (_i, _c, b) => wake(b), go: (i) => [spread(i, 10) * 0.5, -0.1, spread(i, 11) * 0.5], pull: 0.7 }),
    ...(course.length ? [
      cloud('dust', { count: 7 * course.length, from: 0, until: 0, born: (i) => hit[i % course.length]! - 0.01 + 0.06 * chance(i, 64), life: 0.44, size: [0.35, 1.1], inks: ['#fbf5e6', '#ecdcb6', '#d0b47c'], alpha: 0.60, start: (i) => [at(i).x + spread(i, 65) * 0.34, at(i).high + 0.12 + 0.35 * chance(i, 66), at(i).z + 0.15], go: (i) => [spread(i, 67) * 0.9, 0.6 + 0.9 * chance(i, 68), spread(i, 69) * 0.6 + 0.2], pull: 1.0, order: 8 }),
      cloud('splash', { count: 4 * course.length, from: 0, until: 0, born: (i) => hit[i % course.length]! - 0.01 + 0.06 * chance(i, 31), life: 0.46, size: [0.45, 1.3], inks: ['#f8f0dc', '#e2cfa4', '#c8ac74'], alpha: 1, start: (i) => [at(i).x + spread(i, 32) * 0.40, at(i).high + 0.12 + 0.35 * chance(i, 33), at(i).z + 0.15], go: (i) => [spread(i, 34) * 1.0, 0.7 + 0.9 * chance(i, 35), spread(i, 36) * 0.6 + 0.2], pull: 1.1, order: 8 }),
      sparks({ count: 34 * course.length, from: 0, until: 0, born: (i) => hit[i % course.length]! + 0.06 * chance(i, 37), life: 0.52, inks: ['#fff6e0', '#dcc69a', '#b8d0a0'], alpha: 1, solid: 0.85, start: (i) => [at(i).x + spread(i, 38) * 0.3, at(i).high + 0.25 + 0.4 * chance(i, 39), at(i).z + 0.1], go: (i) => [spread(i, 40) * 1.7, 1.2 + 1.7 * chance(i, 41), spread(i, 42) * 1.2], pull: 2.7, wide: 0.017, long: 0.034 }),
    ] : []),
    // El chapuzón con el que desaparece.
    cloud('dust', { count: 26, from: 0.97, until: 1.10, life: 0.48, size: [0.5, 1.7], inks: ['#fbf5e6', '#ecdcb6', '#d0b47c'], alpha: 0.65, start: (i) => [(where(total)?.x ?? 0) + spread(i, 71) * 0.7, 0.15, far], go: (i) => [spread(i, 72) * 1.5, 0.9 + 1.2 * chance(i, 73), s * (0.2 + 0.8 * chance(i, 74))], pull: 1.5, order: 8 }),
    cloud('splash', { count: 9, from: 0.97, until: 1.10, life: 0.5, size: [0.6, 1.9], inks: ['#f8f0dc', '#e2cfa4'], alpha: 1, start: (i) => [(where(total)?.x ?? 0) + spread(i, 51) * 0.7, 0.15, far], go: (i) => [spread(i, 52) * 1.5, 1.1 + 1.3 * chance(i, 53), s * (0.2 + 0.8 * chance(i, 54))], pull: 1.6, order: 8 }),
    sparks({ count: 110, from: 0.97, until: 1.10, life: 0.62, inks: ['#fff6e0', '#dcc69a'], alpha: 1, solid: 0.85, start: (i) => [(where(total)?.x ?? 0) + spread(i, 55) * 0.5, 0.3, far], go: (i) => [spread(i, 56) * 2.2, 1.9 + 2.2 * chance(i, 57), s * (0.3 + 1.8 * chance(i, 58))], pull: 4.0, wide: 0.018, long: 0.032 }),
    cloud('smoke', { count: 26, from: 0.05, until: 0.95, life: 0.7, size: [0.7, 1.9], inks: ['#b8a888', '#d8ccb0', '#8f8468'], alpha: 0.26, start: (i) => [spread(i, 61) * 4, 0.3, spread(i, 62) * 3.6], go: (i) => [spread(i, 63) * 0.6, 0.35, -s * 0.8] }),
  ]
}

// --- Invierno de Fimbul: «El tercer invierno seguido» -----------------------

const fimbul = ({ side: s, sites }: SpectacleCue): readonly Part[] => {
  const storm = crossing(s, 5.4, -5.0, 0.04, 0.82), hit = sites.map(({ z }) => storm.when(z) + 0.03), at = (i: number) => sites[i % sites.length]!
  const CROWN = 11, RIDGE = 120, EDGE = 30, SHEETS = [-0.5, 0.2, 0.9, 1.7, 2.6, 3.6] as const
  const withWind = s > 0 ? -Math.PI / 2 : Math.PI / 2
  /** A voleo por toda la mesa, pero sin calvas ni dibujo de rejilla. */
  const strewn = (i: number): readonly [number, number] => [(((i * 0.618034) % 1) * 2 - 1) * 4.15, (((i + 0.5) / RIDGE) * 2 - 1) * 4.2]
  return [
    gloom('#0a1420', 13, (t) => 0.66 * hold(t, 0, 0.18, 1.02, 1.55)), lamp('#a8ccff', 12, (t) => 0.8 * hold(t, 0.15, 0.5, 1.0, 1.55), { z: 0 }),
    // La nieve cuaja detrás de la tormenta, fila a fila: asoman las crestas y luego se juntan.
    solid(m.snowRowModel, 'sand', (t, i, p) => {
      const on = storm.when(row(i)) + 0.01, up = soft(ramp(t, on, on + 0.22))
      // Se deshiela a manchas: hundiéndola sin más, se iba a rayas de cebra.
      if (t >= on && t < 1.6) p.at(0.25 * spread(i, 1), -0.14 * (1 - up) - 0.07 * soft(ramp(t, 1.15, 1.6)), row(i) + 0.05 * spread(i, 2)).turn(s > 0 ? 0 : Math.PI).size(pairs(i), 1, 1)
    }, { count: ROWS, shade: 'catch', worn: (t) => ramp(t, 1.14, 1.58), made: { tweak: { own: 0.30, tone: 0.13, grain: [7, 7, 7], relief: 0.014, shine: 0.45, crumb: 0.28 } } }),
    // El frente de hielo: revienta la losa al paso de la tormenta y se vuelve a hundir detrás.
    solid(m.iceSpikeModel, 'ice', (t, i, p) => {
      const [x, z] = strewn(i), a = storm.when(z) + 0.02 * chance(i, 3), up = spring(ramp(t, a, a + 0.06)), sink = a + 0.10 + 0.07 * chance(i, 4), down = into(ramp(t, sink, sink + 0.16))
      if (t < a || down >= 1) return
      const tall = 0.42 + 0.85 * Math.pow(chance(i, 6), 1.3), wide = 0.75 + 0.5 * chance(i, 8)
      p.at(x, -tall * 1.1 * (1 - up) - tall * 1.15 * down, z).turn(chance(i, 7) * TAU).tip(withWind, 0.20 + 0.26 * chance(i, 9)).size(wide, tall, wide)
    }, { count: RIDGE, made: { along: 'y' } }),
    // En los bordes se queda clavado hasta que amaina.
    solid(m.iceSpikeModel, 'ice', (t, i, p) => {
      const z = (((i + 0.5) / EDGE) * 2 - 1) * 4.1, a = storm.when(z) + 0.05, up = spring(ramp(t, a, a + 0.09)), down = into(ramp(t, 1.08 + 0.12 * chance(i, 14), 1.34 + 0.14 * chance(i, 15)))
      if (t < a || down >= 1) return
      const tall = 0.24 + 0.52 * Math.pow(chance(i, 16), 1.4), wide = 0.65 + 0.35 * chance(i, 17)
      p.at(pairs(i) * (3.62 + 0.42 * chance(i, 18)), -tall * 1.1 * (1 - up) - tall * 1.15 * down, z).turn(chance(i, 19) * TAU).tip(withWind, 0.30).size(wide, tall, wide)
    }, { count: EDGE, made: { along: 'y' } }),
    ...(sites.length ? [
      // Alrededor de cada herido, una corona entera que lo encierra.
      solid(m.iceSpikeModel, 'ice', (t, i, p) => {
        const k = Math.floor(i / sites.length), site = at(i), a = (k / CROWN) * TAU + 0.25, front = Math.sin(a), born = hit[i % sites.length]! + 0.006 * k, up = spring(ramp(t, born, born + 0.08)), down = into(ramp(t, 1.12 + 0.02 * k, 1.38 + 0.02 * k))
        if (t < born || down >= 1) return
        const tall = lerp(1.15, 0.36, soft((front + 1) / 2)) * (0.8 + 0.4 * chance(i, 11))
        p.at(site.x + Math.cos(a) * 0.50, site.high - tall * 1.1 * (1 - up) - tall * 1.15 * down, site.z + front * 0.42).turn(chance(i, 12) * TAU).tip(a, 0.26 + 0.12 * chance(i, 13)).size(0.95, tall, 0.95)
      }, { count: CROWN * sites.length, made: { along: 'y' } }),
      // Y la nieve que se le amontona a los pies.
      solid(m.snowDriftModel, 'sand', (t, i, p) => {
        const site = at(i), n = Math.floor(i / sites.length), born = hit[i % sites.length]! + 0.02 + 0.04 * n, up = out(ramp(t, born, born + 0.20)), down = soft(ramp(t, 1.20, 1.55)), tall = [0.34, 0.26, 0.24][n]!
        if (t < born || down >= 1) return
        p.at(site.x + [0.02, -0.34, 0.36][n]!, site.high - tall * 1.05 * (1 - up) - tall * 1.05 * down, site.z + [0.24, 0.02, 0.06][n]!).turn([0.1, -0.5, 0.6][n]!).size([0.52, 0.34, 0.32][n]!, tall, [0.30, 0.36, 0.34][n]!)
      }, { count: 3 * sites.length, made: { tweak: { own: 0.50, tone: 0.06 } } }),
      cloud('dust', { count: 9 * sites.length, from: 0, until: 0, born: (i) => hit[i % sites.length]! + 0.05 * chance(i, 31), life: 0.44, size: [0.35, 1.15], inks: ['#ffffff', '#dcebf6', '#c4dcee'], alpha: 0.62, start: (i) => [at(i).x + spread(i, 32) * 0.4, at(i).high + 0.15 + 0.5 * chance(i, 33), at(i).z + 0.1], go: (i) => [spread(i, 34) * 0.9, 0.35 + 0.4 * chance(i, 35), -s * 0.7], pull: 0.25, order: 8 }),
      solid(prop.iceShardModel, 'ice', (t, i, p) => {
        const a = hit[i % sites.length]! + 0.02, u = ramp(t, a, a + 0.55), site = at(i), way = chance(i, 41) * TAU
        if (u <= 0 || u >= 1) return
        p.at(site.x + Math.cos(way) * (0.3 + 1.2 * u), Math.max(0.03, site.high + 0.4 + 1.6 * u - 2.6 * u * u), site.z + Math.sin(way) * (0.25 + 1.0 * u) - s * 0.6 * u).turn(way + u * 9, u * 12 * spread(i, 42), u * 10).size((0.35 + 0.6 * chance(i, 43)) * (1 - into(ramp(u, 0.75, 1))))
      }, { count: 9 * sites.length }),
    ] : []),
    // La ventisca: cortinas de nieve en polvo a rachas, el muro que avanza y lo que levanta el hielo al reventar.
    veil(v.squallVeil, { solid: 0.9, grain: [2.3, 11], drift: [-13, 1.2], bite: 1 }, (t, i, p) => {
      const deep = SHEETS[i]!
      p.at(0.5 * spread(i, 51), 0.02, storm.z(t) + s * deep).turn(0.10 * spread(i, 52), 0, -0.05).size(1, 1.05 - 0.06 * i, 1).ink(i % 2 ? '#e4eef6' : '#ffffff').fade((0.95 - 0.09 * i) * hold(t, 0.0, 0.10, 0.80, 1.02))
    }, { count: SHEETS.length, order: 8 }),
    cloud('smoke', { count: 54, from: 0.0, until: 0.84, life: 0.34, size: [1.0, 2.7], inks: ['#eef4f8', '#d3e0ea', '#ffffff', '#b4c6d5'], alpha: 0.66, start: (i, _c, b) => [spread(i, 53) * 4.6, 0.20 + 1.3 * chance(i, 54), storm.z(b) + s * 0.7 * chance(i, 55)], go: (i) => [1.2 + 0.6 * chance(i, 56), 0.25 * chance(i, 57), -s * (2.0 + 1.4 * chance(i, 58))], order: 8 }),
    cloud('dust', { count: 66, from: 0.05, until: 0.88, life: 0.36, size: [0.35, 1.3], inks: ['#ffffff', '#e8f2f9', '#cfe0ec'], alpha: 0.70, start: (i, _c, b) => [spread(i, 59) * 4.2, 0.10 + 0.3 * chance(i, 60), storm.z(b) + s * 0.5 * chance(i, 61)], go: (i) => [0.7 + 0.5 * chance(i, 62), 0.45 * chance(i, 63), -s * (0.6 + 1.0 * chance(i, 64))], pull: 0.15 }),
    sparks({ count: 400, from: 0.0, until: 1.10, life: 0.26, inks: ['#ffffff', '#dcecf8', '#f4faff'], alpha: 1, solid: 0.9, start: (i, _c, b) => [spread(i, 65) * 5.2 - 1.1, 0.2 + 2.3 * chance(i, 66), storm.z(b * 0.75) + s * (1.6 - 3.6 * chance(i, 67))], go: (i) => [2.2 + 0.9 * chance(i, 68), -0.4 - 0.5 * chance(i, 69), -s * (2.2 + 1.6 * chance(i, 70))], wide: 0.018, long: 0.036 }),
    // La que pasa pegada a quien mira: grande y fugaz, para estar dentro y no delante.
    sparks({ count: 90, from: 0.02, until: 1.0, life: 0.16, inks: ['#ffffff', '#e6f1f9'], alpha: 0.8, solid: 0.7, start: (i) => [spread(i, 71) * 4.0 - 1.6, 2.2 + 1.9 * chance(i, 72), 2.6 + 3.0 * chance(i, 73)], go: (i) => [3.6 + 1.4 * chance(i, 74), -0.7, -s * 1.6], wide: 0.026, long: 0.050, order: 9 }),
    // Cuando amaina, sigue cayendo despacio.
    veil(v.puffVeil, { solid: 0.9, puff: true }, (t, i, p) => {
      const u = (t - lerp(0.72, 1.15, chance(i, 81))) / (0.60 + 0.3 * chance(i, 82))
      if (u <= 0 || u >= 1) return
      const sway = u * 8 + i * 1.7
      p.at(spread(i, 83) * 4.2 + 0.14 * Math.sin(sway) + 0.5 * u, 2.3 * (0.5 + 0.6 * chance(i, 84)) * (1 - u) + 0.02, spread(i, 85) * 3.8 + 0.10 * Math.cos(sway)).face().size(0.030 + 0.034 * chance(i, 86)).ink('#f4f9fc').fade(0.95 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 4) * (1 - soft(ramp(t, 1.45, 1.66))))
    }, { count: 150, order: 8 }),
  ]
}

export const SPECTACLES: Readonly<Record<SpectacleId, (cue: SpectacleCue) => readonly Part[]>> = {
  'marea-viva': marea, 'inundacion-del-rio': jade, 'invierno-de-fimbul': fimbul,
}
/** Lo que hay que tener listo antes de lanzarlo: las mismas piezas con un herido cualquiera. */
export const spectacleParts = (id: SpectacleId): readonly Part[] => SPECTACLES[id]({ side: 1, sites: [{ x: 0.46, z: -1.38, high: 0 }] })
