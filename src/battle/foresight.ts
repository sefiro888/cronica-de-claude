import {
  BATTLE_CARD_BY_ID as CARD_BY_ID, applyAction, type CardDefinition, type MatchState, type PlayerId, type Position, settleHandChoices,
} from '../game'
import { castImpact, type CastImpact, type ImpactTone } from './castImpact'
import type { PreviewVerdict } from './ui/battleHints'

/** Cartas cuyo resultado depende del azar o de la mano oculta del rival. */
const isChancy = (card: CardDefinition): boolean => card.effects.some((effect) =>
  effect.kind === 'spark' || (effect.kind === 'discard' && effect.target === 'enemy-hand'))

const VERDICT_TONE: Readonly<Record<ImpactTone, PreviewVerdict['tone']>> = { harm: 'hurt', boon: 'safe', control: 'freeze', neutral: 'sink' }

/**
 * A quién afectaría la carta elegida si se jugara así (F16). Se ensaya la
 * misma jugada que confirmaría el jugador, de modo que lo que se resalta no
 * puede desviarse de lo que pasará. Las cartas con azar no se ensayan:
 * enseñar el resultado sería mirar el futuro.
 */
export const cardReach = (match: MatchState, me: PlayerId, card: CardDefinition, instanceId: string, aim: {
  readonly position?: Position; readonly targetId?: string; readonly offering?: boolean; readonly sacrificeId?: string
}): CastImpact | undefined => {
  if (isChancy(card)) return undefined
  const result = applyAction({ ...match, animations: [] }, {
    type: 'play-card', playerId: me, cardInstanceId: instanceId, position: aim.position, offering: aim.offering, sacrificeId: aim.sacrificeId,
    target: aim.targetId ? { kind: 'piece', pieceId: aim.targetId } : { kind: 'none' },
  })
  if (!result.ok) return undefined
  const impact = castImpact(match, result.state)
  const known = new Set(match.board.map((piece) => piece.instanceId))
  // Las unidades que aún no están en la mesa no se pueden resaltar.
  return { ...impact, pieces: impact.pieces.filter((piece) => known.has(piece.instanceId)) }
}

/** Los mismos sellos de la previsión de ataque, para lo que haría la carta. */
export const reachVerdicts = (impact: CastImpact): ReadonlyMap<string, readonly PreviewVerdict[]> =>
  new Map(impact.pieces.map((piece) => [piece.instanceId, piece.changes.slice(0, 2).map((change) => ({
    tone: change.label === 'Destruida' ? 'kill' as const : VERDICT_TONE[change.tone],
    title: change.label,
  }))]))

const describe = (impact: CastImpact, me: PlayerId): string[] => {
  const lines: string[] = []
  for (const owner of [me, me === 'player' ? 'ai' : 'player'] as const) {
    const delta = impact.nexus[owner]
    if (delta) lines.push(`${owner === me ? 'tu Nexo' : 'Nexo rival'} ${delta > 0 ? `+${delta}` : `−${-delta}`}`)
  }
  for (const piece of impact.pieces) {
    const change = piece.changes.find(({ tone, label }) => tone === 'harm' || label.endsWith('Vida') || label.endsWith('Ataque'))
    if (change) lines.push(`${CARD_BY_ID[piece.cardId]?.name ?? 'Unidad'}${piece.owner === me ? '' : ' rival'}: ${change.label.toLocaleLowerCase('es-ES')}`)
  }
  return lines
}

export interface TurnForesight {
  /** Lo que saltará en cuanto cedas el turno. */
  readonly closing: readonly string[]
  /** Lo que saltará al empezar tu próximo turno, si nada cambia. */
  readonly opening: readonly string[]
}

/**
 * Efectos que saltarán solos (F18): venenos, estructuras, Hybris… En vez de
 * enumerar reglas a mano, se ensaya el cierre del turno y se compara el
 * tablero, así que cualquier carta nueva queda cubierta. Solo cuenta lo que
 * se ve en la mesa; nunca dice qué carta se robará.
 */
export const turnForesight = (match: MatchState, me: PlayerId): TurnForesight => {
  const nothing: TurnForesight = { closing: [], opening: [] }
  if (match.winner || match.activePlayer !== me) return nothing
  const mine = applyAction({ ...match, animations: [] }, { type: 'end-turn', playerId: me })
  if (!mine.ok) return nothing
  // Escrutar o descartar al cerrar no mueve la mesa: se da por contestado para poder seguir mirando.
  const passed = settleHandChoices(mine.state)
  const closing = describe(castImpact(match, passed), me)
  if (passed.winner) return { closing, opening: [] }
  const theirs = applyAction({ ...passed, animations: [] }, { type: 'end-turn', playerId: passed.activePlayer })
  return { closing, opening: theirs.ok ? describe(castImpact(passed, settleHandChoices(theirs.state)), me) : [] }
}
