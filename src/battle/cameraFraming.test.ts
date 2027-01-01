import { describe, expect, it } from 'vitest'
import { FRAME_POINTS, frameCamera, onScreen } from './cameraFraming'
import { CAMERA_FOV, CAMERA_POSITION } from './grid/gridCoordinates'

/** Ancho y alto del campo, y lo que ocupa cada panel, en las ventanas que se usan. */
const WINDOWS = [[975, 576, 172], [1366, 534, 206], [1920, 846, 240]] as const

describe('encuadre de la mesa', () => {
  it('mete en pantalla las esquinas del tablero y los dos Nexos en cada ventana', () => {
    for (const [width, height, inset] of WINDOWS) for (const point of FRAME_POINTS) {
      const { x, y } = onScreen(width, height, inset, point)
      expect(x).toBeGreaterThanOrEqual(inset)
      expect(x).toBeLessThanOrEqual(width - inset)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(height)
    }
  })

  // El propietario probó un tablero más grande y quiso el de siempre (29 dic.).
  it('la cámara sigue donde la dejó el propietario', () => {
    expect(frameCamera(1920, 846, 240).distance).toBeCloseTo(10.92, 2)
    expect(frameCamera(1366, 534, 206).distance).toBeCloseTo(10.92, 2)
    expect(frameCamera(975, 576, 172).distance).toBeCloseTo(12.77, 2)
    const { fov, position } = frameCamera(1920, 846, 240)
    expect(fov).toBe(CAMERA_FOV)
    expect(position[1] / position[2]).toBeCloseTo(CAMERA_POSITION[1] / CAMERA_POSITION[2])
  })
})
