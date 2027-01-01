import { shellRim } from './arrivalModels'
import { gather, hash, orb, pool, rays, shaft, strokes, TAU, veil, type Spot2 } from './arrivalShapes'
import { blend, mix, once, type Point, type Shade } from './weaponModels'

/**
 * La luz, el humo y la tinta de las entradas: láminas sin grosor que pinta el
 * programa de velos de `arrivalMatter.ts`. Las que son luz que cae en la mesa
 * (`lights`) aclaran lo que hay debajo; el resto se ven por sí mismas.
 */

/** Cuadrado que mira a la cámara: chispas, fogonazos y bocanadas. */
export const puffVeil = once(() => veil(1, 1, (u, v) => [u - 0.5, v - 0.5, 0], () => ['#ffffff']))
/** El mismo, tumbado en la mesa. */
export const lampVeil = once(() => veil(1, 1, (u, v) => [u - 0.5, 0, v - 0.5], () => ['#ffffff']))
/** La luz en la carta, que va un poco echada hacia atrás: fuerte abajo o fuerte arriba. */
const onCard = (shade: (u: number, v: number) => Shade) => veil(8, 12, (u, v) => [(u - 0.5) * 0.735, v * 1.055, 0.146 - v * 0.292 + 0.020], shade)
export const underlitVeil = once(() => onCard((u, v) => ['#ffffff', Math.pow(1 - v, 1.5) * (0.65 + 0.35 * Math.sin(Math.PI * u))]))
export const overlitVeil = once(() => onCard((u, v) => ['#ffffff', Math.pow(v, 1.3) * (0.75 + 0.25 * Math.sin(Math.PI * u))]))
/** Columna de luz que baja del cielo, mirando a la cámara: blanda por los lados y deshilachada hacia arriba. */
export const beamVeil = once(() => veil(12, 16, (u, v) => [(u - 0.5) * mix(1, 0.62, v), v, 0], (u, v) => ['#ffffff', Math.pow(Math.sin(Math.PI * u), 2.4) * Math.pow(1 - v, 1.15)]))
/** Ráfaga que sube dando vueltas: se afina en las puntas. */
export const gustVeil = once(() => veil(64, 2, (u, v) => {
  const a = u * TAU * 0.85, r = 0.52 - 0.10 * u
  return [Math.cos(a) * r, u * 0.55 + (v - 0.5) * 0.085 * Math.sin(Math.PI * u), Math.sin(a) * r]
}, (u, v) => ['#ffffff', v === 0.5 ? Math.pow(Math.sin(Math.PI * u), 1.2) : 0]))
/** Onda que se abre por el suelo. */
export const ringVeil = once(() => veil(72, 8, (u, v) => [-Math.sin(u * TAU) * mix(0.50, 1, v), 0, -Math.cos(u * TAU) * mix(0.50, 1, v)], (_u, v) => ['#ffffff', v > 0.88 ? (1 - v) / 0.12 : Math.pow(v / 0.88, 2.6)]))

/** Grietas que corren desde el centro y se bifurcan. */
const cracked = (count: number, reach: number, wide: number, shade: (u: number) => Shade) => strokes(Array.from({ length: count }, (_, i) => {
  const fork = i >= count * 0.6, a = (i / (fork ? count * 0.4 : count * 0.6)) * TAU + hash(i, 1) * 0.5, long = reach * (fork ? 0.5 : 0.8 + hash(i, 2) * 0.4), from = fork ? 0.28 : 0.05
  return Array.from({ length: 10 }, (_, j): Spot2 => { const r = from + (j / 9) * long, off = (hash(i, j + 5) - 0.5) * 0.22 * Math.min(1, j / 3) + (fork ? 0.25 * (j / 9) : 0); return [Math.cos(a + off) * r, Math.sin(a + off) * r] })
}), (u) => wide * (1 - u * 0.8), shade)
export const crackVeil = once(() => cracked(18, 0.95, 0.050, (u) => [blend([[0, '#ffb04a'], [0.25, '#ff6a12'], [1, '#b01c04']], u), 1 - u * 0.5]))
/** Las mismas, apagadas: solo la raja negra en la piedra. */
export const fissureVeil = once(() => cracked(16, 0.85, 0.022, (u) => ['#0c0907', 0.85 * (1 - u * 0.6)]))
/** Tiznajo que deja una explosión. */
export const scorchVeil = once(() => pool(0.95, (v) => ['#0b0806', 0.78 * Math.pow(1 - v, 0.9)], (u) => 0.78 + 0.14 * Math.sin(u * TAU * 7) + 0.10 * Math.sin(u * TAU * 11 + 2)))

