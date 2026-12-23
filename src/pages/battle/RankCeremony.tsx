import { useEffect, useState, type CSSProperties } from 'react'
import { FACTION_BY_ID, type FactionId } from '../../game'
import { FactionSigil } from '../../components/FactionSigil'
import { RankLaurel } from '../../components/RankLaurel'
import { playSynthCue } from '../../services/audio'
import { usePreferences } from '../../store/preferences'
import styles from './RankCeremony.module.css'

/** F43 · subir de rango merece un momento propio: el laurel crece hoja a hoja y luego deja paso al resumen. */
export function RankCeremony({ rank, faction, reducedMotion }: { rank: string; faction: FactionId; reducedMotion?: boolean }) {
  const [over, setOver] = useState(false)
  useEffect(() => {
    if (!usePreferences.getState().muted) playSynthCue('rank-up')
    const timer = window.setTimeout(() => setOver(true), 3400)
    return () => window.clearTimeout(timer)
  }, [])
  if (over || reducedMotion) return null
  const { accentColor, name } = FACTION_BY_ID[faction]
  return <div className={styles.stage} data-testid="ascenso" role="status" style={{ '--accent': accentColor } as CSSProperties}>
    <span className={styles.burst} aria-hidden="true" />
    <span className={styles.crest}><RankLaurel name={rank} /><FactionSigil faction={faction} size="large" decorative /></span>
    <small>Has ascendido</small>
    <strong>{rank}</strong>
    <span className={styles.people}>{name}</span>
  </div>
}
