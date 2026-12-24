import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { CARD_BY_ID, type CardDefinition } from '../game'
import { playSynthCue, resumeAudio } from '../services/audio'
import { DUPLICATE_SHARDS, isCardDiscovered, useCollection } from '../store/collection'
import { usePreferences } from '../store/preferences'
import { Card } from './Card'
import { CardReveal } from './CardReveal'
import styles from './PickPack.module.css'

/** Sobre a elegir (G15): tres raras boca arriba y te llevas una. Cerrar no lo pierde. */
export function PickPack({ onClose }: { readonly onClose: () => void }) {
  const pick = useCollection((state) => state.pick)
  const owned = useCollection((state) => state.owned)
  const takePick = useCollection((state) => state.takePick)
  const preference = usePreferences((state) => state.reducedMotion)
  const reducedMotion = Boolean(useReducedMotion()) || preference
  const [taken, setTaken] = useState<CardDefinition>()
  const dialog = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    dialog.current?.focus()
    return () => { if (previous instanceof HTMLElement) previous.focus() }
  }, [])
  if (taken) return <CardReveal card={taken} reducedMotion={reducedMotion} onContinue={onClose} />
  if (!pick?.length) return null
  const take = (card: CardDefinition, isNew: boolean) => {
    if (!takePick(card.id)) return
    resumeAudio()
    playSynthCue(card.rarity === 'mythic' ? 'victory' : 'spotlight')
    if (isNew) setTaken(card)
    else onClose()
  }
  return (
    <div ref={dialog} className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="elegir-titulo" tabIndex={-1} data-testid="sobre-a-elegir"
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } }}>
      <header>
        <h2 id="elegir-titulo">Esta vez eliges tú</h2>
        <p>Diez sobres abiertos dan uno así. Quédate con una de las tres; las otras dos vuelven al Nexo.</p>
      </header>
      <ul>
        {pick.map((cardId) => {
          const card = CARD_BY_ID[cardId]
          if (!card) return null
          const isNew = !isCardDiscovered(cardId, owned)
          return (
            <li key={cardId} data-rarity={card.rarity}>
              <Card card={card} size="hand" reducedMotion={reducedMotion} />
              <button type="button" onClick={() => take(card, isNew)}>Quedarme con {card.name.split(' · ')[0]}</button>
              <small>{isNew ? 'Aún no la tienes' : `Ya la tienes: +${DUPLICATE_SHARDS[card.rarity]} Esquirlas`}</small>
            </li>
          )
        })}
      </ul>
      <button type="button" className={styles.later} onClick={onClose}>Decidirlo más tarde</button>
    </div>
  )
}
