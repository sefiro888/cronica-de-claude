import { assemble, plate } from './armoury'
import { ball, box, gather, gem, hash, hoop, polygon, rays, rod, star, strokes, surface, TAU, veil, type Spot2 } from './arrivalShapes'
import { blend, limb, mix, once, type Shade } from './weaponModels'

/**
 * Piezas de los golpes, las habilidades y los hechizos de ayuda que no estaban
 * ya hechas para las entradas de los pueblos. Mismo taller y mismas materias:
 * aquí solo se da forma; de qué está hecha cada una lo dicen
 * `hitScenes.ts`, `traitScenes.ts` y `aidScenes.ts`.
 */

// --- Golpes ----------------------------------------------------------------

/** Estallido de un golpe seco: puntas largas y cortas mezcladas. Todas iguales parecían un sol dibujado. */
export const burstVeil = once(() => rays(15, 0.05, (i) => 0.34 + 0.86 * Math.pow(hash(i, 3), 1.7), 0.17, (u) => [blend([[0, '#fffdf4'], [0.35, '#ffe2a0'], [1, '#ff9a3c']], u), Math.pow(1 - u, 1.15)]))
/** El mismo sin color propio, para teñirlo de lo que sea. */
export const coldBurstVeil = once(() => rays(13, 0.05, (i) => 0.34 + 0.80 * Math.pow(hash(i, 8), 1.7), 0.15, (u) => ['#ffffff', Math.pow(1 - u, 1.15)]))
/** Astilla fina de metal o de madera. */
export const sliverModel = once(() => gem(1.0, 0.11, 4, ['#ffffff', '#c2c2c2', '#e8e8e8', '#9a9a9a']))
/** Aguja de hielo que sale del suelo, más gruesa por abajo. */
export const spikeModel = once(() => gem(0.62, 0.105, 6, ['#5aa6d6', '#2f78b4', '#c8e8f8', '#3a88c2', '#8cc8e6', '#4a98cc']).rotateZ(Math.PI / 2))
/** Gota que se estira al caer: cabeza hacia +X. */
const drop = (body: string, tip: string) => limb({
  path: [[-1.5, 0, 0], [-0.7, 0, 0.0001], [0.2, 0, 0], [0.9, 0, 0]], radius: (u) => 0.62 * Math.pow(Math.sin(Math.PI * mix(0.015, 0.97, Math.pow(u, 1.9))), 0.75), shade: (u) => [blend([[0, tip], [1, body]], u)], sides: 10, rings: 14,
})
export const venomDropModel = once(() => drop('#5f9a12', '#9ad02a'))
/** Cuenta del hilo de sangre: redonda, para que al encadenarse hagan un cordón liso. Con gotas de punta parecía alambre de espino. */
export const bloodBeadModel = once(() => ball([0, 0, 0], 1, '#a80f1a', 1, 10))
export const bloodDropModel = once(() => drop('#8a0c14', '#c8222c'))
/** Hilo que escurre por la carta: fino arriba y gordo en la gota. Cuelga hacia -Y desde el origen y mide uno. */
export const dripModel = once(() => limb({ path: [[0, 0, 0], [0.01, -0.5, 0.0001], [0, -1, 0]], radius: (u) => 0.022 * Math.pow(u, 0.6) * (1 + 0.25 * Math.sin(u * 17)) + 0.034 * Math.exp(-Math.pow((u - 0.92) / 0.055, 2)) - (u > 0.985 ? 0.05 : 0), shade: (u) => [blend([[0, '#4c8010'], [0.8, '#6fa818'], [1, '#a4d834']], u)], sides: 10, rings: 30 }))
/** Charco de veneno: el borde va más claro y se estira en lenguas. */
const puddle = (deep: string, edge: string) => surface(64, 10, (u, v) => {
  const a = u * TAU, rim = 0.80 + 0.12 * Math.sin(a * 4 + 0.7) + 0.09 * Math.sin(a * 7 + 2) + 0.04 * Math.sin(a * 13)
  return [-Math.sin(a) * v * rim, 0.030 * Math.sqrt(Math.max(0, 1 - Math.pow(v, 5))), -Math.cos(a) * v * rim * 0.92]
}, (_u, v) => [blend([[0, deep], [0.72, deep], [1, edge]], v), v > 0.92 ? 0.7 : 1])
export const venomPoolModel = once(() => puddle('#3d6a0c', '#a8dc34'))
/** Burbuja: una cáscara fina con su brillo. */
export const bubbleModel = once(() => ball([0, 0, 0], 1, '#a6e040', 1, 14))
/** Sello del Arcano, de pie alrededor de la carta: dos aros, una estrella de siete puntas y sus letras. */
export const sigilVeil = once(() => gather([
  strokes([0.98, 0.80].map((r) => Array.from({ length: 73 }, (_, i): Spot2 => [Math.cos((i / 72) * TAU) * r, Math.sin((i / 72) * TAU) * r])), () => 0.022, () => ['#7fc0ff']),
  strokes([Array.from({ length: 8 }, (_, i): Spot2 => { const a = ((i * 3) / 7) * TAU; return [Math.cos(a) * 0.80, Math.sin(a) * 0.80] })], () => 0.016, () => ['#6a8cff', 0.85]),
  strokes(Array.from({ length: 28 }, (_, i): Spot2[] => { const a = (i / 28) * TAU; return [0, 1, 2, 3].map((k): Spot2 => [Math.cos(a + (hash(i, k) - 0.5) * 0.12) * (0.835 + k * 0.036), Math.sin(a + (hash(i, k) - 0.5) * 0.12) * (0.835 + k * 0.036)]) }), () => 0.011, () => ['#d8ecff', 0.95]),
]))
/** Chapa curva con el dibujo de la malla: lo que para un golpe que no llega a nada. */
const HONEY = (() => {
  const cells: Spot2[] = []
  for (let row = -3; row <= 3; row += 1) for (let column = -3; column <= 3; column += 1) cells.push([(column + (row % 2 ? 0.5 : 0)) * 0.205, row * 0.178])
  return cells.filter(([x, y]) => (x / 0.60) ** 2 + (y / 0.66) ** 2 < 1)
})()
/** Panal de luz, curvado hacia quien pega. El mapa va del punto del golpe hacia fuera, para que se encienda en onda. */
export const honeyVeil = once(() => gather(HONEY.map(([cx, cy]) => veil(6, 3, (u, v) => {
  const a = u * TAU + Math.PI / 6, r = mix(0.066, 0.108, v), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r
  return [x, y, 0.20 - (x * x + y * y) * 0.42]
}, (_u, v) => ['#ffffff', v > 0.5 ? 1 : 0.30], () => [Math.min(1, Math.hypot(cx, cy) / 0.72), 0.5]))))

