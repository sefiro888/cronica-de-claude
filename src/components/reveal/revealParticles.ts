import type { FactionId } from '../../game/types'
import { REVEAL_PALETTE } from './revealScenes'

/**
 * Lo que vuela por delante de la carta: ascuas, hojas, plumas, copos…
 * La escena de WebGL queda detrás; estas piezas dan la profundidad.
 */
type Shape = 'ember' | 'glint' | 'leaf' | 'wisp' | 'grain' | 'shard' | 'petal' | 'spark' | 'drop' | 'feather' | 'spore' | 'rock' | 'scrap' | 'link'

interface Flight {
  readonly shape: Shape
  /** Empuje vertical continuo: negativo sube, positivo cae. */
  readonly lift: number
  /** Viento horizontal. */
  readonly wind?: number
  readonly size: number
  /** Suma su luz a lo de detrás (fuego, magia) o lo tapa (hojas, piedra). */
  readonly glow: boolean
  readonly colors?: readonly string[]
}

const FLIGHTS: Readonly<Record<FactionId, Flight>> = {
  fury: { shape: 'ember', lift: -70, size: 3.4, glow: true },
  arcane: { shape: 'glint', lift: -18, size: 7, glow: true },
  nature: { shape: 'leaf', lift: 34, wind: 26, size: 13, glow: false, colors: ['#6fae35', '#a5cf52', '#3f7a22'] },
  order: { shape: 'glint', lift: -12, size: 8, glow: true },
  shadow: { shape: 'wisp', lift: -30, size: 30, glow: true },
  void: { shape: 'glint', lift: -8, size: 6, glow: true },
  duna: { shape: 'grain', lift: 8, wind: 150, size: 2.2, glow: false, colors: ['#f2cf86', '#d99a3e', '#fff0bf'] },
  fimbul: { shape: 'shard', lift: 40, size: 10, glow: true },
  samsara: { shape: 'petal', lift: 30, wind: 18, size: 12, glow: false, colors: ['#ff8fae', '#f0722c', '#ffd6a0'] },
  jade: { shape: 'petal', lift: 26, wind: 30, size: 10, glow: false, colors: ['#ffc9d6', '#ffe6ec', '#ffd978'] },
  olimpo: { shape: 'spark', lift: 10, size: 9, glow: true },
  sol: { shape: 'ember', lift: -36, size: 3.8, glow: true },
  bestiario: { shape: 'rock', lift: 220, size: 5, glow: false, colors: ['#6b4a21', '#a87432', '#3b2a14'] },
  plaga: { shape: 'spore', lift: -34, size: 5, glow: true },
  marea: { shape: 'drop', lift: 190, size: 5, glow: true },
  forja: { shape: 'spark', lift: 260, size: 8, glow: true },
  goblins: { shape: 'scrap', lift: 200, size: 8, glow: false, colors: ['#9bd916', '#ff7a1a', '#8b8f7a', '#fff27a'] },
  tercios: { shape: 'ember', lift: -30, wind: 34, size: 3.2, glow: true, colors: ['#ff9a4a', '#ffd48a'] },
  kalevala: { shape: 'glint', lift: 14, size: 6, glow: true },
  orcos: { shape: 'rock', lift: 330, size: 9, glow: false, colors: ['#5c4034', '#8a6350', '#352219'] },
  corsarios: { shape: 'wisp', lift: -10, wind: 22, size: 34, glow: true },
  hongos: { shape: 'spore', lift: -26, size: 4.4, glow: true },
  enanos: { shape: 'spark', lift: 240, size: 7, glow: true },
  centauros: { shape: 'leaf', lift: 6, wind: 170, size: 8, glow: false, colors: ['#e2bd62', '#b98a35', '#fff0c0'] },
  minotauros: { shape: 'ember', lift: -48, size: 3.6, glow: true },
  colosos: { shape: 'shard', lift: 26, size: 9, glow: true },
  alba: { shape: 'feather', lift: 30, wind: 10, size: 24, glow: false, colors: ['#fffdf0', '#ffe9b8', '#ffffff'] },
  grillete: { shape: 'link', lift: 300, size: 9, glow: false, colors: ['#aab4bd', '#6c757e', '#d6dde2'] },

  genios: { shape: 'glint', lift: -18, size: 7, glow: true },
  licantropos: { shape: 'wisp', lift: -30, size: 30, glow: true },
}

