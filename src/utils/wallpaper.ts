import { FACTION_BY_ID, type CardDefinition } from '../game'
import { withBase } from './assets'
import { FACTION_LABELS } from './cardLabels'
import { loadImage } from './deckImage'
import { essenceArt } from './essences'

const WIDTH = 2560
const HEIGHT = 1440

/** Dónde cae la lámina: a la derecha y casi a sangre, para dejar libres los iconos del escritorio. */
export const wallpaperFrame = (ratio: number): { x: number; y: number; width: number; height: number } => {
  const height = ratio > 1.2 ? HEIGHT : HEIGHT * 1.12
  const width = height * ratio
  return { x: Math.min(WIDTH - width, WIDTH * 0.68 - width / 2), y: (HEIGHT - height) * 0.35, width, height }
}

/**
 * F44 · la ilustración de una carta como fondo de escritorio de 2560 × 1440. Las
 * láminas son verticales: estirarlas las rompería, así que la propia pintura,
 * desenfocada, llena la pantalla y la lámina entera se funde encima.
 */
export const cardWallpaper = async (card: CardDefinition): Promise<Blob | undefined> => {
  const [full, essence] = await Promise.all([
    loadImage(withBase(card.art.webp.replace('/cards/art/', '/cards/art-full/'))).then((art) => art ?? loadImage(withBase(card.art.webp))),
    loadImage(withBase(essenceArt(card.faction))),
  ])
  if (!full) return undefined
  await document.fonts?.ready
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) return undefined
  const accent = FACTION_BY_ID[card.faction].accentColor
  const ratio = full.naturalWidth / full.naturalHeight

  const coverHeight = (WIDTH * 1.16) / ratio
  ctx.filter = 'blur(46px) brightness(.62) saturate(1.15)'
  ctx.drawImage(full, -WIDTH * 0.08, (HEIGHT - coverHeight) * 0.35, WIDTH * 1.16, coverHeight)
  ctx.filter = 'none'

  // La lámina se difumina por los lados en un lienzo aparte: así no hay corte.
  const frame = wallpaperFrame(ratio)
  const sheet = document.createElement('canvas')
  sheet.width = Math.round(frame.width)
  sheet.height = HEIGHT
  const paint = sheet.getContext('2d')
  if (!paint) return undefined
  paint.drawImage(full, 0, frame.y, frame.width, frame.height)
  paint.globalCompositeOperation = 'destination-in'
  const edges = paint.createLinearGradient(0, 0, frame.width, 0)
  edges.addColorStop(0, 'rgba(0,0,0,0)')
  edges.addColorStop(0.2, 'rgba(0,0,0,1)')
  edges.addColorStop(0.86, 'rgba(0,0,0,1)')
  edges.addColorStop(1, 'rgba(0,0,0,0)')
  paint.fillStyle = edges
  paint.fillRect(0, 0, sheet.width, sheet.height)
  ctx.drawImage(sheet, frame.x, 0)

  const shade = ctx.createLinearGradient(0, 0, WIDTH * 0.62, 0)
  shade.addColorStop(0, 'rgba(5,6,11,.78)')
  shade.addColorStop(1, 'rgba(5,6,11,0)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const root = getComputedStyle(document.documentElement)
  const epic = root.getPropertyValue('--epic') || 'serif'
  const left = 150
  const width = Math.max(520, frame.x + frame.width * 0.12 - left)
  let size = 104
  ctx.font = `700 ${size}px ${epic}`
  const lines: string[] = []
  const wrap = () => {
    lines.length = 0
    for (const word of card.name.split(' ')) {
      const last = lines[lines.length - 1]
      if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`
      else lines.push(word)
    }
  }
  wrap()
  while (size > 56 && (lines.length > 3 || lines.some((line) => ctx.measureText(line).width > width))) {
    size -= 6
    ctx.font = `700 ${size}px ${epic}`
    wrap()
  }
  const top = HEIGHT * 0.56 - (lines.length * size * 1.1) / 2
  if (essence) {
    // La gema viene sobre negro: en modo pantalla, el negro desaparece.
    ctx.globalCompositeOperation = 'screen'
    ctx.drawImage(essence, left - 10, top - size - 170, 150, 150)
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.shadowColor = accent
  ctx.shadowBlur = 40
  ctx.fillStyle = '#fdf6e6'
  lines.forEach((line, index) => ctx.fillText(line, left, top + index * size * 1.1))
  ctx.shadowBlur = 0
  ctx.font = `600 38px ${root.getPropertyValue('--display') || 'serif'}`
  ctx.fillStyle = '#e8dfcf'
  ctx.fillText(FACTION_LABELS[card.faction], left, top + (lines.length - 1) * size * 1.1 + 74)
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? undefined), 'image/jpeg', 0.92))
}

/** Prepara el fondo y lo guarda. Devuelve `false` si el navegador no pudo dibujarlo. */
export const saveWallpaper = async (card: CardDefinition): Promise<boolean> => {
  const blob = await cardWallpaper(card)
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `cronicas-nexo-${card.id}-2560x1440.jpg`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
  return true
}
