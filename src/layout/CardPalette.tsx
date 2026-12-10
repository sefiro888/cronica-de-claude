import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CARDS } from '../game'
import { FACTION_LABELS, TYPE_LABELS } from '../utils/cardLabels'
import styles from './CardPalette.module.css'

const normalize = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es')

/** Cartas cuyo nombre contiene el texto (sin tildes), las que empiezan por él primero. */
export const searchCards = (query: string, limit = 8) => {
  const needle = normalize(query.trim())
  if (!needle) return []
  return CARDS
    .filter((card) => normalize(card.name).includes(needle))
    .sort((a, b) => Number(!normalize(a.name).startsWith(needle)) - Number(!normalize(b.name).startsWith(needle)) || a.name.localeCompare(b.name, 'es'))
    .slice(0, limit)
}

/**
 * Mejora 80 · paleta de órdenes: Ctrl+K (o Cmd+K) abre un buscador de cartas
 * por nombre desde cualquier pantalla de menú; Intro abre la carta en la
 * Galería. No se monta en la batalla para no sacar a nadie de una partida.
 */
export function CardPalette() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const results = useMemo(() => searchCards(query), [query])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((current) => !current)
        setQuery('')
        setActive(0)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (open) input.current?.focus()
  }, [open])

  if (!open) return null
  const choose = (cardId: string) => {
    setOpen(false)
    navigate(`/gallery?carta=${encodeURIComponent(cardId)}`)
  }
  return (
    <div className={styles.backdrop} onClick={() => setOpen(false)}>
      <div className={styles.palette} role="dialog" aria-label="Buscar carta" onClick={(event) => event.stopPropagation()}>
        <input
          ref={input}
          className={styles.input}
          value={query}
          placeholder="Busca una carta por nombre…"
          aria-label="Buscar carta por nombre"
          onChange={(event) => { setQuery(event.target.value); setActive(0) }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false)
            if (event.key === 'ArrowDown') { event.preventDefault(); setActive((index) => Math.min(results.length - 1, index + 1)) }
            if (event.key === 'ArrowUp') { event.preventDefault(); setActive((index) => Math.max(0, index - 1)) }
            if (event.key === 'Enter' && results[active]) choose(results[active].id)
          }}
        />
        {query.trim() && (
          <ul className={styles.results} role="listbox">
            {results.length === 0 && <li className={styles.empty}>Ninguna carta se llama así.</li>}
            {results.map((card, index) => (
              <li key={card.id} role="option" aria-selected={index === active}>
                <button type="button" data-active={index === active || undefined} onMouseEnter={() => setActive(index)} onClick={() => choose(card.id)}>
                  <strong>{card.name}</strong>
                  <small>{TYPE_LABELS[card.type]} · {FACTION_LABELS[card.faction]}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className={styles.hint}>Intro abre la carta · Esc cierra · Ctrl+K desde cualquier menú</p>
      </div>
    </div>
  )
}