// --- Habilidades -----------------------------------------------------------

/** Estrella de oro con bisel: cinco puntas y cuerpo de verdad. */
export const starModel = once(() => assemble(
  plate(star(5, 0.115, 0.050), '#d99a1e', '#ffdf7a', { thick: 0.030, bevel: 0.014 }),
  ...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * TAU + Math.PI / 2; return rod([0, 0, 0.026], [Math.cos(a) * 0.092, Math.sin(a) * 0.092, 0.006], 0.007, () => ['#fff0b4'], { sides: 6, rings: 3 }) }),
))
/**
 * Escudo de la Guardia: curvo, de roble con chapa de acero, umbo y cantos de
 * bronce. Hexágonos de luz sueltos no decían que nadie estuviera parando nada.
 */
const heater = (u: number, v: number): readonly [number, number] => {
  // `v` baja de la punta (0) a lo alto (1).
  const half = 0.30 * Math.pow(Math.sin(Math.PI * 0.5 * Math.min(1, v * 1.35)), 0.72)
  return [(u - 0.5) * 2 * half, v * 0.82]
}
const shieldSkin = (lift: number, shade: (u: number, v: number) => Shade) => surface(26, 26, (u, v) => { const [x, y] = heater(u, v); return [x, y, 0.105 - x * x * 1.15 + lift] }, shade)
export const shieldModel = once(() => assemble(
  shieldSkin(0, (u, v) => [Math.abs(u - 0.5) < 0.085 || Math.abs(v - 0.62) < 0.060 ? '#c8ced8' : '#4c5f86']),
  shieldSkin(-0.030, () => ['#3a281a']),
  ball([0, 0.51, 0.118], 0.062, '#e2e6ee', 0.7, 14), hoop(0.080, 0.014, () => ['#c8923a']).rotateX(Math.PI / 2).translate(0, 0.51, 0.106),
))
export const shieldRimModel = once(() => {
  const edge = (side: number) => limb({ path: Array.from({ length: 9 }, (_, i) => { const [x, y] = heater(side > 0 ? 1 : 0, 0.02 + (i / 8) * 0.98); return [x, y, 0.105 - x * x * 1.15] as const }), radius: () => 0.021, shade: () => ['#d8a24a'], sides: 8, rings: 24 })
  return assemble(edge(1), edge(-1), limb({ path: Array.from({ length: 7 }, (_, i) => { const [x, y] = heater(i / 6, 1); return [x, y, 0.105 - x * x * 1.15] as const }), radius: () => 0.021, shade: () => ['#d8a24a'], sides: 8, rings: 16 }),
    ...[0.16, 0.50, 0.86].flatMap((v) => [0.06, 0.94].map((u) => { const [x, y] = heater(u, v); return ball([x * 0.9, y, 0.118 - x * x * 1.15], 0.017, '#f0c46a', 1, 7) })))
})
/** Placa de la cúpula que absorbe: un hexágono de cristal con canto. */
export const cellModel = once(() => plate(polygon(Array.from({ length: 6 }, (_, i): Spot2 => { const a = (i / 6) * TAU + Math.PI / 6; return [Math.cos(a) * 0.150, Math.sin(a) * 0.150] })), '#7fd8ff', '#e8fbff', { thick: 0.016, bevel: 0.012 }))
/** Punta de lanza que atraviesa: acero con el filo al rojo. Apunta a +X. */
export const lanceModel = once(() => assemble(
  gem(1.15, 0.085, 4, ['#f4f6fa', '#a8b2c0', '#d4dae4', '#8c96a6']),
  limb({ path: [[-0.62, 0, 0], [-0.30, 0, 0.0001], [0, 0, 0]], radius: (u) => 0.018 + 0.016 * u, shade: () => ['#c8923a'], sides: 10, rings: 10 }),
))
/** Estela de la lanza: un cono de aire que se abre hacia atrás. Apunta a +X. */
export const coneVeil = once(() => veil(44, 10, (u, v) => { const r = 0.035 + 0.30 * Math.pow(v, 1.5); return [-v * 1.5, Math.cos(u * TAU) * r, Math.sin(u * TAU) * r] }, (_u, v) => ['#ffffff', Math.pow(1 - v, 1.3) * Math.min(1, v * 9)]))
/** Aro de aire de pie, que abre a +X lo que pasa por él. */
export const hoopVeil = once(() => veil(64, 6, (u, v) => { const r = mix(0.62, 1, v); return [0, Math.cos(u * TAU) * r, Math.sin(u * TAU) * r] }, (_u, v) => ['#ffffff', v > 0.84 ? (1 - v) / 0.16 : Math.pow(v / 0.84, 2.4)]))
/** Raya de velocidad: fina, larga y afilada por los dos lados. */
export const dashVeil = once(() => veil(18, 2, (u, v) => [u - 0.5, (v - 0.5) * 0.050 * Math.sin(Math.PI * u), 0], (u, v) => ['#ffffff', v === 0.5 ? Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 1.2) : 0]))
/** Silueta de una carta en pie, encendida por los bordes: lo que deja atrás la que sale disparada. Con la misma inclinación que la ficha. */
export const echoVeil = once(() => veil(28, 36, (u, v) => [(u - 0.5) * 0.735, v * 1.055, 0.146 - v * 0.292], (u, v) => {
  const edge = Math.min(Math.min(u, 1 - u) * 0.735, Math.min(v, 1 - v) * 1.055)
  // El borde solo insinuado: muy marcado, parecían marcos de ventana.
  return ['#ffffff', 0.26 * (0.4 + 0.6 * (1 - v)) + 0.55 * Math.exp(-edge / 0.055)]
}))

