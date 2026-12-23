import type { CardDefinition } from '../../game/types'
import type { CardInspectorNavigation } from '../CardInspector'

/**
 * Recorrido de una lista de cartas desde la ficha ampliada. `list` ya viene
 * filtrada: solo las que se pueden enseñar, para no destripar una sin descubrir.
 */
export function cardWalk(list: readonly CardDefinition[], current: CardDefinition | null | undefined, go: (card: CardDefinition) => void): CardInspectorNavigation | undefined {
  if (!current || list.length < 2) return undefined
  const index = list.findIndex((card) => card.id === current.id)
  if (index < 0) return undefined
  const previous = list[index - 1]
  const next = list[index + 1]
  return {
    index, total: list.length,
    onPrevious: previous && (() => go(previous)),
    onNext: next && (() => go(next)),
  }
}
