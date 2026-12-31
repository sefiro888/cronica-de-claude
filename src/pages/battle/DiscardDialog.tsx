import { useEffect, useMemo } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, type PlayerState } from '../../game'
import { miniArt } from '../../utils/assets'
import styles from '../BattlePage.module.css'

interface DiscardDialogProps {
  owner: PlayerState
  mine: boolean
  onClose: () => void
  onInspect: (cardId: string) => void
}

/** El descarte es información pública; se agrupan copias para leerlo de un vistazo. */
export function DiscardDialog({ owner, mine, onClose, onInspect }: DiscardDialogProps) {
  const cards = useMemo(() => {
    const counts = new Map<string, number>()
    for (const instance of owner.discard) counts.set(instance.cardId, (counts.get(instance.cardId) ?? 0) + 1)
    return [...counts].map(([cardId, count]) => ({ card: CARD_BY_ID[cardId], cardId, count }))
      .sort((a, b) => (a.card?.name ?? a.cardId).localeCompare(b.card?.name ?? b.cardId, 'es'))
  }, [owner.discard])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className={styles.resultBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className={styles.discardDialog} role="dialog" aria-modal="true" aria-labelledby="discard-title">
        <div className={styles.discardHeading}>
          <div>
            <small>CARTAS CAÍDAS</small>
            <h2 id="discard-title">{mine ? 'Tu descarte' : 'Descarte rival'} <span>· {owner.discard.length}</span></h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar descarte">×</button>
        </div>
        {cards.length === 0 ? <p className={styles.discardEmpty}>Todavía no hay cartas en el descarte.</p> : (
          <div className={styles.discardCards}>
            {cards.map(({ card, cardId, count }) => (
              <button key={cardId} type="button" className={styles.discardCard}
                onClick={() => { onClose(); onInspect(cardId) }}
                aria-label={`Inspeccionar ${card?.name ?? cardId}, ${count} ${count === 1 ? 'copia' : 'copias'}`}>
                {card && <img src={miniArt(card.art.webp)} alt="" loading="lazy" />}
                <span><strong>{card?.name ?? cardId}</strong><small>{card?.type === 'mana' ? 'Fuente' : card?.type === 'unit' ? 'Unidad' : card?.type === 'instant' ? 'Hechizo' : 'Carta'}</small></span>
                <b>×{count}</b>
              </button>
            ))}
          </div>
        )}
        <p className={styles.discardFootnote}>El descarte es público. Selecciona una carta para verla ampliada.</p>
      </section>
    </div>
  )
}