// --- Hechizos de ayuda -----------------------------------------------------

/** Cinta de luz que sube dando vuelta y media a la carta. */
export const ribbonVeil = once(() => veil(96, 4, (u, v) => {
  const a = u * TAU * 1.55, r = 0.50 - 0.13 * u
  return [Math.cos(a) * r, 0.02 + u * 1.22 + (v - 0.5) * 0.12 * Math.sin(Math.PI * mix(0.05, 1, u)), Math.sin(a) * r * 0.9]
}, (u, v) => ['#ffffff', Math.pow(Math.sin(Math.PI * v), 1.6) * Math.pow(Math.sin(Math.PI * mix(0.03, 1, u)), 0.8)]))
/** Flor de luz que se abre en la losa: tres coronas de pétalos. */
export const bloomVeil = once(() => gather([[6, 0.98, 0.25], [6, 0.66, 0.20], [12, 0.40, 0.09]].flatMap(([count, long, wide], ring) => Array.from({ length: count! }, (_, i) => veil(6, 8, (u, v) => {
  const a = ((i + (ring % 2) * 0.5) / count!) * TAU, w = (u - 0.5) * 2 * wide! * Math.sin(Math.PI * Math.pow(v, 0.8)), r = 0.06 + v * (long! - 0.06)
  return [Math.cos(a) * r - Math.sin(a) * w, 0, Math.sin(a) * r + Math.cos(a) * w]
}, (u, v) => ['#ffffff', (Math.abs(u - 0.5) > 0.4 ? 0.95 : 0.28) * Math.pow(1 - v, 0.4)])))))
/** Losa con runa: la piedra que se levanta para proteger. */
export const wardStoneModel = once(() => assemble(box(0.26, 0.58, 0.085, '#8d8a84', '#b8b4ab', 0.020), box(0.20, 0.060, 0.10, '#7a766f', '#a5a198', 0.014).translate(0, 0.57, 0)))
/** Sus letras, que arden por delante. */
export const wardRuneVeil = once(() => {
  const line = (points: readonly Spot2[]) => points
  const tall = strokes([line([[0, 0.14], [0, 0.48]]), line([[0, 0.48], [0.062, 0.39], [0, 0.31]]), line([[0, 0.31], [-0.062, 0.22], [0, 0.14]]), line([[-0.07, 0.43], [0, 0.48], [0.07, 0.43]])], () => 0.014, () => ['#ffffff'])
  // Los trazos nacen tumbados en la mesa: de pie, la que era la profundidad pasa a ser la altura.
  return tall.rotateX(-Math.PI / 2).translate(0, 0, 0.052)
})
/** Flecha de maniobra, tumbada en la losa: por aquí. Apunta a -Z. */
export const chevronVeil = once(() => strokes([[[-0.20, 0.10], [0, -0.10], [0.20, 0.10]]], () => 0.050, () => ['#ffffff']))
