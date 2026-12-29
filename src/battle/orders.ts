import {
  BATTLE_CARD_BY_ID as CARD_BY_ID, applyAction, getValidAttacks, hidePreparedReaction, previewAttackNexus, previewAttackPiece,
  type GameAction, type MatchState, type PlayerId,
} from '../game'

type AttackAction = Extract<GameAction, { type: 'attack-piece' | 'attack-nexus' }>
/** Órdenes que caben en un plan: solo las de unidades, sin cartas ni robos. */
export type PlannedOrder = Extract<GameAction, { type: 'move' | 'attack-piece' | 'attack-nexus' | 'break-obstacle' }>

/** ¿La jugada te deja con menos Vida, en la mesa o en el Nexo? */
const costsMe = (before: MatchState, after: MatchState, me: PlayerId): boolean =>
  after.players[me].nexusHealth < before.players[me].nexusHealth
  || before.board.some((piece) => piece.owner === me
    && (after.board.find(({ instanceId }) => instanceId === piece.instanceId)?.currentHealth ?? 0) < piece.currentHealth)

/**
 * El siguiente ataque «que no tiene duda» (F11), o nada si todos obligan a
 * elegir algo. Para no decidir nunca por el jugador, solo cuentan tres casos:
 * el golpe que gana la partida, el que destruye sin recibir ni un punto de
 * vuelta y el que va al Nexo cuando esa unidad no tiene a quién más pegar.
 * Si la muerte del rival te costaría algo (una explosión, una unidad que cae
 * en cadena), deja de ser un ataque sin duda.
 */
export const nextSureAttack = (match: MatchState, me: PlayerId): AttackAction | undefined => {
  if (match.winner || match.activePlayer !== me) return undefined
  let kill: { action: AttackAction; worth: number } | undefined
  let open: AttackAction | undefined
  for (const piece of match.board) {
    const card = CARD_BY_ID[piece.cardId]
    if (piece.owner !== me || card?.type !== 'unit') continue
    const options = getValidAttacks(match, piece.instanceId)
    if (options.canAttackNexus && previewAttackNexus(match, piece.instanceId)?.lethal) {
      return { type: 'attack-nexus', playerId: me, attackerId: piece.instanceId }
    }
    for (const defenderId of options.pieceIds) {
      const preview = previewAttackPiece(match, piece.instanceId, defenderId)
      if (!preview?.defenderDies || preview.retaliationToAttacker > 0) continue
      const action: AttackAction = { type: 'attack-piece', playerId: me, attackerId: piece.instanceId, defenderId }
      // La previsión no ve los efectos de muerte del rival: se ensaya la jugada
      // y se descarta si a cambio pierdes una unidad o Vida, tuya o de tu Nexo.
      const result = applyAction({ ...match, animations: [] }, action)
      if (!result.ok || costsMe(match, result.state, me)) continue
      const defender = match.board.find(({ instanceId }) => instanceId === defenderId)
      const worth = (CARD_BY_ID[defender?.cardId ?? '']?.attack ?? 0) + (defender?.attackModifier ?? 0) + (defender?.currentHealth ?? 0)
      if (!kill || worth > kill.worth) kill = { action, worth }
    }
    if (!open && options.canAttackNexus && options.pieceIds.length === 0 && (previewAttackNexus(match, piece.instanceId)?.damage ?? 0) > 0) {
      open = { type: 'attack-nexus', playerId: me, attackerId: piece.instanceId }
    }
  }
  return kill?.action ?? open
}

/** Todos los ataques sin duda seguidos, contando con lo que cambia cada uno. */
export const sureAttacks = (match: MatchState, me: PlayerId): readonly AttackAction[] => {
  const actions: AttackAction[] = []
  let state = hidePreparedReaction(match, me)
  while (actions.length < 32) {
    const action = nextSureAttack(state, me)
    const result = action && applyAction({ ...state, animations: [] }, action)
    if (!action || !result?.ok) break
    actions.push(action)
    state = result.state
  }
  return actions
}

export interface BattlePlan {
  readonly base: MatchState
  readonly state: MatchState
  readonly orders: readonly PlannedOrder[]
}

/** Solo se planea en turno propio: quien planea es quien tiene el turno. */
export const startPlan = (match: MatchState, me: PlayerId = match.activePlayer): BattlePlan => ({ base: match, state: hidePreparedReaction(match, me), orders: [] })

const isPlannable = (action: GameAction): action is PlannedOrder =>
  action.type === 'move' || action.type === 'attack-piece' || action.type === 'attack-nexus' || action.type === 'break-obstacle'

/**
 * Añade una orden al plan (F17). El tablero del plan es un ensayo: la partida
 * de verdad no cambia hasta ejecutarlo. Lo que estaba oculto sigue oculto: si
 * una orden haría robar, la mano y el mazo se dejan como estaban, para que
 * planear no sirva para mirar la carta siguiente.
 */
export const planOrder = (plan: BattlePlan, action: GameAction): BattlePlan | string => {
  if (!isPlannable(action)) return 'En un plan solo caben movimientos y ataques. Ejecútalo o cancélalo para jugar cartas.'
  const result = applyAction({ ...plan.state, animations: [] }, action)
  if (!result.ok) return result.error?.message ?? 'Esa orden no es válida.'
  const { player, ai } = result.state.players
  const hidden = plan.base.players
  return {
    ...plan,
    orders: [...plan.orders, action],
    state: {
      ...result.state,
      animations: [],
      // Un plan no puede terminar la partida: se anuncia al ejecutarlo.
      winner: undefined,
      phase: plan.base.phase,
      pendingDecisions: undefined,
      players: {
        player: { ...player, hand: hidden.player.hand, deck: hidden.player.deck },
        ai: { ...ai, hand: hidden.ai.hand, deck: hidden.ai.deck },
      },
    },
  }
}

/** El mismo plan sin su última orden, ensayado otra vez desde el principio. */
export const undoOrder = (plan: BattlePlan): BattlePlan =>
  plan.orders.slice(0, -1).reduce<BattlePlan>((next, action) => {
    const step = planOrder(next, action)
    return typeof step === 'string' ? next : step
  }, startPlan(plan.base))
