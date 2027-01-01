import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STARTER_DECKS } from '../game'
import { useProgress } from '../progress/store'
import { banDecks, chooseTrioDeck, createTrio, recordTrio, rivalBan, trioWinner, type TrioSeries } from '../series/trio'
import { useCollection } from './collection'

/** Sobres por ganar la serie, aparte de los de cada partida. */
export const PACKS_PER_TRIO = 2

interface TrioStore {
  series?: TrioSeries
  start: (mine: readonly string[], seed?: number) => void
  ban: (theirDeck: string) => void
  choose: (deck: string) => void
  record: (won: boolean) => void
  leave: () => void
}

const factionOf = (deckId: string) => STARTER_DECKS.find((deck) => deck.id === deckId)?.faction

/** Si cambian los mazos del juego, una serie guardada con uno que ya no existe se descarta. */
const isUsable = (series: unknown): series is TrioSeries => {
  const candidate = series as Partial<TrioSeries> | undefined
  return Array.isArray(candidate?.mine) && Array.isArray(candidate.theirs) && Array.isArray(candidate.games)
    && typeof candidate.id === 'string' && [...candidate.mine, ...candidate.theirs].every((deck) => Boolean(factionOf(deck)))
}

/** La serie de tres mazos en curso, guardada en el navegador: se puede dejar a medias. */
export const useTrio = create<TrioStore>()(persist((set, get) => ({
  series: undefined,
  start: (mine, seed = Date.now() >>> 0) => set({ series: createTrio(mine, STARTER_DECKS.map((deck) => deck.id), seed) }),
  ban: (theirDeck) => set(({ series }) => {
    if (!series) return {}
    const wins = useProgress.getState().factionWins
    return { series: banDecks(series, theirDeck, rivalBan(series, (deck) => wins[factionOf(deck)!] ?? 0)) }
  }),
  choose: (deck) => set(({ series }) => (series ? { series: chooseTrioDeck(series, deck) } : {})),
  record: (won) => {
    const { series } = get()
    if (!series?.next) return
    const faction = factionOf(series.next.mine)
    const after = recordTrio(series, won)
    set({ series: after })
    if (faction && trioWinner(after) === 'mine') useCollection.getState().claimFactionPack(`serie:${series.id}`, faction, PACKS_PER_TRIO, 'Serie de tres mazos')
  },
  leave: () => set({ series: undefined }),
}), {
  name: 'cronicas-nexo-serie', version: 1,
  partialize: ({ series }) => ({ series }) as TrioStore,
  merge: (saved, current) => {
    const series = (saved as Partial<TrioStore> | undefined)?.series
    return { ...current, series: isUsable(series) ? series : undefined }
  },
}))
