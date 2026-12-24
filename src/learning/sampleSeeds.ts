import type { FactionId } from '../game'

/**
 * Partidas de ejemplo elegidas entre muchas por facción: las gana la facción que
 * se enseña, son cortas y pasan por muchas de sus palabras clave. Si un cambio
 * de reglas altera alguna, sigue siendo una partida válida; solo deja de ser
 * la mejor escogida.
 */
export const SAMPLE_SEEDS: Readonly<Record<FactionId, readonly [seed: number, rival: FactionId]>> = {
  fury: [21920, 'sol'],
  samsara: [70770, 'kalevala'],
  goblins: [42437, 'fimbul'],
  minotauros: [19299, 'void'],
  arcane: [10258, 'fimbul'],
  jade: [6257, 'sol'],
  tercios: [28790, 'corsarios'],
  colosos: [25983, 'samsara'],
  nature: [16151, 'sol'],
  olimpo: [1403, 'marea'],
  kalevala: [10289, 'fimbul'],
  alba: [31721, 'fimbul'],
  order: [3419, 'alba'],
  sol: [16058, 'fimbul'],
  orcos: [21129, 'sol'],
  grillete: [26991, 'marea'],
  shadow: [45430, 'colosos'],
  bestiario: [31876, 'plaga'],
  corsarios: [14414, 'fimbul'],
  void: [37583, 'sol'],
  plaga: [16089, 'samsara'],
  hongos: [12274, 'kalevala'],
  duna: [18989, 'centauros'],
  marea: [5893628, 'fimbul'],
  enanos: [2933628, 'marea'],
  fimbul: [22959, 'kalevala'],
  forja: [981303, 'void'],
  centauros: [29069, 'arcane'],
}
