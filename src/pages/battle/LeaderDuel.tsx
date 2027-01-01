import type { CSSProperties } from 'react'
import { COMMANDER_BY_ID, FACTION_BY_ID, LEADER_DUEL_BONUS, type PlayerId } from '../../game'
import { quoteFor } from '../../battle/commanderQuotes'
import type { CombatExchange } from '../../battle/presentation'
import { commanderPortrait } from '../../utils/commanderArt'
import styles from './LeaderDuel.module.css'

/**
 * I3 · Duelo de comandantes: se adelantan los dos, cada uno dice lo suyo y las
 * hojas se cruzan. Solo mientras se presenta el choque; el golpe se ve en el
 * tablero, con el rótulo como único resto. Quien ataca habla primero.
 */
export function LeaderDuel({ exchange, me, commanderIds, opening, reducedMotion }: {
  readonly exchange: CombatExchange
  readonly me: PlayerId
  readonly commanderIds: Readonly<Record<PlayerId, string>>
  readonly opening: boolean
  readonly reducedMotion: boolean
}) {
  const first = exchange.attacker.owner
  // Tu comandante, siempre a la izquierda: en el tablero ya se sabe quién ataca.
  const seats: readonly PlayerId[] = [me, me === 'player' ? 'ai' : 'player']
  return (
    <div className={styles.scene} data-opening={opening || undefined} data-static={reducedMotion || undefined} data-testid="duelo-comandantes">
      {opening && seats.map((seat, index) => {
        const commander = COMMANDER_BY_ID[commanderIds[seat]]
        if (!commander) return null
        return (
          <figure key={seat} className={styles.leader} data-side={index ? 'right' : 'left'} data-first={seat === first || undefined}
            style={{ '--accent': FACTION_BY_ID[commander.faction].accentColor } as CSSProperties}>
            <img src={commanderPortrait(commander)} alt="" />
            <figcaption>
              <strong>{commander.name}</strong>
              <span>«{quoteFor(commander.faction, seat === first ? 'power' : 'hurt', exchange.key, [], commander.id)}»</span>
            </figcaption>
          </figure>
        )
      })}
      {opening && <svg className={styles.blades} viewBox="0 0 120 120" aria-hidden="true"><path d="M18 102 98 22" /><path d="M102 102 22 22" /></svg>}
      {opening && <p className={styles.title}><strong>Duelo de comandantes</strong><small>Los dos golpean con +{LEADER_DUEL_BONUS}</small></p>}
    </div>
  )
}
