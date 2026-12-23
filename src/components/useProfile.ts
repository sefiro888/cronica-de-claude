import { useMemo } from 'react'
import { STARTER_DECKS, commanderForDeck, type CommanderDefinition, type FactionId } from '../game'
import { evaluateAchievements } from '../store/achievements'
import { completedFactions, useCollection } from '../store/collection'
import { usePreferences } from '../store/preferences'
import { activeFrame, activeTitle } from '../store/profile'
import { currentStreak, useRecords } from '../store/records'

/** Perfil visible del jugador: comandante del mazo elegido, título, marco y racha. */
export const useProfile = (): {
  readonly commander?: CommanderDefinition
  readonly title: ReturnType<typeof activeTitle>
  readonly frame: ReturnType<typeof activeFrame>
  readonly streak: number
  readonly achievements: ReturnType<typeof evaluateAchievements>
  /** Facciones con todas sus cartas descubiertas. */
  readonly completed: ReadonlySet<FactionId>
} => {
  const records = useRecords((state) => state.records)
  const titleId = useCollection((state) => state.titleId)
  const frameId = useCollection((state) => state.frameId)
  const owned = useCollection((state) => state.owned)
  const claimed = useCollection((state) => state.claimed)
  const completed = useMemo(() => completedFactions(owned), [owned])
  const deckId = usePreferences((state) => state.selectedDeckId)
  const commanderByDeck = usePreferences((state) => state.commanderByDeck)
  return useMemo(() => {
    const achievements = evaluateAchievements(records, claimed)
    const deck = STARTER_DECKS.find((candidate) => candidate.id === deckId)
    return {
      commander: deck ? commanderForDeck(deck, commanderByDeck[deck.id]) : undefined,
      title: activeTitle(titleId, achievements, completed, claimed),
      frame: activeFrame(frameId, achievements, completed, claimed),
      streak: Math.max(0, currentStreak(records)),
      achievements,
      completed,
    }
  }, [records, titleId, frameId, deckId, commanderByDeck, completed, claimed])
}
