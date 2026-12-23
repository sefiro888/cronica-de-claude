import type { BattlePlan } from '../../battle/orders'
import styles from './OrdersDock.module.css'

/**
 * Órdenes de un golpe (F11 y F17): los ataques que no tienen duda y el plan
 * de turno. Con un plan abierto la mesa es un ensayo, así que el panel cambia
 * entero: es la única señal de que lo que se ve todavía no ha pasado.
 */
export function OrdersDock({ plan, sureCount, canPlan, onSure, onOpen, onRun, onUndo, onCancel }: {
  readonly plan?: BattlePlan
  readonly sureCount: number
  readonly canPlan: boolean
  readonly onSure: () => void
  readonly onOpen: () => void
  readonly onRun: () => void
  readonly onUndo: () => void
  readonly onCancel: () => void
}) {
  if (plan) {
    const count = plan.orders.length
    return (
      <section className={styles.plan} aria-label="Plan de turno">
        <p role="status"><strong>Plan de turno</strong>{count === 0 ? 'Mueve y ataca: nada es definitivo.' : `${count} ${count === 1 ? 'orden preparada' : 'órdenes preparadas'}`}</p>
        <button type="button" className={styles.run} onClick={onRun} disabled={count === 0}>Ejecutar plan</button>
        <div className={styles.pair}>
          <button type="button" onClick={onUndo} disabled={count === 0}>Quitar última</button>
          <button type="button" onClick={onCancel}>Cancelar</button>
        </div>
      </section>
    )
  }
  if (!canPlan && sureCount === 0) return null
  return (
    <div className={styles.pair}>
      {sureCount > 0 && (
        <button type="button" className={styles.sure} onClick={onSure}
          title="Hace seguidos los ataques que no piden decidir nada: los que destruyen sin recibir daño y los que van al Nexo sin otro objetivo a mano.">
          {sureCount === 1 ? '1 ataque claro' : `${sureCount} ataques claros`}
        </button>
      )}
      {canPlan && (
        <button type="button" onClick={onOpen} title="Ensaya movimientos y ataques sobre la mesa y ejecútalos todos a la vez cuando te convenza.">Planear</button>
      )}
    </div>
  )
}
