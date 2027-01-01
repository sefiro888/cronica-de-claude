import type { CSSProperties } from 'react'
import { FACTION_BY_ID, STARTER_DECKS, commanderForDeck } from '../game'
import { usePreferences } from '../store/preferences'
import { shortFactionName } from '../utils/cardLabels'
import { commanderFace } from '../utils/commanderArt'
import { FACTION_LABELS } from './FactionSigil'
import styles from './FactionFaces.module.css'

/** Las 28 facciones con la cara de quien las manda: el selector de Jugar, la
 * Torre y la Liga, para que elegir bando se vea y se sienta igual en todas. */
export function FactionFaces({ selected, picked, rival, choosingRival = false, verb, large = false, label, onChoose }: {
  selected: string
  /** Para llevar varios: los elegidos, en orden. Manda sobre `selected`. */
  picked?: readonly string[]
  rival?: string
  /** Lo que se elige es el contrario: el mazo propio queda fuera. */
  choosingRival?: boolean
  /** Primera palabra del nombre accesible: «Jugar con», «Subir con»… */
  verb: string
  large?: boolean
  label?: string
  onChoose: (deckId: string) => void
}) {
  const commanders = usePreferences((state) => state.commanderByDeck)
  return (
    <ul className={styles.grid} data-large={large || undefined} aria-label={label}>
      {STARTER_DECKS.map((deck) => {
        const mine = picked ? picked.includes(deck.id) : deck.id === selected
        const theirs = !mine && deck.id === rival
        return (
          <li key={deck.id} style={{ '--accent': FACTION_BY_ID[deck.faction].accentColor } as CSSProperties}>
            <button type="button" className={styles.tile} data-deck={deck.id} data-mine={mine || undefined} data-theirs={theirs || undefined}
              aria-pressed={choosingRival ? theirs : mine} disabled={choosingRival && mine}
              aria-label={`${verb} ${deck.name} · ${FACTION_LABELS[deck.faction]}`} onClick={() => onChoose(deck.id)}>
              <img src={commanderFace(commanderForDeck(deck, commanders[deck.id]))} alt="" width="256" height="256" decoding="async" />
              <span>{shortFactionName(deck.faction)}</span>
              {mine && <i>{picked ? picked.indexOf(deck.id) + 1 : 'Tú'}</i>}
              {theirs && <i data-rival="true">Rival</i>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
