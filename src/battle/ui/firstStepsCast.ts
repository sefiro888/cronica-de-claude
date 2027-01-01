import { CARD_BY_ID, type CardDefinition, type FactionId, type PlayerState } from '../../game'

export interface FirstStepsCast {
  readonly source: CardDefinition
  readonly creature: CardDefinition
  readonly foe: CardDefinition
  /** Otra carta de la mano, para que la fuente se vea entre las demás. */
  readonly extra: CardDefinition
}

const price = ({ cost }: CardDefinition): number => cost.generic + Object.values(cost.colored).reduce((sum, amount) => sum + (amount ?? 0), 0)

/** Rivales de muestra: nunca sale una carta del mazo contrario, que puede ser secreto. El segundo es para quien juegue con Sombra. */
const FOES = ['esqueleto-guerrero', 'sabueso-brasa'] as const

/**
 * Con qué cartas se dibujan los tres primeros pasos. Son las de la mano de verdad
 * (o, si falta alguna, las del mazo): al cerrar la guía, el jugador reconoce
 * delante de él la fuente y la criatura que acaba de ver moverse.
 */
export const firstStepsCast = ({ hand, deck }: Pick<PlayerState, 'hand' | 'deck'>, faction: FactionId): FirstStepsCast => {
  const [held, left] = [hand, deck].map((pile) => pile.flatMap(({ cardId }) => CARD_BY_ID[cardId] ?? [])) as [CardDefinition[], CardDefinition[]]
  const pick = (test: (card: CardDefinition) => boolean): CardDefinition | undefined =>
    [held, left, Object.values(CARD_BY_ID)].map((cards) => cards.filter(test).sort((a, b) => price(a) - price(b))[0]).find(Boolean)
  const creature = pick((card) => card.faction === faction && card.type === 'unit' && (card.attack ?? 0) > 0)!
  return {
    source: pick((card) => card.faction === faction && card.type === 'mana')!,
    creature,
    foe: CARD_BY_ID[FOES.find((id) => CARD_BY_ID[id]!.faction !== creature.faction)!]!,
    extra: pick((card) => card.type !== 'mana' && card.id !== creature.id)!,
  }
}