/** Sello hexagonal del Arcano, con sus letras. */
export const hexVeil = once(() => gather([
  strokes([0.96, 0.84, 0.44].map((r, which) => Array.from({ length: 7 }, (_, i): Spot2 => { const a = (i / 6) * TAU + (which === 1 ? Math.PI / 6 : 0); return [Math.cos(a) * r, Math.sin(a) * r] })), () => 0.024, () => ['#5f9cff']),
  strokes([0, 1, 2].map((i): Spot2[] => { const a = (i / 3) * Math.PI; return [[Math.cos(a) * 0.96, Math.sin(a) * 0.96], [0, 0.0001], [-Math.cos(a) * 0.96, -Math.sin(a) * 0.96]] }), () => 0.014, () => ['#5a6cff', 0.7]),
  strokes(Array.from({ length: 24 }, (_, i): Spot2[] => { const a = (i / 24) * TAU + 0.06, r = 0.69; return [0, 1, 2, 3].map((k): Spot2 => [Math.cos(a + (hash(i, k) - 0.5) * 0.13) * (r + (k / 3) * 0.10), Math.sin(a + (hash(i, k) - 0.5) * 0.13) * (r + (k / 3) * 0.10)]) }), () => 0.013, () => ['#7fb4ff', 0.95]),
]))
/** Chispazo entre dos cristales: una tira quebrada de un metro, en cruz para que se vea desde cualquier lado. */
export const boltVeil = once(() => gather([0, 1].map((flat) => veil(12, 2, (u, v) => {
  const i = Math.round(u * 12), off = (salt: number) => (i === 0 || i === 12 ? 0 : (hash(i, salt) - 0.5) * 0.20), wide = (v - 0.5) * 0.075
  return [u, off(3) + (flat ? 0 : wide), off(9) + (flat ? wide : 0)]
}, (_u, v) => [v === 0.5 ? '#f2f8ff' : '#5a8cff', v === 0.5 ? 1 : 0]))))

const PANES = ['#ff3040', '#ffc040', '#3058ff', '#20c878', '#ffc040', '#a038ff'] as const
/** Luz que atraviesa una vidriera: cada paño tiñe su tira. */
export const glassVeil = once(() => shaft(0.66, 0.34, 3.4, (u, v) => [PANES[Math.floor(u * 11.999) % 6]!, 0.50 * Math.pow(1 - v, 0.8) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, v * 9)))], 60))
/** El rosetón proyectado en la losa: los plomos no dejan pasar luz. */
export const roseVeil = once(() => gather([[0.10, 0.40, 6], [0.46, 0.80, 12], [0.86, 1.0, 24]].flatMap(([from, to, count], ring) => Array.from({ length: count! }, (_, i) => veil(6, 3, (u, v) => {
  const a = ((i + 0.07 + u * 0.86) / count!) * TAU, r = mix(from!, to!, v) * (ring === 1 ? 1 - 0.12 * Math.pow(u * 2 - 1, 2) * v : 1)
  return [Math.cos(a) * r, 0, Math.sin(a) * r]
}, () => [PANES[(i + ring) % 6]!, 1])))))

