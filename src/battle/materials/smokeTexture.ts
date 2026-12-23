import { CanvasTexture, SRGBColorSpace } from 'three'

const SIZE = 192
const cache = new Map<number, CanvasTexture>()

const hash = (x: number, y: number, seed: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
  return value - Math.floor(value)
}
const noise = (x: number, y: number, seed: number) => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const u = (x - ix) ** 2 * (3 - 2 * (x - ix))
  const v = (y - iy) ** 2 * (3 - 2 * (y - iy))
  const top = hash(ix, iy, seed) * (1 - u) + hash(ix + 1, iy, seed) * u
  const low = hash(ix, iy + 1, seed) * (1 - u) + hash(ix + 1, iy + 1, seed) * u
  return top * (1 - v) + low * v
}
const billow = (x: number, y: number, seed: number) =>
  noise(x, y, seed) * 0.52 + noise(x * 2.1, y * 2.1, seed + 3) * 0.28 + noise(x * 4.3, y * 4.3, seed + 7) * 0.14 + noise(x * 8.7, y * 8.7, seed + 11) * 0.06

/**
 * Humo con cuerpo: volutas, huecos y sombra propia por debajo. El disco
 * difuminado de antes se leía como una mancha de luz sobre la roca.
 */
export const smokeTexture = (variant: 0 | 1 | 2): CanvasTexture => {
  const known = cache.get(variant)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (context) {
    const image = context.createImageData(SIZE, SIZE)
    for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) {
      const u = x / SIZE * 2 - 1
      const v = y / SIZE * 2 - 1
      const warp = billow(u * 1.6 + 9, v * 1.6 + 4, variant + 21) - 0.5
      const body = billow(u * 2.1 + warp * 1.5 + 5, v * 2.1 + warp * 1.5 + 5, variant + 1)
      const reach = Math.max(0, 1 - Math.hypot(u, v))
      const alpha = Math.max(0, Math.min(1, (body - 0.62 + reach * 0.62) * 2.3)) * Math.min(1, reach * 2.6)
      // Cada voluta coge luz por arriba y guarda sombra por debajo.
      const lit = Math.max(0.45, Math.min(1, 0.72 + (body - billow(u * 2.1 + warp * 1.5 + 5, v * 2.1 + warp * 1.5 + 4.86, variant + 1)) * 5.2))
      const at = (y * SIZE + x) * 4
      image.data[at] = image.data[at + 1] = image.data[at + 2] = lit * 255
      image.data[at + 3] = alpha * 235
    }
    context.putImageData(image, 0, 0)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  cache.set(variant, texture)
  return texture
}
