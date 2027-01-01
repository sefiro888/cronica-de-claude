import { useEffect, useRef, useState } from 'react'
import { usePreferences } from '../store/preferences'
import { CARD_GLOSSARY } from './GlossaryText'
import { KeywordGlyph, keywordIdentity, keywordStyle } from './keywordIdentity'
import { KEYWORD_MATCHUPS } from './keywordMatchups'
import styles from './GlossaryPanel.module.css'
import { GlossaryAnimation, hasGlossaryAnimation } from './GlossaryAnimation'

export interface GlossaryPanelProps {
  readonly onClose: () => void
}

/** Se busca sin tildes ni mayúsculas: nadie escribe «Empellón» con ellas en mitad de una partida. */
const plain = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es')

const ENTRIES = [...CARD_GLOSSARY].sort((a, b) => a.label.localeCompare(b.label, 'es'))
  .map((entry) => ({ entry, name: plain(`${entry.label} ${entry.terms.join(' ')}`), text: plain(entry.definition) }))

/**
 * Glosario completo, siempre a mano: los tooltips de GlossaryText solo
 * aparecen si el término figura en el texto de la carta seleccionada en ese
 * momento. Este panel lista los mismos términos sin depender de qué carta
 * tengas a la vista. Compartido entre la partida (BattlePage) y la Galería.
 *
 * Lleva buscador porque pasan de noventa: recorrerlos a mano eran nueve
 * pantallas. Lo que coincide en el nombre va antes que lo que solo lo menciona.
 */
export function GlossaryPanel({ onClose }: GlossaryPanelProps) {
  const searchRef = useRef<HTMLInputElement>(null)
  const seenKeywords = usePreferences((s) => s.seenKeywords)
  const [query, setQuery] = useState('')

  useEffect(() => {
    searchRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const wanted = plain(query.trim())
  const found = wanted
    ? [...ENTRIES.filter(({ name }) => name.includes(wanted)), ...ENTRIES.filter(({ name, text }) => !name.includes(wanted) && text.includes(wanted))]
    : ENTRIES
  const matchups = KEYWORD_MATCHUPS.filter((item) => plain(`${item.combo} ${item.detail}`).includes(wanted))

  return (
    <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="glossary-title">
        <header className={styles.head}>
          <div>
            <small>Consulta rápida</small>
            <h2 id="glossary-title">Glosario de términos</h2>
          </div>
          <input ref={searchRef} className={styles.search} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder="Busca: escudo, robar, Coraza…" aria-label="Buscar en el glosario" autoComplete="off" spellCheck={false} />
          <button className={styles.close} type="button" onClick={onClose} aria-label="Cerrar glosario">×</button>
        </header>
        {/* Términos y combinaciones se desplazan juntos: cada uno por su lado, las combinaciones
            se quedaban con todo el alto y de la lista solo asomaban 20 px. */}
        <div className={styles.scroll}>
          <dl className={styles.list}>
            {found.map(({ entry }) => (
              <div key={entry.id} className={styles.entry} style={keywordStyle(entry.id)} data-animated={hasGlossaryAnimation(entry.id) || undefined}>
                <dt>
                  <KeywordGlyph glyph={keywordIdentity(entry.id).glyph} className={styles.glyph!} />
                  {entry.label}
                  {seenKeywords.includes(entry.id) && (
                    <span className={styles.seen}>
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
          {found.length === 0 && <p className={styles.empty}>Nada con «{query.trim()}». Prueba con otra palabra, o con parte de ella.</p>}
          {matchups.length > 0 && (
            <section className={styles.pairs} aria-label="Sinergias y contrarrestos">
              <h3 className={styles.matchupsTitle}>Sinergias y contrarrestos</h3>
              <ul className={styles.matchups}>
                {matchups.map((item) => (
                  <li key={item.combo}>
                    <strong>{item.combo}</strong>
                    <span>{item.detail}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </section>
    </div>
  )
}
