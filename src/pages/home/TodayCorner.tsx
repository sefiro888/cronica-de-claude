import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { FactionSigil } from '../../components/FactionSigil'
import { LetterDialog } from '../../components/LetterDialog'
import { FACTION_BY_ID } from '../../game'
import { cardOfTheDay } from '../../progress/cardOfTheDay'
import { COMMANDER_LETTERS, LETTER_TITLES, type ReceivedLetter } from '../../progress/commanderLetters'
import { useProgress } from '../../progress/store'
import { usePreferences } from '../../store/preferences'
import styles from './TodayCorner.module.css'

/** Lo que cambia en Inicio cada día: la carta del día con su truco (G33) y el correo de tus comandantes (G31). */
export function TodayCorner({ now }: { readonly now: number }) {
  const letters = useProgress((state) => state.letters)
  const reducedMotion = usePreferences((state) => state.reducedMotion)
  const [open, setOpen] = useState<ReceivedLetter>()
  const { card, trick } = cardOfTheDay(new Date(now))
  const [name] = card.name.split(' · ')
  // Las cerradas primero; si no queda ninguna, la última que llegó se puede releer.
  const pending = letters.filter(({ read }) => !read)
  const shown = pending.length ? pending.slice(0, 3) : letters.slice(0, 1)
  return <>
    <section className={styles.today} aria-label="La carta del día y tu correo" data-mail={shown.length > 0 || undefined}>
      <div className={styles.daily} style={{ '--accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties} data-testid="carta-del-dia">
        <Link to={`/gallery?carta=${card.id}`} className={styles.card} aria-label={`Ver ${name} en la galería`}><Card card={card} size="hand" reducedMotion={reducedMotion} /></Link>
        <div>
          <h2>La carta de hoy: {name}</h2>
          <p className={styles.people}><FactionSigil faction={card.faction} size="small" decorative />{FACTION_BY_ID[card.faction].name}</p>
          <p className={styles.trick}>{trick}</p>
        </div>
      </div>
      {shown.length > 0 && (
        <div className={styles.mail}>
          <h2>{pending.length > 1 ? `Tienes ${pending.length} cartas` : pending.length ? 'Tienes carta' : 'Tu última carta'}</h2>
          <ul>
            {shown.map((letter) => (
              <li key={`${letter.faction}-${letter.moment}`} style={{ '--accent': FACTION_BY_ID[letter.faction].accentColor } as CSSProperties}>
                <button type="button" className={styles.envelope} data-read={letter.read || undefined} onClick={() => setOpen(letter)} data-testid="sobre-de-carta">
                  <span className={styles.wax} aria-hidden="true"><FactionSigil faction={letter.faction} decorative /></span>
                  <span className={styles.from}><strong>{COMMANDER_LETTERS[letter.faction].from}</strong><small>{LETTER_TITLES[letter.moment]}</small></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
    {open && <LetterDialog letter={open} onClose={() => setOpen(undefined)} />}
  </>
}
