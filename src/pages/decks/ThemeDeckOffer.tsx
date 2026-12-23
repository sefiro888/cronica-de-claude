import type { DeckDefinition } from '../../game'
import { useProgress } from '../../progress/store'
import { THEME_DECKS, THEME_RANK, claimThemeDeck } from '../../progress/themeDecks'
import { useDecks } from '../../store/decks'
import { FACTION_LABELS } from '../../utils/cardLabels'
import styles from './DeckEditor.module.css'

/** El mazo temático de la facción: lo que cuenta, cuánto falta para ganarlo y el botón de recogerlo. */
export function ThemeDeckOffer({ deck }: { deck: DeckDefinition }) {
  const wins = useProgress((state) => state.factionWins[deck.faction] ?? 0)
  const theme = THEME_DECKS[deck.faction]
  const list = useDecks((state) => state.lists.find((entry) => entry.deckId === deck.id && entry.name === theme?.name))
  const active = useDecks((state) => state.active[deck.id])
  // Ya recogido: solo se recuerda mientras es la lista que se está usando.
  if (!theme || (list && list.id !== active)) return null
  const missing = THEME_RANK.wins - wins
  return <section className={styles.theme} data-ready={missing <= 0 || undefined} data-testid="mazo-tematico">
    <small>Mazo temático</small>
    <strong>{theme.name}</strong>
    <p>{theme.motto}</p>
    {list ? <span>Es tu lista activa, con todas sus cartas descubiertas.</span> : missing > 0
      ? <><i aria-hidden="true"><b style={{ width: `${(wins / THEME_RANK.wins) * 100}%` }} /></i><span>{missing === 1 ? 'Te falta 1 victoria' : `Te faltan ${missing} victorias`} con {FACTION_LABELS[deck.faction]} para ser {THEME_RANK.name} y llevártelo.</span></>
      : <button type="button" onClick={() => claimThemeDeck(deck.id)}>Recoger el mazo</button>}
  </section>
}
