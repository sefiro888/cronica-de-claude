import { useEffect, useRef, type CSSProperties } from 'react'
import { FACTION_BY_ID, type CardDefinition } from '../game'
import { FACTION_LABELS, RARITY_LABELS, TYPE_LABELS, totalCost } from '../utils/cardLabels'
import { withBase } from '../utils/assets'
import { essenceArt } from '../utils/essences'
import { FullArtwork } from './FullArtwork'
import { GlossaryText } from './GlossaryText'
import { RevealEffect } from './reveal/RevealEffect'
import styles from './CardReveal.module.css'

/**
 * Descubrimiento a pantalla completa: la ilustración entera, sin marco, con la
 * escena propia de su facción naciendo de los bordes. Se usa al abrir sobres y al forjar.
 */
export function CardReveal({ card, foil = false, remaining = 0, reducedMotion, onContinue, onSkip }: {
  card: CardDefinition
  foil?: boolean
  /** Cuántas cartas nuevas quedan por enseñar detrás de esta. */
  remaining?: number
  reducedMotion: boolean
  onContinue: () => void
  onSkip?: () => void
}) {
  const button = useRef<HTMLButtonElement>(null)
  const art = useRef<HTMLDivElement>(null)
  useEffect(() => { button.current?.focus() }, [card.id])
  useEffect(() => {
    // En captura: Escape cierra esto, no el sobre ni la pantalla de detrás.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Tab') return
      event.stopPropagation()
      if (event.key === 'Escape') {
        event.preventDefault()
        ;(onSkip ?? onContinue)()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onContinue, onSkip])
  const faction = FACTION_BY_ID[card.faction]
  return (
    <div
      className={styles.reveal}
      role="dialog"
      aria-modal="true"
      aria-label={`Nueva carta: ${card.name}`}
      data-testid="revelado-carta"
      data-rarity={card.rarity}
      data-foil={foil || undefined}
      data-reduced-motion={reducedMotion || undefined}
      style={{ '--accent': faction.accentColor } as CSSProperties}
    >
      <div className={styles.haze} style={{ backgroundImage: `url(${withBase(card.art.webp)})` }} aria-hidden="true" />
      <RevealEffect faction={card.faction} rarity={card.rarity} cardId={card.id} anchor={art} reducedMotion={reducedMotion} />
      <div className={styles.stage} key={card.id}>
        <div className={styles.art}>
          <div className={styles.frame} ref={art}>
            <FullArtwork card={card} className={styles.image!} />
            <span className={styles.flash} aria-hidden="true" />
          </div>
        </div>
        <div className={styles.text}>
          <p className={styles.eyebrow}><img src={withBase(essenceArt(card.faction))} alt="" />Has descubierto</p>
          <h2>{card.name}</h2>
          <p className={styles.kind}>
            {FACTION_LABELS[card.faction]} · {TYPE_LABELS[card.type]} · <b>{RARITY_LABELS[card.rarity]}</b>{foil ? ' · Dorada' : ''}
          </p>
          <p className={styles.numbers}>
            Coste {totalCost(card.cost.generic, card.cost.colored)}
            {card.type === 'unit' && <> · {card.attack} de Ataque · {card.health} de Vida</>}
            {card.type === 'structure' && <> · {card.resistance} de Resistencia</>}
          </p>
          <p className={styles.rules}><GlossaryText text={card.rules} /></p>
          <blockquote>«{card.flavor}»</blockquote>
          <div className={styles.actions}>
            <button ref={button} type="button" onClick={onContinue}>{remaining > 0 ? `Siguiente (${remaining})` : 'Continuar'}</button>
            {remaining > 0 && onSkip && <button type="button" className={styles.skip} onClick={onSkip}>Saltar</button>}
          </div>
        </div>
      </div>
    </div>
  )
}
