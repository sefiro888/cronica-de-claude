import { useMemo, type CSSProperties } from 'react'
import { CARD_BY_ID, FACTION_BY_ID, REFILL_HAND_SIZE, type FactionId } from '../../game'
import { FactionSigil } from '../../components/FactionSigil'
import { activeBack } from '../../progress/cardBacks'
import { useProgress } from '../../progress/store'
import { useCollection } from '../../store/collection'
import { withBase } from '../../utils/assets'
import styles from './FreshHand.module.css'

/**
 * Quien se queda sin cartas que usar, o empieza el turno con una o dos, rehace la mano hasta diez. Se anuncia junto a su lado de
 * la mesa con el abanico que se está repartiendo: cada carta que sale del mazo
 * se va de aquí, así que se ve de un vistazo cuántas quedan por llegar.
 */
export function FreshHand({ mine, total, left, faction, reducedMotion }: {
  readonly mine: boolean
  readonly total: number
  readonly left: number
  readonly faction: FactionId
  readonly reducedMotion: boolean
}) {
  const chosen = activeBack(useProgress((state) => state.backId), useCollection((state) => state.claimed))?.image
  const essence = useMemo(() => Object.values(CARD_BY_ID).find((card) => card.faction === faction && card.type === 'mana')?.art.webp, [faction])
  // El dorso elegido es cosa del jugador; el rival enseña el de su facción.
  const back = mine && chosen ? chosen : undefined
  return <div className={styles.fresh} data-side={mine ? 'own' : 'rival'} data-still={reducedMotion || undefined} role="status" data-testid="mano-nueva"
    style={{ '--accent': FACTION_BY_ID[faction].accentColor } as CSSProperties}>
    <span className={styles.fan} aria-hidden="true">
      {Array.from({ length: total }, (_, index) => <span key={index} className={styles.slot} data-dealt={index >= left || undefined}
        style={{ '--at': index - (total - 1) / 2, '--late': `${index * 28}ms` } as CSSProperties}>
        <span className={styles.back}>
          {back ? <img src={withBase(back)} alt="" /> : <>
            {essence && <img src={withBase(essence)} alt="" />}
            <i><FactionSigil faction={faction} decorative size="medium" /></i>
          </>}
        </span>
      </span>)}
    </span>
    <span className={styles.copy}>
      <strong>Mano nueva</strong>
      {/* Menos de diez: aún conservaba una o dos y la mano solo se completa. */}
      <small>{total < REFILL_HAND_SIZE
        ? mine ? `Te quedaban muy pocas cartas que usar: robas ${total}` : `Al rival le quedaban muy pocas cartas que usar y roba ${total}`
        : mine ? `Te has quedado sin cartas que usar: robas ${total}` : `El rival se queda sin cartas que usar y roba ${total}`}</small>
    </span>
  </div>
}
