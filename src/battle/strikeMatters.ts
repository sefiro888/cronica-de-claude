import { BATTLE_CARD_BY_ID as CARD_BY_ID, type AnimationEvent, type CardDefinition } from '../game'
import { archeryFor, spearFor } from './archery'
import { attackKindFor, blowFor, breathElementFor, gripFor, type AttackKind } from './attackStyle'
import { assignedEffect, type BlowMark, type ElementKind, type StrikeEffect, type StrikeMatter } from './elements'
import { HIT, LAUNCH } from './elementShaders'
import type { Spotlight } from './presentation'

/** Lo que levanta o deja cada objeto donde cae: una bomba es fuego y humo; una flecha, un agujero. */
const LEFT_BY: Readonly<Record<Exclude<StrikeEffect, ElementKind>, readonly StrikeMatter[]>> = {
  slash: ['slash'], claw: ['claw'], arrow: ['pierce'], spear: ['pierce', 'sand'], barbs: ['pierce'], net: ['sand'],
  shot: ['pierce', 'smoke'], bomb: ['fire', 'smoke'], rock: ['crush', 'smoke'],
}
export const mattersOfEffect = (effect: StrikeEffect, source?: Pick<CardDefinition, 'id' | 'faction'>): readonly StrikeMatter[] => {
  // La punta de hielo de Fimbul se hace añicos y la flecha de Brahma llega ardiendo.
  const temper = effect === 'arrow' ? archeryFor(source).temper : effect === 'spear' ? spearFor(source).temper : undefined
  const left = effect in LEFT_BY ? LEFT_BY[effect as keyof typeof LEFT_BY] : [effect as ElementKind]
  return temper ? [...left, temper] : left
}

/** La marca que deja cada golpe de cerca. */
export const markOfBlow = (kind: AttackKind, card?: CardDefinition): BlowMark =>
  kind === 'claw' && gripFor(card) !== 'paw' ? gripFor(card) === 'talon' ? 'talon' : 'crush' : kind === 'slash' || kind === 'claw' || kind === 'bite' || kind === 'crush' ? kind : 'pierce'

/** Lo que de verdad se dibuja cuando ataca esta carta. */
export const mattersOfAttack = (card: CardDefinition | undefined, melee: boolean): readonly StrikeMatter[] => {
  const kind = attackKindFor(card, melee)
  if (kind === 'orb') return []
  if (kind === 'breath') return [breathElementFor(card)]
  if (kind === 'spectral') return ['spirit']
  if (!melee) return mattersOfEffect(kind as StrikeEffect, card)
  const { temper } = blowFor(card)
  const raised = temper ?? (kind === 'crush' || kind === 'gore' ? 'sand' : undefined)
  return raised ? [markOfBlow(kind, card), raised] : [markOfBlow(kind, card)]
}

/** Todo lo que pueden sacar estas cartas y comandantes, para prepararlo antes del primer golpe. */
export const mattersOf = (sourceIds: Iterable<string>, cardOf: (id: string) => CardDefinition | undefined, peopleOf: (id: string) => Pick<CardDefinition, 'id' | 'faction'> | undefined = cardOf): readonly StrikeMatter[] => {
  const found = new Set<StrikeMatter>()
  for (const id of sourceIds) {
    const card = cardOf(id)
    if (card?.attack !== undefined) for (const matter of mattersOfAttack(card, (card.range ?? 1) <= 1)) found.add(matter)
    const effect = assignedEffect(id)
    if (effect) for (const matter of mattersOfEffect(effect, peopleOf(id))) found.add(matter)
  }
  return [...found]
}

/** Una torre dispara al empezar el turno sin suceso de ataque propio: con qué, si este daño viene de una. */
export const structureShot = ({ cardId, from, to, retaliation }: Pick<AnimationEvent, 'cardId' | 'from' | 'to' | 'retaliation'>): StrikeEffect | undefined =>
  cardId && from && to && !retaliation && CARD_BY_ID[cardId]?.type === 'structure' && (from.x !== to.x || from.y !== to.y) ? assignedEffect(cardId) : undefined

/** Cuándo suelta lo suyo quien dispara, dentro del golpe: el arco se tensa antes y la mecha tarda en prender. */
export const looseAt = (kind: AttackKind): number => kind === 'shot' ? 0.44 : kind === 'arrow' ? 0.35 : kind === 'spear' ? 0.31 : kind === 'barbs' ? 0.27 : LAUNCH

export interface DuelStrike {
  /** Milisegundos hasta la suelta y hasta el contacto. */
  readonly looseMs: number; readonly hitMs: number
  /** Lo que dura el dibujo entero: sigue ardiendo después de que el motor haya pasado al daño. */
  readonly totalMs: number
  /** Contacto dentro del dibujo, de 0 a 1. */
  readonly hitAt: number
}

/**
 * Reloj del golpe entre las dos cartas grandes. El contacto cae poco antes de
 * que el parte enseñe el daño; en un remate se apura más, porque la cámara va
 * lenta. Lo usan el dibujo y las hojas de estilo para que la carta se encoja
 * justo cuando le llega.
 */
export const duelStrike = (kind: AttackKind, strikeMs: number, options: { readonly melee: boolean; readonly finisher?: boolean }): DuelStrike => {
  const hitAt = options.melee && kind !== 'spectral' && kind !== 'breath' ? 0.42 : HIT
  const hitMs = Math.round(strikeMs * (options.finisher ? 0.92 : options.melee && hitAt !== HIT ? 0.66 : 0.78))
  const totalMs = Math.round(hitMs / hitAt)
  return { hitAt, hitMs, totalMs, looseMs: Math.round(totalMs * looseAt(kind)) }
}

export interface CastStrike {
  /** Carta o comandante de donde sale. */
  readonly sourceId: string
  /** Lo que lanza, si hace daño o frena a alguien; curar, robar o mejorar llevan solo la firma de su pueblo. */
  readonly effect?: StrikeEffect
  /** Va de la carta a alguien en concreto; si no, se desata sobre la propia carta. */
  readonly aimed: boolean
  readonly startMs: number; readonly hitMs: number; readonly totalMs: number
}

/**
 * Golpe de la carta lanzada, en grande, sobre quien lo recibe. Cae pasados tres
 * cuartos de la presentación: antes taparía el texto que se está leyendo, y más
 * tarde la carta ya se está yendo al tablero.
 */
export const castStrike = ({ card, kind, target, durationMs }: Pick<Spotlight, 'card' | 'kind' | 'target' | 'durationMs'>): CastStrike => {
  const sourceId = card.id.replace(/-power$/, '')
  const totalMs = Math.round(Math.max(560, Math.min(1100, durationMs * 0.4)))
  const hitMs = Math.round(durationMs * 0.74)
  // Una torre que se levanta todavía no ha disparado a nadie.
  return { sourceId, effect: kind === 'structure' ? undefined : assignedEffect(sourceId), aimed: Boolean(target), totalMs, hitMs, startMs: Math.round(hitMs - totalMs * HIT) }
}
