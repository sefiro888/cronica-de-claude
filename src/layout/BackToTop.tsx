import { useEffect, useRef, useState } from 'react'
import { usePreferences } from '../store/preferences'
import styles from './BackToTop.module.css'

/** Botón para volver arriba. Aparece al bajar más de una pantalla, en todas las páginas del menú. */
export function BackToTop() {
  const start = useRef<HTMLSpanElement>(null)
  const [away, setAway] = useState(false)
  const calm = usePreferences((state) => state.reducedMotion)
  // Se vigila una marca puesta al principio de la página en vez de escuchar cada desplazamiento.
  useEffect(() => {
    if (!start.current || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(([mark]) => setAway(!mark!.isIntersecting))
    observer.observe(start.current)
    return () => observer.disconnect()
  }, [])
  return (
    <>
      <span ref={start} className={styles.start} aria-hidden="true" />
      {away && (
        <button type="button" className={styles.up} onClick={() => window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7" /></svg>Arriba
        </button>
      )}
    </>
  )
}