/** El filo encendido de la grieta: sigue el borde quebrado del hueco. */
export const riftEdgeVeil = once(() => veil(120, 4, (u, v) => {
  const a = u * TAU, ragged = 1 + 0.085 * Math.sin(a * 5 + 1) + 0.055 * Math.sin(a * 11 + 2.3) + 0.035 * Math.sin(a * 19), r = ragged + (v - 0.30) * 0.34
  return [Math.cos(a) * r, 0, Math.sin(a) * r]
}, (_u, v) => [blend([[0, '#5a14c0'], [0.28, '#ffffff'], [0.45, '#d8a8ff'], [1, '#4a0cb0']], v), v < 0.3 ? v / 0.3 : Math.pow(1 - (v - 0.3) / 0.7, 1.7)], (u, v) => [v, u]))
/** Embudo de arena. */
export const vortexVeil = once(() => veil(52, 22, (u, v) => { const r = 0.32 + 0.66 * Math.pow(v, 1.3) + 0.05 * Math.sin(v * 17); return [-Math.sin(u * TAU) * r, v * 1.95, -Math.cos(u * TAU) * r] }, (u, v) => [blend([[0, '#5f4018'], [0.5, '#a57a40'], [1, '#d0aa70']], (Math.sin(u * TAU * 3 + v * 9) + 1) / 2), Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.9)) * 0.95]))
export const sandVeil = once(() => pool(1.10, (v) => ['#b08850', 0.9 * Math.pow(1 - v, 1.2)]))
/** Escarcha que corre por la losa en agujas. */
export const frostVeil = once(() => gather([
  pool(0.86, (v) => ['#dff0fa', 0.55 * (1 - v)]),
  strokes(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU + hash(i, 3) * 0.2, long = 0.74 + hash(i, 8) * 0.40; return [0, 0.25, 0.5, 0.75, 1].map((s): Spot2 => [Math.cos(a) * s * long, Math.sin(a) * s * long]) }), (u) => 0.040 * (1 - u), () => ['#f4fbff', 0.9]),
  strokes(Array.from({ length: 84 }, (_, i) => { const stem = Math.floor(i / 6), a = (stem / 14) * TAU + hash(stem, 3) * 0.2, side = i % 2 ? 0.95 : -0.95, from = (0.28 + 0.22 * (Math.floor(i / 2) % 3)) * (0.74 + hash(stem, 8) * 0.40); return [0, 0.5, 1].map((s): Spot2 => [Math.cos(a) * from + Math.cos(a + side) * s * 0.20 * (1.1 - from), Math.sin(a) * from + Math.sin(a + side) * s * 0.20 * (1.1 - from)]) }), (u) => 0.020 * (1 - u), () => ['#eaf6ff', 0.85]),
]))
/** La sombra de luz de la rueda: aro, radios y puntas, para proyectarla en la losa. */
export const mandalaVeil = once(() => gather([
  strokes([0.98, 0.84, 0.34].map((r) => Array.from({ length: 49 }, (_, i): Spot2 => [Math.cos((i / 48) * TAU) * r, Math.sin((i / 48) * TAU) * r])), () => 0.040, () => ['#ffc860']),
  strokes(Array.from({ length: 8 }, (_, i): Spot2[] => { const a = (i / 8) * TAU; return [0.34, 0.6, 0.98].map((r): Spot2 => [Math.cos(a) * r, Math.sin(a) * r]) }), () => 0.045, () => ['#ffb040', 0.9]),
  strokes(Array.from({ length: 32 }, (_, i): Spot2[] => { const a = (Math.floor(i / 2) / 16) * TAU, s = i % 2 ? 1 : -1; return [[Math.cos(a + s * 0.19) * 0.50, Math.sin(a + s * 0.19) * 0.50], [Math.cos(a + s * 0.10) * 0.68, Math.sin(a + s * 0.10) * 0.68], [Math.cos(a) * 0.78, Math.sin(a) * 0.78]] }), () => 0.020, () => ['#ffd890', 0.9]),
]))
/** Círculo de tinta de una sola pincelada, que se adelgaza al final. */
export const ensoVeil = once(() => strokes([Array.from({ length: 57 }, (_, i): Spot2 => { const a = -2.1 + (i / 56) * TAU * 0.93, r = 0.84 + 0.05 * Math.sin(i * 0.23); return [Math.cos(a) * r, Math.sin(a) * r] })], (u) => 0.17 * (1 - Math.pow(u, 1.6) * 0.78) * (0.55 + 0.45 * Math.min(1, u * 14)), () => ['#0c1210', 1]))
export const sunRayVeil = once(() => rays(24, 0.40, (i) => (i % 2 ? 1.15 : 1.65), 0.16, (u) => [blend([[0, '#ffe08a'], [1, '#ff8a14']], u), Math.pow(1 - u, 1.5) * 0.8]))

