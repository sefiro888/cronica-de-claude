import type { FactionId } from '../game/types'

/**
 * Mejora 70 · recomendador de primera facción: dos preguntas y una de las
 * seis facciones básicas, las más directas para empezar. Las razones salen
 * de la descripción de cada mazo en «Jugar».
 */
export type WinStyle = 'attack' | 'defend' | 'grow'
export type Complexity = 'simple' | 'deeper'

export const ADVISOR: Readonly<Record<WinStyle, Readonly<Record<Complexity, { readonly faction: FactionId; readonly why: string }>>>> = {
  attack: {
    simple: { faction: 'fury', why: 'ataca desde el primer turno y gana los intercambios en primera línea.' },
    deeper: { faction: 'void', why: 'golpea por sorpresa y destruye estructuras, pero exige elegir bien el momento.' },
  },
  defend: {
    simple: { faction: 'order', why: 'levanta una línea defensiva muy difícil de romper.' },
    deeper: { faction: 'arcane', why: 'frena y congela al rival; recompensa planificar varios turnos.' },
  },
  grow: {
    simple: { faction: 'nature', why: 'cura a sus unidades y crece hasta aplastar al rival.' },
    deeper: { faction: 'shadow', why: 'drena vida y revive desde el cementerio: más recursos que vigilar.' },
  },
}

export const adviseFaction = (style: WinStyle, complexity: Complexity) => ADVISOR[style][complexity]
