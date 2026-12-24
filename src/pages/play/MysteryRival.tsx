import { useEffect, useState, type ReactNode } from 'react'
import type { CommanderDefinition } from '../../game'
import { usePreferences } from '../../store/preferences'
import { commanderFace } from '../../utils/commanderArt'
import styles from './DuelStage.module.css'

/** Rival por sortear: los posibles comandantes van pasando tras la bruma. */
export function MysteryRival({ candidates, hidden = false, children }: { candidates: readonly CommanderDefinition[]; /** Ni siquiera se sabrá al empezar. */ hidden?: boolean; children?: ReactNode }) {
  const quiet = usePreferences((state) => state.reducedMotion)
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (quiet) return
    const timer = window.setInterval(() => setTurn((value) => value + 1), 1500)
    return () => window.clearInterval(timer)
  }, [quiet])
  // El anterior se queda debajo mientras aparece el nuevo: nunca hay hueco.
  const shown = [candidates[turn % candidates.length], candidates[(turn + 1) % candidates.length]].filter((entry) => entry !== undefined)
  return (
    <section className={styles.fighter} data-side="rival" data-mystery="true" aria-label="Tu rival">
      <div className={styles.portrait} aria-hidden="true">
        {shown.map((commander, index) => <img key={commander.id} src={commanderFace(commander)} alt="" data-arriving={index === 1 || undefined} />)}
        <b>?</b>
      </div>
      <div className={styles.plate}>
        <small className={styles.sideLabel}>Tu rival · {hidden ? 'secreto' : 'por sortear'}</small>
        <h2>{hidden ? 'Rival tapado' : 'Rival al azar'}</h2>
        <p className={styles.commander}>{hidden ? <>El Nexo lo sabe <span>y no lo dice</span></> : <>El Nexo decide <span>quién te espera</span></>}</p>
        {children}
      </div>
    </section>
  )
}
