import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { CardDefinition, FactionId } from '../../game'
import { FactionSigil } from '../../components/FactionSigil'
import { withBase } from '../../utils/assets'
import styles from './BattleDeckDock.module.css'

interface BattleDeckDockProps {
  readonly count: number
  readonly faction: FactionId
  readonly draw?: { readonly eventId: string; readonly targetId: string; readonly card: CardDefinition; readonly durationMs: number }
  readonly reducedMotion?: boolean
}

/** El mazo es una presencia física al lado de la mesa; solo enseña la carta tras robarla. */
export function BattleDeckDock({ count, faction, draw, reducedMotion }: BattleDeckDockProps) {
  const stackRef = useRef<HTMLDivElement>(null)
  const [flight, setFlight] = useState<{ eventId: string; x: number; y: number }>()
  const eventId = draw?.eventId
  const targetId = draw?.targetId
  useLayoutEffect(() => {
    if (!eventId || !targetId) return
    const target = [...document.querySelectorAll<HTMLElement>('[data-hand-instance]')]
      .find((node) => node.dataset.handInstance === targetId)
    const origin = stackRef.current?.getBoundingClientRect()
    const destination = target?.getBoundingClientRect()
    if (!origin || !destination) return
    setFlight({ eventId,
      x: destination.left + destination.width / 2 - origin.left - origin.width / 2,
      y: destination.top + destination.height / 3 - origin.top - origin.height / 2 })
  }, [eventId, targetId])
  return <div className={styles.dock} data-testid="battle-deck-dock"
    role="img" aria-label={`Tu mazo boca abajo: ${count} ${count === 1 ? 'carta' : 'cartas'}`}>
    <div ref={stackRef} className={styles.stack} data-empty={count === 0 || undefined} aria-hidden="true">
      <span className={styles.layer} /><span className={styles.layer} />
      <span className={styles.back}><span className={styles.ornament}><FactionSigil faction={faction} decorative size="large" /></span></span>
    </div>
    <span className={styles.readout}><strong>{count}</strong><small>Mazo</small></span>
    {draw && !reducedMotion && <span key={draw.eventId} className={styles.flight} data-testid="deck-drawn-card"
      style={{ '--flight-duration': `${draw.durationMs}ms`,
        '--flight-x': `${flight?.eventId === draw.eventId ? flight.x : 190}px`,
        '--flight-y': `${flight?.eventId === draw.eventId ? flight.y : 112}px` } as CSSProperties} aria-hidden="true">
      <span className={styles.flightBack}><FactionSigil faction={faction} decorative size="medium" /></span>
      <span className={styles.flightFront}><img src={withBase(draw.card.art.webp)} alt="" /><i>{draw.card.name}</i></span>
    </span>}
  </div>
}
