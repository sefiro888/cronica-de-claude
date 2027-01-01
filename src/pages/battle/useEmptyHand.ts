import { useEffect, useState } from 'react'

/** Lo que dura el estallido de las gemas (`burstLife`, 1,9 s, en EssenceBursts.module.css) y un respiro. */
export const LAST_CARD_HOLD_MS = 2000

/**
 * ¿Toca plegar la mano porque no quedan cartas?
 *
 * Al plegarse desaparecen las gemas de la Esencia. Antes se plegaba en el mismo
 * instante de jugar la última carta, así que justo esa vez no se veía estallar
 * nada. Ahora espera a que acabe; si entretanto llega otra carta, no se pliega.
 */
export const useEmptyHand = (cards: number, holdMs = LAST_CARD_HOLD_MS): boolean => {
  const [settled, setSettled] = useState(cards)
  useEffect(() => {
    if (settled === cards) return undefined
    const timer = window.setTimeout(() => setSettled(cards), cards === 0 ? holdMs : 0)
    return () => window.clearTimeout(timer)
  }, [cards, settled, holdMs])
  return cards === 0 && settled === 0
}
