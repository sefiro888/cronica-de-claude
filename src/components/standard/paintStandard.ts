import { FACTION_BY_ID, type FactionId } from '../../game'
import { withBase } from '../../utils/assets'
import { essenceArtLarge } from '../../utils/essences'
import { emblemOf, tintHex, type Standard, type StandardShape } from './standard'

export const CLOTH_WIDTH = 224
export const CLOTH_HEIGHT = 400
const W = CLOTH_WIDTH
const H = CLOTH_HEIGHT

const CUTS: Readonly<Record<StandardShape, string>> = {
  gonfalon: `M0 0H${W}V${H - 6}L${W * 0.75} ${H - 58}L${W / 2} ${H - 4}L${W * 0.25} ${H - 58}L0 ${H - 6}Z`,
  punta: `M0 0H${W}V${H - 96}L${W / 2} ${H - 4}L0 ${H - 96}Z`,
  recto: `M0 0H${W}V${H - 14}H0Z`,
  redondo: `M0 0H${W}V${H - 112}A${W / 2} 108 0 0 1 0 ${H - 112}Z`,
  dentado: `M0 0H${W}V${H - 44}${[5, 4, 3, 2, 1, 0].map((tooth) => `L${(W / 6) * (tooth + 0.5)} ${H - 6}L${(W / 6) * tooth} ${H - 44}`).join('')}Z`,
}

/** Mezcla dos colores `#rrggbb`; con `k` en 0 queda el primero. */
const mix = (from: string, to: string, k: number): string => {
  const part = (hex: string, at: number) => Number.parseInt(hex.slice(at, at + 2), 16)
  return `#${[1, 3, 5].map((at) => Math.round(part(from, at) + (part(to, at) - part(from, at)) * k).toString(16).padStart(2, '0')).join('')}`
}
const INK = '#07080c'

const paintField = (ctx: CanvasRenderingContext2D, field: Standard['field'], color: string): void => {
  ctx.fillStyle = color
  const shape = (points: readonly (readonly [number, number])[]) => {
    ctx.beginPath()
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
    ctx.fill()
  }
  if (field === 'partido') ctx.fillRect(W / 2, 0, W / 2, H)
  else if (field === 'cortado') ctx.fillRect(0, H * 0.46, W, H)
  else if (field === 'cuartelado') { ctx.fillRect(W / 2, 0, W / 2, H * 0.42); ctx.fillRect(0, H * 0.42, W / 2, H) }
  else if (field === 'banda') shape([[0, 20], [0, 120], [W, H - 40], [W, H - 140]])
  else if (field === 'cabrio') { shape([[0, 250], [W / 2, 120], [W, 250], [W, 330], [W / 2, 200], [0, 330]]) }
  else if (field === 'palado') for (let x = 1; x < 6; x += 2) ctx.fillRect((W / 6) * x, 0, W / 6, H)
  else if (field === 'jaquelado') {
    const side = W / 4
    for (let row = 0; row * side < H; row += 1) for (let col = row % 2; col < 4; col += 2) ctx.fillRect(col * side, row * side, side, side)
  } else if (field === 'rayos') {
    for (let ray = 0; ray < 16; ray += 2) {
      const angle = (ray / 16) * Math.PI * 2
      const next = ((ray + 1) / 16) * Math.PI * 2
      shape([[W / 2, 160], [W / 2 + Math.cos(angle) * H, 160 + Math.sin(angle) * H], [W / 2 + Math.cos(next) * H, 160 + Math.sin(next) * H]])
    }
  }
}

/**
 * Pinta el paño entero en 224×400. Sin `standard` sale el de la facción: su
 * color oscurecido, orla cosida y su Esencia en el centro.
 */
export const paintStandard = (ctx: CanvasRenderingContext2D, faction: FactionId, standard?: Standard, emblem?: HTMLImageElement): void => {
  const accent = FACTION_BY_ID[faction].accentColor
  const first = standard ? tintHex(standard.first, faction) : accent
  const second = standard ? tintHex(standard.second, faction) : accent
  const dark = mix(mix(INK, first, 0.2), INK, 0.25)
  const cloth = new Path2D(CUTS[standard?.shape ?? 'gonfalon'])
  ctx.clearRect(0, 0, W, H)
  ctx.save()
  ctx.clip(cloth)
  const fill = ctx.createLinearGradient(0, 0, 0, H)
  fill.addColorStop(0, mix(INK, first, standard ? 0.8 : 0.46))
  fill.addColorStop(1, standard ? mix(INK, first, 0.5) : dark)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, W, H)
  if (standard && standard.field !== 'liso') {
    paintField(ctx, standard.field, mix(INK, second, 0.76))
    // Las dos telas caen en la misma sombra: abajo pesa más.
    const shade = ctx.createLinearGradient(0, 0, 0, H)
    shade.addColorStop(0.3, '#07080c00')
    shade.addColorStop(1, '#07080c8c')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, W, H)
  }
  ctx.globalAlpha = 0.16
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1
  for (let y = 0; y < H; y += 5) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }
  ctx.globalAlpha = 1
  if (emblem) {
    const size = 178
    const glow = ctx.createRadialGradient(W / 2, 160, 10, W / 2, 160, size * 0.62)
    // El emblema se suma como luz: sobre una tela clara necesita un fondo oscuro donde verse.
    const halo = standard ? INK : accent
    glow.addColorStop(0, `${halo}${standard ? 'f0' : 'aa'}`)
    if (standard) glow.addColorStop(0.72, `${halo}b8`)
    glow.addColorStop(1, `${halo}00`)
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = 'screen'
    ctx.drawImage(emblem, (W - size) / 2, 160 - size / 2, size, size)
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.restore()
  const trim = !standard ? accent : standard.field === 'liso' ? second : mix(second, first, 0.25)
  for (const [width, color] of [[17, dark], [9, trim], [2.5, '#fff2cf']] as const) {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke(cloth)
  }
}

const emblems = new Map<FactionId, HTMLImageElement>()

/** Pinta ya lo que se pueda y otra vez cuando llegue el emblema. Devuelve cómo desentenderse. */
export const drawStandard = (ctx: CanvasRenderingContext2D, faction: FactionId, standard: Standard | undefined, onPaint: () => void): (() => void) => {
  const id = emblemOf(standard, faction)
  const image = emblems.get(id) ?? new Image()
  if (!emblems.has(id)) { emblems.set(id, image); image.src = withBase(essenceArtLarge(id)) }
  const ready = image.complete && image.naturalWidth > 0
  paintStandard(ctx, faction, standard, ready ? image : undefined)
  onPaint()
  if (ready) return () => undefined
  const arrive = () => { paintStandard(ctx, faction, standard, image); onPaint() }
  image.addEventListener('load', arrive, { once: true })
  return () => image.removeEventListener('load', arrive)
}
