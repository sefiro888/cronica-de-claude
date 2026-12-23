/**
 * Grupos que el reflejo planar del agua no vuelve a dibujar. El agua está bajo
 * el tablero: desde la cámara reflejada, las caras superiores de las losas y
 * casi todas las fichas quedan tapadas por el propio zócalo. Aun así, cada
 * captura las dibujaba todas (más de 200 mallas en una mesa llena) y forzaba
 * en cada una el cambio a la variante de material sin mapeo de tonos.
 */
export const REFLECTION_SKIP_CELLS = 'board-cells'
export const REFLECTION_SKIP_PIECES = 'board-pieces'
export const REFLECTION_SKIP_FALLEN = 'fallen-pieces'
export const REFLECTION_SKIP = [REFLECTION_SKIP_CELLS, REFLECTION_SKIP_PIECES, REFLECTION_SKIP_FALLEN] as const

/** Nombre del agua que refleja: dibuja la escena una segunda vez, con otros programas. */
export const REFLECTING_WATER = 'agua-con-reflejo'
