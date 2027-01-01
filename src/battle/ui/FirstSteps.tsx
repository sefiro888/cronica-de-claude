import type { CSSProperties } from 'react'
import { Card } from '../../components/Card'
import { FACTION_BY_ID, type FactionId, type PlayerState } from '../../game'
import { withBase } from '../../utils/assets'
import styles from './FirstSteps.module.css'
import { firstStepsCast } from './firstStepsCast'
import { useGuideDialog } from './useGuideDialog'

interface FirstStepsProps {
  readonly player: Pick<PlayerState, 'hand' | 'deck'>
  readonly faction: FactionId
  readonly reducedMotion?: boolean
  readonly onClose: () => void
  readonly onRules: () => void
}

const Arrow = () => (
  <svg className={styles.arrow} viewBox="0 0 60 80" aria-hidden="true">
    <path d="M14 74 C 2 46, 14 22, 42 14" />
    <path d="M28 5 L 44 13 L 33 28" />
  </svg>
)

/** La mesa en pequeño: tres filas, con la tuya en dorado y la del rival en rojo, como en la partida. */
const Field = () => <span className={styles.field}>{Array.from({ length: 12 }, (_, index) => <i key={index} />)}</span>

/**
 * Lo que se ve la primera vez que se abre una partida. Antes salían las reglas
 * enteras: 503 palabras, sin un dibujo y con el botón fuera de la pantalla.
 * Ahora son los tres gestos de un turno, y lo demás lo enseña la partida guiada
 * sobre la marcha. Las reglas completas siguen en el botón «?».
 */
export function FirstSteps({ player, faction, reducedMotion = false, onClose, onRules }: FirstStepsProps) {
  const closeRef = useGuideDialog(onClose)
  const { source, creature, foe, extra } = firstStepsCast(player, faction)
  return (
    <div className={styles.backdrop}>
      <section className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="first-steps-title" data-still={reducedMotion || undefined}
        style={{ '--tint': FACTION_BY_ID[faction].accentColor } as CSSProperties}>
        <header className={styles.head}>
          <small>Tu primera crónica</small>
          <h2 id="first-steps-title">Tu turno, en tres gestos</h2>
        </header>
        <ol className={styles.steps}>
          <li>
            <div className={styles.stage} data-scene="source" aria-hidden="true">
              <span className={styles.gauge} style={{ backgroundImage: `url(${withBase('/assets/interface/reserva-esencia-v1.webp')})` }}>
                <img src={withBase(`/assets/essences/${faction}.webp`)} alt="" />
                <span><b>0</b><b>1</b></span>
              </span>
              <Arrow />
              <span className={styles.held} data-place="left"><Card card={creature} size="thumbnail" reducedMotion /></span>
              <span className={styles.held} data-place="right"><Card card={extra} size="thumbnail" reducedMotion /></span>
              <span className={styles.held} data-lead="true"><Card card={source} size="thumbnail" reducedMotion /></span>
            </div>
            <h3>Pon una fuente</h3>
            <p>Una por turno. Da la Esencia que paga tus cartas.</p>
          </li>
          <li>
            <div className={styles.stage} data-scene="creature" aria-hidden="true">
              <Field />
              <Arrow />
              <span className={styles.ring} />
              <span className={styles.summoned}><Card card={creature} size="thumbnail" reducedMotion /></span>
            </div>
            <h3>Saca una criatura</h3>
            <p>En tu fila dorada. Casi todas esperan un turno para actuar.</p>
          </li>
          <li>
            <div className={styles.stage} data-scene="attack" aria-hidden="true">
              <Field />
              <span className={styles.foe}><Card card={foe} size="thumbnail" reducedMotion /></span>
              <Arrow />
              <span className={styles.fighter}><Card card={creature} size="thumbnail" reducedMotion /></span>
              <b className={styles.wound}>−{creature.attack}</b>
            </div>
            <h3>Ataca</h3>
            <p>Pulsa tu criatura y luego la rival. Verás el resultado antes de golpear.</p>
          </li>
        </ol>
        <footer className={styles.foot}>
          <p><span aria-hidden="true">♥</span> Gana quien deje sin Vida al rival. Las reglas completas están siempre en el botón «?».</p>
          <div>
            <button className={styles.rules} type="button" onClick={onRules}>Ver todas las reglas</button>
            <button ref={closeRef} className={styles.go} type="button" onClick={onClose}>Entendido, a jugar</button>
          </div>
        </footer>
      </section>
    </div>
  )
}
