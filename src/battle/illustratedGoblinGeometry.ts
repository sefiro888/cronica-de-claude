import type { Position } from '../game'

export type Point = readonly [number, number]
export type Quad = readonly [Point, Point, Point, Point]
export type CellPolygon = readonly Point[]

/** Coordenadas de la ilustración original (1376 × 768). No se redibuja el
 * escenario: estas superficies invisibles siguen sus losas y su perspectiva. */
const DECK: Quad = [[804, 111], [1130, 253], [674, 544], [324, 343]]

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

const deckPoint = (x: number, y: number): Point => {
  const far = mix(DECK[0], DECK[1], x / 6)
  const near = mix(DECK[3], DECK[2], x / 6)
  return mix(far, near, y / 8)
}

/** Bordes de los travesaños. Ambos lados siguen las tablas y los raíles de
 * la ilustración; la antigua tira cruzaba la nube de humo en pleno vacío. */
const RAIL: readonly [Point, Point][] = [
  [[1190, 272], [1246, 297]],
  [[1121, 320], [1177, 346]],
  [[1047, 369], [1103, 395]],
  [[975, 418], [1031, 445]],
  [[903, 468], [959, 495]],
  [[831, 518], [887, 545]],
  [[761, 566], [813, 592]],
]

const platform: Readonly<Record<number, Quad>> = {
  // Cuatro huecos reales sobre el saliente: dos delante y dos detrás.
  2: [[1093, 424], [1190, 402], [1240, 466], [1139, 490]],
  3: [[997, 445], [1093, 424], [1139, 490], [1038, 512]],
  4: [[1038, 512], [1139, 490], [1185, 555], [1080, 580]],
  5: [[1139, 490], [1240, 466], [1290, 530], [1185, 555]],
}

/** Dos estrechas zonas de transición sobre la madera de las escaleras. Son
 * accesos a la primera y última casilla de la vía, no casillas flotantes. */
export const goblinStairPolygons: readonly { readonly position: Position; readonly points: CellPolygon }[] = [
  { position: { x: 6, y: 1 }, points: [[1120, 250], [1185, 255], [1246, 297], [1190, 272], [1130, 275]] },
  { position: { x: 6, y: 6 }, points: [[675, 544], [724, 520], [813, 592], [760, 610], [710, 560]] },
]

export const goblinCellQuad = ({ x, y }: Position): CellPolygon | undefined => {
  if (x >= 0 && x < 6 && y >= 0 && y < 8) {
    return [deckPoint(x, y), deckPoint(x + 1, y), deckPoint(x + 1, y + 1), deckPoint(x, y + 1)]
  }
  if (x === 6 && y >= 1 && y <= 6) {
    const top = RAIL[y - 1]!
    const bottom = RAIL[y]!
    return [top[0], top[1], bottom[1], bottom[0]]
  }
  return x === 7 ? platform[y] : undefined
}

export const goblinCellCenter = (position: Position): Point | undefined => {
  const polygon = goblinCellQuad(position)
  return polygon && [polygon.reduce((sum, point) => sum + point[0], 0) / polygon.length,
    polygon.reduce((sum, point) => sum + point[1], 0) / polygon.length]
}

export const goblinCellPolygon = (position: Position): string | undefined =>
  goblinCellQuad(position)?.map(([x, y]) => `${x},${y}`).join(' ')
