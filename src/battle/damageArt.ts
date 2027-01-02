import { BATTLE_CARD_BY_ID as CARD_BY_ID, type AnimationEvent } from '../game'
import { attackKindFor } from './attackStyle'
import { damageKind, type DamageKind } from './creatureFx'
import { assignedEffect, isElement, type StrikeMatter } from './elements'
import { mattersOfAttack, mattersOfEffect } from './strikeMatters'

/**
 * La cifra de un golpe y el sello que la acompaña, dibujados en lienzo.
 *
 * Con letra y estilos de la página, la de veneno salía como una mancha negra (el
 * degradado recortado a la letra se perdía al animarla) y la de hielo, borrosa.
 * Pintada una vez al triple de tamaño no depende de eso, y el sello puede ser un
 * objeto con volumen: lo que de verdad ha golpeado, no un icono de una tinta.
 */
export type DamageMark = StrikeMatter | DamageObject | 'shield' | 'heal'
/** Cuernos, picos, aguijones y balas dejan todos la misma herida, pero no son la misma arma: una cornada con una flecha al lado no se entendía. */
const OBJECTS = ['gore', 'peck', 'sting', 'spear', 'shot', 'bomb', 'rock', 'net'] as const
type DamageObject = (typeof OBJECTS)[number]
const objectOf = (kind: string | undefined): DamageObject | undefined => OBJECTS.find((object) => object === kind)

interface Inks {
  /** De arriba abajo en la cifra: el brillo, el color y la sombra. */
  readonly top: string; readonly ink: string; readonly low: string
  /** Fondo del sello. */
  readonly deep: string
}
const CRIMSON: Inks = { top: '#ffd9c8', ink: '#f2452f', low: '#8e0f10', deep: '#5a0c10' }
const INKS: Readonly<Record<DamageMark, Inks>> = {
  gore: CRIMSON, peck: CRIMSON, sting: CRIMSON, spear: CRIMSON, shot: CRIMSON, rock: CRIMSON, net: CRIMSON,
  bomb: { top: '#fff0b0', ink: '#ff8a1c', low: '#b42404', deep: '#6a1604' },
  slash: CRIMSON, claw: CRIMSON, talon: CRIMSON, bite: CRIMSON, pierce: CRIMSON, crush: CRIMSON,
  fire: { top: '#fff0b0', ink: '#ff8a1c', low: '#b42404', deep: '#6a1604' },
  frost: { top: '#ffffff', ink: '#6cc6f4', low: '#1c62ac', deep: '#0c3566' },
  water: { top: '#dcfbff', ink: '#2fa4e0', low: '#0c4a98', deep: '#07305e' },
  poison: { top: '#f4ffb0', ink: '#8fd41e', low: '#35700a', deep: '#1f4408' },
  light: { top: '#ffffff', ink: '#ffdc70', low: '#b87c14', deep: '#6e4708' },
  shadow: { top: '#f0dcff', ink: '#a468ff', low: '#45189a', deep: '#220a52' },
  spirit: { top: '#eafcff', ink: '#8fb4f4', low: '#3a4aa4', deep: '#1c2460' },
  arcane: { top: '#ffffff', ink: '#6c94ff', low: '#2636bc', deep: '#141a6a' },
  lightning: { top: '#ffffff', ink: '#ffe23c', low: '#c07c04', deep: '#26348a' },
  sand: { top: '#fff2cc', ink: '#e2a850', low: '#865012', deep: '#573308' },
  wind: { top: '#ffffff', ink: '#a8e4d8', low: '#3c8c86', deep: '#164c50' },
  nature: { top: '#f0ffc8', ink: '#6cb83c', low: '#27641c', deep: '#173e14' },
  song: { top: '#ffe6f6', ink: '#f078b8', low: '#90286c', deep: '#521444' },
  spore: { top: '#ffeccc', ink: '#dc7a5c', low: '#7c2c3c', deep: '#4a1a2c' },
  smoke: { top: '#ffffff', ink: '#b8bcc8', low: '#555a6a', deep: '#2a2d3a' },
  shield: { top: '#f4fbff', ink: '#78c0f0', low: '#245c9c', deep: '#12356a' },
  heal: { top: '#f0fff0', ink: '#48cc80', low: '#0c7040', deep: '#08442a' },
}
const GOLD: Inks = { top: '#fffbe0', ink: '#ffc42e', low: '#b05c04', deep: '#6a1408' }
const DARK = '#160a08'

const KIND_MARK: Readonly<Record<DamageKind, DamageMark>> = { physical: 'slash', fire: 'fire', ice: 'frost', poison: 'poison', shadow: 'shadow', arcane: 'arcane' }

/** Lo que adorna un arma sin cambiar lo que hace. */
const TRIMMINGS: ReadonlySet<StrikeMatter> = new Set<StrikeMatter>(['sand', 'smoke', 'nature', 'wind', 'light', 'song'])

/** Qué sello lleva el golpe: lo que se ve pegar; si no se sabe qué carta ha sido, el tipo de daño. */
export const damageMark = (event: Pick<AnimationEvent, 'effectId' | 'faction' | 'cardId' | 'retaliation'>): DamageMark => {
  const kind = damageKind(event), card = event.cardId ? CARD_BY_ID[event.cardId] : undefined
  if (!card) return KIND_MARK[kind]
  const effect = assignedEffect(card.id)
  const melee = event.retaliation || (card.range ?? 1) <= 1, object = objectOf(card.type === 'unit' ? attackKindFor(card, melee) : effect)
  const matters = card.type === 'unit' ? mattersOfAttack(card, melee) : effect ? mattersOfEffect(effect, card) : []
  // La tierra que levanta una lanza, el humo de un disparo o las hojas de una flecha
  // acompañan: el sello es el arma. Si la punta quema, hiela o envenena, es eso.
  const mark = (object === 'bomb' ? object : matters.find((matter) => isElement(matter) && !TRIMMINGS.has(matter))) ?? object ?? matters[0]
  // El suceso manda sobre la carta: una quemadura es una quemadura aunque la dejara un arquero.
  return mark && (kind === 'physical' || damageKind({ cardId: event.cardId, retaliation: event.retaliation }) === kind) ? mark : KIND_MARK[kind]
}

