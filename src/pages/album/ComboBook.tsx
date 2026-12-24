import type { CSSProperties } from 'react'
import { FullArtwork } from '../../components/FullArtwork'
import { CARD_BY_ID, FACTION_BY_ID, type CardDefinition } from '../../game'
import { useKeepsakes } from '../../store/keepsakes'
import { comboDeed } from '../../utils/comboText'
import { useRail } from './useRail'
import hall from './LegendHall.module.css'
import styles from './ComboBook.module.css'

/** Cuaderno de combinaciones (G9): se escribe solo cuando dos o tres cartas hacen algo grande juntas. */
export function ComboBook({ onOpen }: { readonly onOpen: (card: CardDefinition) => void }) {
  const combos = useKeepsakes((state) => state.combos)
  const { rail, edges, measure, walk } = useRail()
  return (
    <section id="combinaciones" className={hall.hall} aria-labelledby="cuaderno-combinaciones" data-testid="combinaciones">
      <header className={hall.header}>
        <div>
          <h2 id="cuaderno-combinaciones">Cuaderno de combinaciones</h2>
          <p>{combos.length ? 'Cartas que juntas hicieron algo grande en un turno tuyo.' : 'Está en blanco. Se escribe solo: haz que dos o tres cartas se ayuden para dar un gran golpe en un mismo turno.'}</p>
        </div>
        {combos.length > 0 && <p className={hall.tally}><strong>{combos.length}</strong> {combos.length === 1 ? 'descubierta' : 'descubiertas'}</p>}
        {!(edges.start && edges.end) && (
          <div className={hall.arrows}>
            <button type="button" onClick={() => walk(-1)} disabled={edges.start} aria-label="Combinaciones anteriores">‹</button>
            <button type="button" onClick={() => walk(1)} disabled={edges.end} aria-label="Combinaciones siguientes">›</button>
          </div>
        )}
      </header>
      {combos.length > 0 && (
        <ul className={`${hall.rail} ${styles.rail}`} ref={rail} onScroll={measure} data-start={edges.start || undefined} data-end={edges.end || undefined}>
          {combos.map((combo) => {
            const cards = combo.cards.flatMap((id) => CARD_BY_ID[id] ?? [])
            return (
              <li key={combo.cards.join('+')} style={{ '--accent': FACTION_BY_ID[cards[0]!.faction].accentColor } as CSSProperties}>
                <div className={styles.scene} data-count={cards.length}>
                  {cards.map((card) => (
                    <button key={card.id} type="button" onClick={() => onOpen(card)} aria-label={`Ver la ficha de ${card.name}`}>
                      <FullArtwork card={card} />
                    </button>
                  ))}
                </div>
                <strong className={styles.deed}>{comboDeed(combo)}</strong>
                <p className={styles.names}>{cards.map((card) => card.name.split(' · ')[0]).join(' + ')}</p>
                <small className={styles.when}>Contra {combo.against}{combo.times > 1 ? ` · ${combo.times} veces` : ''}</small>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
