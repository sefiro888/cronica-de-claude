import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Combo } from '../battle/matchCombos'
import { readStandard, type Standard } from '../components/standard/standard'
import { CARD_BY_ID, STARTER_DECKS, type FactionId } from '../game'
import { isCardDiscovered, useCollection } from './collection'
import { useRecords, type MatchRecord } from './records'

/** De qué manera llegó una carta a la colección. */
export type FoundHow = 'sobre' | 'forja' | 'elegida' | 'mazo'

export interface Finding { readonly at: number; readonly how: FoundHow }
/** La primera partida en la que se jugó una carta. */
export interface Premiere { readonly at: number; readonly against: string; readonly won: boolean }
export interface Tally { readonly played: number; readonly won: number }
export interface ComboNote extends Combo {
  readonly at: number
  readonly against: string
  /** Cuántas veces ha salido. */
  readonly times: number
}

export const MAX_WISHES = 3
export const SHOWCASE_SIZE = 6
const MAX_COMBOS = 60

interface KeepsakesState {
  /** Lista de deseos: cartas por descubrir que se buscan. */
  readonly wishes: readonly string[]
  /** Las preferidas, en la portada del Álbum. */
  readonly showcase: readonly string[]
  /** Tu estandarte (G36). Sin él, ondea el de la facción que lleves. */
  readonly standard?: Standard
  readonly found: Readonly<Record<string, Finding>>
  readonly premieres: Readonly<Record<string, Premiere>>
  /** Tanteo contra cada pueblo de la IA. A diferencia del historial, no se recorta a cincuenta partidas. */
  readonly versus?: Readonly<Partial<Record<FactionId, Tally>>>
  readonly combos: readonly ComboNote[]
  /** Combinaciones nuevas de la última partida. No se guarda: alimenta la pantalla final. */
  readonly freshCombos: readonly ComboNote[]
  /** El pueblo que era tu némesis y acabas de vencer, con las veces que te había ganado. No se guarda. */
  readonly fallenNemesis?: { readonly faction: FactionId; readonly losses: number }
  toggleWish: (cardId: string) => void
  toggleShowcase: (cardId: string) => void
  setStandard: (standard: Standard | undefined) => void
  noteMatch: (played: readonly string[], firstTime: readonly string[], outcome: Omit<Premiere, 'at'> & { readonly rival?: FactionId }) => void
  noteCombos: (combos: readonly Combo[], against: string) => void
  clearFresh: () => void
}

const comboKey = (cards: readonly string[]): string => [...cards].sort().join('+')
export const comboWeight = ({ damage, kills }: Pick<Combo, 'damage' | 'kills'>): number => damage + kills * 2

/** El tanteo arranca con lo que quede en el historial: nadie empieza de cero por actualizar. */
export const tallyFromRecords = (records: readonly MatchRecord[]): Partial<Record<FactionId, Tally>> => {
  const tally: Partial<Record<FactionId, Tally>> = {}
  for (const { opponentDeckName, won, mode } of records) {
    const rival = STARTER_DECKS.find(({ name }) => name === opponentDeckName)?.faction
    if (!rival || mode === 'pvp') continue
    const before = tally[rival] ?? { played: 0, won: 0 }
    tally[rival] = { played: before.played + 1, won: before.won + Number(won) }
  }
  return tally
}

const listOf = (value: unknown, limit: number): string[] =>
  Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string' && Boolean(CARD_BY_ID[id])).slice(0, limit) : []
const recordOf = <T,>(value: unknown): Record<string, T> => (value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, T> : {})

