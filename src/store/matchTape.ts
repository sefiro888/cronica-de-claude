import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MatchState } from '../game'
import type { MatchTape, TapeMove } from '../game/tape'
import { unchangedStorage } from './unchangedStorage'

/** Una partida normal ronda las doscientas; más allá de esto no compensa el sitio que ocupa. */
const LIMIT = 1500

interface TapeStore {
  opening?: MatchState
  moves: readonly TapeMove[]
  /** Al volver a intentarlo, la partida de verdad: sin ella no se podría probar desde otro turno. */
  source?: MatchTape
}

/**
 * Aparte del guardado de la partida: la mesa inicial pesa y no cambia, y
 * meterla allí obligaría a escribirla otra vez con cada jugada.
 */
export const useMatchTape = create<TapeStore>()(persist(
  (): TapeStore => ({ moves: [] }),
  {
    name: 'cronicas-nexo-cinta', version: 3, storage: unchangedStorage(),
    // Una cinta grabada con otras reglas ya no lleva al mismo sitio: se empieza otra.
    migrate: () => ({ moves: [] }),
    merge: (saved, current) => {
      const tape = saved as Partial<TapeStore> | undefined
      return tape?.opening && Array.isArray(tape.moves) ? { opening: tape.opening, moves: tape.moves, source: tape.source } : current
    },
  },
))

/** En qué punto de la cinta se dio cada estado: así deshacer un movimiento la rebobina. */
let marks = new WeakMap<MatchState, number>()

export const openTape = (opening: MatchState, source?: MatchTape): void => {
  marks = new WeakMap([[opening, 0]])
  useMatchTape.setState({ opening, moves: [], source })
}

export const recordOnTape = (move: TapeMove, after: MatchState): void => {
  const { opening, moves } = useMatchTape.getState()
  if (!opening) return
  if (moves.length >= LIMIT) { useMatchTape.setState({ opening: undefined, moves: [] }); return }
  marks.set(after, moves.length + 1)
  useMatchTape.setState({ moves: [...moves, move] })
}

/** Vuelve al momento de `state`; si no se conoce (llega de la red), la cinta ya no vale. */
export const rewindTape = (state: MatchState, restored: MatchState): void => {
  const at = marks.get(state)
  if (at === undefined) { useMatchTape.setState({ opening: undefined, moves: [] }); return }
  marks.set(restored, at)
  useMatchTape.setState((current) => ({ moves: current.moves.slice(0, at) }))
}

/** El invitado no lleva la cuenta de las jugadas: al acabar, el anfitrión le manda la cinta entera. */
export const adoptTape = ({ opening, moves }: MatchTape): void => { useMatchTape.setState({ opening, moves, source: undefined }) }

export const currentTape = (): MatchTape | undefined => {
  const { opening, moves } = useMatchTape.getState()
  return opening && moves.length > 0 ? { opening, moves } : undefined
}

/** La partida que se repasa: en un intento, la original y no el intento. */
export const tapeToReview = (): MatchTape | undefined => useMatchTape.getState().source ?? currentTape()
