import { BufferAttribute, BufferGeometry, Color, IcosahedronGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { plate } from './armoury'
import { limb, mix, type Point, type Shade } from './weaponModels'

/**
 * Herramientas de taller para las piezas con las que llega cada pueblo: torno,
 * chapa, tubo, piedra y cinta. Miden en unidades de mundo, con el suelo en Y=0
 * y +Z hacia la cámara.
 *
 * Los colores son los de la materia sin luz encima: un bronce oscuro, una piedra
 * parda. El brillo, el relieve y las manchas los pone `arrivalMatter.ts`; con
 * colores ya claros todo parecía de plástico.
 */
export const TAU = Math.PI * 2
export type Spot2 = readonly [number, number]
type Map2 = (u: number, v: number) => Spot2
type Form = (u: number, v: number) => Point
type Paint = (u: number, v: number) => Shade
const ink = new Color()

const weave = (columns: number, rows: number, at: Form, shade: Paint, map?: Map2): BufferGeometry => {
  const wide = columns + 1, count = wide * (rows + 1)
  const position = new Float32Array(count * 3), color = new Float32Array(count * 4), uv = new Float32Array(count * 2), index: number[] = []
  for (let j = 0; j <= rows; j += 1) for (let i = 0; i <= columns; i += 1) {
    const u = i / columns, v = j / rows, k = j * wide + i, [tint, alpha = 1] = shade(u, v)
    ink.set(tint)
    position.set(at(u, v), k * 3)
    color.set([ink.r, ink.g, ink.b, alpha], k * 4)
    if (map) uv.set(map(u, v), k * 2)
    if (i < columns && j < rows) index.push(k, k + 1, k + wide, k + 1, k + wide + 1, k + wide)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('color', new BufferAttribute(color, 4))
  geometry.setIndex(index)
  if (map) geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  else geometry.computeVertexNormals()
  return geometry
}
/** Chapa curva con cuerpo, a partir de dos parámetros de 0 a 1. */
export const surface = (columns: number, rows: number, at: Form, shade: Paint) => weave(columns, rows, at, shade)
/** Lo mismo, de luz o de humo: lleva coordenadas de dibujo en vez de volumen. */
export const veil = (columns: number, rows: number, at: Form, shade: Paint, map: Map2 = (u, v) => [u, v]) => weave(columns, rows, at, shade, map)
export const gather = (parts: readonly BufferGeometry[]) => { const whole = mergeGeometries([...parts]); for (const part of parts) part.dispose(); return whole }

/** Pieza de torno: el perfil da radio y altura de abajo arriba. La costura queda detrás. */
export const turned = (profile: (v: number) => Spot2, shade: Paint, sides = 28, rows = 20) => surface(sides, rows, (u, v) => {
  const [radius, y] = profile(v)
  return [-Math.sin(u * TAU) * radius, y, -Math.cos(u * TAU) * radius]
}, shade)
/** Perfil a tramos rectos, para `turned`. */
export const along = (stops: readonly (readonly [v: number, radius: number, y: number])[]) => (v: number): Spot2 => {
  const next = Math.max(1, stops.findIndex(([at]) => v <= at)), [from, r0, y0] = stops[next - 1]!, [to, r1, y1] = stops[next]!, u = (v - from) / (to - from)
  return [mix(r0, r1, u), mix(y0, y1, u)]
}
export const polygon = (points: readonly Spot2[]) => `M${points.map(([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`).join(' L')} Z`
export const round = (radius: number, sides = 28) => polygon(Array.from({ length: sides }, (_, i) => [Math.cos((i / sides) * TAU) * radius, Math.sin((i / sides) * TAU) * radius]))
export const star = (points: number, outer: number, inner: number) => polygon(Array.from({ length: points * 2 }, (_, i) => { const a = (i / points) * Math.PI + Math.PI / 2, r = i % 2 ? inner : outer; return [Math.cos(a) * r, Math.sin(a) * r] }))
/** Sillar con el canto comido: se apoya en Y=0. */
export const box = (w: number, h: number, d: number, face: string, edge: string, bevel = 0.018) => plate(`M${-w / 2},0 L${w / 2},0 L${w / 2},${h} L${-w / 2},${h} Z`, face, edge, { thick: d, bevel })
export const rod = (from: Point, to: Point, radius: number, shade: (u: number) => Shade, options: { readonly sides?: number; readonly rings?: number; readonly flat?: number } = {}) => limb({
  path: [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2 + 0.0002], to], radius: () => radius, shade, sides: options.sides ?? 9, rings: options.rings ?? 6, flat: options.flat,
})
export const ball = (at: Point, radius: number, color: string, squash = 1, fine = 12) => limb({
  path: [[at[0], at[1] - radius * squash, at[2]], [at[0], at[1], at[2] + 0.0002], [at[0], at[1] + radius * squash, at[2]]],
  radius: (u) => radius * Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2))), shade: () => [color], sides: fine, rings: fine,
})
/** Aro en el plano de la pantalla. */
export const hoop = (radius: number, thick: number, shade: (u: number) => Shade, options: { readonly flat?: number; readonly rings?: number; readonly tall?: number; readonly sides?: number } = {}) => limb({
  path: Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * TAU) * radius, Math.sin((i / 24) * TAU) * radius * (options.tall ?? 1), 0] as const), radius: () => thick, shade, flat: options.flat, sides: options.sides ?? 9, rings: options.rings ?? 56,
})

/** Cristal de caras planas, tumbado a lo largo de X. */
export const gem = (long: number, wide: number, sides: number, tints: readonly string[], alpha = 1) => {
  const ring = (x: number, r: number): Point[] => Array.from({ length: sides }, (_, i) => [x, Math.cos((i / sides) * TAU) * r, Math.sin((i / sides) * TAU) * r] as const)
  const points: Point[] = [[long / 2, 0, 0], ...ring(long * 0.2, wide), ...ring(-long * 0.18, wide * 0.84), [-long / 2, 0, 0]]
  const faces = Array.from({ length: sides }, (_, i) => {
    const next = (i + 1) % sides
    return [[0, 1 + i, 1 + next], [1 + i, 1 + sides + i, 1 + sides + next, 1 + next], [2 * sides + 1, 1 + sides + next, 1 + sides + i]] as const
  }).flat()
  const position: number[] = [], color: number[] = []
  faces.forEach((face, which) => {
    ink.set(tints[which % tints.length]!)
    for (let i = 1; i < face.length - 1; i += 1) for (const corner of [face[0], face[i]!, face[i + 1]!]) { position.push(...points[corner]!); color.push(ink.r, ink.g, ink.b, alpha) }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(color), 4))
  geometry.computeVertexNormals()
  return geometry
}
/** Vuelve translúcida una pieza maciza. */
export const glaze = (geometry: BufferGeometry, alpha: (x: number, y: number, z: number) => number) => {
  const at = geometry.getAttribute('position'), color = geometry.getAttribute('color')
  for (let i = 0; i < at.count; i += 1) color.setW(i, alpha(at.getX(i), at.getY(i), at.getZ(i)))
  return geometry
}
export const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }
/** Bulto suave en el espacio: dos puntos iguales dan siempre lo mismo, así que las caras vecinas no se separan. */
export const lump = (x: number, y: number, z: number, seed = 0) => Math.sin(x * 5.1 + seed) * Math.sin(y * 4.7 + seed * 1.7 + 1) * Math.sin(z * 5.6 + seed * 0.6 + 2) + 0.5 * Math.sin(x * 11.3 + y * 9.1 + seed * 2.3) * Math.sin(z * 12.7 - y * 7.3 + seed)
export const bend = (from: Point, angle: number): Point => [from[0] * Math.cos(angle) - from[1] * Math.sin(angle), from[0] * Math.sin(angle) + from[1] * Math.cos(angle), from[2]]

/** Piedra o terrón de radio 1, de caras partidas. */
export const rock = (seed: number, options: { readonly rough?: number; readonly squash?: number; readonly fine?: number; readonly tints?: readonly string[] } = {}) => {
  const { rough = 0.28, squash = 0.78, fine = 1, tints = ['#ffffff', '#d8d2c6', '#aaa398'] } = options
  const shape = new IcosahedronGeometry(1, fine), at = shape.getAttribute('position'), color = new Float32Array(at.count * 4)
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), r = 1 + lump(x, y, z, seed) * rough
    at.setXYZ(i, x * r * (1 + 0.25 * hash(seed, 1)), y * r * squash, z * r)
    ink.set(tints[Math.floor(i / 3) % tints.length]!)
    color.set([ink.r, ink.g, ink.b, 1], i * 4)
  }
  shape.deleteAttribute('uv')
  shape.setAttribute('color', new BufferAttribute(color, 4))
  shape.computeVertexNormals()
  return shape
}

// --- Luz, humo y tinta ---------------------------------------------------

const planar = (at: Form): Map2 => (u, v) => { const [x, , z] = at(u, v); return [x * 0.5 + 0.5, z * 0.5 + 0.5] }
/** Mancha redonda en el suelo; `shade` va del centro (0) al borde (1). */
export const pool = (radius: number, shade: (v: number, u: number) => Shade, edge: (u: number) => number = () => 1, squash = 1) => {
  const at: Form = (u, v) => [-Math.sin(u * TAU) * v * radius * edge(u), 0, -Math.cos(u * TAU) * v * radius * edge(u) * squash]
  return veil(48, 10, at, (u, v) => shade(v, u), planar(at))
}
/** Cintas tumbadas en el suelo con el borde apagado: grietas, trazos de tinta, arañazos. `u` recorre cada una, así que pueden dibujarse poco a poco. */
export const strokes = (paths: readonly (readonly Spot2[])[], width: (u: number) => number, shade: (u: number) => Shade) => gather(paths.map((path) => veil(path.length - 1, 2, (u, v) => {
  const i = Math.round(u * (path.length - 1)), [x, z] = path[i]!, [ax, az] = path[Math.max(0, i - 1)]!, [bx, bz] = path[Math.min(path.length - 1, i + 1)]!
  const long = Math.hypot(bx - ax, bz - az) || 1, side = (v - 0.5) * 2 * width(u)
  return [x - ((bz - az) / long) * side, 0, z + ((bx - ax) / long) * side]
}, (u, v) => { const [tint, alpha = 1] = shade(u); return [tint, v === 0.5 ? alpha : 0] })))
/** Tubo de luz abierto por arriba. */
export const shaft = (low: number, high: number, tall: number, shade: Paint, sides = 36) => veil(sides, 10, (u, v) => { const r = mix(low, high, v); return [-Math.sin(u * TAU) * r, v * tall, -Math.cos(u * TAU) * r] }, shade)
/** Puñado de rayos en el plano de la pantalla. */
export const rays = (count: number, inner: number, outer: (i: number) => number, spread: number, shade: (far: number) => Shade) => gather(Array.from({ length: count }, (_, i) => veil(4, 2, (u, v) => {
  const a = (i / count) * TAU + (v - 0.5) * spread * (0.35 + u), r = mix(inner, outer(i), u)
  return [Math.cos(a) * r, Math.sin(a) * r, 0]
}, (u, v) => { const [tint, alpha = 1] = shade(u); return [tint, v === 0.5 ? alpha : 0] })))
/** Disco en el plano de la pantalla, con halo. */
export const orb = (radius: number, shade: (v: number, u: number) => Shade) => veil(52, 16, (u, v) => [-Math.sin(u * TAU) * v * radius, Math.cos(u * TAU) * v * radius, 0], (u, v) => shade(v, u), (u, v) => [0.5 - Math.sin(u * TAU) * v * 0.5, 0.5 + Math.cos(u * TAU) * v * 0.5])