export const useKeepsakes = create<KeepsakesState>()(
  persist(
    (set) => ({
      wishes: [], showcase: [], found: {}, premieres: {}, combos: [], freshCombos: [],
      toggleWish: (cardId) => set(({ wishes }) => ({
        wishes: wishes.includes(cardId) ? wishes.filter((id) => id !== cardId) : wishes.length < MAX_WISHES ? [...wishes, cardId] : wishes,
      })),
      toggleShowcase: (cardId) => set(({ showcase }) => ({
        showcase: showcase.includes(cardId) ? showcase.filter((id) => id !== cardId) : showcase.length < SHOWCASE_SIZE ? [...showcase, cardId] : showcase,
      })),
      setStandard: (standard) => set({ standard }),
      noteMatch: (played, firstTime, { rival, against, won }) => set((state) => {
        const at = Date.now()
        const versus = state.versus ?? tallyFromRecords(useRecords.getState().records.slice(1))
        const before = rival && (versus[rival] ?? { played: 0, won: 0 })
        return {
          premieres: { ...state.premieres, ...Object.fromEntries(played.filter((id) => firstTime.includes(id) && !state.premieres[id]).map((id) => [id, { at, against, won }])) },
          versus: rival && before ? { ...versus, [rival]: { played: before.played + 1, won: before.won + Number(won) } } : versus,
        }
      }),
      noteCombos: (combos, against) => set((state) => {
        const at = Date.now()
        const book = new Map(state.combos.map((note) => [comboKey(note.cards), note]))
        const fresh: ComboNote[] = []
        for (const combo of combos) {
          const key = comboKey(combo.cards)
          const known = book.get(key)
          const note: ComboNote = !known ? { ...combo, at, against, times: 1 }
            : comboWeight(combo) > comboWeight(known) ? { ...combo, at, against, times: known.times + 1 } : { ...known, times: known.times + 1 }
          book.set(key, note)
          if (!known) fresh.push(note)
        }
        return {
          combos: [...book.values()].sort((a, b) => comboWeight(b) - comboWeight(a)).slice(0, MAX_COMBOS),
          freshCombos: fresh.sort((a, b) => comboWeight(b) - comboWeight(a)),
        }
      }),
      clearFresh: () => set((state) => (state.freshCombos.length || state.fallenNemesis ? { freshCombos: [], fallenNemesis: undefined } : state)),
    }),
    {
      name: 'cronicas-nexo-recuerdos',
      version: 1,
      partialize: ({ wishes, showcase, standard, found, premieres, versus, combos }) => ({ wishes, showcase, standard, found, premieres, versus, combos }) as KeepsakesState,
      merge: (persisted, current) => {
        const saved = recordOf<unknown>(persisted)
        return {
          ...current,
          wishes: listOf(saved.wishes, MAX_WISHES), showcase: listOf(saved.showcase, SHOWCASE_SIZE), standard: readStandard(saved.standard),
          found: recordOf<Finding>(saved.found), premieres: recordOf<Premiere>(saved.premieres),
          ...(saved.versus ? { versus: recordOf<Tally>(saved.versus) } : {}),
          combos: Array.isArray(saved.combos) ? (saved.combos as ComboNote[]).filter((note) => Array.isArray(note?.cards) && note.cards.every((id) => CARD_BY_ID[id])) : [],
        }
      },
    },
  ),
)

/** El tanteo vigente, también antes de la primera partida anotada. */
export const versusTally = (state: Pick<KeepsakesState, 'versus'>, records: readonly MatchRecord[]): Readonly<Partial<Record<FactionId, Tally>>> =>
  state.versus ?? tallyFromRecords(records)

// Cada carta que se descubre se apunta aquí, venga de donde venga: así ningún
// camino nuevo (un premio, una forja) se queda sin su línea en el diario.
useCollection.subscribe((state, previous) => {
  if (state.owned === previous.owned) return
  const how: FoundHow = state.opened > previous.opened ? 'sobre' : previous.pick && !state.pick ? 'elegida' : state.shards < previous.shards ? 'forja' : 'mazo'
  const arrived = Object.keys(state.owned).filter((id) => !isCardDiscovered(id, previous.owned))
  if (!arrived.length) return
  const at = Date.now()
  useKeepsakes.setState(({ found, wishes }) => ({
    found: { ...found, ...Object.fromEntries(arrived.filter((id) => !found[id]).map((id) => [id, { at, how }])) },
    // La que se buscaba ya está: deja sitio a otro deseo.
    wishes: wishes.some((id) => arrived.includes(id)) ? wishes.filter((id) => !arrived.includes(id)) : wishes,
  }))
})
