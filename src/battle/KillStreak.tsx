import { useEffect, useRef, useState } from 'react'
import type { AnimationEvent } from '../game'
import styles from './KillStreak.module.css'

/**
 * Bajas separadas por menos de esto cuentan como una misma racha. Con el ritmo
 * normal la cinemática de cada duelo separa dos remates unos 2–3 s.
 */
const STREAK_WINDOW_MS = 4000
const LABELS = ['', '', '¡Doble baja!', '¡Triple baja!', '¡Masacre!']

/**
 * Baja múltiple encadenada (V34): si caen varias unidades seguidas (un
 * hechizo de área, una cadena de remates), un rótulo lo celebra. Se cuenta
 * con el reloj y no con el turno para que dos bajas aisladas no sumen.
 */
export function KillStreak({ event, reducedMotion = false }: { event?: AnimationEvent; reducedMotion?: boolean }) {
  const streak = useRef({ count: 0, last: 0 })
  const [shown, setShown] = useState<{ key: string; count: number } | null>(null)
  useEffect(() => {
    if (event?.type !== 'destroy') return undefined
    const now = performance.now()
    const run = streak.current
    run.count = now - run.last < STREAK_WINDOW_MS ? run.count + 1 : 1
    run.last = now
    if (run.count < 2) return undefined
    const count = run.count
    const show = window.setTimeout(() => setShown({ key: event.id, count }), 0)
    const hide = window.setTimeout(() => setShown((current) => current?.key === event.id ? null : current), 1700)
    return () => { window.clearTimeout(show); window.clearTimeout(hide) }
  }, [event])
  if (!shown) return null
  return (
    <div key={shown.key} className={styles.streak} data-reduced-motion={reducedMotion || undefined} role="status">
      {LABELS[Math.min(shown.count, LABELS.length - 1)]}
    </div>
  )
}
