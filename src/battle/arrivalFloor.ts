import { BufferAttribute, BufferGeometry, Color, Matrix3, type Mesh, type MeshStandardMaterial, type Object3D } from 'three'
import type { Position } from '../game'
import type { FloorLook } from './arrivalMatter'
import { TILE_SIZE } from './grid/gridCoordinates'
import { once } from './weaponModels'

/**
 * La losa de la casilla, rota. Lo que revienta al llegar una carta es el suelo
 * que se está viendo, con su mismo dibujo: antes saltaban piedras de otro color
 * encima de una losa intacta y se notaba que no venían de allí.
 *
 * Los trozos encajan entre sí como los de un plato y, al recogerse, quedan al
 * ras: cuando desaparecen, debajo está la losa de siempre y no se ve el cambio.
 */
export interface Shard {
  readonly geometry: BufferGeometry
  /** Su sitio en la losa, medido desde el centro de la casilla. */
  readonly x: number; readonly z: number
  /** Hacia dónde queda del centro y a qué distancia. */
  readonly angle: number; readonly far: number
  readonly size: number
}
type Spot2 = readonly [number, number]
const HALF = TILE_SIZE / 2
const fract = (n: number) => n - Math.floor(n)
const dot = (x: number, z: number) => fract(Math.sin(x * 127.1 + z * 311.7) * 43758.5453)
const smooth = (x: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g)
  return (dot(i, j) * (1 - u) + dot(i + 1, j) * u) * (1 - v) + (dot(i, j + 1) * (1 - u) + dot(i + 1, j + 1) * u) * v
}
/** Lo que se tuerce la rotura en cada punto. Depende solo del sitio, así que los dos trozos vecinos se tuercen igual y encajan. */
const ragged = ([x, z]: Spot2): Spot2 => {
  if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 0.012) return [x, z]
  const push = (salt: number) => (smooth(x * 7 + salt, z * 7 - salt) - 0.5) * 0.075 + (smooth(x * 24 - salt, z * 24 + salt) - 0.5) * 0.030
  return [x + push(3.1), z + push(17.7)]
}
/** Se queda con lo que está más cerca de `a` que de `b`. */
const nearer = (shape: readonly Spot2[], a: Spot2, b: Spot2): readonly Spot2[] => {
  const nx = b[0] - a[0], nz = b[1] - a[1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2
  const off = (p: Spot2) => (p[0] - mx) * nx + (p[1] - mz) * nz
  return shape.flatMap((p, i) => {
    const q = shape[(i + 1) % shape.length]!, dp = off(p), dq = off(q), kept: Spot2[] = dp <= 0 ? [p] : []
    if (dp * dq < 0) { const u = dp / (dp - dq); kept.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]) }
    return kept
  })
}
const CUT = 0.03
const TILE: readonly Spot2[] = [[HALF, -HALF + CUT], [HALF, HALF - CUT], [HALF - CUT, HALF], [-HALF + CUT, HALF], [-HALF, HALF - CUT], [-HALF, -HALF + CUT], [-HALF + CUT, -HALF], [HALF - CUT, -HALF]]

const paint = new Color()
/** Un trozo con cuerpo: la cara de arriba lleva el dibujo de la losa; el canto y lo de abajo son roca partida. */
const shardOf = (shape: readonly Spot2[], thick: number, hot: boolean): Shard => {
  const ring = shape.flatMap((p, i) => {
    const q = shape[(i + 1) % shape.length]!, steps = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05))
    return Array.from({ length: steps }, (_, k) => ragged([p[0] + (q[0] - p[0]) * k / steps, p[1] + (q[1] - p[1]) * k / steps]))
  })
  const x = ring.reduce((sum, p) => sum + p[0], 0) / ring.length, z = ring.reduce((sum, p) => sum + p[1], 0) / ring.length
  const position: number[] = [], color: number[] = [], laid: number[] = []
  const toward = (p: Spot2, keep: number, y: number, rough = 0): readonly [number, number, number] => {
    const k = keep + (smooth(p[0] * 31 + y * 90, p[1] * 31) - 0.5) * rough
    return [(p[0] - x) * k, y, (p[1] - z) * k]
  }
  const size = Math.max(...ring.map((p) => Math.hypot(p[0] - x, p[1] - z)))
  const chip = 1 - 0.006 / size
  const layers = [
    ring.map((p) => toward(p, chip, 0)), ring.map((p) => toward(p, 1, -0.010)),
    ring.map((p) => toward(p, 0.99, -thick * 0.52, 0.10)), ring.map((p) => toward(p, 0.80, -thick, 0.22)),
  ]
  const tints = hot ? ['#ffffff', '#b8afa2', '#7a5a44', '#ff6a1e', '#ff8a2a'] : ['#ffffff', '#c2b9ab', '#8b8378', '#5f574d', '#4b443b']
  const face = (corners: readonly (readonly [number, number, number])[], shades: readonly string[], top: number) => corners.forEach((corner, i) => {
    position.push(...corner)
    paint.set(shades[i]!)
    color.push(paint.r, paint.g, paint.b, 1)
    laid.push((corner[0] + x) / TILE_SIZE + 0.5, (corner[2] + z) / TILE_SIZE + 0.5, top)
  })
  ring.forEach((_, i) => {
    const j = (i + 1) % ring.length
    face([[0, 0, 0], layers[0]![j]!, layers[0]![i]!], [tints[0]!, tints[0]!, tints[0]!], 1)
    for (let k = 0; k < 3; k += 1) {
      const a = layers[k]!, b = layers[k + 1]!, top = k ? 0 : 1, high = k ? tints[k]! : tints[0]!, low = k ? tints[k + 1]! : tints[0]!
      face([a[i]!, a[j]!, b[j]!], [high, high, low], top)
      face([a[i]!, b[j]!, b[i]!], [high, low, low], top)
    }
    face([[0, -thick * 1.28, 0], layers[3]![i]!, layers[3]![j]!], [tints[4]!, tints[3]!, tints[3]!], 0)
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(color), 4))
  geometry.setAttribute('laid', new BufferAttribute(new Float32Array(laid), 3))
  geometry.computeVertexNormals()
  return { geometry, x, z, size, angle: Math.atan2(z, x), far: Math.hypot(x, z) }
}
const shatter = (seeds: readonly Spot2[], thick: number, hot = false): readonly Shard[] => seeds
  .map((seed) => seeds.reduce((shape, other) => (other === seed ? shape : nearer(shape, seed, other)), TILE))
  .filter((shape) => shape.length > 2).map((shape) => shardOf(shape, thick, hot))
