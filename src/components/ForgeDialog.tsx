import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { FACTION_BY_ID, type CardDefinition } from '../game'
import { CRAFT_COST, useCollection } from '../store/collection'
import { MAX_WISHES, useKeepsakes } from '../store/keepsakes'
import { usePreferences } from '../store/preferences'
import { playSynthCue, resumeAudio } from '../services/audio'
import { FACTION_LABELS, RARITY_LABELS, TYPE_LABELS, totalCost } from '../utils/cardLabels'
import { CardReveal } from './CardReveal'
import { InspectorWorld } from './inspector/InspectorWorld'
import { LockedCard } from './LockedCard'
import styles from './ForgeDialog.module.css'

/**
 * Ficha de una carta por descubrir: lo que se sabe de ella, dónde sale y
 * cuánto cuesta forjarla. Al forjarla se revela a pantalla completa.
 */
export function ForgeDialog({ card, onClose }: { card: CardDefinition; onClose: () => void }) {
  const shards = useCollection((state) => state.shards)
  const craftCard = useCollection((state) => state.craftCard)
  const reducedMotion = usePreferences((state) => state.reducedMotion)
  const [forged, setForged] = useState(false)
  const close = useRef<HTMLButtonElement>(null)
  const cost = CRAFT_COST[card.rarity]
  const wished = useKeepsakes((state) => state.wishes.includes(card.id))
  const wishesFull = useKeepsakes((state) => state.wishes.length >= MAX_WISHES)
  const toggleWish = useKeepsakes((state) => state.toggleWish)
  useEffect(() => {
    const previous = document.activeElement
    close.current?.focus()
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [onClose])
  if (forged) return <CardReveal card={card} reducedMotion={reducedMotion} onContinue={onClose} />
  return (
    <div className={styles.backdrop} style={{ '--inspection-accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <InspectorWorld card={card} />
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="forja-titulo">
        <LockedCard card={card} className={styles.card!} />
        <div className={styles.text}>
          <h2 id="forja-titulo">Carta por descubrir</h2>
          <p>{TYPE_LABELS[card.type]} de {FACTION_LABELS[card.faction]} · {RARITY_LABELS[card.rarity]} · coste {totalCost(card.cost.generic, card.cost.colored)}</p>
          <p>Puede salir en los sobres de {FACTION_LABELS[card.faction]}, que se ganan jugando con esa facción. También puedes forjarla ya con Esquirlas de Nexo.</p>
          <p className={styles.shards}>Tienes <b>{shards}</b> Esquirlas; forjarla cuesta <b>{cost}</b>.</p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.forge}
              disabled={shards < cost}
              onClick={() => {
                if (!craftCard(card.id)) return
                resumeAudio()
                playSynthCue(card.rarity === 'mythic' ? 'victory' : 'spotlight')
                setForged(true)
              }}
            >
              {shards < cost ? `Te faltan ${cost - shards} Esquirlas` : `Forjar por ${cost} Esquirlas`}
            </button>
            <button type="button" aria-pressed={wished} disabled={!wished && wishesFull} onClick={() => toggleWish(card.id)}
              title={!wished && wishesFull ? `Ya buscas ${MAX_WISHES}. Quita una de tu lista para buscar esta.` : undefined}>
              {wished ? '★ La buscas' : wishesFull ? 'Lista completa' : '☆ La busco'}
            </button>
            <button ref={close} type="button" onClick={onClose}>Cerrar</button>
          </div>
        </div>
      </section>
    </div>
  )
}
