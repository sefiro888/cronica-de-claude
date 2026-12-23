import type { FactionId } from '../game'

/**
 * Partidas de ejemplo elegidas entre 110 por facción: las gana la facción que
 * se enseña, son cortas y pasan por muchas de sus palabras clave. Si un cambio
 * de reglas altera alguna, sigue siendo una partida válida; solo deja de ser
 * la mejor escogida.
 */
export const SAMPLE_SEEDS: Readonly<Record<FactionId, readonly [seed: number, rival: FactionId]>> = {
  fury: [1919, 'arcane'],
  samsara: [6969, 'goblins'],
  goblins: [6969, 'hongos'],
  minotauros: [10403, 'goblins'],
  arcane: [8282, 'centauros'],
  jade: [1717, 'arcane'],
  tercios: [5959, 'corsarios'],
  colosos: [1212, 'minotauros'],
  nature: [9898, 'goblins'],
  olimpo: [4848, 'sol'],
  kalevala: [5050, 'enanos'],
  alba: [9494, 'orcos'],
  order: [9999, 'corsarios'],
  sol: [9898, 'enanos'],
  orcos: [8282, 'fimbul'],
  grillete: [8585, 'hongos'],
  shadow: [101, 'fimbul'],
  bestiario: [1010, 'sol'],
  corsarios: [8888, 'alba'],
  void: [5050, 'forja'],
  plaga: [10403, 'sol'],
  hongos: [808, 'sol'],
  duna: [9898, 'corsarios'],
  marea: [303, 'corsarios'],
  enanos: [10706, 'alba'],
  fimbul: [7272, 'grillete'],
  forja: [6969, 'centauros'],
  centauros: [10706, 'grillete'],
}