export interface DamageFace {
  readonly mark: DamageMark
  /** Lo que se lee: «−3», «+2», «Sin daño». */
  readonly text: string
  readonly critical?: boolean
  /** Rótulo pequeño encima: «Contraataque», «Quemadura»… */
  readonly label?: string
}

// --- Herramientas --------------------------------------------------------------

/** Puntos de lienzo por unidad de dibujo: las fichas de cerca y las pantallas grandes lo agradecen. */
const SHARP = 3
/** El sello se dibuja en una caja de este lado, con el centro en medio. */
const BOX = 64
type Pen = CanvasRenderingContext2D
const canvasOf = (wide: number, high: number): readonly [HTMLCanvasElement, Pen | null] => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(wide * SHARP); canvas.height = Math.ceil(high * SHARP)
  const pen = canvas.getContext('2d')
  pen?.scale(SHARP, SHARP)
  return [canvas, pen]
}
const down = (pen: Pen, from: number, to: number, ...stops: readonly (readonly [number, string])[]): CanvasGradient => {
  const made = pen.createLinearGradient(0, from, 0, to)
  for (const [at, ink] of stops) made.addColorStop(at, ink)
  return made
}
/** Una forma con canto oscuro, su degradado y un filo de luz arriba: lo mínimo para que parezca un objeto. */
const forged = (pen: Pen, shape: Path2D, paint: string | CanvasGradient, { edge = 4.2, gleam = 0.55 }: { readonly edge?: number; readonly gleam?: number } = {}) => {
  pen.lineJoin = 'round'; pen.lineCap = 'round'
  pen.strokeStyle = DARK; pen.lineWidth = edge; pen.stroke(shape)
  pen.fillStyle = paint; pen.fill(shape, 'evenodd')
  if (!gleam) return
  pen.save()
  pen.clip(shape, 'evenodd')
  pen.translate(0.9, 1.3); pen.strokeStyle = `rgba(255,255,255,${gleam})`; pen.lineWidth = 1.5; pen.stroke(shape)
  pen.restore()
}
const turned = (pen: Pen, angle: number, draw: () => void) => { pen.save(); pen.rotate(angle); draw(); pen.restore() }
const poly = (...points: readonly (readonly [number, number])[]): Path2D => {
  const path = new Path2D()
  points.forEach(([x, y], index) => (index ? path.lineTo(x, y) : path.moveTo(x, y)))
  path.closePath()
  return path
}
const STEEL = (pen: Pen, from = -24, to = 24) => down(pen, from, to, [0, '#ffffff'], [0.35, '#c8d2de'], [0.62, '#8794a6'], [1, '#dfe6ee'])
const IVORY = (pen: Pen, from = -20, to = 20) => down(pen, from, to, [0, '#fffdf2'], [0.6, '#ecd9ae'], [1, '#b08a52'])
const BRASS = (pen: Pen, from = -8, to = 8) => down(pen, from, to, [0, '#fff0b8'], [0.5, '#dba33c'], [1, '#8a5410'])

// --- Los sellos ------------------------------------------------------------------

const sword = (pen: Pen) => {
  const blade = poly([-3.4, 8], [-3.0, -22], [0, -29], [3.0, -22], [3.4, 8])
  const side = pen.createLinearGradient(-3.4, 0, 3.4, 0)
  side.addColorStop(0, '#ffffff'); side.addColorStop(0.48, '#dbe3ec'); side.addColorStop(0.52, '#8290a4'); side.addColorStop(1, '#b8c4d2')
  forged(pen, blade, side, { gleam: 0 })
  const grip = new Path2D(); grip.rect(-1.9, 10, 3.8, 10); forged(pen, grip, '#6a3418', { gleam: 0.25 })
  const guard = new Path2D(); guard.ellipse(0, 9, 9.5, 2.5, 0, 0, Math.PI * 2); forged(pen, guard, BRASS(pen, 6, 12))
  const knob = new Path2D(); knob.arc(0, 22, 3.1, 0, Math.PI * 2); forged(pen, knob, BRASS(pen, 19, 25))
}
/** Un arañazo: fino en las puntas y ancho en medio, con la luz dentro. */
const gash = (pen: Pen, x: number, long: number, wide: number, lean: number) => {
  const cut = (w: number) => { const path = new Path2D(); path.moveTo(x + lean, -long); path.quadraticCurveTo(x + w + lean * 0.2, 0, x - lean, long); path.quadraticCurveTo(x - w * 0.5 + lean * 0.2, 0, x + lean, -long); path.closePath(); return path }
  forged(pen, cut(wide), down(pen, -long, long, [0, '#fff4e4'], [0.5, '#ffb08c'], [1, '#ff5a3c']), { gleam: 0 })
  pen.fillStyle = '#ffffff'; pen.fill(cut(wide * 0.36))
}
const fang = (pen: Pen, x: number, y: number, wide: number, long: number) => {
  const tooth = new Path2D(); tooth.moveTo(x - wide, y); tooth.quadraticCurveTo(x - wide * 0.7, y + long * 0.6, x + wide * 0.1, y + long); tooth.quadraticCurveTo(x + wide * 0.9, y + long * 0.5, x + wide, y); tooth.closePath()
  forged(pen, tooth, IVORY(pen, Math.min(y, y + long), Math.max(y, y + long)), { edge: 3.4 })
}
const drop = (high = 25): Path2D => { const path = new Path2D(); path.moveTo(0, -high); path.bezierCurveTo(6, -high * 0.45, 17, 0, 17, 8); path.arc(0, 8, 17, 0, Math.PI); path.bezierCurveTo(-17, 0, -6, -high * 0.45, 0, -high); path.closePath(); return path }
const star = (points: number, far: number, near: number, turn = 0): Path2D => poly(...Array.from({ length: points * 2 }, (_, i) => { const a = turn - Math.PI / 2 + (i * Math.PI) / points, r = i % 2 ? near : far; return [Math.cos(a) * r, Math.sin(a) * r] as const }))
const FLAME = 'M2 -27 C5 -17 -4 -12 -8 -5 C-10 -9 -10 -12 -9 -15 C-17 -8 -19 1 -17 9 C-15 19 -8 25 0 25 C10 25 18 18 18 7 C18 -1 13 -6 12 -13 C10 -9 9 -7 6 -6 C8 -14 7 -22 2 -27 Z'
const stroke = (pen: Pen, path: Path2D, ink: string | CanvasGradient, wide: number) => {
  pen.lineCap = 'round'; pen.lineJoin = 'round'
  pen.strokeStyle = DARK; pen.lineWidth = wide + 4; pen.stroke(path)
  pen.strokeStyle = ink; pen.lineWidth = wide; pen.stroke(path)
  pen.strokeStyle = 'rgba(255,255,255,.65)'; pen.lineWidth = wide * 0.28; pen.save(); pen.translate(-0.4, -0.7); pen.stroke(path); pen.restore()
}

