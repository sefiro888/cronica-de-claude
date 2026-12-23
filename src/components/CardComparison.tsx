import { CARD_BY_ID, type CardDefinition } from '../game'
import { FACTION_LABELS, KEYWORD_LABELS, RARITY_LABELS, TYPE_LABELS, totalCost } from '../utils/cardLabels'
import { withBase } from '../utils/assets'
import { GlossaryText } from './GlossaryText'
import styles from './CardComparison.module.css'

interface Row {
  readonly label: string
  readonly value: (card: CardDefinition) => number | undefined
  /** En el coste gana el número más bajo; en lo demás, el más alto. */
  readonly lowerWins?: boolean
}

const ROWS: readonly Row[] = [
  { label: 'Coste', value: (card) => totalCost(card.cost.generic, card.cost.colored), lowerWins: true },
  { label: 'Ataque', value: (card) => card.attack },
  { label: 'Vida', value: (card) => card.health },
  { label: 'Resistencia', value: (card) => card.resistance },
  { label: 'Alcance', value: (card) => card.range },
  { label: 'Movimiento', value: (card) => card.movement },
]

/** Dos cartas cara a cara: cada cifra marca cuál de las dos sale ganando. */
export function CardComparison({ ids }: { ids: readonly string[] }) {
  const cards = ids.flatMap((id) => CARD_BY_ID[id] ?? [])
  if (cards.length === 0) return null
  const rows = ROWS.filter((row) => cards.some((card) => row.value(card) !== undefined))
  const isBest = (row: Row, card: CardDefinition): boolean => {
    const other = cards.find((candidate) => candidate !== card)
    const mine = row.value(card)
    const theirs = other && row.value(other)
    return mine !== undefined && theirs !== undefined && (row.lowerWins ? mine < theirs : mine > theirs)
  }
  return (
    <div className={styles.table} data-testid="comparador">
      {cards.map((card) => (
        <article key={card.id} className={styles.card}>
          <img src={withBase(card.art.webp)} alt="" />
          <div>
            <h3>{card.name}</h3>
            <p className={styles.kind}>{TYPE_LABELS[card.type]} · {FACTION_LABELS[card.faction]} · {RARITY_LABELS[card.rarity]}</p>
            <dl>
              {rows.map((row) => (
                <div key={row.label} data-best={isBest(row, card) || undefined}>
                  <dt>{row.label}</dt>
                  <dd>{row.value(card) ?? '—'}</dd>
                </div>
              ))}
            </dl>
            {card.keywords.length > 0 && <p className={styles.kind}>{card.keywords.map((keyword) => KEYWORD_LABELS[keyword]).join(' · ')}</p>}
            <p><GlossaryText text={card.rules} /></p>
          </div>
        </article>
      ))}
    </div>
  )
}
