import { CELL_SIZE } from './grid/gridCoordinates'

/**
 * Medidas de la carta de pie sobre el tablero, compartidas por la ficha viva
 * (Board3D) y la que cae al morir (FallenPieces): si difieren, la carta
 * «salta» de tamaño o de inclinación justo en el instante de la baja.
 */

/**
 * Las cartas se diseñaron para un paso de casilla de 1.18 y se reescalan al
 * actual. Subido varias veces (1.18 → 1.08 → 1.0 → 0.86) porque en capturas
 * reales las unidades se leían peor que las cartas de la mano. Con la carta
 * sin marco 3D (9 de diciembre de 2026) la cara de facción mide 0,68 de
 * ancho: a esta escala ocupa 0,73 de los 0,92 de casilla y aún deja junta.
 */
export const CARD_SCALE = CELL_SIZE / 0.86

/** Alto de la carta impresa. La cara mide 512 × 768, así que el ancho es 2/3. */
export const CARD_FACE_HEIGHT = 1.02
export const CARD_FACE_WIDTH = CARD_FACE_HEIGHT * 2 / 3
/** Ancho de la carta sin cara de facción (solo ilustración). */
export const CARD_PLAIN_WIDTH = 0.83

/**
 * Inclinación tipo «standee»: 0 = tumbada del todo, PI/2 = de pie recta.
 *
 * 60° → 70° → 74,5°: la cámara mira desde unos 35° sobre el horizonte, así
 * que cuanto más vertical, más superficie de arte ofrece sin ocupar más
 * casilla (la huella en el suelo es `alto × cos(inclinación)`, que encoge).
 */
export const CARD_STAND_TILT = 1.3
/** Compensa que, al inclinar la carta desde su centro, el borde inferior se hunda en la casilla. */
export const CARD_STAND_RISE = CARD_FACE_HEIGHT / 2 * CARD_SCALE * Math.sin(Math.abs(CARD_STAND_TILT))
