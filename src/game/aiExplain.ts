import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { nexusRow } from './board'
import { COMMANDER_BY_ID } from './decks'
import type { GameAction, MatchState } from './types'

/**
 * Lo que se ve al ceder el turno la IA con Esencia y cartas de sobra. No
 * distingue si guarda una respuesta de verdad o si es un farol: eso le toca
 * adivinarlo al jugador. Solo usa datos que ya están a la vista.
 */
export const rivalTell = (before: MatchState, action: GameAction): string | undefined => {
  if (action.type !== 'end-turn' || action.playerId !== 'ai') return undefined
  const rival = before.players.ai
  const ready = rival.resources.filter((resource) => !resource.exhausted).length
  if (ready < 3 || !rival.hand.length) return undefined
  const name = COMMANDER_BY_ID[rival.commanderId]?.name ?? 'El rival'
  const lines = [
    `${name} deja ${ready} de Esencia sin usar y te sostiene la mirada.`,
    `${name} roza una carta, lo piensa mejor y cede el turno con ${ready} de Esencia lista.`,
    `${name} sonríe: guarda ${ready} de Esencia para lo que venga.`,
  ]
  return lines[(before.seed + before.turn) % lines.length]
}

/**
 * Mejora 31 · por qué jugó así la IA: una frase corta para la crónica,
 * sacada de lo que la jugada consiguió (no de suposiciones sobre su
 * búsqueda), para que el jugador entienda la amenaza que acaba de ver.
 */
export const explainAiAction = (before: MatchState, action: GameAction, after: MatchState): string | undefined => {
  if (action.playerId !== 'ai') return undefined
  if (action.type === 'end-turn') return undefined
  const alive = (id: string) => after.board.some((piece) => piece.instanceId === id)
  if (action.type === 'attack-piece') {
    const defender = before.board.find((piece) => piece.instanceId === action.defenderId)
    if (!defender) return undefined
    if (!alive(action.defenderId)) {
      return alive(action.attackerId) ? 'podía destruirla y seguir en pie' : 'cambió su unidad por la tuya'
    }
    return 'desgastar a tu unidad antes de rematarla'
  }
  if (action.type === 'attack-nexus') {
    return `tenía paso libre a tu Nexo (te quedan ${after.players.player.nexusHealth})`
  }
  if (action.type === 'move') {
    const from = before.board.find((piece) => piece.instanceId === action.pieceId)?.position
    if (!from) return undefined
    const goal = nexusRow('player')
    const toward = Math.abs(goal - from.y) - Math.abs(goal - action.to.y)
    if (toward > 0) return 'acercarse a tu Nexo'
    if (toward < 0) return 'replegarse hacia su Nexo'
    return undefined
  }
  if (action.type === 'play-card' && action.target?.kind === 'piece') {
    const targetId = action.target.pieceId
    const target = before.board.find((piece) => piece.instanceId === targetId)
    if (!target || target.owner !== 'player') return undefined
    const attackOf = (cardId: string) => CARD_BY_ID[cardId]?.attack ?? 0
    const strongest = Math.max(...before.board.filter((piece) => piece.owner === 'player').map((piece) => attackOf(piece.cardId) + piece.attackModifier))
    if (attackOf(target.cardId) + target.attackModifier >= strongest) return 'era tu unidad con más Ataque'
  }
  return undefined
}
