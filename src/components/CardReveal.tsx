import { useEffect, useRef, type CSSProperties } from 'react'
import { FACTION_BY_ID, type CardDefinition } from '../game'
import { FACTION_LABELS, RARITY_LABELS, TYPE_LABELS, totalCost } from '../utils/cardLabels'
import { withBase } from '../utils/assets'
import { essenceArt } from '../utils/essences'
import { FullArtwork } from './FullArtwork'
import { GlossaryText } from './GlossaryText'
import styles from './CardReveal.module.css'

/** Brasas del revelado: fijas, para que el render sea determinista. */
const SPARKS = Array.from({ length: 18 }, (_, index) => ({
  x: `${(index * 37 + 11) % 100}%`,
  delay: `${((index * 53) % 40) / 10}s`,
  size: `${3 + ((index * 7) % 5)}px`,
}))

/**
 * Descubrimiento a pantalla completa: la ilustración entera, sin marco, con el
 * color y la Esencia de su facción. Se usa al abrir sobres y al forjar.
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
      <div className={styles.rays} aria-hidden="true" />
      <div className={styles.sparks} aria-hidden="true">
        {SPARKS.map((spark, index) => <i key={index} style={{ '--x': spark.x, '--d': spark.delay, '--s': spark.size } as CSSProperties} />)}
      </div>
      <div className={styles.stage} key={card.id}>
        <div className={styles.art}>
          <FullArtwork card={card} className={styles.image!} />
          <span className={styles.flash} aria-hidden="true" />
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
