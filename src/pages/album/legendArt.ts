import type { CardDefinition } from '../../game'
import { withBase } from '../../utils/assets'

export const legendArt = (card: CardDefinition): string =>
  withBase(card.art.webp.replace('/cards/art/', '/cards/art-full/'))
