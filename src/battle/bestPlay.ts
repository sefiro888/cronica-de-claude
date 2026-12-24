import type { AnimationEvent, GameAction, MatchState, PlayerId } from '../game'
import { playTape, type MatchTape } from '../game/tape'

/** La jugada de un solo golpe más dañina de toda la partida, para el resumen final. */
export interface BestPlay {
  readonly turn: number
  readonly amount: number
  readonly cardId?: string
  readonly by: 'player' | 'ai'
}

/**
 * Lo que se repite de una acción: desde el primer ataque o carta lanzada,
 * sin el cambio de turno, los robos ni la victoria (repetir la victoria
 * volvería a derrumbar el Nexo y a abrir la pantalla final).
 */
export const replayable = (events: readonly AnimationEvent[]): readonly AnimationEvent[] | undefined => {
  const start = events.findIndex((event) => event.type === 'attack' || event.cast)
  if (start < 0) return undefined
  const kept = events.slice(start).filter((event) => event.type !== 'turn' && event.type !== 'draw' && event.type !== 'victory' && event.type !== 'resource' && event.type !== 'mana-flow')
  return kept.length > 0 ? kept : undefined
}

/**
 * Si alguno de los eventos recién generados supera al mejor golpe registrado
 * hasta ahora, lo sustituye. Solo cuentan `damage`/`nexus-damage`: son los
 * únicos tipos de evento que representan daño de verdad repartido de un
 * golpe (un escudo absorbe, no hace daño).
 */
export const updateBestPlay = (
  current: BestPlay | undefined,
  before: MatchState,
  after: MatchState,
  action: GameAction,
  events: readonly AnimationEvent[],
): BestPlay | undefined => {
  let best = current
  for (const event of events) {
    if ((event.type !== 'damage' && event.type !== 'nexus-damage') || !event.amount) continue
    const sourceId = action.type === 'attack-piece'
      ? event.retaliation ? action.defenderId : action.attackerId
      : action.type === 'attack-nexus' ? action.attackerId : undefined
    const source = sourceId ? before.board.find((piece) => piece.instanceId === sourceId) : undefined
    const played = action.type === 'play-card'
      ? before.players[action.playerId].hand.find((card) => card.instanceId === action.cardInstanceId) : undefined
    const by = source?.owner ?? (played ? action.playerId : undefined)
    const cardId = source?.cardId ?? played?.cardId ?? event.cardId
    if (!by || !cardId) continue
    const targetOwner = event.type === 'damage'
      ? (before.board.find((piece) => piece.instanceId === event.targetId)
        ?? after.board.find((piece) => piece.instanceId === event.targetId))?.owner
      : event.targetId === 'player-nexus' ? 'player' : event.targetId === 'ai-nexus' ? 'ai' : undefined
    if (targetOwner === by) continue
    const actualAmount = event.type === 'damage' && event.pieceHealth
      ? Math.min(event.amount, event.pieceHealth.before) : event.amount
    if (!best || actualAmount > best.amount) best = { turn: before.turn, amount: actualAmount, cardId, by }
  }
  return best
}

/** Una jugada lista para volver a verse: la mesa justo antes, la de justo después y lo que pasa entre las dos. */
export interface PlayMoment {
  readonly best: BestPlay
  readonly before: MatchState
  readonly after: MatchState
  readonly events: readonly AnimationEvent[]
}

/**
 * G39 · busca en la cinta la mejor jugada, de un bando o de cualquiera de los
 * dos, volviendo a jugar la partida entera. Aquí la caída del Nexo sí entra:
 * si fue la jugada que ganó, el vídeo tiene que acabar con ella.
 */
export const findBestPlay = (tape: MatchTape, me?: PlayerId): PlayMoment | undefined => {
  let found: PlayMoment | undefined
  for (const { before, move, after } of playTape(tape)) {
    if (move.type === 'mulligan') continue
    const best = updateBestPlay(found?.best, before, after, move, after.animations)
    if (!best || best === found?.best || (me && best.by !== me)) continue
    const shown = replayable(after.animations)
    if (!shown) continue
    found = { best, before, after: { ...after, animations: [] }, events: [...shown, ...after.animations.filter(({ type }) => type === 'victory')] }
  }
  return found
}
