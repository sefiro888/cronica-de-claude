import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SERIES_GOAL, type ArenaId, type DuelTerms, type DuelistCard } from '../multiplayer/lobby'

/** Tanteo contra una persona concreta (idea G2). */
export interface RivalTally {
  readonly name: string
  readonly won: number
  readonly lost: number
  readonly lastAt: number
}

/**
 * El duelo que se está jugando con otra persona. Se guarda para que un F5 no
 * borre ni lo pactado ni cómo va la serie, y va atado al código de la sala.
 */
interface Duel {
  readonly code: string
  readonly rival: DuelistCard
  readonly terms: DuelTerms
  /** Campo de la partida en curso, ya sorteado. */
  readonly arena?: ArenaId
  /** Partidas ganadas en la serie: las mías y las suyas. */
  readonly wins: readonly [mine: number, theirs: number]
  /** Última partida ya apuntada, para no contarla dos veces al recargar. */
  readonly counted?: number
  /** ¿Perdí yo la última? Quien pierde elige campo y abre la siguiente. */
  readonly lostLast?: boolean
}

interface DuelStore {
  /** Número al azar de este navegador. No dice nada de quién juega: solo evita mezclar marcadores. */
  readonly selfId: string
  readonly name: string
  readonly duel?: Duel
  readonly rivals: Readonly<Record<string, RivalTally>>
  setName: (name: string) => void
  begin: (code: string, rival: DuelistCard, terms: DuelTerms) => void
  /** Apunta el final de una partida; repetirla con la misma semilla no suma. */
  recordEnd: (seed: number, won: boolean) => void
  /** Lo que manda es lo que sembró el anfitrión: el invitado pudo marcarlo cuando el otro ya había entrado. */
  setSeries: (series: boolean) => void
  setArena: (arena: ArenaId) => void
  leave: () => void
}

const randomId = (): string => Array.from({ length: 4 }, () => Math.floor(Math.random() * 0xffffffff).toString(36)).join('').slice(0, 24)

export const seriesDone = (wins: Duel['wins']): boolean => Math.max(...wins) >= SERIES_GOAL

export const useDuel = create<DuelStore>()(persist(
  (set) => ({
    selfId: randomId(),
    name: '',
    rivals: {},
    setName: (name) => set({ name }),
    begin: (code, rival, terms) => set((state) => ({
      // Volver a entrar en la misma sala con el mismo rival sigue la serie donde estaba.
      duel: state.duel?.code === code && state.duel.rival.id === rival.id
        ? { ...state.duel, rival, terms }
        : { code, rival, terms, wins: [0, 0] },
    })),
    recordEnd: (seed, won) => set((state) => {
      const { duel } = state
      if (!duel || duel.counted === seed) return state
      const before: Duel['wins'] = seriesDone(duel.wins) ? [0, 0] : duel.wins
      const tally = state.rivals[duel.rival.id]
      return {
        duel: { ...duel, counted: seed, lostLast: !won, wins: won ? [before[0] + 1, before[1]] : [before[0], before[1] + 1] },
        rivals: { ...state.rivals, [duel.rival.id]: {
          name: duel.rival.name, won: (tally?.won ?? 0) + (won ? 1 : 0), lost: (tally?.lost ?? 0) + (won ? 0 : 1), lastAt: Date.now(),
        } },
      }
    }),
    setSeries: (series) => set((state) => (state.duel && state.duel.terms.series !== series
      ? { duel: { ...state.duel, terms: { ...state.duel.terms, series } } } : state)),
    setArena: (arena) => set((state) => (state.duel ? { duel: { ...state.duel, arena } } : state)),
    leave: () => set({ duel: undefined }),
  }),
  {
    name: 'cronicas-nexo-duelos', version: 1,
    partialize: ({ selfId, name, duel, rivals }) => ({ selfId, name, duel, rivals }) as DuelStore,
  },
))

/** «Vais 7 a 5», contado siempre desde este lado. */
export const tallyLine = (tally: RivalTally | undefined): string => {
  if (!tally || tally.won + tally.lost === 0) return 'Es vuestro primer duelo.'
  const { won, lost } = tally
  if (won === lost) return `Vais empatados a ${won}.`
  return won > lost ? `Vas por delante: ${won} a ${lost}.` : `Vas por detrás: ${won} a ${lost}.`
}

export const seriesLine = (wins: Duel['wins'], rivalName: string): string => {
  const [mine, theirs] = wins
  if (seriesDone(wins)) return mine > theirs ? `Has ganado la serie, ${mine} a ${theirs}.` : `${rivalName} se lleva la serie, ${theirs} a ${mine}.`
  return `Serie al mejor de tres: ${mine} a ${theirs}.`
}
