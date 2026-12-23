import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CARD_BY_ID, COMMANDER_BY_ID, type AiMemory, type MatchState, type PlayerId } from '../game'
import type { MatchLogEntry } from './match'

/**
 * Lo que la IA recuerda de ti (fase 2, 2.5 y F6). Todo se queda en este
 * navegador y todo sale de lo que ha ocurrido en la mesa: cómo repartes tus
 * ataques y qué cartas la han derrotado. Nunca tu mazo ni tu mano.
 */
export interface LostGame {
  readonly at: number
  readonly turn: number
  /** Facción con la que perdió la IA. */
  readonly faction: string
  /** Cartas tuyas que decidieron la partida, de más a menos daño. */
  readonly cards: readonly string[]
}

interface AiMemoryState {
  readonly nexusAttacks: number
  readonly unitAttacks: number
  readonly feared: Readonly<Record<string, number>>
  readonly lost: readonly LostGame[]
  readonly learn: (match: MatchState, log: readonly MatchLogEntry[], me: PlayerId) => void
  readonly forget: () => void
}

/** Una carta no se teme más que esto, para que una racha no distorsione el juego. */
const FEAR_CAP = 3
const LOST_LIMIT = 12
/** Con menos golpes que estos no hay costumbre, solo casualidad. */
const HABIT_SAMPLE = 12

const EMPTY = { nexusAttacks: 0, unitAttacks: 0, feared: {}, lost: [] } as const

export const decisiveCards = (match: MatchState, me: PlayerId): readonly string[] =>
  Object.values(match.contributions ?? {})
    .filter((entry) => entry.owner === me && entry.damage + entry.kills * 2 > 0 && CARD_BY_ID[entry.cardId])
    .sort((a, b) => b.damage + b.kills * 2 - a.damage - a.kills * 2 || a.cardId.localeCompare(b.cardId))
    .map((entry) => entry.cardId)
    .filter((id, index, list) => list.indexOf(id) === index)
    .slice(0, 3)

export const useAiMemory = create<AiMemoryState>()(
  persist(
    (set) => ({
      ...EMPTY,
      learn: (match, log, me) => set((state) => {
        const mine = log.filter((entry) => entry.ok && entry.by === me)
        const cards = decisiveCards(match, me)
        const feared: Record<string, number> = { ...state.feared }
        if (match.winner === me) for (const id of cards) feared[id] = Math.min(FEAR_CAP, (feared[id] ?? 0) + 1)
        // Si esta vez no bastaron, les va perdiendo el miedo.
        else for (const id of cards) if (feared[id]) { feared[id] -= 1; if (!feared[id]) delete feared[id] }
        const rival: PlayerId = me === 'player' ? 'ai' : 'player'
        return {
          nexusAttacks: state.nexusAttacks + mine.filter((entry) => entry.type === 'attack-nexus').length,
          unitAttacks: state.unitAttacks + mine.filter((entry) => entry.type === 'attack-piece').length,
          feared,
          lost: match.winner !== me ? state.lost : [{
            at: Date.now(), turn: match.turn, faction: COMMANDER_BY_ID[match.players[rival].commanderId]?.faction ?? 'fury', cards,
          }, ...state.lost].slice(0, LOST_LIMIT),
        }
      }),
      forget: () => set({ ...EMPTY }),
    }),
    { name: 'cronicas-nexo-memoria-rival', version: 1 },
  ),
)

/** El recuerdo en la forma que entiende el motor; `undefined` si aún no hay nada. */
export const recallForAi = (state: Pick<AiMemoryState, 'nexusAttacks' | 'unitAttacks' | 'feared'>): AiMemory | undefined => {
  const total = state.nexusAttacks + state.unitAttacks
  const rush = total >= HABIT_SAMPLE ? state.nexusAttacks / total : undefined
  const feared = Object.keys(state.feared).length ? state.feared : undefined
  return rush === undefined && !feared ? undefined : { ...(feared ? { feared } : {}), ...(rush === undefined ? {} : { rush }) }
}