const SYMBOLS: Readonly<Record<DamageMark, (pen: Pen, inks: Inks) => void>> = {
  slash: (pen) => { turned(pen, 0.78, () => sword(pen)); turned(pen, -0.78, () => sword(pen)) },
  claw: (pen) => { for (const [x, long] of [[-12, 20], [0, 26], [12, 20]] as const) gash(pen, x, long, 8, 7) },
  talon: (pen) => { for (const [x, long] of [[-14, 17], [-4.5, 24], [5.5, 24], [15, 17]] as const) gash(pen, x, long, 6.5, 6) },
  bite: (pen) => {
    const jaw = new Path2D(); jaw.ellipse(0, 0, 23, 17, 0, 0, Math.PI * 2); forged(pen, jaw, down(pen, -16, 16, [0, '#5c0a10'], [0.5, '#1c0306'], [1, '#5c0a10']), { gleam: 0 })
    for (const [x, wide, long] of [[-15, 4, 10], [-7, 4.6, 19], [0, 3, 8], [7, 4.6, 19], [15, 4, 10]] as const) fang(pen, x, -17 + Math.abs(x) * 0.34, wide, long)
    for (const [x, wide, long] of [[-11, 4, -14], [-3.6, 3.2, -8], [3.6, 3.2, -8], [11, 4, -14]] as const) fang(pen, x, 17 - Math.abs(x) * 0.34, wide, long)
  },
  pierce: (pen) => turned(pen, 0.78, () => {
    const shaft = new Path2D(); shaft.rect(-1.7, -14, 3.4, 40); forged(pen, shaft, '#a8743c', { gleam: 0.35 })
    for (const side of [-1, 1]) for (const y of [13, 19]) forged(pen, poly([side * 1.7, y], [side * 8.5, y + 5], [side * 8.5, y + 10], [side * 1.7, y + 6]), down(pen, y, y + 10, [0, '#fff6ea'], [1, '#d0533c']), { edge: 3, gleam: 0 })
    forged(pen, poly([0, -30], [9, -11], [2.6, -14.5], [-2.6, -14.5], [-9, -11]), STEEL(pen, -30, -10))
  }),
  crush: (pen) => turned(pen, 0.62, () => {
    const shaft = new Path2D(); shaft.rect(-2.3, -10, 4.6, 37); forged(pen, shaft, '#8a5226', { gleam: 0.35 })
    const head = new Path2D(); head.roundRect(-20, -25, 40, 17, 3.5); forged(pen, head, STEEL(pen, -25, -8))
    for (const x of [-20, 14.5]) { const band = new Path2D(); band.rect(x, -25, 5.5, 17); pen.fillStyle = BRASS(pen, -25, -8); pen.fill(band) }
    const knob = new Path2D(); knob.arc(0, 27, 3.3, 0, Math.PI * 2); forged(pen, knob, BRASS(pen, 24, 30))
  }),
  gore: (pen) => {
    for (const side of [-1, 1]) { pen.save(); pen.scale(side, 1); forged(pen, new Path2D('M5 8 C18 10 27 0 24 -24 C20 -12 15 -6 5 -5 Z'), IVORY(pen, -24, 10)); pen.restore() }
    forged(pen, new Path2D('M-10 -6 C-4 -10 4 -10 10 -6 C11 4 8 12 6 20 C3 25 -3 25 -6 20 C-8 12 -11 4 -10 -6 Z'), down(pen, -9, 24, [0, '#b06a3a'], [0.5, '#7a3c1c'], [1, '#3e1a0c']))
    pen.fillStyle = '#ffe07a'; for (const x of [-5, 5]) { pen.beginPath(); pen.ellipse(x, 2, 2.3, 1.5, x > 0 ? -0.4 : 0.4, 0, Math.PI * 2); pen.fill() }
    pen.fillStyle = '#1e0a06'; for (const x of [-2.6, 2.6]) { pen.beginPath(); pen.arc(x, 17, 1.5, 0, Math.PI * 2); pen.fill() }
  },
  peck: (pen) => {
    forged(pen, new Path2D('M-21 25 C-27 4 -21 -21 0 -23 C9 -24 14 -18 15 -11 L13 5 C7 8 3 14 4 25 Z'), down(pen, -23, 25, [0, '#ffffff'], [0.55, '#e6dccb'], [1, '#9c8a72']))
    forged(pen, new Path2D('M10 -14 C21 -16 30 -5 25 14 C21 7 17 5 9 5 Z'), down(pen, -14, 14, [0, '#fff0a0'], [0.5, '#f5ae22'], [1, '#98500a']), { edge: 3.6 })
    pen.fillStyle = '#2a1408'; pen.beginPath(); pen.arc(3.5, -8.5, 3, 0, Math.PI * 2); pen.fill(); pen.fillStyle = '#ffd24a'; pen.beginPath(); pen.arc(4.2, -9, 1.2, 0, Math.PI * 2); pen.fill()
    pen.strokeStyle = '#2a1408'; pen.lineWidth = 2.4; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(-2, -14.5); pen.lineTo(8, -11); pen.stroke()
  },
  sting: (pen) => {
    for (const [x, y, r] of [[-9, 23, 8], [-17, 12, 7.6], [-19, -1, 7.2], [-12, -12, 7], [0, -16, 8.6]] as const) { const ring = new Path2D(); ring.arc(x, y, r, 0, Math.PI * 2); forged(pen, ring, down(pen, y - r, y + r, [0, '#ffe0a8'], [0.5, '#e07a24'], [1, '#7c2a08']), { edge: 3.4 }) }
    forged(pen, new Path2D('M4 -23 C18 -23 26 -8 20 16 C17 2 11 -5 3 -9 Z'), IVORY(pen, -23, 16), { edge: 3.6 })
    pen.save(); pen.translate(18, 23); pen.scale(0.26, 0.26); pen.fillStyle = DARK; pen.fill(drop(30)); pen.scale(0.8, 0.8); pen.fillStyle = '#c8ff4a'; pen.fill(drop()); pen.restore()
  },
  spear: (pen) => turned(pen, 0.78, () => {
    const shaft = new Path2D(); shaft.rect(-1.9, -8, 3.8, 37); forged(pen, shaft, '#a8743c', { gleam: 0.35 })
    const collar = new Path2D(); collar.rect(-3.4, -9, 6.8, 5); forged(pen, collar, BRASS(pen, -9, -4))
    forged(pen, new Path2D('M0 -32 C7 -23 8.5 -16 3 -9 L-3 -9 C-8.5 -16 -7 -23 0 -32 Z'), STEEL(pen, -32, -9)); pen.fillStyle = 'rgba(40,52,70,.45)'; pen.fill(poly([0, -29], [1.1, -10], [-1.1, -10]))
  }),
  shot: (pen) => turned(pen, -0.5, () => {
    for (const [y, long] of [[-9, 20], [0, 28], [9, 18]] as const) { pen.fillStyle = down(pen, y - 2, y + 2, [0, '#fff2c0'], [1, '#ff9a3c']); pen.fill(poly([4, y - 2.6], [4, y + 2.6], [4 - long, y])) }
    const ball = new Path2D(); ball.arc(10, 0, 12.5, 0, Math.PI * 2); const lead = pen.createRadialGradient(6, -5, 1, 10, 0, 13); lead.addColorStop(0, '#ffffff'); lead.addColorStop(0.35, '#a8b0bc'); lead.addColorStop(1, '#3a404c'); forged(pen, ball, '#8a929e'); pen.fillStyle = lead; pen.fill(ball)
  }),
  bomb: (pen) => {
    const fuse = new Path2D('M9 -11 C12 -20 18 -21 20 -18'); stroke(pen, fuse, '#d8b070', 3)
    const body = new Path2D(); body.arc(-3, 5, 19, 0, Math.PI * 2); const iron = pen.createRadialGradient(-10, -4, 1, -3, 5, 20); iron.addColorStop(0, '#c4ccda'); iron.addColorStop(0.3, '#5a6274'); iron.addColorStop(1, '#14161e'); forged(pen, body, '#3a3f4c'); pen.fillStyle = iron; pen.fill(body)
    turned(pen, 0.62, () => { const neck = new Path2D(); neck.rect(-5, -19, 10, 6); forged(pen, neck, '#6a7284', { edge: 3 }) })
    pen.save(); pen.translate(20, -20); forged(pen, star(7, 10, 4), down(pen, -10, 10, [0, '#ffffff'], [0.5, '#ffe060'], [1, '#ff7a14']), { edge: 2, gleam: 0 }); pen.restore()
  },
  rock: (pen) => {
    forged(pen, poly([-22, 6], [-15, -14], [2, -23], [18, -14], [24, 5], [14, 20], [-10, 21]), down(pen, -23, 21, [0, '#efe2cc'], [0.5, '#a8957a'], [1, '#5c4a38']))
    pen.fillStyle = 'rgba(255,250,236,.55)'; pen.fill(poly([-15, -14], [2, -23], [5, -8], [-7, 1])); pen.fillStyle = 'rgba(40,26,16,.34)'; pen.fill(poly([5, -8], [24, 5], [14, 20], [4, 9])); pen.fillStyle = 'rgba(40,26,16,.18)'; pen.fill(poly([-7, 1], [4, 9], [-10, 21], [-22, 6]))
  },
  net: (pen) => turned(pen, 0.78, () => {
    const mesh = new Path2D(); for (const at of [-18, -6, 6, 18]) { mesh.moveTo(at, -21); mesh.lineTo(at, 21); mesh.moveTo(-21, at); mesh.lineTo(21, at) }
    stroke(pen, mesh, down(pen, -21, 21, [0, '#fff0cc'], [1, '#c48a4a']), 2.6)
  }),
  spirit: (pen, { ink, low }) => {
    const soul = new Path2D('M0 -25 C13 -25 18 -14 17 -2 C16 10 20 16 15 24 C10 19 7 20 4 26 C1 20 -3 20 -6 25 C-9 18 -13 20 -16 23 C-19 14 -15 8 -17 -3 C-18 -15 -12 -25 0 -25 Z')
    forged(pen, soul, down(pen, -25, 25, [0, '#ffffff'], [0.5, ink], [1, low]))
    pen.fillStyle = '#10142e'; for (const x of [-6.5, 6.5]) { pen.beginPath(); pen.ellipse(x, -6, 3.6, 5.6, x > 0 ? 0.18 : -0.18, 0, Math.PI * 2); pen.fill() }
    pen.beginPath(); pen.ellipse(0, 6, 3, 4.6, 0, 0, Math.PI * 2); pen.fill()
  },
  fire: (pen) => {
    forged(pen, new Path2D(FLAME), down(pen, -27, 25, [0, '#ff6a12'], [0.55, '#f2300c'], [1, '#b81406']))
    pen.save(); pen.translate(0.5, 7); pen.scale(0.66, 0.66); pen.fillStyle = down(pen, -27, 25, [0, '#ffc040'], [1, '#ff8a14']); pen.fill(new Path2D(FLAME)); pen.restore()
    pen.save(); pen.translate(0.5, 14); pen.scale(-0.36, 0.38); pen.fillStyle = '#fff6c4'; pen.fill(new Path2D(FLAME)); pen.restore()
  },
  frost: (pen) => {
    const arms = new Path2D()
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a), at = (out: number, side: number): readonly [number, number] => [s * out + c * side, -c * out + s * side]
      arms.moveTo(0, 0); arms.lineTo(...at(25, 0))
      for (const [low, high, wide] of [[11, 17, 7], [18, 23, 5]] as const) { arms.moveTo(...at(high, -wide)); arms.lineTo(...at(low, 0)); arms.lineTo(...at(high, wide)) }
    }
    stroke(pen, arms, down(pen, -25, 25, [0, '#ffffff'], [0.5, '#b8e8ff'], [1, '#58b4f0']), 3.1)
    forged(pen, star(6, 7, 5.6), '#ffffff', { edge: 0.01 })
  },
  water: (pen) => {
    forged(pen, drop(), down(pen, -25, 25, [0, '#d8faff'], [0.45, '#3cb0ec'], [1, '#0c50a4']))
    pen.strokeStyle = 'rgba(255,255,255,.85)'; pen.lineWidth = 2.6; pen.lineCap = 'round'
    pen.beginPath(); pen.moveTo(-12, 11); pen.bezierCurveTo(-7, 4, -3, 16, 2, 10); pen.bezierCurveTo(5, 6, 8, 8, 12, 11); pen.stroke()
    pen.beginPath(); pen.ellipse(-6, -3, 2.3, 5.5, 0.5, 0, Math.PI * 2); pen.fillStyle = 'rgba(255,255,255,.85)'; pen.fill()
  },
  poison: (pen) => {
    forged(pen, drop(), down(pen, -25, 25, [0, '#f0ff9c'], [0.45, '#8cd01c'], [1, '#326c08']))
    pen.fillStyle = '#142404'
    for (const x of [-6, 6]) { pen.beginPath(); pen.ellipse(x, 5, 4.1, 4.7, 0, 0, Math.PI * 2); pen.fill() }
    pen.fill(poly([0, 9.5], [2.1, 13.2], [-2.1, 13.2])); for (const x of [-4.4, 0, 4.4]) pen.fillRect(x - 1, 16, 2, 4.6)
    pen.beginPath(); pen.ellipse(-5, -8, 1.9, 5, 0.5, 0, Math.PI * 2); pen.fillStyle = 'rgba(255,255,255,.8)'; pen.fill()
  },
  light: (pen) => {
    forged(pen, star(12, 27, 14.5), down(pen, -27, 27, [0, '#ffffff'], [0.5, '#ffd65c'], [1, '#e08c14']))
    const disc = new Path2D(); disc.arc(0, 0, 12, 0, Math.PI * 2); forged(pen, disc, down(pen, -12, 12, [0, '#ffffff'], [1, '#ffe69a']), { edge: 2.2 })
  },
  shadow: (pen) => {
    const moon = new Path2D('M8 -25 A25 25 0 1 0 23 13 A20 20 0 0 1 8 -25 Z')
    forged(pen, moon, down(pen, -25, 25, [0, '#f6e6ff'], [0.5, '#a060ff'], [1, '#4a1aa4']))
    pen.save(); pen.translate(13, -8); forged(pen, star(4, 11, 3), '#ffffff', { edge: 2.6, gleam: 0 }); pen.restore()
  },
  arcane: (pen) => {
    const ring = new Path2D(); ring.ellipse(0, 0, 24, 9, -0.5, 0, Math.PI * 2); stroke(pen, ring, '#8fb0ff', 2.4)
    forged(pen, star(4, 28, 7), down(pen, -28, 28, [0, '#ffffff'], [0.5, '#9cb8ff'], [1, '#3c54e4']))
    forged(pen, star(4, 12, 4.6, Math.PI / 4), '#ffffff', { edge: 0.01, gleam: 0 })
  },
  lightning: (pen) => forged(pen, poly([6, -28], [-15, 4], [-3, 4], [-8, 28], [16, -7], [3, -7]), down(pen, -28, 28, [0, '#ffffff'], [0.45, '#ffe850'], [1, '#ff9c0c']), { edge: 4.8 }),
  sand: (pen) => {
    for (const [y, wide, deep] of [[-17, 20, 6], [-7, 15.5, 5], [2, 11.5, 4.4], [10, 7.5, 3.6], [17, 4, 2.8]] as const) {
      const band = new Path2D(); band.ellipse(Math.sin(y * 0.16) * 3, y, wide, deep, -0.10, 0, Math.PI * 2); forged(pen, band, down(pen, y - deep, y + deep, [0, '#fff0c4'], [0.5, '#dca048'], [1, '#8a5414']), { edge: 3.2 })
    }
  },
  wind: (pen) => {
    const gusts = new Path2D('M-25 -8 H8 C19 -8 19 -23 8 -22 C3 -21 3 -15 7 -14 M-20 2 H17 C28 2 27 17 17 16 C12 15 12 9 16 9 M-25 12 H2 C11 12 11 25 2 24 C-2 23 -2 18 1 18')
    stroke(pen, gusts, down(pen, -23, 25, [0, '#ffffff'], [1, '#98dccc']), 3.4)
  },
  nature: (pen) => turned(pen, 0.6, () => {
    const leaf = new Path2D('M0 -28 C17 -16 19 6 0 21 C-19 6 -17 -16 0 -28 Z'); forged(pen, leaf, down(pen, -28, 21, [0, '#e8ff9c'], [0.5, '#6cbc34'], [1, '#226018']))
    pen.strokeStyle = '#173e10'; pen.lineWidth = 2; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(0, -18); pen.lineTo(0, 28)
    for (const y of [-8, 1, 10]) { pen.moveTo(0, y + 5); pen.lineTo(-8 + Math.max(0, y) * 0.3, y - 2); pen.moveTo(0, y + 5); pen.lineTo(8 - Math.max(0, y) * 0.3, y - 2) }
    pen.stroke()
  }),
  song: (pen) => {
    const paint = down(pen, -26, 24, [0, '#ffffff'], [0.5, '#ff9cd0'], [1, '#c43c8c'])
    forged(pen, new Path2D('M-8 -20 L18 -26 L18 11 A8 6.4 -20 1 1 13 7.4 L13 -13 L-3 -9.5 L-3 17 A8 6.4 -20 1 1 -8 13.4 Z'), paint)
  },
  spore: (pen) => {
    const stem = new Path2D('M-6 0 C-5 9 -8 17 -9 23 C-3 26 3 26 9 23 C8 17 5 9 6 0 Z'); forged(pen, stem, IVORY(pen, 0, 26))
    const cap = new Path2D('M-25 3 C-25 -15 -12 -25 0 -25 C12 -25 25 -15 25 3 C16 7 -16 7 -25 3 Z'); forged(pen, cap, down(pen, -25, 6, [0, '#ffa888'], [0.5, '#dc4c44'], [1, '#841e34']))
    pen.fillStyle = '#fff2dc'; for (const [x, y, r] of [[-12, -7, 4.2], [2, -15, 4.6], [13, -5, 3.6], [-1, -3, 2.6]] as const) { pen.beginPath(); pen.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); pen.fill() }
  },
  smoke: (pen) => {
    const puffs = new Path2D('M-16 16 C-27 16 -27 1 -16 1 C-18 -12 -3 -18 3 -9 C9 -18 24 -12 19 1 C29 2 27 16 17 16 Z'); forged(pen, puffs, down(pen, -18, 16, [0, '#ffffff'], [0.55, '#b4b8c6'], [1, '#5c6274']))
  },
  shield: (pen, { ink, low }) => {
    const body = (k: number) => { const path = new Path2D(); path.moveTo(0, -26 * k); path.bezierCurveTo(7 * k, -20 * k, 15 * k, -19 * k, 21 * k, -19 * k); path.bezierCurveTo(22 * k, 4 * k, 14 * k, 19 * k, 0, 27 * k); path.bezierCurveTo(-14 * k, 19 * k, -22 * k, 4 * k, -21 * k, -19 * k); path.bezierCurveTo(-15 * k, -19 * k, -7 * k, -20 * k, 0, -26 * k); path.closePath(); return path }
    forged(pen, body(1), STEEL(pen, -26, 27)); forged(pen, body(0.72), down(pen, -20, 20, [0, '#dff4ff'], [0.4, ink], [1, low]), { edge: 1.6 })
    pen.save(); pen.clip(body(0.72)); pen.fillStyle = 'rgba(255,255,255,.28)'; pen.fillRect(-22, -26, 22, 54); pen.restore()
  },
  heal: (pen, { ink, low }) => {
    const heart = new Path2D('M0 24 C-28 6 -25 -19 -11 -20 C-5 -20 -1 -16 0 -11 C1 -16 5 -20 11 -20 C25 -19 28 6 0 24 Z'); forged(pen, heart, down(pen, -20, 24, [0, '#e4ffe4'], [0.45, ink], [1, low]))
    pen.fillStyle = '#ffffff'; pen.fillRect(-2.7, -9, 5.4, 18); pen.fillRect(-9, -2.7, 18, 5.4)
  },
}

