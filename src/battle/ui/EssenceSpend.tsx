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
