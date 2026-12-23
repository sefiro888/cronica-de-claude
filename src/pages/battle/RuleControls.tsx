import { useState } from 'react'
import {
  ASCENSIONS, canAscend, getWorksPositions, hasRule, summarizeMana, WORKS_COST, WORKS_PER_MATCH,
  type GameAction, type MatchState, type PlayerId,
} from '../../game'
import styles from './RuleControls.module.css'

export type WorksKind = 'cover' | 'rubble'

/**
 * Mandos de las reglas opcionales que piden una orden: obras, reacción y
 * ascenso. Solo aparece lo que se puede hacer ahora; el resto de reglas se
 * leen en la barra de poderes.
 */
export function RuleControls({ match, owner, works, onWorks, reactionCard, onAction }: {
  readonly match: MatchState
  readonly owner: PlayerId
  readonly works?: WorksKind
  readonly onWorks: (kind: WorksKind | undefined) => void
  /** Carta elegida de la mano, si se puede dejar preparada. */
  readonly reactionCard?: { readonly instanceId: string; readonly name: string }
  readonly onAction: (action: GameAction) => boolean
}) {
  const [choosing, setChoosing] = useState(false)
  const player = match.players[owner]
  const canBuild = hasRule(match, 'terrain-works') && getWorksPositions(match, owner).length > 0
    && summarizeMana(player.resources).available >= WORKS_COST
  const ascends = canAscend(match, owner)
  if (!canBuild && !ascends && !reactionCard) return null
  // Una cosa cada vez: con una carta elegida o eligiendo ascenso, el resto
  // sobra y en móvil taparía el tablero.
  const picking = ascends && choosing && !reactionCard
  return (
    <section className={styles.rules} aria-label="Reglas opcionales">
      {reactionCard && (
        <button type="button" className={styles.wide} onClick={() => onAction({ type: 'prepare-reaction', playerId: owner, cardInstanceId: reactionCard.instanceId })}
          title="La pagas ahora y se lanza sola contra la primera unidad enemiga que ataque.">
          Preparar {reactionCard.name} como reacción
        </button>
      )}
      {canBuild && !picking && !reactionCard && (
        <div className={styles.row} role="group" aria-label={`Obras de campo, ${WORKS_COST} de Esencia`}>
          <span>Obras <small>{WORKS_PER_MATCH - (player.worksBuilt ?? 0)} quedan · {WORKS_COST} Esencia</small></span>
          {([['cover', 'Cobertura'], ['rubble', 'Ruinas']] as const).map(([kind, label]) => (
            <button key={kind} type="button" aria-pressed={works === kind} onClick={() => onWorks(works === kind ? undefined : kind)}>{label}</button>
          ))}
        </div>
      )}
      {works && canBuild && !picking && !reactionCard && <p role="status">Pulsa una casilla iluminada para levantarla.</p>}
      {ascends && !reactionCard && (picking ? (
        <div className={styles.choices} role="group" aria-label="Elige el ascenso de tu comandante">
          {ASCENSIONS.map(({ id, name, text }) => (
            <button key={id} type="button" onClick={() => onAction({ type: 'ascend', playerId: owner, ascension: id })}><strong>{name}</strong>{text}</button>
          ))}
          <button type="button" onClick={() => setChoosing(false)}>Elegir más tarde</button>
        </div>
      ) : (
        <button type="button" className={`${styles.wide} ${styles.ascend}`} onClick={() => setChoosing(true)}>Tu comandante puede ascender</button>
      ))}
    </section>
  )
}
