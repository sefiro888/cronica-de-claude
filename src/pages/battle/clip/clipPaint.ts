import type { FactionId } from '../../../game'
import { withBase } from '../../../utils/assets'
import { loadImage } from '../../../utils/deckImage'
import { essenceArtLarge } from '../../../utils/essences'

export const CLIP_WIDTH = 1280
export const CLIP_HEIGHT = 720
/** Franjas de cine, arriba y abajo. */
const BAR = 44
const IVORY = '#fdf6e6'

export interface ClipStory {
  readonly name: string
  readonly art: string
  readonly faction: FactionId
  readonly people: string
  readonly accent: string
  readonly turn: number
  readonly amount: number
  /** A quién le cae: «el Nexo de Vorgar», «León de Piel de Hierro». */
  readonly against: string
  /** La jugada tumba el Nexo rival y acaba la partida. */
  readonly wins: boolean
}

export interface ClipArt {
  /** Lámina con los bordes fundidos, lista para poner encima de cualquier fondo. */
  readonly sheet?: HTMLCanvasElement
  /** La misma pintura, desenfocada y a pantalla completa. */
  readonly backdrop?: HTMLCanvasElement
  readonly essence?: HTMLImageElement
  readonly epic: string
  readonly display: string
}

/** Cifra que salta del punto donde cae el golpe. `at` va de 0 a 1 sobre el fotograma. */
export interface ClipHit {
  readonly at: readonly [number, number]
  readonly amount: number
  /** Contraataque: se enseña, pero sin robarle el sitio al golpe. */
  readonly minor: boolean
  readonly startedAt: number
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const easeOut = (value: number) => 1 - (1 - clamp(value)) ** 3
const easeInOut = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t) }

const surface = (width: number, height: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  return { canvas, ctx: canvas.getContext('2d') }
}

/** Desenfocar en cada fotograma se come la GPU integrada: se hace una vez y se guarda. */
const blurred = (source: CanvasImageSource, ratio: number, blur: number, light: number): HTMLCanvasElement | undefined => {
  const { canvas, ctx } = surface(CLIP_WIDTH, CLIP_HEIGHT)
  if (!ctx) return undefined
  const height = CLIP_WIDTH * 1.12 / ratio
  ctx.filter = `blur(${blur}px) brightness(${light}) saturate(1.2)`
  ctx.drawImage(source, -CLIP_WIDTH * 0.06, (CLIP_HEIGHT - height) * 0.35, CLIP_WIDTH * 1.12, height)
  return canvas
}

const fadedSheet = (image: HTMLImageElement): HTMLCanvasElement | undefined => {
  const ratio = image.naturalWidth / image.naturalHeight
  const height = ratio > 1.2 ? CLIP_HEIGHT * 1.1 : CLIP_HEIGHT * 1.25
  const { canvas, ctx } = surface(height * ratio, height)
  if (!ctx) return undefined
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = 'destination-in'
  const edges = ctx.createLinearGradient(0, 0, canvas.width, 0)
  edges.addColorStop(0, 'rgba(0,0,0,0)')
  edges.addColorStop(0.24, 'rgba(0,0,0,1)')
  edges.addColorStop(0.84, 'rgba(0,0,0,1)')
  edges.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = edges
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return canvas
}

export const loadClipArt = async (story: ClipStory): Promise<ClipArt> => {
  const root = getComputedStyle(document.documentElement)
  const epic = root.getPropertyValue('--epic') || 'serif'
  const display = root.getPropertyValue('--display') || 'serif'
  const [image, essence] = await Promise.all([
    loadImage(withBase(story.art.replace('/cards/art/', '/cards/art-full/'))).then((full) => full ?? loadImage(withBase(story.art))),
    loadImage(withBase(essenceArtLarge(story.faction))),
    document.fonts?.load(`700 80px ${epic}`),
  ])
  return {
    epic, display, essence,
    sheet: image && fadedSheet(image),
    backdrop: image && blurred(image, image.naturalWidth / image.naturalHeight, 26, 0.5),
  }
}

/** Letras de marfil con la luz de su pueblo detrás: el dorado metálico no. */
const glowText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, accent: string, glow = 26) => {
  ctx.font = font
  ctx.fillStyle = IVORY
  ctx.shadowColor = accent
  ctx.shadowBlur = glow
  ctx.fillText(text, x, y)
  ctx.shadowBlur = 0
}

