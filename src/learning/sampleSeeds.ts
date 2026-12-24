import type { FactionId } from '../game'

/**
 * Partidas de ejemplo elegidas entre 110 por facción: las gana la facción que
 * se enseña, son cortas y pasan por muchas de sus palabras clave. Si un cambio
 * de reglas altera alguna, sigue siendo una partida válida; solo deja de ser
 * la mejor escogida.
 */
export const SAMPLE_SEEDS: Readonly<Record<FactionId, readonly [seed: number, rival: FactionId]>> = {
  fury: [31613, 'enanos'],
  samsara: [34542, 'plaga'],
  goblins: [27371, 'tercios'],
  minotauros: [15763, 'corsarios'],
  arcane: [60001, 'grillete'],
  jade: [21419, 'centauros'],
  tercios: [6868, 'arcane'],
  colosos: [15857, 'enanos'],
  nature: [9898, 'arcane'],
  olimpo: [16470, 'fury'],
  kalevala: [13938, 'arcane'],
  alba: [122924, 'arcane'],
  order: [137468, 'sol'],
  sol: [10807, 'arcane'],
  orcos: [2424, 'grillete'],
  grillete: [27479, 'arcane'],
  shadow: [21412, 'fimbul'],
  bestiario: [27876, 'olimpo'],
  corsarios: [3340, 'void'],
  void: [68384, 'arcane'],
  plaga: [5259, 'colosos'],
  hongos: [15965, 'centauros'],
  duna: [15150, 'centauros'],
  marea: [12928, 'arcane'],
  enanos: [7784, 'centauros'],
  fimbul: [28886, 'arcane'],
  forja: [27176, 'alba'],
  centauros: [13642, 'grillete'],
}
