import { describe, expect, it } from 'vitest'
import { CAMERA_MAX_DISTANCE, CAMERA_MIN_DISTANCE, CAMERA_POSITION } from './grid/gridCoordinates'
import { cardInLabel, labelZoomFor } from './Board3D'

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

describe('las cifras van a las esquinas de su carta', () => {
  /** Seno de lo que mira hacia abajo la cámara de partida. */
  const slope = CAMERA_POSITION[1] / Math.hypot(...CAMERA_POSITION)

  it('la etiqueta mide lo que la carta, y crece con la ventana igual que ella', () => {
    const small = cardInLabel(576, slope)
    const big = cardInLabel(1152, slope)
    expect(big.width).toBeCloseTo(small.width * 2)
    expect(big.height).toBeCloseTo(small.height * 2)
    expect(small.height).toBeGreaterThan(small.width)
  })

  it('mirando casi desde arriba la carta de pie apenas ocupa, pero nunca menos que nada', () => {
    expect(cardInLabel(576, 0.99).height).toBeLessThan(cardInLabel(576, slope).height)
    for (const view of [0, 0.3, 0.6, 0.9, 1, 1.0001]) expect(cardInLabel(576, view).height).toBeGreaterThanOrEqual(0)
  })
})
