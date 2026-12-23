import type { CardDefinition } from '../../game'
import { withBase } from '../../utils/assets'

/** Leyendas que solo tienen la ilustración cuadrada: pedir la lámina daría un 404. */
export const LEGENDS_WITHOUT_FULL_ART: ReadonlySet<string> = new Set([
  'dragon-caldera', 'archivo-viviente', 'centauros-senor-de-las-grandes-llanuras', 'minotauros-titan-de-los-pasajes',
])

export const legendArt = (card: CardDefinition): string =>
  withBase(LEGENDS_WITHOUT_FULL_ART.has(card.id) ? card.art.webp : card.art.webp.replace('/cards/art/', '/cards/art-full/'))
