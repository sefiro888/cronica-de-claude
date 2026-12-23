import { STARTER_DECKS, type FactionId } from '../game'
import { usePreferences } from './preferences'
import { useRecords } from './records'

/** F38 · la última facción con la que se ha jugado; antes de la primera partida, la del mazo elegido. */
export const useLastFaction = (): FactionId => {
  const played = useRecords((state) => state.records[0]?.deckId)
  const chosen = usePreferences((state) => state.selectedDeckId)
  const factionOf = (id: string | undefined) => STARTER_DECKS.find((deck) => deck.id === id)?.faction
  return factionOf(played) ?? factionOf(chosen) ?? 'fury'
}
