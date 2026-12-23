import { describe, expect, it } from 'vitest'
import { wallpaperFrame } from './wallpaper'

describe('fondos de escritorio (F44)', () => {
  it('la lámina conserva su proporción, llena el alto y no se sale por la derecha', () => {
    for (const ratio of [2 / 3, 853 / 1280, 1, 1.5]) {
      const frame = wallpaperFrame(ratio)
      expect(frame.width / frame.height).toBeCloseTo(ratio, 5)
      expect(frame.y).toBeLessThanOrEqual(0)
      expect(frame.y + frame.height).toBeGreaterThanOrEqual(1440)
      expect(frame.x + frame.width).toBeLessThanOrEqual(2560.01)
    }
  })
})
