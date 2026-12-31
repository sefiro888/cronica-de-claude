import { BATTLE_CARD_BY_ID as CARD_BY_ID, stabilizeFormation, type BoardPiece, type MatchState } from '../game'
import { currentAttack } from '../game/attack'
import { hasGuard } from '../game/pieceRules'

/**
 * «Quién ayuda a quién» (G19): qué le dan a una ficha las demás mientras
 * sigan donde están.
 *
 * No hay aquí ninguna lista de cartas que ayudan. Se quita una ficha de una
 * copia de la mesa y se mira qué cambia en la otra: así cuenta igual una
 * Formación, un Rebaño, una red de Hongos o una carta que se añada mañana.
 */
export interface Support {
  readonly from: string
  readonly to: string
  readonly attack: number
  readonly health: number
  readonly guard: boolean
  /** Juramento: `from` se lleva parte del daño de `to`. */
  readonly oath: boolean
}

const auraHealth = (piece: BoardPiece): number =>
  (piece.formationHealthApplied ?? 0) + (piece.herdHealthApplied ?? 0) + (piece.myceliumHealthApplied ?? 0) + (piece.hordeHealthApplied ?? 0)
  + (piece.shelterHealthApplied ?? 0)

const isUnit = (piece: BoardPiece): boolean => CARD_BY_ID[piece.cardId]?.type === 'unit'

/** Ayudas que da y que recibe la ficha señalada. */
export const supportsOf = (state: MatchState, pieceId: string): readonly Support[] => {
  const focus = state.board.find((piece) => piece.instanceId === pieceId)
  if (!focus) return []
  // La Vida que dan los apoyos está escrita en la ficha desde la última
  // jugada: se recalcula también la mesa entera para comparar lo mismo.
  const whole = stabilizeFormation({ ...state, animations: [] })
  const friends = whole.board.filter((piece) => piece.owner === focus.owner && piece.instanceId !== pieceId)
  const without = (gone: string): MatchState => stabilizeFormation({ ...whole, board: whole.board.filter((piece) => piece.instanceId !== gone) })
  const gift = (from: BoardPiece, to: BoardPiece, reduced: MatchState): Support | undefined => {
    if (!isUnit(to)) return undefined
    const present = whole.board.find((piece) => piece.instanceId === to.instanceId)
    const alone = reduced.board.find((piece) => piece.instanceId === to.instanceId)
    if (!present) return undefined
    const support: Support = {
      from: from.instanceId, to: to.instanceId,
      attack: alone ? currentAttack(whole, present) - currentAttack(reduced, alone) : 0,
      // Sin su apoyo podría hasta morir: entonces todo lo que llevaba era prestado.
      health: auraHealth(present) - (alone ? auraHealth(alone) : 0),
      guard: Boolean(alone) && hasGuard(whole, present) && !hasGuard(reduced, alone!),
      oath: from.oathTo === to.instanceId,
    }
    return support.attack > 0 || support.health > 0 || support.guard || support.oath ? support : undefined
  }
  const bare = without(pieceId)
  return friends.flatMap((friend) => {
    const received = isUnit(focus) ? gift(friend, focus, without(friend.instanceId)) : undefined
    const given = gift(focus, friend, bare)
    return [received, given].filter((support): support is Support => support !== undefined)
  })
}

/** Lo justo para caber sobre una carta: dos vecinas están a sesenta píxeles. */
export const supportMark = ({ attack, health, guard, oath }: Support): string => [
  ...(attack > 0 ? [`+${attack}⚔`] : []),
  ...(health > 0 ? [`+${health}♥`] : []),
  ...(guard || oath ? ['🛡'] : []),
].join(' ')

/** «La ayudan 2 · Ayuda a 1». Los hilos no se suman: quitar a una puede deshacer lo que daban todas. */
export const supportSummary = (supports: readonly Support[], pieceId: string): string => {
  const received = supports.filter(({ to }) => to === pieceId).length
  const given = supports.length - received
  return [
    ...(received ? [received === 1 ? 'La ayuda 1' : `La ayudan ${received}`] : []),
    ...(given ? [`Ayuda a ${given}`] : []),
  ].join(' · ')
}
