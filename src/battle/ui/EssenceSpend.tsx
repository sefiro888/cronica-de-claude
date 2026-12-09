import { useState } from 'react'
import styles from './EssenceSpend.module.css'

/**
 * Coste pagado visible (V79): al gastar Esencia sale un «−N» que flota y se
 * apaga junto al contador. Se compara con el valor anterior durante el
 * render (estado derivado), sin efectos: así no hay un fotograma de retraso.
 */
export function EssenceSpend({ available }: { available: number }) {
  const [previous, setPrevious] = useState(available)
  const [spent, setSpent] = useState<{ amount: number; key: number } | null>(null)
  if (available !== previous) {
    if (available < previous) setSpent({ amount: previous - available, key: (spent?.key ?? 0) + 1 })
    setPrevious(available)
  }
  if (!spent) return null
  return (
    <span key={spent.key} className={styles.spend} aria-hidden="true" onAnimationEnd={() => setSpent(null)}>
      −{spent.amount}
    </span>
  )
}

/**
 * Fuente jugada visible (V8): al sumar una fuente a la reserva, una chispa
 * vuela desde la mano (abajo, al centro de la pantalla) hasta el contador.
 */
export function EssenceGain({ total }: { total: number }) {
  const [previous, setPrevious] = useState(total)
  const [spark, setSpark] = useState<number | null>(null)
  if (total !== previous) {
    if (total > previous) setSpark((spark ?? 0) + 1)
    setPrevious(total)
  }
  if (spark === null) return null
  return <span key={spark} className={styles.spark} aria-hidden="true" onAnimationEnd={() => setSpark(null)} />
}
