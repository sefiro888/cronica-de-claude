import { onScreen } from '../../battle/cameraFraming'
import { BOARD_WORLD_HALF } from '../../battle/grid/gridCoordinates'

/** Huella del mazo con su peana a tamaño natural, y del montón solo. */
const DOCK_WIDTH = 140
const PILE_HEIGHT = 134
/** Por debajo de esto el dorso ya no se reconoce. */
const SMALLEST = .6

export interface DeckPlace {
  readonly left: number
  readonly bottom: number
  /** Tamaño del montón: 1 es el natural. */
  readonly scale: number
  /** Delante del tablero va el letrero al lado: debajo no cabe. */
  readonly inFront: boolean
}

/**
 * Dónde cabe el mazo sin tapar ninguna casilla.
 *
 * Estaba a una distancia fija del centro: en una pantalla ancha quedaba al
 * lado del tablero, pero en la ventana del propietario (975 × 810) caía encima
 * de la esquina y escondía dos casillas con sus criaturas. Ahora se mira dónde
 * cae esa esquina: si a su izquierda hay sitio, va ahí; si no, baja delante
 * del tablero, junto a la Esencia.
 */
export const deckPlace = (width: number, height: number, panel: number): DeckPlace => {
  const corner = onScreen(width, height, panel, [-BOARD_WORLD_HALF, 0.1, BOARD_WORLD_HALF])
  const beside = (corner.x - panel) / DOCK_WIDTH
  if (beside >= .8) {
    const scale = Math.min(1, beside)
    return { left: corner.x - DOCK_WIDTH * scale, bottom: 26, scale, inFront: false }
  }
  const room = height - corner.y - 6
  return { left: panel + 6, bottom: 3, scale: Math.min(1, Math.max(SMALLEST, room / PILE_HEIGHT)), inFront: true }
}