/** El disco de esmalte con su aro de metal donde va montado el símbolo. */
const disc = (pen: Pen, { ink, low, deep, top }: Inks, critical: boolean) => {
  const round = (r: number) => { const path = new Path2D(); path.arc(0, 0, r, 0, Math.PI * 2); return path }
  if (critical) forged(pen, star(16, 31, 25), down(pen, -31, 31, [0, '#fff6cc'], [0.5, '#f0a820'], [1, '#8a4406']), { edge: 2.4 })
  pen.fillStyle = DARK; pen.fill(round(28.5))
  const rim = pen.createLinearGradient(-20, -20, 20, 20)
  rim.addColorStop(0, '#fff8e0'); rim.addColorStop(0.35, critical ? '#ffcc4c' : '#d8b468'); rim.addColorStop(0.6, '#7c5418'); rim.addColorStop(1, '#f0d088')
  pen.fillStyle = rim; pen.fill(round(27)); pen.fillStyle = DARK; pen.fill(round(23.4))
  const enamel = pen.createRadialGradient(-5, -8, 2, 0, 0, 23)
  enamel.addColorStop(0, ink); enamel.addColorStop(0.45, low); enamel.addColorStop(1, deep)
  pen.fillStyle = enamel; pen.fill(round(22.4))
  // Aguas del esmalte y el brillo del cristal, arriba.
  pen.save(); pen.clip(round(22.4)); pen.globalAlpha = 0.20; pen.fillStyle = top
  for (let i = 0; i < 12; i += 2) { pen.beginPath(); pen.moveTo(0, 0); pen.arc(0, 0, 24, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6); pen.fill() }
  pen.globalAlpha = 0.28; pen.fillStyle = '#ffffff'; pen.beginPath(); pen.ellipse(0, -16, 19, 11, 0, 0, Math.PI * 2); pen.fill(); pen.restore()
}

