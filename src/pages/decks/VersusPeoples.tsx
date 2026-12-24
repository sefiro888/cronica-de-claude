import type { CSSProperties } from 'react'
import { FACTION_BY_ID, PLAYABLE_FACTIONS, STARTER_DECKS, type FactionId } from '../../game'
import { FactionSigil } from '../../components/FactionSigil'
import { usePreferences } from '../../store/preferences'
import { useRecords } from '../../store/records'
import { useKeepsakes, versusTally, type Tally } from '../../store/keepsakes'
import { FACTION_LABELS } from '../../utils/cardLabels'
import { RIVAL_TIPS } from '../rivalTips'
import { hardestRivals } from '../versusRanking'
import { knownHabit } from '../../progress/rivalMemory'
import { useNavigate } from 'react-router-dom'
import styles from './VersusPeoples.module.css'

const share = (tally: Tally | undefined): number => (tally?.played ? Math.round((tally.won / tally.played) * 100) : 0)

/** Tú contra cada pueblo (G45): el tanteo con los 28 y cómo ganar a los que se te atragantan. */
export function VersusPeoples() {
  const navigate = useNavigate()
  const records = useRecords((state) => state.records)
  const versus = useKeepsakes((state) => state.versus)
  const setOpponent = usePreferences((state) => state.setOpponentDeck)
  const tally = versusTally({ versus }, records)
  const hardest = hardestRivals(tally)
  const beaten = PLAYABLE_FACTIONS.filter(({ id }) => tally[id]?.won).length
  const challenge = (faction: FactionId) => {
    const deck = STARTER_DECKS.find((candidate) => candidate.faction === faction)
    if (!deck) return
    setOpponent(deck.id)
    navigate('/play')
  }
  return (
    <section className={styles.versus} data-testid="tu-contra-cada-pueblo">
      <header>
        <h3>Tú contra cada pueblo</h3>
        <p>Has ganado al menos una vez a {beaten} de los {PLAYABLE_FACTIONS.length}.</p>
      </header>
      {hardest.length > 0 && (
        <ul className={styles.hard} aria-label="Los que peor se te dan">
          {hardest.map((id) => (
            <li key={id} style={{ '--accent': FACTION_BY_ID[id].accentColor } as CSSProperties}>
              <FactionSigil faction={id} size="medium" decorative />
              <div>
                <strong>{FACTION_LABELS[id]}</strong>
                <span>{tally[id]!.won} de {tally[id]!.played}</span>
                <p>{RIVAL_TIPS[id]}</p>
                {knownHabit(id, tally) && <p className={styles.habit}><b>Su manía.</b> {knownHabit(id, tally)!.tell} {knownHabit(id, tally)!.answer}</p>}
                <button type="button" onClick={() => challenge(id)}>Buscar la revancha</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ol className={styles.all}>
        {PLAYABLE_FACTIONS.map(({ id }) => {
          const mine = tally[id]
          return (
            <li key={id} style={{ '--accent': FACTION_BY_ID[id].accentColor } as CSSProperties} data-untried={!mine?.played || undefined}>
              <button type="button" title={[RIVAL_TIPS[id], knownHabit(id, tally)?.tell].filter(Boolean).join('\n')} onClick={() => challenge(id)} aria-label={`${FACTION_LABELS[id]}: ${mine?.played ? `${mine.won} victorias de ${mine.played}` : 'sin jugar'}. Elegirlo como rival`}>
                <FactionSigil faction={id} size="small" decorative />
                <b>{FACTION_LABELS[id]}</b>
                <span>{mine?.played ? `${mine.won}/${mine.played}` : '—'}</span>
                <i aria-hidden="true"><em style={{ width: `${share(mine)}%` }} /></i>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
