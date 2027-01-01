import { ASCENSIONS, BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, type AnimationEvent, type GameAction, type MatchState, type SpellTarget } from '../game'

/** Nombre de la carta en una casilla, tal como estaba justo antes de aplicar la acción. */
const pieceName = (state: MatchState, pieceId: string): string => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId)
  return (piece && CARD_BY_ID[piece.cardId]?.name) ?? 'Una unidad'
}

const spellTargetName = (state: MatchState, target: SpellTarget | undefined): string | undefined => {
  if (!target) return undefined
  if (target.kind === 'piece') return pieceName(state, target.pieceId)
  if (target.kind === 'nexus') return 'el Nexo'
  return undefined
}

/** Suma el daño de los eventos de animación que produjo la acción, filtrando por objetivo si se da. */
const damageDealt = (events: readonly AnimationEvent[], targetId?: string): number =>
  events
    .filter((event) => (event.type === 'damage' || event.type === 'nexus-damage') && (!targetId || event.targetId === targetId))
    .reduce((sum, event) => sum + (event.amount ?? 0), 0)

/**
 * Descripción legible de la acción, para el registro «Crónica de batalla» y
 * el aviso central de eventos. Los nombres se leen del estado ANTERIOR a
 * aplicar la acción (así las piezas que el efecto destruye o mueve aún están
 * donde el jugador las vio), pero las cifras de daño vienen de los eventos
 * de animación YA resueltos — antes de esto no había forma de saber cuánto
 * había dolido un golpe sin abrir la Crónica y aun así no se veía la cifra.
 */
