import {
  BOARD_WORLD_HALF,
  CAMERA_FOV,
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  CAMERA_POSITION,
  CAMERA_TARGET,
  nexusWorldZ,
} from './grid/gridCoordinates'

/**
 * Encuadre de la mesa, sin Three: lo usan la cámara (Board3D) y lo que se
 * coloca alrededor del tablero, como el mazo. Importarlo desde Board3D metería
 * todo el 3D en la página antes de tiempo.
 *
 * CAMERA_FOV/CAMERA_POSITION se afinaron mirando una pantalla ancha (desktop):
 * a ese aspect ratio el tablero llena el encuadre sin recortarse. En un móvil
 * en vertical el aspect ratio es muy estrecho (p. ej. 0.46) y una cámara en
 * perspectiva a esa misma distancia y FOV recorta los lados del tablero — solo
 * se ve entero si el jugador aleja la cámara a mano.
 *
 * En vertical sobra alto de sobra (la pantalla es más alta que ancha), así que
 * en vez de alejar la cámara (que encoge el tablero en pantalla) se acerca
 * (MOBILE_DISTANCE, menor que la distancia de escritorio) para que el tablero
 * se vea grande, y se ensancha el FOV vertical lo justo para que ese ancho
 * quepa entero a esa distancia más corta — el hueco vertical de sobra que deja
 * un FOV más ancho es justo el que regala una pantalla vertical.
 */
type Vec = readonly [number, number, number]

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit = (a: Vec): Vec => {
  const length = Math.hypot(...a)
  return [a[0] / length, a[1] / length, a[2] / length]
}
const radians = (degrees: number): number => degrees * Math.PI / 180

/** Hacia dónde queda la cámara desde el tablero, y qué es «derecha» y «arriba» en pantalla. */
const TOWARDS = unit(minus(CAMERA_POSITION, CAMERA_TARGET))
const RIGHT = unit(cross([0, 1, 0], TOWARDS))
const UP = unit(cross(TOWARDS, RIGHT))

/**
 * Puntos que el encuadre debe contener sí o sí.
 *
 * Es una lista y no una caja a propósito: una caja obliga a meter en cuadro
 * las cuatro esquinas a la altura del Nexo, donde no hay absolutamente nada, y
 * eso empujaba la cámara casi un metro más atrás encogiendo el tablero un 8%
 * para nada. Aquí las esquinas del tablero solo piden el alto de una unidad
 * de pie, y los Nexos —que solo ocupan el centro en X— piden su altura
 * completa únicamente ahí.
 */
export const FRAME_POINTS: readonly Vec[] = (() => {
  const points: Vec[] = []
  const edge = BOARD_WORLD_HALF + 0.15
  /** Alto de una unidad de pie con su chapa de nombre encima. */
  const pieceTop = 1.05
  for (const x of [-edge, edge]) for (const z of [-edge, edge]) for (const y of [0, pieceTop]) points.push([x, y, z])
  const nexusZ = Math.abs(nexusWorldZ('player')) + 0.3
  for (const x of [-0.75, 0.75]) for (const z of [-nexusZ, nexusZ]) for (const y of [0, 1.45]) points.push([x, y, z])
  return points
})()
/** Aire alrededor del tablero: 1 = pegado al borde exacto. */
const FRAME_MARGIN = 1.05
/** FOV vertical máximo en pantallas muy estrechas, antes de que deforme. */
const MOBILE_FOV_MAX = 82

/**
 * Distancia mínima (a lo largo de la dirección de cámara) para que todos los
 * FRAME_POINTS entren en el encuadre.
 *
 * Antes esto eran dos casos cosidos a mano —un encuadre fijo para escritorio y
 * un apaño para móvil vertical—, y el fijo se quedaba corto: el Nexo propio
 * salía cortado por abajo. Aquí se calcula de verdad: para una cámara a
 * distancia `d` sobre una dirección fija, cada punto P impone
 * `d >= dot(P-objetivo, dir) + max(|x|/tanH, |y|/tanV)` en coordenadas de
 * cámara. El máximo sobre todos los puntos es la distancia buscada, exacta
 * para cualquier proporción de pantalla.
 */
const fitDistance = (fovDegrees: number, aspect: number): number => {
  const tanV = Math.tan(radians(fovDegrees) / 2)
  const tanH = tanV * aspect
  let needed = 0
  for (const point of FRAME_POINTS) {
    const relative = minus(point, CAMERA_TARGET)
    const lateral = Math.abs(dot(relative, RIGHT)) / tanH
    const vertical = Math.abs(dot(relative, UP)) / tanV
    needed = Math.max(needed, dot(relative, TOWARDS) + Math.max(lateral, vertical) * FRAME_MARGIN)
  }
  return needed
}

/** La otra cara del cálculo: ángulo mínimo para que todo quepa SIN alejarse más. */
const fitFov = (distance: number, aspect: number): number => {
  let tanV = 0
  for (const point of FRAME_POINTS) {
    const relative = minus(point, CAMERA_TARGET)
    const depth = distance - dot(relative, TOWARDS)
    if (depth <= 0.1) return MOBILE_FOV_MAX
    tanV = Math.max(
      tanV,
      (Math.abs(dot(relative, UP)) * FRAME_MARGIN) / depth,
      (Math.abs(dot(relative, RIGHT)) * FRAME_MARGIN) / (depth * aspect),
    )
  }
  return Math.atan(tanV) * 2 * 180 / Math.PI
}

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

export interface CameraFrame {
  readonly fov: number
  readonly distance: number
  readonly position: Vec
}

/**
 * Cámara de partida para un lienzo de `width` × `height`. El escenario llega
 * bajo los paneles, pero las esquinas jugables piden el ancho que queda libre
 * entre ellos: `inset` es lo que ocupa cada uno.
 */
export const frameCamera = (width: number, height: number, inset: number): CameraFrame => {
  const aspect = Math.max(1, width - inset * 2) / height
  // Se prefiere SIEMPRE el ángulo estrecho por defecto y ajustar la
  // distancia: un ángulo ancho encoge todo lo que hay en pantalla. Solo si
  // ni retrocediendo al máximo cabe el tablero —el caso del móvil en
  // vertical, donde el ancho es lo que aprieta— se abre el ángulo, y solo
  // lo justo. Medido: en vertical, abrir el ángulo «porque sobra alto»
  // dejaba las casillas en 11 px; así se quedan en 17.
  let fov = CAMERA_FOV
  let distance = fitDistance(fov, aspect)
  if (distance > CAMERA_MAX_DISTANCE) {
    distance = CAMERA_MAX_DISTANCE
    fov = clamp(fitFov(distance, aspect), CAMERA_FOV, MOBILE_FOV_MAX)
  }
  distance = clamp(distance, CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE)
  return {
    fov, distance,
    position: [CAMERA_TARGET[0] + TOWARDS[0] * distance, CAMERA_TARGET[1] + TOWARDS[1] * distance, CAMERA_TARGET[2] + TOWARDS[2] * distance],
  }
}

/** Dónde cae en el lienzo un punto de la mesa con la cámara de partida, en píxeles desde su esquina superior izquierda. */
export const onScreen = (width: number, height: number, inset: number, point: Vec): { x: number; y: number } => {
  const { fov, distance } = frameCamera(width, height, inset)
  const relative = minus(point, CAMERA_TARGET)
  const scale = height / (2 * Math.tan(radians(fov) / 2) * (distance - dot(relative, TOWARDS)))
  return { x: width / 2 + dot(relative, RIGHT) * scale, y: height / 2 - dot(relative, UP) * scale }
}