// --- La cifra --------------------------------------------------------------------

const PHRASE = /[a-z]/i
const display = () => getComputedStyle(document.documentElement).getPropertyValue('--epic').trim() || 'serif'

/** Lo que cada materia deja en el metal de la cifra; solo se pinta donde ya hay letra. */
const grain = (pen: Pen, mark: DamageMark, wide: number, high: number) => {
  pen.save(); pen.globalCompositeOperation = 'source-atop'
  const some = (count: number, draw: (i: number, a: number, b: number) => void) => { for (let i = 0; i < count; i += 1) draw(i, Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, Math.abs(Math.sin(i * 78.233) * 12543.123) % 1) }
  if (mark === 'frost' || mark === 'water') { pen.strokeStyle = 'rgba(255,255,255,.62)'; pen.lineWidth = 0.9; some(9, (_i, a, b) => { pen.beginPath(); pen.moveTo(a * wide, 0); pen.lineTo(a * wide + 14 * (b - 0.5), high * (0.3 + 0.3 * b)); pen.lineTo(a * wide - 9 + 24 * b, high); pen.stroke() }) }
  else if (mark === 'fire') some(12, (i, a) => { const x = (i + 0.5) * (wide / 12), tall = high * (0.22 + 0.34 * a); pen.fillStyle = 'rgba(255,246,170,.55)'; pen.fill(poly([x - 5, high], [x + 2 * a, high - tall], [x + 5, high])) })
  else if (mark === 'poison' || mark === 'spore') some(16, (_i, a, b) => { pen.fillStyle = 'rgba(250,255,190,.60)'; pen.beginPath(); pen.arc(a * wide, high * (0.45 + 0.45 * b), 1 + 2 * b, 0, Math.PI * 2); pen.fill() })
  else if (mark === 'shadow' || mark === 'spirit' || mark === 'smoke') some(9, (_i, a, b) => { pen.fillStyle = 'rgba(20,4,48,.34)'; pen.beginPath(); pen.ellipse(a * wide, high * (0.5 + 0.4 * b), 9, 4, 0.5 - b, 0, Math.PI * 2); pen.fill() })
  else if (mark === 'arcane' || mark === 'light' || mark === 'lightning') some(10, (_i, a, b) => { pen.save(); pen.translate(a * wide, high * (0.2 + 0.7 * b)); pen.fillStyle = 'rgba(255,255,255,.85)'; pen.fill(star(4, 2 + 2.6 * b, 0.7)); pen.restore() })
  // Acero: los arañazos del golpe cruzan la cifra.
  else { pen.strokeStyle = 'rgba(255,255,255,.42)'; pen.lineWidth = 0.9; some(7, (_i, a, b) => { pen.beginPath(); pen.moveTo(a * wide - 9, high * b + 6); pen.lineTo(a * wide + 9, high * b - 6); pen.stroke() }) }
  pen.restore()
}

