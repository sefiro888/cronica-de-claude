import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { CARD_BY_ID, FACTION_BY_ID, type CardDefinition } from '../../game'
import { FullArtwork } from '../../components/FullArtwork'
import { COLLECTIBLE_CARDS, isCardDiscovered, useCollection } from '../../store/collection'
import { SHOWCASE_SIZE, useKeepsakes } from '../../store/keepsakes'
import { miniArt } from '../../utils/assets'
import styles from './Showcase.module.css'

/** Tu vitrina (G14): las seis cartas preferidas, grandes y con su luz, abriendo el Álbum. */
export function Showcase({ onOpen }: { readonly onOpen: (card: CardDefinition) => void }) {
  const chosen = useKeepsakes((state) => state.showcase)
  const [picking, setPicking] = useState(false)
  const cards = chosen.flatMap((id) => CARD_BY_ID[id] ?? [])
  return (
    <section className={styles.showcase} aria-labelledby="mi-vitrina" data-testid="vitrina" data-empty={!cards.length || undefined}>
      <header>
        <h2 id="mi-vitrina">Tu vitrina</h2>
        {!cards.length && <p>Elige tus {SHOWCASE_SIZE} cartas preferidas y ábrelas siempre las primeras.</p>}
        <button type="button" onClick={() => setPicking(true)}>{cards.length ? 'Cambiar' : 'Elegir mis cartas'}</button>
      </header>
      {cards.length > 0 && (
        <ul>
          {cards.map((card) => (
            <li key={card.id} style={{ '--accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties}>
              <button type="button" onClick={() => onOpen(card)} aria-label={`Ver la ficha de ${card.name}`}>
                <span className={styles.glass}><FullArtwork card={card} /></span>
                <strong>{card.name.split(' · ')[0]}</strong>
              </button>
            </li>
          ))}
        </ul>
      )}
      {picking && <ShowcasePicker onClose={() => setPicking(false)} />}
    </section>
  )
}

const SHOWN = 72

function ShowcasePicker({ onClose }: { readonly onClose: () => void }) {
  const owned = useCollection((state) => state.owned)
  const chosen = useKeepsakes((state) => state.showcase)
  const toggle = useKeepsakes((state) => state.toggleShowcase)
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    search.current?.focus()
    return () => { if (previous instanceof HTMLElement) previous.focus() }
  }, [])
  const text = query.trim().toLocaleLowerCase('es')
  const cards = useMemo(() => COLLECTIBLE_CARDS.filter((card) => isCardDiscovered(card.id, owned)
    && (!text || `${card.name} ${card.subtype ?? ''} ${FACTION_BY_ID[card.faction].name}`.toLocaleLowerCase('es').includes(text))), [owned, text])
  const full = chosen.length >= SHOWCASE_SIZE
  return (
    <div className={styles.picker} role="dialog" aria-modal="true" aria-label="Elegir las cartas de tu vitrina"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } }}>
      <div>
        <header>
          <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Busca por nombre, clase o pueblo…" aria-label="Buscar entre tus cartas" />
          <span role="status">{chosen.length} de {SHOWCASE_SIZE}</span>
          <button type="button" onClick={onClose}>Listo</button>
        </header>
        <ul>
          {[...cards].sort((a, b) => Number(chosen.includes(b.id)) - Number(chosen.includes(a.id))).slice(0, SHOWN).map((card) => (
            <li key={card.id}>
              <button type="button" aria-pressed={chosen.includes(card.id)} disabled={full && !chosen.includes(card.id)} onClick={() => toggle(card.id)}>
                <img src={miniArt(card.art.webp)} alt="" loading="lazy" decoding="async" />{card.name.split(' · ')[0]}
              </button>
            </li>
          ))}
        </ul>
        {cards.length > SHOWN && <p>Hay {cards.length - SHOWN} más: escribe para encontrarlas.</p>}
        {cards.length === 0 && <p>Ninguna de tus cartas se llama así.</p>}
      </div>
    </div>
  )
}