interface Piece { x: number; y: number; vx: number; vy: number; turn: number; spin: number; size: number; age: number; life: number; sway: number; color: string }

const draw: Readonly<Record<Shape, (c: CanvasRenderingContext2D, size: number, piece: Piece) => void>> = {
  ember: (c, s) => { c.beginPath(); c.ellipse(0, 0, s, s * 0.7, 0, 0, 7); c.fill() },
  glint: (c, s) => {
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4
      const r = i % 2 ? s * 0.14 : s
      c.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
    }
    c.fill()
  },
  leaf: (c, s) => { c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.62, s, 0); c.quadraticCurveTo(0, s * 0.62, -s, 0); c.fill(); c.globalAlpha *= 0.5; c.strokeStyle = '#1d3210'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-s, 0); c.lineTo(s, 0); c.stroke() },
  wisp: (c, s, piece) => {
    const fade = c.createRadialGradient(0, 0, 0, 0, 0, s)
    fade.addColorStop(0, `${piece.color}40`)
    fade.addColorStop(1, `${piece.color}00`)
    c.fillStyle = fade
    c.fillRect(-s, -s, s * 2, s * 2)
  },
  grain: (c, s) => { c.fillRect(-s * 2.4, -s * 0.3, s * 4.8, s * 0.6) },
  shard: (c, s) => { c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.42, s * 0.1); c.lineTo(0, s * 0.72); c.lineTo(-s * 0.34, s * 0.05); c.fill() },
  petal: (c, s) => { c.beginPath(); c.moveTo(0, s); c.bezierCurveTo(s * 0.95, s * 0.3, s * 0.6, -s, 0, -s * 0.66); c.bezierCurveTo(-s * 0.6, -s, -s * 0.95, s * 0.3, 0, s); c.fill() },
  spark: (c, s) => { c.fillRect(-s, -0.9, s * 2, 1.8) },
  drop: (c, s) => { c.beginPath(); c.arc(0, 0, s * 0.7, 0, 7); c.fill() },
  feather: (c, s) => {
    c.beginPath(); c.moveTo(-s, 0); c.bezierCurveTo(-s * 0.3, -s * 0.42, s * 0.6, -s * 0.34, s, 0); c.bezierCurveTo(s * 0.5, s * 0.26, -s * 0.3, s * 0.24, -s, 0); c.fill()
    c.globalAlpha *= 0.55; c.strokeStyle = '#b08a4a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 1.25, 0); c.quadraticCurveTo(0, -s * 0.06, s, 0); c.stroke()
  },
  spore: (c, s) => { c.beginPath(); c.arc(0, 0, s * 0.55, 0, 7); c.fill(); c.globalAlpha *= 0.25; c.beginPath(); c.arc(0, 0, s * 1.7, 0, 7); c.fill() },
  rock: (c, s) => { c.beginPath(); c.moveTo(-s, -s * 0.2); c.lineTo(-s * 0.2, -s * 0.9); c.lineTo(s * 0.9, -s * 0.35); c.lineTo(s * 0.6, s * 0.7); c.lineTo(-s * 0.5, s * 0.8); c.fill() },
  scrap: (c, s, piece) => { if (piece.sway > 3) { c.beginPath(); c.arc(0, 0, s * 0.7, 0, 7); c.arc(0, 0, s * 0.32, 0, 7, true); c.fill() } else c.fillRect(-s, -s * 0.22, s * 2, s * 0.44) },
  link: (c, s, piece) => { c.strokeStyle = piece.color; c.lineWidth = s * 0.34; c.beginPath(); c.arc(0, 0, s * 0.8, 0.5, 5.6); c.stroke() },
}

