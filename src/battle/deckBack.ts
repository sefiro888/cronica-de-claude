import { CanvasTexture, DoubleSide, MeshStandardMaterial, SRGBColorSpace } from 'three'
import { CARD_BY_ID, type FactionId } from '../game'
import { withBase } from '../utils/assets'

/**
 * El dorso de un mazo para la mesa 3D. Quien no ha elegido dorso lleva el de su
 * pueblo, que en la interfaz se compone con HTML (ver BattleDeckDock.tsx): si al
 * robar salían del Nexo cartas con otro reverso, no parecían las del mismo mazo.
 */
const WIDE = 320, TALL = 478
const loadImage = (path: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image()
  image.onload = () => resolve(image)
  image.onerror = reject
  image.src = withBase(path)
})
const framed = (pen: CanvasRenderingContext2D, inset: number, round: number) => { pen.beginPath(); pen.roundRect(inset, inset, WIDE - inset * 2, TALL - inset * 2, round) }

const paint = async (pen: CanvasRenderingContext2D, people: FactionId) => {
  const art = Object.values(CARD_BY_ID).find((card) => card.faction === people && card.type === 'mana')?.art.webp
  // Si falta una de las dos imágenes, el dorso sale con la otra.
  const [back, sigil] = await Promise.all([art ? loadImage(art).catch(() => undefined) : undefined, loadImage(`/assets/factions/sigil-${people}.webp`).catch(() => undefined)])
  framed(pen, 0, 26)
  pen.fillStyle = '#11131b'
  pen.fill()
  pen.save()
  pen.clip()
  if (back) {
    const scale = Math.max(WIDE / back.width, TALL / back.height), w = back.width * scale, h = back.height * scale
    pen.drawImage(back, (WIDE - w) / 2, (TALL - h) / 2, w, h)
  }
  const shade = pen.createLinearGradient(0, TALL, 0, 0)
  shade.addColorStop(0, '#050713aa'); shade.addColorStop(0.31, '#05071300'); shade.addColorStop(1, '#04060a78')
  pen.fillStyle = shade
  pen.fillRect(0, 0, WIDE, TALL)
  pen.restore()
  for (const [inset, round, line, ink] of [[5, 22, 9, '#100e12'], [4, 23, 4, '#dfba72'], [13, 16, 3, '#dfba72'], [26, 14, 2.5, '#f2da9d']] as const) {
    framed(pen, inset, round)
    pen.lineWidth = line
    pen.strokeStyle = ink
    pen.stroke()
  }
  const x = WIDE / 2, y = TALL / 2
  for (const [radius, ink] of [[76, '#d8b479'], [72, '#131010'], [64, '#e4c27b'], [58, '#0b0c10']] as const) {
    pen.beginPath()
    pen.arc(x, y, radius, 0, Math.PI * 2)
    pen.fillStyle = ink
    pen.fill()
  }
  if (sigil) pen.drawImage(sigil, x - 46, y - 46, 92, 92)
}

/** El de quien no se sabe de qué pueblo es. */
const NEXUS_BACK = '/assets/interface/dorso-nexo-v1.webp'
const backs = new Map<string, MeshStandardMaterial>()
const clothe = (map: CanvasTexture) => {
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return new MeshStandardMaterial({ map, side: DoubleSide, transparent: true, alphaTest: 0.5, roughness: 0.55, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.28 })
}
/** `chosen` es el dorso elegido por el jugador. Se pide al abrir la mesa: al robar por primera vez salían en blanco. */
export const deckBack = (people: FactionId | undefined, chosen: string | undefined = people ? undefined : NEXUS_BACK): MeshStandardMaterial => {
  const key = chosen ?? people!, made = backs.get(key)
  if (made) return made
  const canvas = document.createElement('canvas')
  canvas.width = WIDE
  canvas.height = TALL
  const map = new CanvasTexture(canvas), material = clothe(map), pen = canvas.getContext('2d')!
  backs.set(key, material)
  void (chosen ? loadImage(chosen).then((image) => { framed(pen, 0, 26); pen.clip(); pen.drawImage(image, 0, 0, WIDE, TALL) }).catch(() => paint(pen, people ?? 'order')) : paint(pen, people!)).then(() => { map.needsUpdate = true })
  return material
}
