import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { CardDefinition } from '../../game/types'
import { usePreferences } from '../../store/preferences'
import { withBase } from '../../utils/assets'
import { essenceArtLarge } from '../../utils/essences'
import { FullArtwork } from '../FullArtwork'
import { RarityGem } from '../RarityGem'
import { CARD_BACKS, activeBack } from '../../progress/cardBacks'
import { useProgress } from '../../progress/store'
import { useCollection } from '../../store/collection'
import styles from './CardShowcase.module.css'

/** Marco de orfebrería con la ilustración entera (o el reverso) en su hueco. */
function Framed({ card, square, children }: { readonly card: CardDefinition; readonly square: boolean; readonly children: ReactNode }) {
  return (
    <div className={styles.framed}>
      <div className={styles.opening}>{children}</div>
      <img className={styles.frame} src={withBase(`/assets/interface/${square ? 'cuadrado' : 'marco'}-v1.webp`)} alt="" aria-hidden="true" draggable={false} />
      <span className={styles.gems} aria-hidden="true" />
      <img className={styles.crest} src={withBase(essenceArtLarge(card.faction))} alt="" aria-hidden="true" draggable={false} />
      <span className={styles.seal} aria-hidden="true"><RarityGem rarity={card.rarity} decorative /></span>
    </div>
  )
}

/**
 * La carta como objeto: entra girando desde el dorso, se inclina con el ratón y
 * recoge la luz. El giro es del objeto entero; nunca se deforma la ilustración.
 */
export function CardShowcase({ card, mount, flipped, children }: {
  readonly card: CardDefinition
  /** Qué enseña por delante: la ilustración enmarcada o la carta impresa. */
  readonly mount: 'art' | 'card'
  readonly flipped: boolean
  /** La carta impresa, cuando toca. */
  readonly children?: ReactNode
}) {
  const quiet = usePreferences((state) => state.reducedMotion)
  const holder = useRef<HTMLDivElement>(null)
  // Unas 130 ilustraciones son cuadradas y tienen su propio marco: en el alto
  // quedaban dos franjas vacías. Se sabe al cargar; hasta entonces no se enseña.
  const [shape, setShape] = useState<{ readonly id: string; readonly square: boolean }>()
  const square = mount === 'art' && shape?.id === card.id && shape.square

  useEffect(() => {
    const target = holder.current
    if (!target || quiet) return
    const lean = (event: PointerEvent) => {
      const box = target.getBoundingClientRect()
      if (!box.width) return
      const x = Math.max(-1, Math.min(1, (event.clientX - box.left - box.width / 2) / (box.width * 0.9)))
      const y = Math.max(-1, Math.min(1, (event.clientY - box.top - box.height / 2) / (box.height * 0.7)))
      target.style.setProperty('--lean-x', x.toFixed(3))
      target.style.setProperty('--lean-y', y.toFixed(3))
    }
    window.addEventListener('pointermove', lean, { passive: true })
    return () => window.removeEventListener('pointermove', lean)
  }, [quiet])

  const chosen = useProgress((state) => state.backId)
  const claimed = useCollection((state) => state.claimed)
  const back = <img className={styles.backArt} src={withBase((activeBack(chosen, claimed) ?? CARD_BACKS[0]!).image)} alt={flipped ? 'Reverso de las cartas de Crónicas del Nexo' : ''} draggable={false} />
  return (
    <div className={styles.showcase} data-mount={mount} data-square={square || undefined} data-rarity={card.rarity} data-quiet={quiet || undefined} ref={holder}>
      <span className={styles.aura} aria-hidden="true" />
      <span className={styles.rays} aria-hidden="true" />
      <img className={styles.dais} src={withBase('/assets/interface/peana-v1.webp')} alt="" aria-hidden="true" draggable={false} />
      <div className={styles.lean}>
        <div className={styles.enter} key={card.id}>
          <div className={styles.turn} data-flipped={flipped || undefined}>
            <div className={styles.front} aria-hidden={flipped || undefined}>
              {mount === 'art' ? <Framed card={card} square={square}>
                <FullArtwork card={card} className={styles.art!} onRatio={(ratio) => setShape({ id: card.id, square: ratio > 0.76 })} />
                {/* Las ilustraciones antiguas son cuadradas: su propio color llena el hueco. */}
                <span className={styles.bleed} style={{ backgroundImage: `url(${withBase(card.art.webp)})` }} aria-hidden="true" />
              </Framed> : children}
              <span className={styles.glare} aria-hidden="true" />
            </div>
            <div className={styles.back} aria-hidden={!flipped || undefined}>
              {mount === 'art' ? <Framed card={card} square={square}>{back}</Framed> : back}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