/** Azar propio con semilla: la animación no toca el del juego. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}

export interface RevealParticles {
  /** Avanza y dibuja. `card` son centro y semitamaño en píxeles CSS. */
  step: (delta: number, seconds: number, card: { x: number; y: number; halfWidth: number; halfHeight: number }, width: number, height: number) => void
  restart: () => void
}

export function createRevealParticles(context: CanvasRenderingContext2D, faction: FactionId, power: number): RevealParticles {
  const flight = FLIGHTS[faction]
  const [, body, bright] = REVEAL_PALETTE[faction]
  const colors = flight.colors ?? [body, bright, bright]
  const random = seeded(97)
  let pieces: Piece[] = []
  let burst = false
  let owed = 0
  const spawn = (card: { x: number; y: number; halfWidth: number; halfHeight: number }, force: number) => {
    // Nacen en el contorno de la carta y salen hacia fuera.
    const side = random() * (card.halfWidth + card.halfHeight)
    const vertical = side > card.halfWidth
    const sign = random() < 0.5 ? -1 : 1
    const x = card.x + (vertical ? sign * card.halfWidth : (random() * 2 - 1) * card.halfWidth)
    const y = card.y + (vertical ? (random() * 2 - 1) * card.halfHeight : sign * card.halfHeight)
    const angle = Math.atan2(y - card.y, x - card.x) + (random() - 0.5) * 0.9
    const speed = force * (0.35 + random() * 0.95)
    pieces.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - (flight.lift > 150 ? force * 0.35 : 0),
      turn: random() * 6.28, spin: (random() - 0.5) * 6, size: flight.size * (0.55 + random() * 0.9), age: 0, life: 1.6 + random() * 2.6, sway: random() * 6.28,
      color: colors[Math.floor(random() * colors.length)]!,
    })
  }
  return {
    restart: () => { pieces = []; burst = false; owed = 0 },
    step: (delta, seconds, card, width, height) => {
      context.clearRect(0, 0, width, height)
      if (seconds > 0.42 && !burst) {
        burst = true
        for (let i = 0; i < 70 * power; i++) spawn(card, 620 * (0.7 + power * 0.3))
      }
      if (seconds > 1) {
        owed += delta * 9 * power
        while (owed > 1) { owed -= 1; spawn(card, 70) }
      }
      context.globalCompositeOperation = flight.glow ? 'lighter' : 'source-over'
      const drag = Math.exp(-delta * (flight.lift > 150 ? 0.9 : 2.3))
      pieces = pieces.filter((piece) => (piece.age += delta) < piece.life && piece.y < height + 60)
      for (const piece of pieces) {
        piece.vx = piece.vx * drag + (flight.wind ?? 0) * delta * 2
        piece.vy = piece.vy * drag + flight.lift * delta * 2
        piece.x += (piece.vx + Math.sin(piece.age * 2.4 + piece.sway) * 14) * delta
        piece.y += piece.vy * delta
        piece.turn += piece.spin * delta
        const phase = piece.age / piece.life
        context.save()
        context.translate(piece.x, piece.y)
        context.rotate(flight.shape === 'spark' || flight.shape === 'grain' ? Math.atan2(piece.vy, piece.vx) : flight.shape === 'glint' ? 0 : piece.turn)
        // Las piezas planas voltean en el aire.
        if (!flight.glow && flight.shape !== 'grain') context.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(piece.age * 2.2 + piece.sway)))
        context.globalAlpha = Math.min(1, piece.age * 9) * (1 - phase * phase) * (flight.shape === 'glint' ? 0.45 + 0.55 * Math.sin(piece.age * 7 + piece.sway) ** 2 : 0.95)
        context.fillStyle = piece.color
        draw[flight.shape](context, piece.size, piece)
        context.restore()
      }
      context.globalCompositeOperation = 'source-over'
      context.globalAlpha = 1
    },
  }
}
