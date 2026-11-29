import type { BoardPiece, CardContribution, GameAction, MatchState, PlayerId } from './types'

type Source = Pick<CardContribution, 'instanceId' | 'cardId' | 'owner'>

const boardSource = (state: MatchState, id: string): Source | undefined => {
  const piece = state.board.find((entry) => entry.instanceId === id)
  return piece && { instanceId: id, cardId: piece.cardId, owner: piece.owner }
}

const actionSources = (before: MatchState, action: GameAction): readonly Source[] => {
  if (action.type === 'attack-piece') return [boardSource(before, action.attackerId), boardSource(before, action.defenderId)].filter((entry): entry is Source => !!entry)
  if (action.type === 'attack-nexus' || action.type === 'break-obstacle' || action.type === 'devour-ally') {
    return [boardSource(before, action.attackerId)].filter((entry): entry is Source => !!entry)
  }
  if (action.type === 'move') return [boardSource(before, action.pieceId)].filter((entry): entry is Source => !!entry)
  if (action.type === 'toggle-gate') return [boardSource(before, action.gateId)].filter((entry): entry is Source => !!entry)
  if (action.type === 'resolve-choice') {
    const decision = before.pendingDecisions?.find((entry) => entry.id === action.decisionId)
    if (!decision) return []
    const piece = decision.networkSourceId && boardSource(before, decision.networkSourceId)
      || before.board.find((entry) => entry.owner === decision.owner && entry.cardId === decision.sourceCardId)
    return piece ? [{ instanceId: piece.instanceId, cardId: decision.sourceCardId, owner: decision.owner }] : []
  }
  const handId = action.type === 'play-card' ? action.cardInstanceId
    : action.type === 'choose-spark' ? before.pendingSpark?.cardInstanceId : undefined
  const owner = action.type === 'play-card' || action.type === 'choose-spark' ? action.playerId : undefined
  if (!handId || !owner) return []
  const card = before.players[owner].hand.find((entry) => entry.instanceId === handId)
  return card ? [{ instanceId: handId, cardId: card.cardId, owner }] : []
}

const shield = (piece: BoardPiece): number => piece.statuses.find((entry) => entry.kind === 'shielded')?.amount ?? 0

/** Mantiene un marcador por ejemplar; solo atribuye un efecto cuando su fuente se conoce. */
export const recordContributions = (before: MatchState, action: GameAction, after: MatchState): MatchState => {
  const sources = actionSources(before, action)
  if (!sources.length) return after
  const deltas = new Map<string, CardContribution>()
  const award = (source: Source, metric: 'damage' | 'kills' | 'lifeGained' | 'support', amount: number) => {
    if (amount <= 0) return
    const previous = deltas.get(source.instanceId) ?? before.contributions?.[source.instanceId] ?? {
      ...source, damage: 0, kills: 0, lifeGained: 0, support: 0,
    }
    deltas.set(source.instanceId, { ...previous, [metric]: previous[metric] + amount })
  }
  const sourceFor = (owner: PlayerId, eventCardId?: string): Source | undefined =>
    sources.find((entry) => entry.owner === owner && (!eventCardId || entry.cardId === eventCardId))
  const beforePieces = new Map(before.board.map((piece) => [piece.instanceId, piece]))

  for (const event of after.animations.slice(before.animations.length)) {
    if (event.type !== 'damage' && event.type !== 'nexus-damage') continue
    const victim = event.type === 'damage' ? beforePieces.get(event.targetId ?? '') : undefined
    const victimOwner = victim?.owner ?? (event.targetId === 'player-nexus' ? 'player' : event.targetId === 'ai-nexus' ? 'ai' : undefined)
    if (!victimOwner) continue
    const owner: PlayerId = victimOwner === 'player' ? 'ai' : 'player'
    const source = sourceFor(owner, event.cardId)
    if (!source) continue
    const actual = event.type === 'damage' && event.pieceHealth
      ? Math.min(event.amount ?? 0, Math.max(0, event.pieceHealth.before)) : event.amount ?? 0
    award(source, 'damage', actual)
    if (event.type === 'damage' && event.pieceHealth?.after === 0) award(source, 'kills', 1)
  }

  for (const source of sources) {
    const nexusGain = Math.max(0, after.players[source.owner].nexusHealth - before.players[source.owner].nexusHealth)
    award(source, 'lifeGained', nexusGain)
    for (const piece of after.board) {
      const old = beforePieces.get(piece.instanceId)
      if (!old || old.owner !== source.owner) continue
      // En un contraataque el bando opuesto puede sanar por su propio efecto;
      // cada fuente recibe únicamente los cambios de su bando.
      award(source, 'lifeGained', Math.max(0, piece.currentHealth - old.currentHealth))
      if (piece.instanceId !== source.instanceId) {
        award(source, 'support', Math.max(0, piece.attackModifier - old.attackModifier))
        award(source, 'support', Math.max(0, shield(piece) - shield(old)))
      }
    }
  }
  if (!deltas.size) return after
  return { ...after, contributions: { ...before.contributions, ...Object.fromEntries(deltas) } }
}

/** Daño y bajas pesan más; curar y sostener aliados también puede ganar el MVP. */
export const contributionScore = (entry: CardContribution): number =>
  entry.damage * 2 + entry.kills * 6 + entry.lifeGained + entry.support

export const matchMvp = (state: MatchState): CardContribution | undefined =>
  Object.values(state.contributions ?? {}).sort((a, b) => contributionScore(b) - contributionScore(a)
    || b.kills - a.kills || b.damage - a.damage || a.instanceId.localeCompare(b.instanceId))[0]
