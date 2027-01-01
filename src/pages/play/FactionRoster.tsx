import { Link } from 'react-router-dom'
import { FactionFaces } from '../../components/FactionFaces'
import { HIDDEN_RIVAL, MIRROR_RIVAL, usePreferences } from '../../store/preferences'
import styles from './FactionRoster.module.css'

export type RosterSide = 'own' | 'rival'

/** Elegir facción para uno mismo o para el rival, sobre las mismas caras. */
export function FactionRoster({ side, onSide }: { side: RosterSide; onSide: (side: RosterSide) => void }) {
  const ownDeck = usePreferences((state) => state.selectedDeckId)
  // El propio mazo no vale como rival (para eso está el espejo): se sortea.
  const rivalDeck = usePreferences((state) => (state.opponentDeckId === state.selectedDeckId ? 'random' : state.opponentDeckId))
  const chooseOwn = usePreferences((state) => state.setSelectedDeck)
  const chooseRival = usePreferences((state) => state.setOpponentDeck)
  return (
    <section className={styles.roster} data-side={side} aria-label="Elige facción">
      <div className={styles.bar}>
        <div className={styles.tabs} role="group" aria-label="Para quién eliges">
          <button type="button" aria-pressed={side === 'own'} onClick={() => onSide('own')}>Elige tu facción</button>
          <button type="button" aria-pressed={side === 'rival'} onClick={() => onSide('rival')}>Elige a tu rival</button>
        </div>
        {side === 'rival'
          ? <div className={styles.special}>
            <button type="button" aria-pressed={rivalDeck === 'random'} onClick={() => chooseRival('random')}>Al azar</button>
            <button type="button" aria-pressed={rivalDeck === HIDDEN_RIVAL} title="No sabrás contra quién juegas hasta su primer turno" onClick={() => chooseRival(HIDDEN_RIVAL)}>Tapado</button>
            <button type="button" aria-pressed={rivalDeck === MIRROR_RIVAL} onClick={() => chooseRival(MIRROR_RIVAL)}>Espejo: tu propio mazo</button>
          </div>
          : <div className={styles.special}>
            <Link className={styles.help} to="/serie">Serie de tres mazos</Link>
            <a className={styles.help} href="#antes-de-jugar">¿No sabes cuál elegir?</a>
          </div>}
      </div>
      <FactionFaces selected={ownDeck} rival={rivalDeck} choosingRival={side === 'rival'} verb={side === 'own' ? 'Jugar con' : 'Enfrentarte a'}
        onChoose={side === 'own' ? chooseOwn : chooseRival} />
    </section>
  )
}
