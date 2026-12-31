import { BATTLE_CARD_BY_ID as CARD_BY_ID, applyAction, getValidAttacks, getValidMoves, nexusRow, type BoardPiece, type MatchState, type PlayerId, type Position } from '../game'

/**
 * «¿Quién llega aquí?» (G17). Al señalar una casilla o un enemigo sin tener
 * nada elegido, qué unidades propias pueden ir o pegarle este turno.
 *
 * Las reglas las pone el motor: los golpes «tras moverse» se comprueban
 * haciendo el movimiento de verdad en una copia, así que Guardia, Niebla,
 * Impulso o una trampa por el camino ya vienen contados.
 */
export interface Reacher {
  readonly pieceId: string
  /** `now`: sin moverse. `moving`: dando antes un paso. `walk`: puede ir a esa casilla. */
  readonly how: 'now' | 'moving' | 'walk'
}

const isOwnUnit = (owner: PlayerId) => (piece: BoardPiece): boolean => piece.owner === owner && CARD_BY_ID[piece.cardId]?.type === 'unit'

export const whoReachesCell = (state: MatchState, owner: PlayerId, cell: Position): readonly Reacher[] =>
  state.board.filter(isOwnUnit(owner))
    .filter((piece) => getValidMoves(state, piece.instanceId).some((to) => to.x === cell.x && to.y === cell.y))
    .map((piece) => ({ pieceId: piece.instanceId, how: 'walk' as const }))

/** El alcance impreso más lo que puedan sumarle las auras: solo sirve para no simular pasos que no acercan. */
const REACH_MARGIN = 2

export const whoReachesTarget = (state: MatchState, owner: PlayerId, target: { readonly piece: BoardPiece } | 'nexus'): readonly Reacher[] => {
  const hits = (from: MatchState, id: string): boolean => {
    const attacks = getValidAttacks(from, id)
    return target === 'nexus' ? attacks.canAttackNexus : attacks.pieceIds.includes(target.piece.instanceId)
  }
  const goal = nexusRow(owner === 'player' ? 'ai' : 'player')
  return state.board.filter(isOwnUnit(owner)).flatMap((piece): Reacher[] => {
    if (hits(state, piece.instanceId)) return [{ pieceId: piece.instanceId, how: 'now' }]
    if (piece.attackedThisTurn) return []
    const range = (CARD_BY_ID[piece.cardId]?.range ?? 1) + REACH_MARGIN
    const gap = (from: Position) => target === 'nexus' ? Math.abs(from.y - goal)
      : Math.abs(from.x - target.piece.position.x) + Math.abs(from.y - target.piece.position.y)
    const arrives = getValidMoves(state, piece.instanceId).filter((to) => gap(to) <= range).sort((a, b) => gap(a) - gap(b)).some((to) => {
      const moved = applyAction(state, { type: 'move', playerId: owner, pieceId: piece.instanceId, to })
      return moved.ok && moved.state.activePlayer === owner && hits(moved.state, piece.instanceId)
    })
    return arrives ? [{ pieceId: piece.instanceId, how: 'moving' }] : []
  })
}

/** La misma cuenta en una frase, para el aviso y para quien no ve los hilos. */
export const reachSummary = (reachers: readonly Reacher[], target: 'cell' | 'enemy' | 'nexus'): string => {
  if (!reachers.length) return 'Nadie tuyo puede golpearle este turno'
  if (target === 'cell') return reachers.length === 1 ? '1 unidad tuya llega aquí' : `${reachers.length} unidades tuyas llegan aquí`
  const now = reachers.filter(({ how }) => how === 'now').length
  const moving = reachers.length - now
  if (!now) return `${moving} ${moving === 1 ? 'puede golpear si se mueve' : 'pueden golpear si se mueven'} antes`
  const parts = [
    `${now} ${now === 1 ? 'puede golpear' : 'pueden golpear'} ya`,
    ...(moving ? [`${moving} más si ${moving === 1 ? 'se mueve' : 'se mueven'} antes`] : []),
  ]
  return parts.join(' · ')
}
