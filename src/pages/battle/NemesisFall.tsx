import { useEffect, type CSSProperties } from 'react'
import { FACTION_BY_ID, type CommanderDefinition } from '../../game'
import { playSynthCue } from '../../services/audio'
import { usePreferences } from '../../store/preferences'
import { commanderFace } from '../../utils/commanderArt'
import styles from './NemesisFall.module.css'

/** Cuánto dura la escena. Debe casar con el CSS. */
const NEMESIS_MS = 4200

/** Idea G25 · vencer a quien más te gana: su retrato se agrieta, se parte en dos y deja pasar tu luz. */
export function NemesisFall({ own, rival, losses, onDone }: { own: CommanderDefinition; rival: CommanderDefinition; losses: number; onDone: () => void }) {
  useEffect(() => {
    if (!usePreferences.getState().muted) playSynthCue('rank-up')
    const timer = window.setTimeout(onDone, NEMESIS_MS)
    return () => window.clearTimeout(timer)
  }, [onDone])
  const face = commanderFace(rival)
  return (
    <div className={styles.stage} data-testid="nemesis-vencida" role="status"
      style={{ '--mine': FACTION_BY_ID[own.faction].accentColor, '--theirs': FACTION_BY_ID[rival.faction].accentColor } as CSSProperties}>
      <span className={styles.light} aria-hidden="true" />
      <span className={styles.portrait} aria-hidden="true">
        <img src={face} alt="" data-half="left" />
        <img src={face} alt="" data-half="right" />
        <svg viewBox="0 0 200 260" preserveAspectRatio="none">
          <path pathLength={1} d="M118 0 96 44l20 30-34 42 26 34-30 40 18 28-14 42" />
          <path pathLength={1} d="M116 74l40 14 24-10M82 116 44 104 20 122M108 150l38 22 30-4M78 190l-36 14-22 28" />
        </svg>
      </span>
      <small>Has vencido a tu némesis</small>
      <strong>{rival.name}</strong>
      <span className={styles.debt}>Te había ganado {losses} veces. Esta es tuya.</span>
    </div>
  )
}
