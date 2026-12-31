import { nexusRow } from './board'
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { COMMANDER_BY_ID } from './decks'
import { REFILL_EFFECT, applyAction, getValidAttacks, previewAttackPiece } from './engine'
import { ASCENSIONS, hidePreparedReaction } from './optionalRules'
import type { BoardPiece, GameAction, MatchState, PlayerId, Position } from './types'

export interface ExpertAdvice {
  /** La jugada, con nombres: «Ataca a Escudera con Sabueso de Brasa». */
  readonly play: string
  /** Por qué, sacado de lo que la jugada consigue al ensayarla. */
  readonly reason: string
  /** Quién la hace, para señalarlo en la mesa o en la mano. */
  readonly pieceId?: string
  readonly handId?: string
}

const opponentOf = (me: PlayerId): PlayerId => (me === 'player' ? 'ai' : 'player')

const nameOf = (piece?: BoardPiece): string => (piece && CARD_BY_ID[piece.cardId]?.name) ?? 'tu unidad'

/**
 * Lo que hace la jugada, comparando la mesa de antes con la de después. Se
 * mira en este orden porque es el orden en que decide un jugador: ganar,
 * quitar amenazas, hacer daño, aguantar y, si no, ganar sitio.
 */
const consequence = (before: MatchState, after: MatchState, me: PlayerId): string | undefined => {
  const rival = opponentOf(me)
  if (after.winner === me) return 'gana la partida'
  const alive = new Set(after.board.map(({ instanceId }) => instanceId))
  const fallen = before.board.filter((piece) => piece.owner === rival && !alive.has(piece.instanceId))
  const lost = before.board.filter((piece) => piece.owner === me && !alive.has(piece.instanceId))
  const damage = before.players[rival].nexusHealth - after.players[rival].nexusHealth
  const healed = after.players[me].nexusHealth - before.players[me].nexusHealth
  const parts: string[] = []
  if (fallen.length === 1) parts.push(`quita de en medio a ${nameOf(fallen[0])}`)
  if (fallen.length > 1) parts.push(`destruye ${fallen.length} unidades rivales de una vez`)
  if (fallen.length && lost.length) parts.push(`a cambio de ${lost.length === 1 ? nameOf(lost[0]) : `${lost.length} de las tuyas`}`)
  if (!fallen.length) {
    const hurt = before.board.filter((piece) => piece.owner === rival
      && (after.board.find(({ instanceId }) => instanceId === piece.instanceId)?.currentHealth ?? 0) < piece.currentHealth)
    if (hurt.length > 1) parts.push(`hiere a ${hurt.length} unidades rivales a la vez`)
  }
  if (damage > 0) parts.push(`baja el Nexo rival a ${after.players[rival].nexusHealth}`)
  if (healed > 0) parts.push(`te cura ${healed} de Vida`)
  const refilled = after.animations.filter((event) => event.effectId === REFILL_EFFECT && event.actorId === me).length
  if (refilled) parts.push(`al terminar tu turno sin cartas recibes ${refilled} de reposición`)
  const drawn = after.players[me].hand.length - before.players[me].hand.length + 1
  if (!parts.length && drawn > 0 && after.players[me].deck.length < before.players[me].deck.length) parts.push(`te da ${drawn === 1 ? 'otra carta' : `${drawn} cartas`}`)
  return parts.length ? parts.join(', ') : undefined
}

