import type { CSSProperties, ReactNode } from 'react'
import { FACTION_BY_ID, type CommanderDefinition } from '../../game'
import { FactionSigil } from '../../components/FactionSigil'
import { commanderFraming, commanderPortrait } from '../../utils/commanderArt'
import styles from './DuelStage.module.css'

/** Uno de los dos bandos: el comandante, a gran tamaño, saliendo del escenario. */
export function Fighter({ side, label, commander, title, mirrored = false, children }: {
  side: 'own' | 'rival'
  label: string
  commander: CommanderDefinition
  title: string
  mirrored?: boolean
  children?: ReactNode
}) {
  const faction = FACTION_BY_ID[commander.faction]
  return (
    <section className={styles.fighter} data-side={side} data-mirrored={mirrored || undefined} aria-label={label}
      style={{ '--accent': faction.accentColor } as CSSProperties}>
      {/* La clave reinicia la entrada cada vez que cambia el comandante. */}
      <div key={`${commander.id}-${mirrored}`} className={styles.portrait} aria-hidden="true">
        <img src={commanderPortrait(commander)} alt="" style={{ objectPosition: commanderFraming(commander) }} />
      </div>
      <div className={styles.plate}>
        <small className={styles.sideLabel}><FactionSigil faction={commander.faction} size="small" decorative />{label} · {faction.name}</small>
        <h2>{title}</h2>
        <p className={styles.commander}>{commander.name} <span>{commander.title}</span></p>
        {children}
      </div>
    </section>
  )
}
