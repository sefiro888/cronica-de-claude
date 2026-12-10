import { describe, expect, it } from 'vitest'
import { CAMERA_MAX_DISTANCE, CAMERA_MIN_DISTANCE, CAMERA_POSITION } from './grid/gridCoordinates'
import { labelZoomFor } from './Board3D'

describe('suelo de tamaño de las etiquetas (mejora 9)', () => {
  it('no cambia nada en el encuadre de partida ni al acercar', () => {
    expect(labelZoomFor(Math.hypot(...CAMERA_POSITION))).toBe(1)
    expect(labelZoomFor(CAMERA_MIN_DISTANCE)).toBe(1)
  })
  it('al alejarse del todo compensa hasta el ×0,8 efectivo', () => {
    const zoom = labelZoomFor(CAMERA_MAX_DISTANCE)
    expect(zoom).toBeGreaterThan(1.2)
    const effective = 8.6 / (2 * Math.tan((22 * Math.PI) / 180) * CAMERA_MAX_DISTANCE)
    expect(effective * zoom).toBeCloseTo(0.8)
  })
})
