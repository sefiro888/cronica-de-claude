import type { CSSProperties } from 'react'
import { FACTION_LABELS } from '../../components'
import { FACTION_BY_ID, LEGEND_CARDS, legendEpithet, type CardDefinition } from '../../game'
import { isCardDiscovered } from '../../store/collection'
import { withBase } from '../../utils/assets'
import { essenceArt } from '../../utils/essences'
import { legendArt } from './legendArt'
import { useRail } from './useRail'
import styles from './LegendHall.module.css'

/**
 * Sala de las Leyendas: una hornacina por pueblo con su mítica más grande.
 * La que falta se queda a contraluz y sin nombre, para no destriparla.
 */
export function LegendHall({ owned, onOpen }: {
  readonly owned: Parameters<typeof isCardDiscovered>[1]
  readonly onOpen: (card: CardDefinition, discovered: boolean) => void
}) {
  const { rail, edges, measure, walk } = useRail()
  const found = LEGEND_CARDS.filter((card) => isCardDiscovered(card.id, owned)).length

  return (
    <section className={styles.hall} aria-labelledby="sala-leyendas">
      <header className={styles.header}>
        <div>
          <h2 id="sala-leyendas">Sala de las Leyendas</h2>
          <p>Cada pueblo tiene una figura de la que se sigue hablando cuando se apaga el fuego.</p>
        </div>
        <p className={styles.tally}><strong>{found}</strong> de {LEGEND_CARDS.length} halladas</p>
        <div className={styles.arrows}>
          <button type="button" onClick={() => walk(-1)} disabled={edges.start} aria-label="Leyendas anteriores">‹</button>
          <button type="button" onClick={() => walk(1)} disabled={edges.end} aria-label="Leyendas siguientes">›</button>
        </div>
      </header>
      <ul className={styles.rail} ref={rail} onScroll={measure} data-start={edges.start || undefined} data-end={edges.end || undefined}>
        {LEGEND_CARDS.map((card) => {
          const discovered = isCardDiscovered(card.id, owned)
          return (
            <li key={card.id} style={{ '--accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties}>
              <button
                type="button"
                className={styles.niche}
                data-found={discovered || undefined}
                aria-label={discovered
                  ? `${card.name}, leyenda de ${FACTION_LABELS[card.faction]}: ${legendEpithet(card)}`
                  : `Leyenda de ${FACTION_LABELS[card.faction]}, por descubrir`}
                onClick={() => onOpen(card, discovered)}
              >
                <span className={styles.arch}>
                  <img className={styles.figure} src={legendArt(card)} alt="" loading="lazy" decoding="async" draggable={false} />
                  <span className={styles.light} />
                  <img className={styles.essence} src={withBase(essenceArt(card.faction))} alt="" loading="lazy" decoding="async" draggable={false} />
                </span>
                <span className={styles.plaque}>
                  <small>{FACTION_LABELS[card.faction]}</small>
                  <strong>{discovered ? card.name.split(' · ')[0] : 'Por descubrir'}</strong>
                  <em>{discovered ? legendEpithet(card) : 'Su nombre aún no se pronuncia'}</em>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
