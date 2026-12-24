import { STARTER_DECKS } from '../game'
import { resolvePlayerDeck, useDecks } from '../store/decks'
import { duelistSchema, type DuelistCard } from './lobby'

/**
 * Presentación de un jugador: con qué mazo juega y a quién pone al mando.
 *
 * Se acepta también el formato antiguo (solo el id del mazo, como cadena)
 * porque los dos lados pueden estar en versiones distintas del juego: quien
 * aún no conozca a los comandantes alternativos manda una cadena a secas.
 */
export type PeerDeck = Pick<DuelistCard, 'deckId' | 'commanderId' | 'cards' | 'deckName'>

const peerDeckSchema = duelistSchema.pick({ deckId: true, commanderId: true, cards: true, deckName: true })
export const readPeerDeck = (payload: unknown): PeerDeck | undefined =>
  typeof payload === 'string' ? { deckId: payload } : peerDeckSchema.safeParse(payload).data

/**
 * Mi mazo para la sala: la baraja del juego viaja solo con su nombre; la lista
 * propia, entera, porque al otro lado no la conocen.
 */
export const ownPeerDeck = (deckId: string, commanderId?: string): PeerDeck => {
  const base = STARTER_DECKS.find((deck) => deck.id === deckId)
  const own = base && resolvePlayerDeck(base)
  if (!own || own === base) return { deckId, commanderId }
  const { lists, active } = useDecks.getState()
  return { deckId, commanderId, cards: own.cards, deckName: lists.find((list) => list.id === active[deckId])?.name || 'Mi lista' }
}
