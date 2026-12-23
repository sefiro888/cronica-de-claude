import { CARD_BY_ID, COMMANDER_BY_ID, FACTION_BY_ID, allyFactionOf, type DeckDefinition } from '../game'
import { FACTION_LABELS, totalCost } from './cardLabels'
import { withBase } from './assets'
import { essenceArt } from './essences'

const loadImage = (url: string): Promise<HTMLImageElement | undefined> => new Promise((resolve) => {
  const image = new Image()
  image.onload = () => resolve(image)
  image.onerror = () => resolve(undefined)
  image.src = url
})

const WIDTH = 1200
const ROW = 40
const TOP = 250

/** El mazo como imagen para compartir: comandante, curva y lista. Todo se dibuja en el navegador. */
export const deckImage = async (deck: DeckDefinition, listName: string): Promise<Blob | undefined> => {
  const commander = COMMANDER_BY_ID[deck.commanderId]
  const accent = FACTION_BY_ID[deck.faction].accentColor
  const entries = deck.cards.flatMap((entry) => {
    const card = CARD_BY_ID[entry.cardId]
    return card ? [{ card, count: entry.count, cost: card.type === 'mana' ? -1 : totalCost(card.cost.generic, card.cost.colored) }] : []
  }).sort((a, b) => a.cost - b.cost || a.card.name.localeCompare(b.card.name, 'es'))
  const rows = Math.ceil(entries.length / 2)
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = TOP + rows * ROW + 70
  const ctx = canvas.getContext('2d')
  if (!ctx) return undefined
  const [portrait, essence, ...thumbs] = await Promise.all([
    commander ? loadImage(withBase(commander.art.webp)) : undefined,
    loadImage(withBase(essenceArt(deck.faction))),
    ...entries.map((entry) => loadImage(withBase(entry.card.art.webp))),
  ])
  await document.fonts?.ready
  const display = getComputedStyle(document.documentElement).getPropertyValue('--display') || 'serif'
  const font = (size: number, weight = 600) => `${weight} ${size}px ${display}`

  ctx.fillStyle = '#0a0c14'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (portrait) {
    const height = (portrait.height / portrait.width) * WIDTH
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, WIDTH, TOP - 24)
    ctx.clip()
    ctx.drawImage(portrait, 0, -height * 0.16, WIDTH, height)
    ctx.restore()
  }
  const shade = ctx.createLinearGradient(0, 0, WIDTH, 0)
  shade.addColorStop(0, 'rgba(8,10,18,.95)')
  shade.addColorStop(0.55, 'rgba(8,10,18,.72)')
  shade.addColorStop(1, 'rgba(8,10,18,.15)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, WIDTH, TOP - 24)
  ctx.fillStyle = accent
  ctx.fillRect(0, TOP - 26, WIDTH, 3)
  if (essence) ctx.drawImage(essence, 36, 46, 130, 130)
  ctx.fillStyle = '#fff3d0'
  ctx.font = font(50, 700)
  ctx.fillText(listName, 190, 104, 620)
  ctx.fillStyle = '#d9cba9'
  ctx.font = font(24)
  const ally = allyFactionOf(deck)
  ctx.fillText(`${FACTION_LABELS[deck.faction]}${ally ? ` con ${FACTION_LABELS[ally]}` : ''} · ${commander?.name ?? ''}`, 192, 146, 620)

  entries.forEach(({ card, count, cost }, index) => {
    const x = index < rows ? 36 : WIDTH / 2 + 12
    const y = TOP + (index % rows) * ROW
    const width = WIDTH / 2 - 48
    ctx.fillStyle = index % 2 === 0 ? 'rgba(255,255,255,.055)' : 'rgba(255,255,255,.025)'
    ctx.fillRect(x, y, width, ROW - 4)
    const thumb = thumbs[index]
    if (thumb) ctx.drawImage(thumb, 0, thumb.height * 0.2, thumb.width, thumb.width * 0.4, x + 44, y, 90, ROW - 4)
    ctx.fillStyle = accent
    ctx.font = font(21, 700)
    ctx.textAlign = 'center'
    ctx.fillText(cost < 0 ? '◆' : String(cost), x + 22, y + 26)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#f2e8cf'
    ctx.font = font(20)
    ctx.fillText(card.name, x + 148, y + 26, width - 210)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#ffd98a'
    ctx.fillText(`×${count}`, x + width - 12, y + 26)
    ctx.textAlign = 'left'
  })
  ctx.fillStyle = '#a99d80'
  ctx.font = font(18)
  ctx.fillText('Crónicas del Nexo', 36, canvas.height - 24)
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? undefined), 'image/png'))
}

export const downloadBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  // Revocar en el acto cancelaba la descarga en algunos navegadores.
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
}
