import type { ReactNode } from 'react'
import styles from '../SettingsPage.module.css'

/** Fila de Ajustes con interruptor: título, explicación y estado accesible. */
export function Toggle({ label, hint, pressed, onChange }: {
  readonly label: string
  readonly hint: ReactNode
  readonly pressed: boolean
  readonly onChange: (next: boolean) => void
}) {
  return (
    <div className={styles.toggleRow}>
      <span><strong>{label}</strong><small>{hint}</small></span>
      <button type="button" className={styles.toggle} data-on={pressed} onClick={() => onChange(!pressed)} aria-label={label} aria-pressed={pressed} />
    </div>
  )
}
