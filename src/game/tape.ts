import { applyAction, mulliganOpeningHand, reorderTopCards } from './engine'
import type { ActionResult, GameAction, MatchState, PlayerId } from './types'

/** Todo lo que cambia la mesa: las acciones del motor y las dos elecciones que van por su cuenta. */
export type TapeMove = GameAction
  | { readonly type: 'mulligan'; readonly playerId: PlayerId; readonly ids: readonly string[] }
  | { readonly type: 'scry'; readonly playerId: PlayerId; readonly order: readonly string[] }

/**
 * Cinta de una partida (F97): cómo estaba la mesa al empezar y qué se hizo.
 * El motor es determinista, así que con eso se vuelve a jugar idéntica sin
 * guardar ni un solo estado intermedio.
 */
export interface MatchTape {
  readonly opening: MatchState
  readonly moves: readonly TapeMove[]
}

export interface TapeStep {
  readonly before: MatchState
  readonly move: TapeMove
  readonly after: MatchState
}

const silent = (state: MatchState): MatchState => (state.animations.length > 0 ? { ...state, animations: [] } : state)

const applyMove = (state: MatchState, move: TapeMove): ActionResult =>
  move.type === 'mulligan' ? mulliganOpeningHand(state, move.playerId, move.ids)
    : move.type === 'scry' ? reorderTopCards(state, move.playerId, move.order)
      : applyAction(state, move)

/** Vuelve a jugar la cinta paso a paso. Si una acción ya no vale, se detiene ahí. */
export function* playTape(tape: MatchTape): Generator<TapeStep, void> {
  let state = silent(tape.opening)
  for (const move of tape.moves) {
    const result = applyMove(state, move)
    if (!result.ok) return
    yield { before: state, move, after: result.state }
    state = silent(result.state)
  }
}

/** Estado en que acaba la cinta y cuántas jugadas se han podido repetir. */
export const tapeEnd = (tape: MatchTape): { readonly state: MatchState; readonly played: number } => {
  let state = silent(tape.opening)
  let played = 0
  for (const step of playTape(tape)) { state = silent(step.after); played += 1 }
  return { state, played }
}
