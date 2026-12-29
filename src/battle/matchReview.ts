import { BATTLE_CARD_BY_ID as CARD_BY_ID, applyAction, chooseNextAiAction, settleHandChoices, type GameAction, type MatchState, type PlayerId } from '../game'
import { strategicValue } from '../game/aiStrategy'
import { playTape, type MatchTape, type TapeMove } from '../game/tape'
import { actionDescription } from './actionDescription'

/** Un turno mío desde el que se puede volver a jugar: la mesa tal como la encontré. */
export interface ReviewTurn {
  readonly turn: number
  readonly state: MatchState
}

/** Una jugada que movió la partida, de cualquiera de los dos bandos. */
export interface ReviewMoment {
  readonly turn: number
  readonly by: PlayerId
  readonly text: string
  /** Cuánto me favoreció (positivo) o me costó (negativo), en la escala de la IA. */
  readonly swing: number
  readonly before: MatchState
  readonly after: MatchState
  readonly move: GameAction
  /** Mi turno en el que aún se podía hacer algo: el propio o, si pegó el rival, el anterior. */
  readonly answer?: ReviewTurn
  /** Cómo quedó la mesa al cerrar ese turno, para comparar con la alternativa. */
  readonly answerEnd?: MatchState
}

export interface MatchReview {
  /** Cómo quedó la mesa al terminar. */
  readonly end: MatchState
  readonly turns: readonly ReviewTurn[]
  readonly moments: readonly ReviewMoment[]
}

export interface Alternative {
  readonly steps: readonly string[]
  /** Lo que habría ganado respecto a lo jugado. */
  readonly gain: number
}

const WON = 300
const worth = (state: MatchState, me: PlayerId): number =>
  state.winner ? (state.winner === me ? WON : -WON) : strategicValue(state, me)

const MOMENTS = 3
/** Por debajo de esto es el ir y venir normal de la mesa, no un momento. */
const WORTH_TELLING = 3

const isAction = (move: TapeMove): move is GameAction => move.type !== 'mulligan'
const QUIET: ReadonlySet<TapeMove['type']> = new Set<TapeMove['type']>(['mulligan', 'end-turn', 'play-resource', 'draw'])

/**
 * Repasa la partida entera desde su cinta. Va por partes, como las viñetas de
 * Aprender: vuelve a jugar cientos de acciones y de un tirón se notaría.
 */
export function* reviewMatch(tape: MatchTape, me: PlayerId = 'player'): Generator<void, MatchReview> {
  const turns: ReviewTurn[] = []
  const found: ReviewMoment[] = []
  const ends = new Map<number, MatchState>()
  let end = tape.opening
  for (const { before, move, after } of playTape(tape)) {
    if (move.type !== 'mulligan' && before.activePlayer === me && turns.at(-1)?.turn !== before.turn) {
      turns.push({ turn: before.turn, state: before })
    }
    if (before.activePlayer === me && (move.type === 'end-turn' || after.winner)) ends.set(before.turn, before)
    if (isAction(move) && !QUIET.has(move.type)) {
      const swing = worth(after, me) - worth(before, me)
      const answer = turns.at(-1)
      if (Math.abs(swing) >= WORTH_TELLING) {
        found.push({
          turn: before.turn, by: move.playerId ?? before.activePlayer, swing, before, after, move,
          text: actionDescription(before, move, after.animations), ...(answer ? { answer } : {}),
        })
      }
    }
    end = after
    yield
  }
  // El golpe final ya tiene su propia repetición: aquí interesa lo que llevó a él.
  const telling = found.filter(({ after }) => !after.winner)
  const chosen: ReviewMoment[] = []
  for (const moment of [...telling].sort((a, b) => Math.abs(b.swing) - Math.abs(a.swing))) {
    if (chosen.some(({ turn }) => turn === moment.turn)) continue
    chosen.push(moment)
    if (chosen.length === MOMENTS) break
  }
  return {
    end, turns,
    moments: chosen.sort((a, b) => a.turn - b.turn)
      .map((moment) => moment.answer && ends.has(moment.answer.turn) ? { ...moment, answerEnd: ends.get(moment.answer.turn)! } : moment),
  }
}

const MAX_STEPS = 24

/**
 * Qué otra cosa se podía hacer: la IA Difícil juega ese mismo turno desde la
 * misma mano. Solo se cuenta si acaba mejor que lo que se jugó de verdad.
 */
export function* alternativeFor(moment: ReviewMoment, me: PlayerId = 'player'): Generator<void, Alternative | undefined> {
  if (!moment.answer || !moment.answerEnd) return undefined
  let state = moment.answer.state
  const { turn } = state
  const skipped = new Set<string>()
  const steps: string[] = []
  for (let count = 0; count < MAX_STEPS && !state.winner; count += 1) {
    const action = chooseNextAiAction(state, skipped, 'hard', me, { maxSimulations: 60 })
    if (action.type === 'end-turn') break
    const result = applyAction({ ...state, animations: [] }, action)
    if (!result.ok) {
      if (action.type !== 'play-card' && action.type !== 'play-resource') break
      skipped.add(action.cardInstanceId)
      continue
    }
    if (!QUIET.has(action.type) && action.type !== 'resolve-choice') steps.push(actionDescription(state, action, result.state.animations))
    state = { ...settleHandChoices(result.state), animations: [] }
    if (state.activePlayer !== me || state.turn !== turn) break
    yield
  }
  const gain = worth(state, me) - worth(moment.answerEnd, me)
  return steps.length && gain >= WORTH_TELLING ? { steps, gain } : undefined
}

/** Las cartas que se habrían robado después (G22), en su orden. */
export const nextDraws = (state: MatchState, owner: PlayerId, count = 5) =>
  state.players[owner].deck.slice(0, count).flatMap(({ cardId, instanceId }) => CARD_BY_ID[cardId] ? [{ instanceId, card: CARD_BY_ID[cardId]! }] : [])