/** Huella de garra: almohadilla, cuatro dedos y sus uñas. Apunta a -Z. */
export const pawVeil = once(() => {
  const pad = (x: number, z: number, r: number, squash = 1) => veil(16, 3, (u, v) => [x - Math.sin(u * TAU) * v * r, 0, z - Math.cos(u * TAU) * v * r * squash], (_u, v) => ['#120a05', 0.88 * (1 - Math.pow(v, 4))])
  return gather([pad(0, 0.06, 0.15, 0.82), ...([[-0.17, -0.07], [-0.065, -0.16], [0.065, -0.16], [0.17, -0.07]] as const).flatMap(([x, z]) => [pad(x, z, 0.062, 1.25), pad(x * 1.12, z - 0.115, 0.022, 2.2)])])
})
/** Surcos en la losa: el fondo negro y la rebaba clara de un lado, que es donde da la luz. */
export const gougeVeil = once(() => gather([['#0d0804', 0, 0.95, 0.050], ['#e0d2b8', 0.050, 0.40, 0.016]].map(([color, shift, alpha, wide]) => strokes([-0.27, -0.09, 0.09, 0.27].map((x, k) => Array.from({ length: 11 }, (_, i): Spot2 => [x + Math.sin(i * 0.34 + k * 0.4) * 0.055 + Number(shift), -0.62 + Math.abs(x) * 0.4 + i * 0.125])), (u) => Number(wide) * Math.sin(Math.PI * mix(0.05, 1, Math.pow(u, 0.7))), () => [String(color), Number(alpha)]))))
/** Encaje de espuma que se queda en la losa. */
export const foamVeil = once(() => pool(1.0, (v) => [blend([[0, '#8fc8c4'], [0.6, '#cfeae4'], [1, '#ffffff']], v), v < 0.6 ? 0.25 + v * 0.3 : Math.sin(Math.PI * mix(0.42, 1, (v - 0.6) / 0.4))], (u) => 0.86 + 0.10 * Math.sin(u * TAU * 6) + 0.05 * Math.sin(u * TAU * 11)))
/** Franja de mesa de lado a lado: la espuma y la nieve que deja lo que la cruza, fila a fila. */
export const stripVeil = once(() => veil(36, 4, (u, v) => [(u - 0.5) * 8.4, 0, (v - 0.5) * 1.5], (u, v) => ['#ffffff', Math.pow(Math.sin(Math.PI * v), 0.8) * Math.min(1, Math.min(u, 1 - u) * 9)], (u, v) => [(u - 0.5) * 4.2 - 0.5, (v - 0.5) * 0.75 + 0.5]))
/** Cortina de nieve en polvo que arrastra el viento, de pie y de lado a lado: se pinta a rachas tumbadas. */
export const squallVeil = once(() => veil(28, 10, (u, v) => [(u - 0.5) * 11, v * 3.1, 0.30 * Math.sin(u * 9) + 0.16 * Math.sin(u * 21 + v * 3)], (u, v) => ['#ffffff', Math.pow(Math.sin(Math.PI * u), 0.5) * Math.pow(1 - v, 0.75) * Math.min(1, v * 7 + 0.25)], (u, v) => [(u - 0.5) * 3 - 0.2, v]))
/** Red de luz del fondo del mar. */
export const causticVeil = once(() => pool(1.25, (v) => ['#a8fff2', Math.pow(1 - v, 0.8)]))
/** Hilos de micelio que se encienden desde el pie de la seta. */
export const myceliumVeil = once(() => strokes(Array.from({ length: 34 }, (_, i) => {
  const a = (i / 34) * TAU, far = i % 2
  return Array.from({ length: 10 }, (_, j): Spot2 => { const r = (far ? 0.42 : 0.10) + (j / 9) * (far ? 0.78 : 0.92), off = Math.sin(j * 1.3 + i * 2.1) * 0.12 + (far ? 0.14 : 0); return [Math.cos(a + off) * r, Math.sin(a + off) * r] })
}), (u) => 0.018 * (1 - u * 0.7), () => ['#6ff0d8', 1]))
/** Luz que sale por la puerta: el hueco encendido y la claridad que se tiende en la losa. */
export const doorwayVeil = once(() => veil(6, 8, (u, v) => [(u - 0.5) * 0.98, v * 1.36, 0], (u, v) => [blend([[0, '#ff8a24'], [0.6, '#ffb450'], [1, '#ffd890']], v), 0.9 * Math.sin(Math.PI * mix(0.14, 0.86, u))]))
export const doorSpillVeil = once(() => veil(8, 10, (u, v) => [(u - 0.5) * mix(0.9, 2.3, v), 0, v * 1.7], (u, v) => ['#ffffff', Math.pow(1 - v, 1.1) * Math.pow(Math.sin(Math.PI * mix(0.05, 0.95, u)), 0.7)]))
/** Herradura marcada en el suelo, con sus clavos; la boca mira a +Z. */
export const hoofVeil = once(() => strokes([Array.from({ length: 15 }, (_, i): Spot2 => { const a = Math.PI * 0.84 + (i / 14) * Math.PI * 1.32; return [Math.cos(a) * 0.085, Math.sin(a) * 0.105] })], (u) => 0.032 * (0.7 + 0.5 * Math.sin(Math.PI * u)), () => ['#120b06', 1]))

