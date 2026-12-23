import { useEffect, useRef } from 'react'
import { usePreferences } from '../store/preferences'
import { CARD_GLOSSARY } from './GlossaryText'
import styles from './GlossaryPanel.module.css'
import { GlossaryAnimation, hasGlossaryAnimation } from './GlossaryAnimation'

export interface GlossaryPanelProps {
  readonly onClose: () => void
}

/**
 * Glosario completo, siempre a mano: los tooltips de GlossaryText solo
 * aparecen si el término figura en el texto de la carta seleccionada en ese
 * momento. Este panel lista los mismos términos sin depender de qué carta
 * tengas a la vista. Compartido entre la partida (BattlePage) y la Galería.
 */
const KEYWORD_MATCHUPS: readonly { combo: string; detail: string }[] = [
  { combo: 'Perforar ▸ Guardia / Armadura', detail: 'El daño sobrante tras derribar a un defensor con Guardia alcanza al Nexo.' },
  { combo: 'A distancia / Vuelo ▸ Terrestres', detail: 'Golpean sin recibir contraataque cuerpo a cuerpo salvo contra otro tirador o volador.' },
  { combo: 'Silencio ▸ Último aliento / Auras', detail: 'Anula habilidades pasivas y efectos al morir antes de rematar la pieza.' },
  { combo: 'Veneno / Quemadura ▸ Regeneración', detail: 'Los contadores de daño al inicio de turno desgastan piezas con mucha Vida o curación.' },
]

export function GlossaryPanel({ onClose }: GlossaryPanelProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const seenKeywords = usePreferences((s) => s.seenKeywords)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const sorted = [...CARD_GLOSSARY].sort((a, b) => a.label.localeCompare(b.label, 'es'))

  return (
    <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="glossary-title">
        <header className={styles.head}>
          <small>Consulta rápida</small>
          <h2 id="glossary-title">Glosario de términos</h2>
          <button ref={closeRef} className={styles.close} type="button" onClick={onClose} aria-label="Cerrar glosario">×</button>
        </header>
        <dl className={styles.list}>
          {sorted.map((entry) => (
            <div key={entry.id} className={styles.entry} data-animated={hasGlossaryAnimation(entry.id) || undefined}>
              <dt>
                {entry.label}
                {seenKeywords.includes(entry.id) && (
                  <span style={{ marginLeft: 8, fontSize: 10, padding: '2px 6px', borderRadius: 999, background: 'rgba(114, 212, 154, 0.16)', border: '1px solid rgba(114, 212, 154, 0.45)', color: '#9cf0be' }}>
                    ✓ Visto en partida
                  </span>
                )}
              </dt>
              <dd>
                <span>{entry.definition}</span>
                <GlossaryAnimation id={entry.id} />
              </dd>
            </div>
          ))}
        </dl>
        <section style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(239, 202, 119, 0.24)' }} aria-label="Sinergias y contrarrestos">
          <h3 style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--gold)' }}>Sinergias y contrarrestos</h3>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6, fontSize: 12 }}>
            {KEYWORD_MATCHUPS.map((item) => (
              <li key={item.combo} style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <strong style={{ color: 'var(--ivory)', display: 'block' }}>{item.combo}</strong>
                <span style={{ color: 'var(--muted)' }}>{item.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      </section>
    </div>
  )
}
