import type { CSSProperties } from 'react'
import { FACTION_BY_ID, type CardDefinition } from '../game'
import { FACTION_LABELS, RARITY_LABELS } from '../utils/cardLabels'
import { withBase } from '../utils/assets'
import { essenceArt } from '../utils/essences'
import { RarityGem } from './RarityGem'
import styles from './LockedCard.module.css'

/**
 * Carta por descubrir: su silueta, un «?», la rareza y el número. El nombre no
 * se dice, para que abrir un sobre siga siendo una sorpresa.
 */
export function LockedCard({ card, onSelect, className }: { card: CardDefinition; onSelect?: () => void; className?: string }) {
  const label = `Carta por descubrir de ${FACTION_LABELS[card.faction]}, ${RARITY_LABELS[card.rarity]}, número ${card.collectorNumber}`
  const content = (
    <>
      <img className={styles.shape} src={withBase(card.art.webp)} alt="" loading="lazy" decoding="async" draggable={false} />
      <span className={styles.veil} />
      <img className={styles.essence} src={withBase(essenceArt(card.faction))} alt="" loading="lazy" decoding="async" draggable={false} />
      <span className={styles.mark}>?</span>
      <span className={styles.foot}><RarityGem rarity={card.rarity} compact /> N.º {String(card.collectorNumber).padStart(3, '0')}</span>
    </>
  )
  const props = {
    className: [styles.locked, className].filter(Boolean).join(' '),
    style: { '--accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties,
    'data-testid': 'carta-bloqueada', 'data-rarity': card.rarity, 'aria-label': label,
  }
  return onSelect
    ? <button type="button" {...props} onClick={onSelect}>{content}</button>
    : <div role="img" {...props}>{content}</div>
}
