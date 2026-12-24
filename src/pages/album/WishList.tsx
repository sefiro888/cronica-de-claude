import type { CSSProperties } from 'react'
import { LockedCard } from '../../components/LockedCard'
import { CARD_BY_ID, FACTION_BY_ID, type CardDefinition } from '../../game'
import { CRAFT_COST, useCollection } from '../../store/collection'
import { useKeepsakes } from '../../store/keepsakes'
import { FACTION_LABELS, TYPE_LABELS } from '../../utils/cardLabels'
import styles from './WishList.module.css'

/** Lista de deseos (G10): las tres que buscas y cuánto te falta para forjarlas. */
export function WishList({ onOpen }: { readonly onOpen: (card: CardDefinition) => void }) {
  const wishes = useKeepsakes((state) => state.wishes)
  const shards = useCollection((state) => state.shards)
  const cards = wishes.flatMap((id) => CARD_BY_ID[id] ?? [])
  if (!cards.length) return null
  return (
    <section className={styles.wishes} aria-labelledby="lista-deseos" data-testid="lista-deseos">
      <h2 id="lista-deseos">Lo que buscas</h2>
      <ul>
        {cards.map((card) => {
          const cost = CRAFT_COST[card.rarity]
          const ready = shards >= cost
          return (
            <li key={card.id} data-ready={ready || undefined} style={{ '--accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties}>
              <LockedCard card={card} className={styles.card!} onSelect={() => onOpen(card)} />
              <div>
                <strong>{TYPE_LABELS[card.type]} de {FACTION_LABELS[card.faction]}</strong>
                <i aria-hidden="true"><b style={{ width: `${Math.min(100, (shards / cost) * 100)}%` }} /></i>
                <span>{ready ? 'Ya puedes forjarla' : `Te faltan ${cost - shards} Esquirlas`}</span>
                {ready && <button type="button" onClick={() => onOpen(card)}>Forjar por {cost}</button>}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
