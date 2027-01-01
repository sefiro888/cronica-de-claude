import { describe, expect, it } from 'vitest'
import { onScreen } from '../../battle/cameraFraming'
import { BOARD_WORLD_HALF } from '../../battle/grid/gridCoordinates'
import { deckPlace } from './deckPlace'

/** Ancho y alto del campo, y lo que ocupa cada panel, en ventanas corrientes. */
const WINDOWS = [
  [975, 576, 172], [1024, 534, 172], [1100, 666, 172], [1280, 486, 206], [1280, 530, 206], [1280, 630, 206],
  [1366, 534, 206], [1440, 630, 206], [1536, 594, 206], [1920, 846, 240], [2560, 1206, 240],
  // Con la mano recogida el campo crece hacia abajo.
  [975, 700, 172], [1366, 658, 206], [1920, 964, 240],
] as const

describe('sitio del mazo', () => {
  it('no tapa casillas ni el panel del comandante en ninguna ventana', () => {
    for (const [width, height, panel] of WINDOWS) {
      const label = `${width} × ${height}`
      const place = deckPlace(width, height, panel)
      const corner = onScreen(width, height, panel, [-BOARD_WORLD_HALF, 0.1, BOARD_WORLD_HALF])
      expect(place.left, label).toBeGreaterThanOrEqual(panel - 1)
      if (place.inFront) expect(height - place.bottom - 134 * place.scale, label).toBeGreaterThanOrEqual(corner.y - 1)
      else expect(place.left + 136 * place.scale, label).toBeLessThanOrEqual(corner.x)
    }
  })

  it('en una pantalla ancha va al lado del tablero, y en la ventana del propietario, delante', () => {
    expect(deckPlace(1920, 846, 240)).toMatchObject({ inFront: false, scale: 1 })
    expect(deckPlace(1366, 534, 206)).toMatchObject({ inFront: false, scale: 1 })
    expect(deckPlace(975, 576, 172).inFront).toBe(true)
    expect(deckPlace(975, 576, 172).scale).toBeGreaterThan(.85)
  })
})
