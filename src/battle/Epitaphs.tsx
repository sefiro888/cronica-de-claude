import { Html } from '@react-three/drei'
import { memo, useEffect } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, type AnimationEvent } from '../game'
import { gridToWorldX, gridToWorldZ } from './grid/gridCoordinates'
import { entryCryFor } from './entryCries'
import { useTransientEntries } from './useTransientEntries'
import styles from './Epitaphs.module.css'

interface Epitaph {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly name: string
  readonly text: string
  readonly mythic: boolean
  /** Grito de entrada al invocarse, en vez de epitafio. */
  readonly cry?: boolean
}

/** Debe casar con la animación de Epitaphs.module.css. */
const EPITAPH_MS = 3600
/** El grito espera a que la criatura esté plantada: saliendo con ella, su texto tapaba la entrada en el mejor momento. */
const CRY_AFTER = 0.95
/** Justo por encima de las esquinas de la carta, donde van el Ataque y la Vida. */
const CRY_HEIGHT = 1.3

/**
 * Muerte con epitafio: cuando cae una unidad importante (rara o mítica), su
 * frase de ambientación sale en pequeño sobre la casilla donde cayó y se
 * desvanece hacia arriba. Las comunes no, para que no se vuelva rutina.
 * Al invocarse, las mismas unidades lanzan un grito de su facción.
 */
export const Epitaphs = memo(function Epitaphs({ event, reducedMotion = false }: { event?: AnimationEvent; reducedMotion?: boolean }) {
  const { entries, append } = useTransientEntries<Epitaph>(EPITAPH_MS)
  useEffect(() => {
    if ((event?.type !== 'destroy' && event?.type !== 'summon') || !event.to || !event.cardId) return
    const card = CARD_BY_ID[event.cardId]
    if (!card || card.type !== 'unit' || (card.rarity !== 'rare' && card.rarity !== 'mythic')) return
    if (event.type === 'summon') {
      const cry = entryCryFor(card.faction, card.id + event.id)
      if (!cry) return
      append({ id: `grito-${event.id}`, x: gridToWorldX(event.to.x), z: gridToWorldZ(event.to.y), name: card.name, text: cry, mythic: card.rarity === 'mythic', cry: true }, reducedMotion ? 0 : event.durationMs * CRY_AFTER)
      return
    }
    if (!card.flavor?.trim()) return
    append({
      id: `epitafio-${event.id}`,
      x: gridToWorldX(event.to.x),
      z: gridToWorldZ(event.to.y),
      name: card.name,
      text: card.flavor.trim(),
      mythic: card.rarity === 'mythic',
    })
  }, [event, append, reducedMotion])
  return (
    <group>
      {entries.map((entry) => (
        <Html key={entry.id} center position={[entry.x, entry.cry ? CRY_HEIGHT : 1.25, entry.z]} distanceFactor={8} zIndexRange={[13, 0]}>
          <div className={styles.epitaph} data-cry={entry.cry || undefined} data-mythic={entry.mythic || undefined} data-reduced-motion={reducedMotion || undefined}>
            <strong>{entry.cry ? '⚔' : '✝'} {entry.name}</strong>
            <span>«{entry.text}»</span>
          </div>
        </Html>
      ))}
    </group>
  )
})
