import { useEffect, useRef, type CSSProperties } from 'react'
import { FACTION_BY_ID } from '../game'
import { COMMANDER_LETTERS, LETTER_TITLES, type ReceivedLetter } from '../progress/commanderLetters'
import { useProgress } from '../progress/store'
import { playSynthCue } from '../services/audio'
import { usePreferences } from '../store/preferences'
import { FactionSigil } from './FactionSigil'
import styles from './LetterDialog.module.css'

const written = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

/** Una carta del comandante, abierta sobre la mesa (idea G31). */
export function LetterDialog({ letter, onClose }: { readonly letter: ReceivedLetter; readonly onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null)
  const { faction, moment, at } = letter
  useEffect(() => {
    const previous = document.activeElement
    dialog.current?.focus()
    if (!usePreferences.getState().muted) playSynthCue('shuffle')
    useProgress.getState().readLetter({ faction, moment })
    return () => { if (previous instanceof HTMLElement) previous.focus() }
  }, [faction, moment])
  const letters = COMMANDER_LETTERS[faction]
  return (
    <div ref={dialog} className={styles.overlay} role="dialog" aria-modal="true" aria-label={`Carta de ${FACTION_BY_ID[faction].name}`} tabIndex={-1} data-testid="carta-del-comandante"
      style={{ '--accent': FACTION_BY_ID[faction].accentColor } as CSSProperties}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } }}>
      <article className={styles.sheet}>
        <p className={styles.head}><strong>{letters.from}</strong><time dateTime={new Date(at).toISOString()}>{written.format(at)}</time></p>
        <h2>{LETTER_TITLES[moment]}</h2>
        <p className={styles.body}>{letters[moment]}</p>
        <span className={styles.seal} aria-hidden="true"><FactionSigil faction={faction} decorative /></span>
      </article>
      <button type="button" className={styles.close} onClick={onClose}>Guardar la carta</button>
    </div>
  )
}
