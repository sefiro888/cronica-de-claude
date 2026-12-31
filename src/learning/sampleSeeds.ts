import type { FactionId } from '../game'

/**
 * Partidas de ejemplo elegidas entre muchas por facción: las gana la facción que
 * se enseña, son cortas y pasan por muchas de sus palabras clave. Si un cambio
 * de reglas altera alguna, sigue siendo una partida válida; solo deja de ser
 * la mejor escogida.
 */
export const SAMPLE_SEEDS: Readonly<Record<FactionId, readonly [seed: number, rival: FactionId]>> = {
  fury: [40453, 'fimbul'],
  samsara: [11480, 'colosos'],
  goblins: [41855, 'samsara'],
  minotauros: [30545, 'corsarios'],
  arcane: [55426, 'kalevala'],
  jade: [17558, 'fimbul'],
  tercios: [1628, 'void'],
  colosos: [31718, 'marea'],
  nature: [40285, 'sol'],
  olimpo: [1558, 'marea'],
  kalevala: [37467, 'sol'],
  alba: [44666, 'arcane'],
  order: [10080, 'goblins'],
  sol: [45126, 'orcos'],
  orcos: [14916, 'centauros'],
  grillete: [7979, 'centauros'],
  shadow: [45630, 'alba'],
  bestiario: [60706, 'olimpo'],
  corsarios: [20392, 'fimbul'],
  void: [1747, 'jade'],
  plaga: [39014, 'minotauros'],
  hongos: [27667, 'goblins'],
  duna: [45002, 'jade'],
  marea: [52280, 'fimbul'],
  enanos: [21611, 'sol'],
  fimbul: [40279, 'plaga'],
  forja: [981303, 'void'],
  centauros: [50791, 'duna'],

  genios: [55426, 'kalevala'],
  licantropos: [45630, 'alba'],
}