/** Cifra de metal: canto oscuro, grosor por debajo, cara en degradado y un filo de luz. */
const figure = ({ text, critical, mark }: DamageFace, inks: Inks, glare: boolean): HTMLCanvasElement => {
  const phrase = PHRASE.test(text), size = phrase ? 25 : 46, font = `900 ${size}px ${display()}`, sign = !phrase && (text[0] === '−' || text[0] === '+') ? text[0] : '', body = sign ? text.slice(1) : text
  const ruler = canvasOf(1, 1)[1]
  if (ruler) ruler.font = font
  const long = ruler?.measureText(body).width ?? body.length * size * 0.6, signWide = sign ? 17 : 0, pad = 7, wide = Math.ceil(long + signWide + pad * 2), high = size * 1.24
  const [canvas, pen] = canvasOf(wide, high)
  if (!pen) return canvas
  const base = size * 0.98
  pen.font = font; pen.textBaseline = 'alphabetic'; pen.lineJoin = 'round'
  // El signo, un tajo corto: el menos de la letra era casi tan largo como la cifra y se leía antes que ella.
  const bar = new Path2D()
  if (sign) { const y = base - size * 0.34, x = pad; bar.moveTo(x, y + 1); bar.lineTo(x + 3, y - 2.6); bar.lineTo(x + 14, y - 2.2); bar.lineTo(x + 12, y + 2.6); bar.lineTo(x + 2, y + 2.6); bar.closePath(); if (sign === '+') bar.rect(x + 5, y - 7, 4.6, 14.4) }
  const each = (dy: number, draw: 'fill' | 'stroke') => { pen.save(); pen.translate(0, dy); pen[draw](bar); if (draw === 'fill') pen.fillText(body, pad + signWide, base); else pen.strokeText(body, pad + signWide, base); pen.restore() }
  if (glare) { pen.fillStyle = '#ffffff'; each(0, 'fill'); return canvas }
  const deep = phrase ? 2 : 3.4
  pen.strokeStyle = DARK; pen.lineWidth = phrase ? 5.4 : 8; each(0, 'stroke'); each(deep, 'stroke')
  pen.fillStyle = inks.low; pen.strokeStyle = inks.low; pen.lineWidth = 1.6; for (let y = deep; y > 0; y -= 0.5) { each(y, 'fill'); each(y, 'stroke') }
  // La cara se pinta aparte para que la materia no manche el canto.
  const [face, ink] = canvasOf(wide, high)
  if (ink) {
    ink.font = font; ink.textBaseline = 'alphabetic'
    ink.fillStyle = down(ink, base - size * 0.74, base + 1, [0, '#ffffff'], [0.20, inks.top], [0.56, inks.ink], [0.60, inks.ink], [1, inks.low])
    ink.fill(bar); ink.fillText(body, pad + signWide, base)
    grain(ink, critical ? 'light' : mark, wide, high)
    pen.drawImage(face, 0, 0, wide, high)
  }
  pen.strokeStyle = 'rgba(255,255,255,.75)'; pen.lineWidth = 0.9; each(0, 'stroke')
  return canvas
}

