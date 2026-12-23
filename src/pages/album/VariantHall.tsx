import type { CSSProperties } from 'react'
import { CARD_BY_ID, FACTION_BY_ID, type CardDefinition } from '../../game'
import { ART_VARIANTS, artVariantPath } from '../../presentation/artVariants'
import { CRAFT_COST, isCardDiscovered, useCollection } from '../../store/collection'
import { withBase } from '../../utils/assets'
import { useRail } from './useRail'
import hall from './LegendHall.module.css'
import styles from './VariantHall.module.css'

/**
 * Láminas alternativas: la otra ilustración de una carta, colgada en su marco
 * de madera. Las que faltan se ven veladas, con lo que cuesta descubrirlas.
 */
export function VariantHall({ onOpen }: { readonly onOpen: (card: CardDefinition, discovered: boolean) => void }) {
  const owned = useCollection((state) => state.owned)
  const variants = useCollection((state) => state.artVariants)
  const { rail, edges, measure, walk } = useRail()

  return (
    <section className={hall.hall} aria-labelledby="sala-laminas">
      <header className={hall.header}>
        <div>
          <h2 id="sala-laminas">Láminas alternativas</h2>
          <p>Otra mirada a cartas que ya conoces. Se descubren con Esquirlas y visten la carta en todo el juego.</p>
        </div>
        <p className={hall.tally}><strong>{Object.keys(variants).length}</strong> de {ART_VARIANTS.length} conseguidas</p>
        <div className={hall.arrows}>
          <button type="button" onClick={() => walk(-1)} disabled={edges.start} aria-label="Láminas anteriores">‹</button>
          <button type="button" onClick={() => walk(1)} disabled={edges.end} aria-label="Láminas siguientes">›</button>
        </div>
      </header>
      <ul className={hall.rail} ref={rail} onScroll={measure} data-start={edges.start || undefined} data-end={edges.end || undefined}>
        {ART_VARIANTS.map(({ cardId, title }) => {
          const card = CARD_BY_ID[cardId]
          if (!card) return null
          const got = cardId in variants
          const discovered = isCardDiscovered(cardId, owned)
          const status = got ? (variants[cardId] ? 'En uso' : 'Guardada') : discovered ? `${CRAFT_COST[card.rarity]} Esquirlas` : 'Descubre antes la carta'
          return (
            <li key={cardId} style={{ '--accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties}>
              <button type="button" className={styles.piece} data-got={got || undefined} onClick={() => onOpen(card, discovered)}
                aria-label={`«${title}», lámina alternativa de ${discovered ? card.name : 'una carta por descubrir'}. ${status}`}>
                <span className={styles.canvas}><img src={withBase(artVariantPath(cardId))} alt="" loading="lazy" decoding="async" draggable={false} /></span>
                <span className={styles.label}>
                  <strong>{title}</strong>
                  <em>{discovered ? card.name.split(' · ')[0] : 'Carta por descubrir'}</em>
                  <small data-on={variants[cardId] || undefined}>{status}</small>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
