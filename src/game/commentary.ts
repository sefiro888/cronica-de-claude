import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import type { MatchState, PlayerId } from './types'

/**
 * Mejora 71 · partida comentada: un comentarista que solo habla en los
 * momentos que cambian la partida, para no llenar la crónica. Se calcula
 * comparando el estado antes y después de una acción.
 */
const NEXUS_ALARM = 10
const BIG_HIT = 6

const nexusName = (me: PlayerId, owner: PlayerId) => (owner === me ? 'Tu Nexo' : 'El Nexo rival')

export const commentaryFor = (before: MatchState, after: MatchState, me: PlayerId = 'player'): string | undefined => {
  if (after.winner) return undefined
  for (const owner of ['player', 'ai'] as const) {
    const was = before.players[owner].nexusHealth
    const now = after.players[owner].nexusHealth
    if (was - now >= BIG_HIT) return `¡Qué golpe! ${nexusName(me, owner)} pierde ${was - now} de Vida de una vez.`
    if (was > NEXUS_ALARM && now <= NEXUS_ALARM) return `${nexusName(me, owner)} tiembla: le quedan ${now} de Vida.`
  }
  const alive = new Set(after.board.map((piece) => piece.instanceId))
  const fallen = before.board.filter((piece) => !alive.has(piece.instanceId) && CARD_BY_ID[piece.cardId]?.type === 'unit')
  if (fallen.length >= 3) return `¡Barrido! Caen ${fallen.length} unidades en una sola jugada.`
  if (fallen.length === 2) return '¡Doble baja en una sola jugada!'
  return undefined
}
