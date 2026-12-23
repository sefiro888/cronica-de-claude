import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { FACTION_BY_ID, type FactionId } from '../../game'
import { FactionSigil } from '../../components/FactionSigil'
import { activeBack } from '../../progress/cardBacks'
import { useProgress } from '../../progress/store'
import { useCollection } from '../../store/collection'
import { withBase } from '../../utils/assets'
import styles from './CardsHome.module.css'

export interface CardHome {
  readonly id: string
  readonly art: string
  readonly box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
}

/** Lo que tarda la última carta en llegar: el mazo espera a tenerlas todas para barajar. */
export const homeDuration = (cards: number): number => (cards > 0 ? 620 + cards * 70 : 0)

/** Mide dónde están las cartas marcadas antes de que se cierre la mano inicial. */
export const cardsLeavingHand = (ids: readonly string[]): CardHome[] => ids.flatMap((id) => {
  const image = document.querySelector<HTMLImageElement>(`[data-mulligan-card="${id}"] img`)
  if (!image) return []
  const { left, top, width, height } = image.getBoundingClientRect()
  return [{ id, art: image.src, box: { left, top, width, height } }]
})

/**
 * F42 · las cartas que devuelves vuelan de la mano al mazo y se dan la vuelta por
 * el camino. Van por encima de todo y no se pueden tocar: la partida ya sigue.
 */
export function CardsHome({ cards, faction, onDone }: { cards: readonly CardHome[]; faction: FactionId; onDone: () => void }) {
  const holder = useRef<HTMLDivElement>(null)
  const back = activeBack(useProgress((state) => state.backId), useCollection((state) => state.claimed))?.image
  useLayoutEffect(() => {
    const stack = document.querySelector('[data-testid="battle-deck-dock"]')?.getBoundingClientRect()
    const target = stack ? { x: stack.left + stack.width / 2, y: stack.top + stack.height * 0.42 } : { x: window.innerWidth * 0.2, y: window.innerHeight * 0.7 }
    for (const [index, node] of [...(holder.current?.children ?? [])].entries()) {
      const { left, top, width, height } = cards[index]!.box
      const style = (node as HTMLElement).style
      style.setProperty('--dx', `${target.x - left - width / 2}px`)
      style.setProperty('--dy', `${target.y - top - height / 2}px`)
      style.setProperty('--shrink', String(90 / width))
    }
    const timer = window.setTimeout(onDone, homeDuration(cards.length) + 60)
    return () => window.clearTimeout(timer)
  }, [cards, onDone])
  return <div ref={holder} className={styles.sky} aria-hidden="true" data-testid="cartas-al-mazo" style={{ '--accent': FACTION_BY_ID[faction].accentColor } as CSSProperties}>
    {cards.map((card, index) => <span key={card.id} className={styles.card} style={{ ...card.box, '--late': `${index * 70}ms` } as CSSProperties}>
      <span className={styles.turner}>
        <img className={styles.face} src={card.art} alt="" />
        <span className={styles.back}>{back ? <img src={withBase(back)} alt="" /> : <FactionSigil faction={faction} decorative size="medium" />}</span>
      </span>
    </span>)}
  </div>
}