const label = (text: string, inks: Inks): HTMLCanvasElement => {
  const font = `700 10px ${display()}`, shown = [...text.toLocaleUpperCase('es-ES')].join('\u200a'), ruler = canvasOf(1, 1)[1]
  if (ruler) ruler.font = font
  const long = ruler?.measureText(shown).width ?? shown.length * 8, wide = Math.ceil(long + 30), high = 15.5, [canvas, pen] = canvasOf(wide, high)
  if (!pen) return canvas
  pen.font = font; pen.textBaseline = 'middle'; pen.textAlign = 'center'; pen.lineJoin = 'round'
  // Cinta oscura que se afina en las puntas: la letra blanca suelta se perdía sobre el mármol.
  const ribbon = poly([0, high / 2], [11, 1.2], [wide - 11, 1.2], [wide, high / 2], [wide - 11, high - 1.2], [11, high - 1.2])
  pen.fillStyle = 'rgba(14,8,10,.86)'; pen.fill(ribbon); pen.strokeStyle = inks.ink; pen.lineWidth = 1; pen.stroke(ribbon)
  pen.fillStyle = inks.top; pen.fillText(shown, wide / 2, high / 2 + 0.8)
  return canvas
}

/** Resplandor de detrás: un estallido de puntas que se abre y se va. */
const flare = ({ top, ink }: Inks): HTMLCanvasElement => {
  const side = 110, [canvas, pen] = canvasOf(side, side)
  if (!pen) return canvas
  pen.translate(side / 2, side / 2)
  const glow = pen.createRadialGradient(0, 0, 0, 0, 0, 52); glow.addColorStop(0, `${top}`); glow.addColorStop(0.35, `${ink}cc`); glow.addColorStop(1, `${ink}00`)
  pen.fillStyle = glow
  for (const [points, far, near, turn] of [[7, 54, 13, 0.2], [9, 40, 15, 0.7]] as const) pen.fill(star(points, far, near, turn))
  return canvas
}

