import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from 'three'

/**
 * Luz de las casillas a las que se puede ir. Antes se pintaba la losa entera de
 * azul y desaparecía el suelo de cada escenario; ahora la piedra se queda y la
 * luz corre por su canto, con una marca en el centro que distingue la acción
 * también sin color: punto para moverse, punta hacia abajo para desplegar.
 */
export type CellLight = 'move' | 'deploy'

const SIZE = 128

const paint = (ctx: CanvasRenderingContext2D, kind: CellLight) => {
  const inset = 7
  const side = SIZE - inset * 2
  // Interior: una veladura que se apaga hacia el centro.
  const veil = ctx.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.12, SIZE / 2, SIZE / 2, SIZE * 0.68)
  veil.addColorStop(0, 'rgba(255,255,255,.13)')
  veil.addColorStop(0.55, 'rgba(255,255,255,.24)')
  veil.addColorStop(1, 'rgba(255,255,255,.62)')
  ctx.fillStyle = veil
  ctx.fillRect(inset, inset, side, side)
  // Un filo oscuro por fuera: sin él, la línea se pierde sobre mármol o nieve.
  ctx.lineWidth = 7
  ctx.strokeStyle = 'rgba(4,8,14,.62)'
  ctx.strokeRect(inset, inset, side, side)
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(255,255,255,.95)'
  ctx.strokeRect(inset + 1, inset + 1, side - 2, side - 2)
  // Esquinas reforzadas, como las grapas de una losa.
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  const arm = 22
  for (const [x, y, dx, dy] of [[inset, inset, 1, 1], [SIZE - inset, inset, -1, 1], [inset, SIZE - inset, 1, -1], [SIZE - inset, SIZE - inset, -1, -1]] as const) {
    ctx.beginPath()
    ctx.moveTo(x + dx * 3, y + dy * arm)
    ctx.lineTo(x + dx * 3, y + dy * 3)
    ctx.lineTo(x + dx * arm, y + dy * 3)
    ctx.stroke()
  }
  const mark = () => {
    ctx.beginPath()
    if (kind === 'move') ctx.arc(SIZE / 2, SIZE / 2, 8, 0, Math.PI * 2)
    else {
      ctx.moveTo(SIZE / 2 - 15, SIZE / 2 - 9)
      ctx.lineTo(SIZE / 2 + 15, SIZE / 2 - 9)
      ctx.lineTo(SIZE / 2, SIZE / 2 + 13)
      ctx.closePath()
    }
  }
  ctx.lineWidth = 6
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(4,8,14,.6)'
  mark()
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,.96)'
  mark()
  ctx.fill()
}

const textures = new Map<CellLight, CanvasTexture>()
const cellLightTexture = (kind: CellLight): CanvasTexture => {
  const known = textures.get(kind)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  if (ctx) paint(ctx, kind)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  textures.set(kind, texture)
  return texture
}

const materials = new Map<string, MeshBasicMaterial>()

/** Un material por acción y color, compartido por todas las casillas. */
export const cellLightMaterial = (kind: CellLight, color: string): MeshBasicMaterial => {
  const key = `${kind}:${color}`
  const known = materials.get(key)
  if (known) return known
  const material = new MeshBasicMaterial({ map: cellLightTexture(kind), color, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false })
  materials.set(key, material)
  return material
}

/** Todas respiran a la vez: basta con mover sus pocos materiales una vez por fotograma. */
export const breatheCellLights = (seconds: number): void => {
  const opacity = 0.84 + Math.sin(seconds * 2.6) * 0.14
  for (const material of materials.values()) material.opacity = opacity
}