/** Gajos alrededor del centro, con un corazón de trozos menudos. */
const wheelSeeds = (count: number, core: number, turn = 0.3): readonly Spot2[] => [
  ...Array.from({ length: count }, (_, i): Spot2 => { const a = (i / count) * Math.PI * 2 + turn + (dot(i, 5) - 0.5) * 0.35, r = 0.27 + 0.05 * dot(i, 6); return [Math.cos(a) * r, Math.sin(a) * r] }),
  ...Array.from({ length: core }, (_, i): Spot2 => { const a = (i / core) * Math.PI * 2 + 1.1; return [Math.cos(a) * 0.075, Math.sin(a) * 0.075] }),
]

/** Roca por arriba y lumbre por abajo: la que levanta la lava. */
export const moltenShards = once(() => shatter(wheelSeeds(8, 3), 0.10, true))
/** Gajos grandes: los que empuja desde abajo una raíz, una columna o una seta. */
export const pushedShards = once(() => shatter(wheelSeeds(7, 0), 0.085))
/** Cascote: lo que deja un golpe a plomo. */
export const rubbleShards = once(() => shatter([...wheelSeeds(9, 4, 0.7), ...[[-0.36, -0.36], [0.37, 0.35], [-0.35, 0.37], [0.36, -0.37]] as const], 0.080))

// --- Cómo es la losa de esta casilla ------------------------------------

interface Fit { readonly a: number; readonly b: number; readonly c: number; readonly d: number }
const fits = new WeakMap<BufferGeometry, Fit>()
/** Qué punto del dibujo cae en cada punto de la cara de arriba: se mide en la propia losa, que unas son cajas y otras llevan el canto redondo. */
const fitOf = (geometry: BufferGeometry): Fit => {
  let fit = fits.get(geometry)
  if (!fit) {
    const at = geometry.getAttribute('position'), up = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv')
    let low = -1, high = -1
    for (let i = 0; i < at.count; i += 1) if (up.getY(i) > 0.99) {
      if (low < 0 || at.getX(i) + at.getZ(i) < at.getX(low) + at.getZ(low)) low = i
      if (high < 0 || at.getX(i) + at.getZ(i) > at.getX(high) + at.getZ(high)) high = i
    }
    const a = (uv.getX(high) - uv.getX(low)) / (at.getX(high) - at.getX(low)), c = (uv.getY(high) - uv.getY(low)) / (at.getZ(high) - at.getZ(low))
    fit = { a, b: uv.getX(low) - a * at.getX(low), c, d: uv.getY(low) - c * at.getZ(low) }
    fits.set(geometry, fit)
  }
  return fit
}
const laidToCell = new Matrix3(), cellToMap = new Matrix3()
/** La losa de una casilla, entre todo lo que hay en la escena. */
export const slabUnder = (scene: Object3D, cell: Position): Mesh | undefined => {
  let slab: Mesh | undefined
  scene.traverse((node) => { const at = node.userData.cell as Position | undefined; if (at && at.x === cell.x && at.y === cell.y && 'material' in node) slab ??= node as Mesh })
  return slab
}
/**
 * Cómo se ve ahora esa losa. `turn` es lo que gira la escena respecto a la mesa:
 * quien juega de invitado la mira del revés. Se lee en cada fotograma porque la
 * casilla cambia de color al soltar la carta, y los trozos se quedaban verdes.
 */
export const floorOf = (slab: Mesh, turn: number): FloorLook | undefined => {
  const material = slab.material as MeshStandardMaterial
  if (!material.color) return undefined
  const { map, emissive, emissiveMap, emissiveIntensity } = material
  const { a, b, c, d } = fitOf(slab.geometry), cos = Math.cos(turn) * TILE_SIZE, sin = Math.sin(turn) * TILE_SIZE
  laidToCell.set(cos, sin, -(cos + sin) / 2, -sin, cos, (sin - cos) / 2, 0, 0, 1)
  cellToMap.set(a, 0, b, 0, c, d, 0, 0, 1)
  const uv = cellToMap.clone().multiply(laidToCell)
  if (map) { map.updateMatrix(); uv.premultiply(map.matrix) }
  // Solo brilla sola la losa que lleva su propio dibujo en la luz: en la Caldera arden las grietas, no los trozos.
  const own = emissive && emissiveMap && emissiveMap === map ? emissiveIntensity : 0
  return { map: map ?? null, uv, tint: material.color.clone(), glow: emissive ? emissive.clone().multiplyScalar(own) : new Color(0, 0, 0) }
}
