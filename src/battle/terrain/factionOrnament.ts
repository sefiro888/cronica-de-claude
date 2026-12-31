import type { FactionId } from '../../game/types'

/**
 * Emblema de cada facción para el pedestal de los poderes. Nació como remate
 * de las ruinas (mejora 99); desde que cada escenario tiene su propio modelo
 * de obstáculo ya no hace falta allí.
 */
export type OrnamentKind = 'banner' | 'crystal' | 'runestone' | 'brazier' | 'totem' | 'idol'

export const FACTION_ORNAMENT: Readonly<Record<FactionId, OrnamentKind>> = {
  fury: 'brazier', arcane: 'crystal', nature: 'totem', order: 'banner', shadow: 'runestone', void: 'crystal',
  duna: 'idol', fimbul: 'runestone', samsara: 'idol', jade: 'banner', olimpo: 'banner', sol: 'brazier',
  bestiario: 'totem', plaga: 'runestone', marea: 'idol', forja: 'brazier', goblins: 'totem', tercios: 'banner',
  kalevala: 'runestone', orcos: 'totem', corsarios: 'banner', hongos: 'crystal', enanos: 'runestone',
  centauros: 'banner', minotauros: 'idol', colosos: 'crystal',
  alba: 'banner', grillete: 'brazier',

  genios: 'crystal',
  licantropos: 'runestone',
}
