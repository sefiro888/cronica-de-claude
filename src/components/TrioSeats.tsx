import type { CSSProperties } from 'react'
import { FACTION_BY_ID, STARTER_DECKS, commanderForDeck } from '../game'
import { usePreferences } from '../store/preferences'
import { commanderFace, commanderPortrait } from '../utils/commanderArt'
import styles from './TrioSeats.module.css'

const deckOf = (id: string) => STARTER_DECKS.find((deck) => deck.id === id)
export const trioDeckName = (id: string): string => { const deck = deckOf(id); return deck ? FACTION_BY_ID[deck.faction].name : id }

/** Los tres mazos de un lado en la serie (H12): cuál está prohibido, cuál ya ha ganado y, si toca, elegir uno. */
export function TrioSeats({ decks, label, own = false, free, banned, bannedLabel = 'Prohibido', chosen, chosenLabel = 'Elegido', action, compact = false, onPick }: {
  decks: readonly string[]
  label: string
  /** Son los tuyos: se ven con el comandante que tienes puesto en cada uno. */
  own?: boolean
  /** Los que aún puede sacar. Sin esto, todos. */
  free?: readonly string[]
  banned?: string
  bannedLabel?: string
  chosen?: string
  chosenLabel?: string
  action?: string
  compact?: boolean
  onPick?: (deck: string) => void
}) {
  const commanderByDeck = usePreferences((state) => state.commanderByDeck)
  return (
    <ul className={styles.seats} data-compact={compact || undefined} aria-label={label}>
      {decks.map((id) => {
        const deck = deckOf(id)
        if (!deck) return null
        const out = banned === id
        const used = !out && Boolean(free && !free.includes(id))
        const taken = !out && !used && chosen === id
        const note = out ? bannedLabel : used ? 'Ya ha ganado' : taken ? chosenLabel : undefined
        const commander = commanderForDeck(deck, own ? commanderByDeck[id] : undefined)
        const body = <>
          <img src={compact ? commanderFace(commander) : commanderPortrait(commander)} alt="" />
          <span><strong>{trioDeckName(id)}</strong>{(note ?? (onPick && action)) && <small>{note ?? action}</small>}</span>
        </>
        return (
          <li key={id} data-out={out || undefined} data-used={used || undefined} data-chosen={taken || undefined} style={{ '--accent': FACTION_BY_ID[deck.faction].accentColor } as CSSProperties}>
            {onPick && !note ? <button type="button" onClick={() => onPick(id)}>{body}</button> : <div>{body}</div>}
          </li>
        )
      })}
    </ul>
  )
}