/** Cortina de aurora: flecos que suben, verdes abajo y violetas arriba, con el pliegue más claro donde se dobla. */
export const auroraVeil = once(() => veil(110, 14, (u, v) => [(u - 0.5) * 2.7, v * 2.2 + 0.12 * Math.sin(u * 11), 0.30 * Math.sin(u * 9.5) + 0.12 * Math.sin(u * 23)], (u, v) => {
  const fold = 0.55 + 0.45 * Math.abs(Math.cos(u * 9.5) * 0.7 + Math.cos(u * 23) * 0.3), fringe = 0.72 + 0.28 * Math.sin(u * 160 + Math.sin(u * 37) * 4)
  return [blend([[0, '#c8ffd8'], [0.10, '#30f090'], [0.42, '#10b8a8'], [0.72, '#5a38ff'], [1, '#b020e0']], v), 0.70 * Math.pow(1 - v, 1.1) * Math.min(1, v * 11 + 0.15) * Math.sin(Math.PI * u) * fold * fringe]
}))
/** Cuerdas del kantele: cinco hilos de luz de arriba abajo. */
export const stringVeil = once(() => veil(24, 2, (u, v) => [(v - 0.5) * 0.026, u, 0], (u, v) => ['#fff0c0', v === 0.5 ? Math.pow(Math.sin(Math.PI * u), 0.6) : 0], (u, v) => [v, u]))

/** Huella de saurio de tres dedos. */
export const trackVeil = once(() => {
  const toe = (a: number, long: number) => veil(6, 10, (u, v) => { const w = 0.15 * Math.pow(Math.sin(Math.PI * mix(0.12, 1, v)), 0.6), x = (u - 0.5) * 2 * w, z = -0.02 - v * long; return [x * Math.cos(a) - z * Math.sin(a), 0, x * Math.sin(a) + z * Math.cos(a)] }, (u) => ['#140d06', 0.85 * Math.min(1, Math.sin(Math.PI * u) * 2.4 + 0.1)])
  return gather([toe(0, 0.74), toe(0.72, 0.60), toe(-0.72, 0.60), veil(20, 4, (u, v) => [-Math.sin(u * TAU) * v * 0.27, 0, 0.10 - Math.cos(u * TAU) * v * 0.24], (_u, v) => ['#140d06', 0.85 * (1 - Math.pow(v, 6))])])
})
/** Luz que se escapa por la raja del cascarón. */
export const seamVeil = once(() => veil(90, 2, (u, v) => { const w = shellRim(u), a = w * Math.PI, r = 0.49 * Math.sin(a) * (1 + 0.10 * Math.cos(a)); return [-Math.sin(u * TAU) * r, 0.62 - 0.62 * Math.cos(a) + (v - 0.5) * 0.09, -Math.cos(u * TAU) * r] }, (_u, v) => ['#ffc860', v === 0.5 ? 1 : 0]))

