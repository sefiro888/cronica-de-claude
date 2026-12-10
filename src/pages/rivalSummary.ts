import { CARD_BY_ID } from '../game/cards'
import type { DeckDefinition, Keyword } from '../game/types'
import { KEYWORD_LABELS } from '../utils/cardLabels'

/**
 * Mejora 72 · resumen del rival antes de jugar: las cartas más fuertes de su
 * mazo (por Ataque + Vida, o coste en hechizos) y sus palabras clave más
 * repetidas, para saber qué esperar antes de entrar al tablero.
 */
export interface RivalSummary {
  readonly threats: readonly string[]
  readonly keywords: readonly { readonly label: string; readonly count: number }[]
}

const totalCost = (cardId: string): number => {
  const card = CARD_BY_ID[cardId]
  if (!card) return 0
  return card.cost.generic + Object.values(card.cost.colored).reduce((sum, value) => sum + (value ?? 0), 0)
}

export const rivalSummary = (deck: DeckDefinition): RivalSummary => {
  const units = deck.cards
    .map((entry) => CARD_BY_ID[entry.cardId])
    .filter((card): card is NonNullable<typeof card> => card?.type === 'unit')
  const threats = [...units]
    .sort((a, b) => ((b.attack ?? 0) + (b.health ?? 0)) - ((a.attack ?? 0) + (a.health ?? 0))
      || totalCost(b.id) - totalCost(a.id) || a.name.localeCompare(b.name))
    .slice(0, 3)
    .map((card) => `${card.name} (${card.attack ?? 0}/${card.health ?? 0})`)
  const counts = new Map<Keyword, number>()
  for (const entry of deck.cards) {
    for (const keyword of CARD_BY_ID[entry.cardId]?.keywords ?? []) counts.set(keyword, (counts.get(keyword) ?? 0) + entry.count)
  }
  const keywords = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([keyword, count]) => ({ label: KEYWORD_LABELS[keyword], count }))
  return { threats, keywords }
}
