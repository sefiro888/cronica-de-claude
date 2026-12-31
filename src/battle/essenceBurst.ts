import type { FactionId } from '../game/types'

/**
 * Cómo estalla la Esencia de cada facción al gastarse (11 dic.). Vive aparte
 * de EssenceCrystals para que el panel de la reserva lo use sin arrastrar
 * three.js al código de la página.
 */
export type BurstStyle = 'embers' | 'shatter' | 'spores' | 'spiral' | 'radiant' | 'sand' | 'splash' | 'rubble'

/** Cómo estalla la Esencia de cada facción. */
export const BURST_STYLE: Readonly<Record<FactionId, BurstStyle>> = {
  fury: 'embers', forja: 'embers', orcos: 'embers', goblins: 'embers',
  arcane: 'shatter', fimbul: 'shatter', jade: 'shatter', kalevala: 'shatter',
  nature: 'spores', hongos: 'spores', plaga: 'spores',
  shadow: 'spiral', void: 'spiral', samsara: 'spiral',
  order: 'radiant', olimpo: 'radiant', sol: 'radiant', alba: 'radiant',
  duna: 'sand', tercios: 'sand', centauros: 'sand',
  marea: 'splash', corsarios: 'splash',
  enanos: 'rubble', minotauros: 'rubble', colosos: 'rubble', bestiario: 'rubble',
  grillete: 'spiral',

  genios: 'shatter',
  licantropos: 'spiral',
}