export interface DamagePicture {
  readonly disc: HTMLCanvasElement; readonly symbol: HTMLCanvasElement; readonly figure: HTMLCanvasElement; readonly glare: HTMLCanvasElement; readonly flare: HTMLCanvasElement
  readonly label?: HTMLCanvasElement
  readonly inks: Inks
}
/** Medida en unidades de dibujo de un lienzo ya hecho. */
export const drawnSize = (canvas: HTMLCanvasElement) => ({ wide: canvas.width / SHARP, high: canvas.height / SHARP })

const seal = (draw: (pen: Pen) => void): HTMLCanvasElement => {
  const [canvas, pen] = canvasOf(BOX, BOX)
  if (pen) { pen.translate(BOX / 2, BOX / 2); draw(pen) }
  return canvas
}
/** Un turno con veinte golpes de 2 los pinta una vez. Pocas distintas a la vez: se guardan las últimas. */
const KEPT = 48
const gallery = new Map<string, DamagePicture>()
export const damagePicture = (face: DamageFace): DamagePicture => {
  const key = [face.mark, face.text, face.critical ? 1 : 0, face.label ?? ''].join('|'), known = gallery.get(key)
  if (known) return known
  const inks = face.critical ? GOLD : INKS[face.mark]
  const made: DamagePicture = {
    inks, disc: seal((pen) => disc(pen, face.critical ? { ...INKS[face.mark], top: GOLD.top } : inks, Boolean(face.critical))), symbol: seal((pen) => { pen.scale(0.86, 0.86); SYMBOLS[face.mark](pen, INKS[face.mark]) }),
    figure: figure(face, inks, false), glare: figure(face, inks, true), flare: flare(inks), label: face.label ? label(face.label, inks) : undefined,
  }
  if (gallery.size >= KEPT) gallery.delete(gallery.keys().next().value!)
  gallery.set(key, made)
  return made
}
/** Todos los sellos, para revisarlos juntos en el laboratorio. */
export const DAMAGE_MARKS = Object.keys(SYMBOLS) as readonly DamageMark[]