const fitLines = (ctx: CanvasRenderingContext2D, text: string, width: number, family: string, from: number, limit: number) => {
  for (let size = from; ; size -= 4) {
    ctx.font = `700 ${size}px ${family}`
    const lines: string[] = []
    for (const word of text.split(' ')) {
      const last = lines[lines.length - 1]
      if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`
      else lines.push(word)
    }
    if (size <= 34 || (lines.length <= limit && lines.every((line) => ctx.measureText(line).width <= width))) return { size, lines }
  }
}

/** Brasas que suben. El sitio de cada una sale de su índice, así no saltan de un fotograma a otro. */
const embers = (ctx: CanvasRenderingContext2D, accent: string, t: number, count: number) => {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = accent
  for (let index = 0; index < count; index += 1) {
    const life = ((index * 0.618) % 1 + t * (0.1 + (index % 5) * 0.035)) % 1
    const x = ((index * 0.381) % 1) * CLIP_WIDTH + Math.sin(t * 1.4 + index) * 18
    ctx.globalAlpha = Math.sin(life * Math.PI) * 0.75
    ctx.beginPath()
    ctx.arc(x, CLIP_HEIGHT * (1.05 - life * 1.1), 1.2 + (index % 4) * 0.8, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** La gema viene sobre negro: en modo pantalla el negro desaparece. */
const gem = (ctx: CanvasRenderingContext2D, art: ClipArt, x: number, y: number, size: number, alpha = 1) => {
  if (!art.essence) return
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha *= alpha
  ctx.drawImage(art.essence, x, y, size, size)
  ctx.restore()
}

const bars = (ctx: CanvasRenderingContext2D, amount = 1) => {
  ctx.fillStyle = '#04050a'
  ctx.fillRect(0, 0, CLIP_WIDTH, BAR * amount)
  ctx.fillRect(0, CLIP_HEIGHT - BAR * amount, CLIP_WIDTH, BAR * amount)
}

const sheetAt = (ctx: CanvasRenderingContext2D, art: ClipArt, centre: number, zoom: number, slide: number, alpha: number) => {
  if (!art.sheet) return
  const width = art.sheet.width * zoom
  const height = art.sheet.height * zoom
  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.drawImage(art.sheet, CLIP_WIDTH * centre - width / 2 + slide, (CLIP_HEIGHT - height) * 0.32, width, height)
  ctx.restore()
}

const leftShade = (ctx: CanvasRenderingContext2D) => {
  const shade = ctx.createLinearGradient(0, 0, CLIP_WIDTH * 0.66, 0)
  shade.addColorStop(0, 'rgba(4,5,10,.86)')
  shade.addColorStop(1, 'rgba(4,5,10,0)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, CLIP_WIDTH, CLIP_HEIGHT)
}

export const OPENING_SECONDS = 2.5
export const CLOSING_SECONDS = 3.2

/** Portada: quién hace la jugada, con su lámina entrando desde la derecha. */
export const paintOpening = (ctx: CanvasRenderingContext2D, art: ClipArt, story: ClipStory, t: number) => {
  const enter = easeOut(t / 0.9)
  ctx.fillStyle = '#04050a'
  ctx.fillRect(0, 0, CLIP_WIDTH, CLIP_HEIGHT)
  if (art.backdrop) ctx.drawImage(art.backdrop, 0, 0)
  sheetAt(ctx, art, 0.71, 1 + t * 0.028, (1 - enter) * 150, enter)
  leftShade(ctx)
  embers(ctx, story.accent, t, 46)
  const left = 92
  const { size, lines } = fitLines(ctx, story.name.split(' · ')[0]!, 610, art.epic, 82, 3)
  const top = CLIP_HEIGHT * 0.55 - (lines.length - 1) * size * 0.55
  gem(ctx, art, left - 26, top - size - 158, 148, easeOut((t - 0.15) / 0.6))
  ctx.save()
  ctx.globalAlpha = easeOut((t - 0.35) / 0.5)
  ctx.font = `600 25px ${art.display}`
  ctx.fillStyle = '#e6dcc9'
  ctx.fillText(`${story.people} · Turno ${story.turn}`, left, top - size * 0.98)
  ctx.restore()
  lines.forEach((line, index) => {
    const shown = easeOut((t - 0.45 - index * 0.12) / 0.6)
    ctx.save()
    ctx.globalAlpha = shown
    glowText(ctx, line, left + (1 - shown) * -34, top + index * size * 1.08, `700 ${size}px ${art.epic}`, story.accent, 34)
    ctx.restore()
  })
  // Un filo de luz del color del pueblo cierra el bloque.
  const rule = easeInOut((t - 0.8) / 0.7) * 420
  const light = ctx.createLinearGradient(left, 0, left + 420, 0)
  light.addColorStop(0, story.accent)
  light.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = light
  ctx.fillRect(left, top + (lines.length - 1) * size * 1.08 + 30, rule, 3)
  bars(ctx)
}

export interface BoardShot {
  readonly frame: HTMLCanvasElement
  /** Segundos desde que se ve el campo. */
  readonly t: number
  /** Cuánto se ha acercado ya la cámara a la acción, de 0 a 1. */
  readonly push: number
  readonly focus: readonly [number, number]
  readonly hits: readonly ClipHit[]
  readonly now: number
  readonly calm: boolean
}

/** Rectángulo del fotograma que se enseña: 16:9, cada vez más cerca de donde pasa todo. */
export const shotCrop = (width: number, height: number, push: number, focus: readonly [number, number]) => {
  const fit = Math.min(width / CLIP_WIDTH, height / CLIP_HEIGHT)
  const zoom = 1 + easeInOut(push) * 0.62
  const w = CLIP_WIDTH * fit / zoom
  const h = CLIP_HEIGHT * fit / zoom
  const lean = easeInOut(push)
  const cx = width * (0.5 + (focus[0] - 0.5) * lean)
  const cy = height * (0.5 + (focus[1] - 0.5) * lean)
  return { x: Math.min(width - w, Math.max(0, cx - w / 2)), y: Math.min(height - h, Math.max(0, cy - h / 2)), w, h }
}

const HIT_SECONDS = 1.35

export const paintBoard = (ctx: CanvasRenderingContext2D, art: ClipArt, story: ClipStory, shot: BoardShot) => {
  const { frame, hits, now } = shot
  const crop = shotCrop(frame.width, frame.height, shot.push, shot.focus)
  const latest = (now - Math.max(-Infinity, ...hits.filter(({ minor }) => !minor).map(({ startedAt }) => startedAt))) / 1000
  const shake = shot.calm ? 0 : Math.max(0, 1 - latest / 0.45) * 11
  ctx.drawImage(frame, crop.x, crop.y, crop.w, crop.h,
    Math.sin(now * 0.09) * shake - shake, Math.cos(now * 0.113) * shake - shake, CLIP_WIDTH + shake * 2, CLIP_HEIGHT + shake * 2)
  const edge = ctx.createRadialGradient(CLIP_WIDTH / 2, CLIP_HEIGHT / 2, CLIP_HEIGHT * 0.42, CLIP_WIDTH / 2, CLIP_HEIGHT / 2, CLIP_WIDTH * 0.66)
  edge.addColorStop(0, 'rgba(4,5,10,0)')
  edge.addColorStop(1, 'rgba(4,5,10,.5)')
  ctx.fillStyle = edge
  ctx.fillRect(0, 0, CLIP_WIDTH, CLIP_HEIGHT)

  for (const hit of hits) {
    const age = (now - hit.startedAt) / 1000
    if (age < 0 || age > HIT_SECONDS) continue
    const x = (hit.at[0] * frame.width - crop.x) / crop.w * CLIP_WIDTH
    const y = (hit.at[1] * frame.height - crop.y) / crop.h * CLIP_HEIGHT
    const alpha = clamp((HIT_SECONDS - age) / 0.45)
    const pop = age < 0.16 ? 0.5 + age / 0.16 * 0.85 : 1.35 - easeOut((age - 0.16) / 0.25) * 0.35
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = story.accent
    ctx.lineWidth = 7 * (1 - clamp(age / 0.6)) + 0.5
    ctx.beginPath()
    ctx.arc(x, y, 24 + easeOut(age / 0.6) * 170, 0, Math.PI * 2)
    if (age < 0.6) ctx.stroke()
    ctx.translate(x, Math.max(150, y - 40 - easeOut(age / HIT_SECONDS) * 60))
    ctx.scale(pop * (hit.minor ? 0.55 : 1), pop * (hit.minor ? 0.55 : 1))
    ctx.textAlign = 'center'
    ctx.lineJoin = 'round'
    ctx.font = `700 118px ${art.epic}`
    ctx.lineWidth = 12
    ctx.strokeStyle = 'rgba(8,4,6,.82)'
    ctx.strokeText(`−${hit.amount}`, 0, 0)
    glowText(ctx, `−${hit.amount}`, 0, 0, `700 118px ${art.epic}`, story.accent, 40)
    ctx.restore()
  }
  if (!shot.calm && latest < 0.14) {
    ctx.fillStyle = `rgba(255,246,228,${0.5 * (1 - latest / 0.14)})`
    ctx.fillRect(0, 0, CLIP_WIDTH, CLIP_HEIGHT)
  }
  bars(ctx)
  const shown = easeOut((shot.t - 0.1) / 0.6)
  ctx.save()
  ctx.globalAlpha = shown
  gem(ctx, art, 34, CLIP_HEIGHT - BAR - 88, 82)
  glowText(ctx, story.name.split(' · ')[0]!, 122, CLIP_HEIGHT - BAR - 40, `700 32px ${art.epic}`, story.accent, 18)
  ctx.restore()
  // El campo aparece desde el destello con el que se va la portada.
  if (shot.t < 0.4) {
    ctx.fillStyle = `rgba(255,248,234,${(1 - shot.t / 0.4) * 0.85})`
    ctx.fillRect(0, 0, CLIP_WIDTH, CLIP_HEIGHT)
  }
}

/** El último fotograma del campo, desenfocado: sirve de fondo al cierre. */
export const freezeBoard = (frame: HTMLCanvasElement): HTMLCanvasElement | undefined => blurred(frame, frame.width / frame.height, 14, 0.42)

/** Cierre: la cifra, a quién le cayó y el nombre del juego. */
export const paintClosing = (ctx: CanvasRenderingContext2D, art: ClipArt, story: ClipStory, frozen: HTMLCanvasElement | undefined, t: number) => {
  ctx.fillStyle = '#04050a'
  ctx.fillRect(0, 0, CLIP_WIDTH, CLIP_HEIGHT)
  if (frozen) ctx.drawImage(frozen, 0, 0)
  const enter = easeOut(t / 0.7)
  sheetAt(ctx, art, 0.76, 0.94 + t * 0.02, (1 - enter) * 120, enter * 0.95)
  leftShade(ctx)
  embers(ctx, story.accent, t + 9, 60)
  const left = 92
  ctx.save()
  ctx.globalAlpha = enter
  if (story.wins) {
    glowText(ctx, 'VICTORIA', left - 4, 330, `700 112px ${art.epic}`, story.accent, 46)
    ctx.font = `600 30px ${art.display}`
    ctx.fillStyle = '#efe6d5'
    ctx.fillText(`${story.amount} de daño a ${story.against}`, left, 388)
  } else {
    glowText(ctx, String(story.amount), left - 6, 352, `700 210px ${art.epic}`, story.accent, 50)
    const after = ctx.measureText(String(story.amount)).width
    ctx.font = `600 38px ${art.display}`
    ctx.fillStyle = '#efe6d5'
    ctx.fillText('de daño', left + after + 22, 306)
    ctx.fillText('de un golpe', left + after + 22, 350)
    ctx.font = `600 28px ${art.display}`
    ctx.fillText(`a ${story.against}`, left, 412)
  }
  ctx.restore()
  ctx.save()
  ctx.globalAlpha = easeOut((t - 0.55) / 0.7)
  gem(ctx, art, left - 18, CLIP_HEIGHT - 190, 92)
  glowText(ctx, 'CRÓNICAS DEL NEXO', left + 80, CLIP_HEIGHT - 132, `700 34px ${art.epic}`, story.accent, 22)
  ctx.restore()
  bars(ctx)
  const fade = clamp((t - (CLOSING_SECONDS - 0.45)) / 0.4)
  if (fade > 0) {
    ctx.fillStyle = `rgba(4,5,10,${fade})`
    ctx.fillRect(0, 0, CLIP_WIDTH, CLIP_HEIGHT)
  }
}