/** Traduce una jugada de la IA experta a un consejo que se entiende y se puede discutir. */
export const expertAdvice = (match: MatchState, action: GameAction, me: PlayerId, cell: (position: Position) => string): ExpertAdvice => {
  const rival = opponentOf(me)
  const find = (id: string) => match.board.find(({ instanceId }) => instanceId === id)
  const result = applyAction({ ...hidePreparedReaction(match, me), animations: [] }, action)
  const after = result.ok ? result.state : match
  const gained = consequence(match, after, me)
  switch (action.type) {
    case 'play-resource':
      return { play: `Juega ${CARD_BY_ID[match.players[me].hand.find(({ instanceId }) => instanceId === action.cardInstanceId)?.cardId ?? '']?.name ?? 'una fuente'}`,
        reason: 'solo cabe una fuente por turno y la que no juegas no se recupera', handId: action.cardInstanceId }
    case 'play-card': {
      const card = CARD_BY_ID[match.players[me].hand.find(({ instanceId }) => instanceId === action.cardInstanceId)?.cardId ?? '']
      const target = action.target?.kind === 'piece' ? find(action.target.pieceId) : undefined
      const entered = after.board.find((piece) => !match.board.some(({ instanceId }) => instanceId === piece.instanceId) && piece.owner === me)
      const strikes = entered && getValidAttacks(after, entered.instanceId)
      return {
        play: `Juega ${card?.name ?? 'una carta'}${target ? ` sobre ${nameOf(target)}` : action.position ? ` en ${cell(action.position)}` : ''}`,
        reason: gained ?? (strikes && (strikes.pieceIds.length || strikes.canAttackNexus) ? 'puede atacar este mismo turno'
          : card?.keywords.includes('guard') ? 'su Guardia obliga al rival a pasar por ella'
          : card?.type === 'structure' ? 'trabaja para ti cada turno que siga en pie'
          : card?.type === 'unit' ? 'ocupa sitio y te deja una amenaza para el turno que viene'
          : 'mejora lo que ya tienes en la mesa'),
        handId: action.cardInstanceId,
      }
    }
    case 'attack-piece': {
      const defender = find(action.defenderId)
      const preview = previewAttackPiece(match, action.attackerId, action.defenderId)
      return {
        play: `Ataca a ${nameOf(defender)} con ${nameOf(find(action.attackerId))}`,
        reason: gained ? `${gained}${preview && preview.retaliationToAttacker === 0 ? ', sin contragolpe' : ''}`
          : preview?.sinksDefender ? 'la saca de la mesa hasta su próximo turno'
          : preview?.evades ? 'le gasta la esquiva de este turno'
          : preview ? `la deja con ${preview.defenderHealthAfter} de Vida, a tiro de otra unidad` : 'la desgasta antes de rematarla',
        pieceId: action.attackerId,
      }
    }
    case 'attack-nexus':
      return { play: `Ataca al Nexo rival con ${nameOf(find(action.attackerId))}`, reason: gained ?? 'tiene el paso libre', pieceId: action.attackerId }
    case 'move': {
      const piece = find(action.pieceId)
      const reach = getValidAttacks(after, action.pieceId)
      const target = reach.pieceIds.map((id) => after.board.find(({ instanceId }) => instanceId === id)).find(Boolean)
      const rows = Math.abs(nexusRow(rival) - action.to.y)
      const closer = piece && rows < Math.abs(nexusRow(rival) - piece.position.y)
      return {
        play: `Mueve ${nameOf(piece)} a ${cell(action.to)}`,
        reason: gained ?? (reach.canAttackNexus ? 'desde ahí alcanza el Nexo rival' : target ? `desde ahí alcanza a ${nameOf(target)}`
          : closer ? `queda a ${rows} ${rows === 1 ? 'fila' : 'filas'} del Nexo rival` : 'queda mejor colocada para defender'),
        pieceId: action.pieceId,
      }
    }
    case 'break-obstacle':
      return { play: `Rompe el obstáculo de ${cell(action.position)} con ${nameOf(find(action.attackerId))}`, reason: 'abre un camino que ahora está cerrado', pieceId: action.attackerId }
    case 'devour-ally':
      return { play: `${nameOf(find(action.attackerId))} devora a ${nameOf(find(action.targetId))}`, reason: gained ?? 'crece con lo que esa unidad ya no te iba a dar', pieceId: action.attackerId }
    case 'commander-power':
      return { play: `Usa el poder de ${COMMANDER_BY_ID[match.players[me].commanderId]?.name ?? 'tu comandante'}`, reason: gained ?? 'solo se usa una vez y ahora es cuando más cambia la mesa' }
    case 'toggle-gate':
      return { play: 'Cambia el estado de una de tus Puertas', reason: 'te conviene más así para lo que viene' }
    case 'ascend':
      return { play: `Asciende a tu comandante: ${ASCENSIONS.find(({ id }) => id === action.ascension)?.name}`, reason: 'cuanto antes lo elijas, más turnos lo aprovechas' }
    case 'build-terrain':
      return { play: `Levanta una ${action.kind === 'cover' ? 'Cobertura' : 'barrera de ruinas'} en ${cell(action.position)}`, reason: 'te sobra Esencia y da resguardo a tu avanzadilla' }
    case 'prepare-reaction':
      return { play: `Prepara ${CARD_BY_ID[match.players[me].hand.find(({ instanceId }) => instanceId === action.cardInstanceId)?.cardId ?? '']?.name ?? 'un hechizo'} como reacción`,
        reason: 'ahora no tiene un buen objetivo y así castiga el primer ataque rival', handId: action.cardInstanceId }
    case 'end-turn':
      return { play: 'Cede el turno', reason: match.players[me].hand.length ? 'ninguna jugada mejora lo que ya tienes: guarda las cartas' : 'no queda nada que mejore tu posición' }
    default:
      return { play: 'Resuelve la elección pendiente', reason: 'hasta entonces no puedes seguir' }
  }
}
