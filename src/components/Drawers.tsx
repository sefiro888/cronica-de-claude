import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { usePreferences } from '../store/preferences'
import styles from './Drawers.module.css'

export interface Drawer {
  /** También es su ancla: «/album#perfil» lo abre y baja hasta él. */
  readonly id: string
  readonly title: string
  readonly kicker?: string
  /** Qué guarda, sin tener que abrirlo: «27 de 30 halladas». */
  readonly note: ReactNode
  /** Pieza pequeña a la izquierda del rótulo. */
  readonly art?: ReactNode
  /** Pintura que llena la puerta: la hace alta. */
  readonly image?: string
  readonly tint?: string
  readonly children: ReactNode
}

/**
 * Apartados plegados: una fila de puertas y, debajo, lo que guarda la que se
 * abre. Solo una a la vez, para que la página no vuelva a crecer, y siempre
 * cerradas al entrar. Lo plegado no se monta, así que tampoco pesa.
 */
export function Drawers({ label, drawers }: { readonly label: string; readonly drawers: readonly Drawer[] }) {
  const { hash } = useLocation()
  const calm = usePreferences((state) => state.reducedMotion)
  const named = (anchor: string) => drawers.find(({ id }) => `#${id}` === anchor)?.id
  const [open, setOpen] = useState(() => named(hash))
  const [arrival, setArrival] = useState(hash)
  // Un enlace a un apartado estando ya en la página también lo abre.
  if (arrival !== hash) {
    setArrival(hash)
    if (named(hash)) setOpen(named(hash))
  }
  const row = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const pressed = useRef(false)
  const shown = drawers.find(({ id }) => id === open)

  // Si la fila está abajo, lo que se abre quedaría fuera de la ventana y parecería que no pasa nada.
  useEffect(() => {
    if (!pressed.current || !panel.current || !row.current) return
    pressed.current = false
    if (panel.current.getBoundingClientRect().top > window.innerHeight * 0.45) row.current.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' })
  }, [open, calm])

  return (
    <section ref={row} className={styles.drawers} aria-label={label} data-still={calm || undefined}>
      <ul className={styles.row} data-count={drawers.length} data-tall={drawers.some(({ image }) => image) || undefined}>
        {drawers.map(({ id, title, kicker, note, art, image, tint }) => (
          <li key={id}>
            <button type="button" className={styles.door} aria-expanded={id === open} aria-controls={id === open ? id : undefined}
              style={{ '--tint': tint ?? '#e9c46a' } as CSSProperties}
              onClick={() => { pressed.current = true; setOpen(id === open ? undefined : id) }}>
              {image && <span className={styles.scene} style={{ backgroundImage: `url(${image})` }} />}
              {art && <span className={styles.art}>{art}</span>}
              <span className={styles.text}>
                {kicker && <small>{kicker}</small>}
                <strong>{title}</strong>
                <span className={styles.note}>{note}</span>
              </span>
              <svg className={styles.chevron} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
            </button>
          </li>
        ))}
      </ul>
      {shown && (
        <div key={shown.id} ref={panel} id={shown.id} className={styles.panel} role="region" aria-label={shown.title} style={{ '--tint': shown.tint ?? '#e9c46a' } as CSSProperties}>
          {shown.children}
        </div>
      )}
    </section>
  )
}