/** El sol que sale: disco que quema, corona y resplandor. */
// Con amarillo claro en el centro salía un disco blanco: el revelado de la mesa quema lo que pasa de ahí.
export const dawnVeil = once(() => orb(1.0, (v) => [blend([[0, '#ffdc78'], [0.30, '#ffc247'], [0.45, '#ff9a22'], [0.50, '#ff7a14'], [0.56, '#ff6a1a'], [0.75, '#f04418'], [1, '#c02030']], v), v < 0.47 ? 1.0 : v < 0.52 ? mix(1.0, 0.72, (v - 0.47) / 0.05) : 0.72 * Math.pow(1 - (v - 0.52) / 0.48, 1.9)]))
export const dawnRayVeil = once(() => rays(30, 0.50, (i) => 1.3 + 0.9 * hash(i, 4), 0.13, (u) => [blend([[0, '#ffc860'], [1, '#ff6a24']], u), Math.pow(1 - u, 1.7) * 0.8]))
/** Línea del horizonte que se abre al salir el sol. */
export const horizonVeil = once(() => veil(24, 2, (u, v) => [(u - 0.5) * 3.4, 0, (v - 0.5) * 0.18], (u, v) => ['#ffe09a', v === 0.5 ? Math.pow(Math.sin(Math.PI * u), 1.5) : 0]))
/** Luz rasante del amanecer, que entra por detrás y se alarga hacia quien mira. */
export const dawnSpillVeil = once(() => gather(Array.from({ length: 7 }, (_, i) => veil(3, 8, (u, v) => { const a = (i - 3) * 0.20 + (u - 0.5) * 0.15, r = mix(0.2, 2.3, v); return [Math.sin(a) * r, 0, -0.55 + Math.cos(a) * r] }, (u, v) => ['#ffffff', Math.pow(1 - v, 0.9) * Math.sin(Math.PI * mix(0.1, 0.9, u))]))))
/** El cerco de la luna. */
export const moonHaloVeil = once(() => orb(1.0, (v) => [blend([[0, '#c8d4ff'], [0.45, '#a8b8ff'], [1, '#4a5cb8']], v), v < 0.40 ? 0.2 : 0.75 * Math.pow(1 - (v - 0.40) / 0.60, 2.2)]))
/** Tres zarpazos en el aire, curvados, con el canto encendido. */
const claws = (wide: number, shade: (u: number) => Shade) => gather([-0.36, -0.12, 0.12, 0.36].map((x, i) => veil(26, 4, (u, v) => {
  const y = 0.76 - u * 1.52 + Math.abs(x) * 0.10, w = wide * (1 - Math.abs(x) * 0.6) * Math.pow(Math.sin(Math.PI * mix(0.02, 0.98, Math.pow(u, 0.75))), 0.9)
  return [x + 0.24 * Math.cos(u * 2.4) - 0.05 * i + (v - 0.5) * 2 * w, y, 0]
}, (_u, v) => shade(v))))
export const ripVeil = once(() => claws(0.034, () => ['#020104', 1]))
/** La luz solo por los cantos: llena, la raja era una tira de plástico rojo. */
export const ripEdgeVeil = once(() => claws(0.074, (v) => [v === 0.25 || v === 0.75 ? '#ff3a0c' : '#8a0208', v === 0.25 || v === 0.75 ? 1 : 0]))
/** Destello de cuatro puntas. */
export const twinkleVeil = once(() => rays(4, 0.0, () => 0.5, 0.22, (u) => [blend([[0, '#fff6d0'], [1, '#ffb030']], u), Math.pow(1 - u, 1.6)]))
/** Cinta de humo que sale de la lámpara dando vueltas y se ensancha. */
export const genieVeil = once(() => veil(80, 4, (u, v) => {
  const a = u * TAU * 1.6, r = 0.05 + 0.34 * u, wide = 0.05 + 0.24 * u
  return [Math.cos(a) * r, 0.30 + u * 1.0 + (v - 0.5) * wide, Math.sin(a) * r * 0.8]
}, (u, v): Shade => [blend([[0, '#ffc850'], [0.22, '#2878f0'], [0.6, '#4a28f0'], [1, '#9838f0']], u), Math.sin(Math.PI * v) * Math.sin(Math.PI * mix(0.06, 1, u))]))
/** Grieta que baja por el hielo justo antes de reventar. */
export const iceCrackVeil = once(() => gather([0, 1, 2, 3, 4, 5].map((i) => veil(8, 2, (u, v): Point => {
  const k = Math.round(u * 8), from: Point = [(hash(i, 1) - 0.5) * 0.15, 0.55 + (hash(i, 2) - 0.5) * 0.3, 0], a = (i / 6) * TAU + hash(i, 3), long = 0.34 + 0.30 * hash(i, 4)
  return [from[0] + Math.cos(a) * u * long + (hash(k, i + 20) - 0.5) * 0.09 + (v - 0.5) * 0.024 * (1 - u), from[1] + Math.sin(a) * u * long + (hash(k, i + 40) - 0.5) * 0.09 + (v - 0.5) * 0.024 * (1 - u), 0.02]
}, (_u, v) => ['#ffffff', v === 0.5 ? 1 : 0]))))