export const actionDescription = (state: MatchState, action: GameAction, events: readonly AnimationEvent[] = []): string => {
  const player = state.players[action.playerId ?? state.activePlayer]
  if (action.type === 'play-resource') {
    const instance = player.hand.find((card) => card.instanceId === action.cardInstanceId)
    const name = instance ? CARD_BY_ID[instance.cardId]?.name : undefined
    return `${name ?? 'Una fuente'} entra en la reserva.`
  }
  if (action.type === 'play-card') {
    const instance = player.hand.find((card) => card.instanceId === action.cardInstanceId)
    const card = instance ? CARD_BY_ID[instance.cardId] : undefined
    const name = card?.name ?? 'Una carta'
    if (card?.effects.some((effect) => effect.kind === 'spark')) return `${name}: se lanza la Chispa.`
    if (card && (card.type === 'unit' || card.type === 'structure')) {
      // Se dice lo pagado: al ver aparecer una figura del rival, la duda es si le daba la Esencia.
      const paid = events.find((event) => event.type === 'mana-flow')?.amount
      return `${name} entra en juego${paid ? ` por ${paid} de Esencia` : ''}.`
    }
    // Hechizo inmediato: se anuncia como tal (el usuario pedía que quedara
    // claro que ES un hechizo, no solo "se resuelve") y con la cifra real de
    // daño si la tuvo, sumando TODOS los objetivos (cubre efectos de área).
    const prefix = card?.type === 'instant' ? '¡Hechizo! ' : ''
    const target = spellTargetName(state, action.target)
    const dealt = damageDealt(events)
    const lost = events.reduce((sum, event) => sum + (event.type === 'nexus-immune' ? event.amount ?? 0 : 0), 0)
    if (dealt > 0) return `${prefix}${name} inflige ${dealt} de daño${target ? ` a ${target}` : ''}.`
    if (lost > 0) return `${prefix}${name}: el Nexo está vacío y ${lost === 1 ? 'se pierde 1' : `se pierden ${lost}`} de daño.`
    return target ? `${prefix}${name} alcanza a ${target}.` : `${prefix}${name} se resuelve.`
  }
  if (action.type === 'resolve-choice') {
    const decision = state.pendingDecisions?.[0]
    const name = decision ? CARD_BY_ID[decision.sourceCardId]?.name ?? COMMANDER_BY_ID[decision.sourceCardId]?.name : undefined
    if (decision?.kind === 'scry') {
      const away = action.bottom?.length ?? 0
      return `${name ?? 'Escrutar'}: ${away ? `${away === 1 ? 'una carta va' : `${away} cartas van`} al fondo del mazo.` : 'se ordena lo alto del mazo.'}`
    }
    if (decision?.kind === 'discard') {
      const dropped = state.players[decision.owner].hand.find(({ instanceId }) => instanceId === action.pieceId)
      return `${name ?? 'Descarte'}: se descarta ${(dropped && CARD_BY_ID[dropped.cardId]?.name) ?? 'una carta'}.`
    }
    return action.skip ? `${name ?? 'Elección'}: se continúa sin otra selección.` : `${name ?? 'Elección'}${action.pieceId ? `: elige a ${pieceName(state, action.pieceId)}.` : ' hace efecto donde se ha elegido.'}`
  }
  if (action.type === 'choose-spark') {
    const pending = state.pendingSpark
    const instance = player.hand.find((card) => card.instanceId === pending?.cardInstanceId)
    const name = instance ? CARD_BY_ID[instance.cardId]?.name : 'Chispa'
    const dealt = damageDealt(events)
    return `${name}: ${action.face}${dealt > 0 ? `, ${dealt} de daño` : ''}.`
  }
  if (action.type === 'deploy-commander') return 'El comandante sale del Nexo. La Vida pasa a su figura y el Nexo vacío queda inmune.'
  if (action.type === 'return-commander') return 'El comandante vuelve al Nexo conservando su Vida.'
  if (action.type === 'move') return `${pieceName(state, action.pieceId)} se reposiciona.`
  if (action.type === 'break-obstacle') return `${pieceName(state, action.attackerId)} derriba el obstáculo. Paso libre.`
  if (action.type === 'toggle-gate') return 'Se cambia el estado de una puerta.'
  if (action.type === 'devour-ally') return `${pieceName(state, action.attackerId)} se alimenta de ${pieceName(state, action.targetId)}.`
  if (action.type === 'attack-piece') {
    const dealt = damageDealt(events, action.defenderId)
    const base = `${pieceName(state, action.attackerId)} ataca a ${pieceName(state, action.defenderId)}`
    return dealt > 0 ? `${base} (−${dealt}).` : `${base}.`
  }
  if (action.type === 'attack-nexus') {
    const dealt = damageDealt(events)
    const base = `${pieceName(state, action.attackerId)} golpea el Nexo enemigo`
    return dealt > 0 ? `${base} (−${dealt}).` : `${base}.`
  }
  if (action.type === 'commander-power') {
    // Antes caía al «default» de más abajo y anunciaba "Has cedido el
    // turno." — un poder de comandante quedaba indistinguible de pasar el
    // turno, tanto en la Crónica como en el aviso central.
    const power = COMMANDER_BY_ID[player.commanderId]?.power
    // Alguno ya se llama a gritos («¡Todos Fuera!»): no se le ponen dos veces.
    const call = power?.name.startsWith('¡') ? power.name : `¡${power?.name ?? 'Poder de mando'}!`
    const target = spellTargetName(state, action.target)
    const dealt = damageDealt(events)
    if (dealt > 0) return `${call} Inflige ${dealt} de daño${target ? ` a ${target}` : ''}.`
    return target ? `${call} Alcanza a ${target}.` : call
  }
  if (action.type === 'prepare-reaction') return action.playerId === 'player' ? 'Preparas una reacción.' : 'El rival deja una reacción preparada.'
  if (action.type === 'build-terrain') return action.kind === 'cover' ? 'Se levanta una Cobertura en el campo.' : 'Se levantan unas Ruinas en el campo.'
  if (action.type === 'ascend') return `${COMMANDER_BY_ID[player.commanderId]?.name ?? 'El comandante'} asciende: ${ASCENSIONS.find(({ id }) => id === action.ascension)?.name ?? 'mejora'}.`
  if (action.type === 'draw') return 'Se roba una carta.'
  // Fraseo neutro para el bando no-'player': en solitario es la IA, pero en
  // multijugador es un rival humano de verdad, así que no se le llama «IA».
  return action.playerId === 'player' ? 'Has cedido el turno.' : 'Se cede el turno.'
}
