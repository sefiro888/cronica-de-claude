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
  minotauros: [1818, 'arcane'],
  arcane: [73232, 'centauros'],
  jade: [12120, 'sol'],
  tercios: [6868, 'arcane'],
  colosos: [15857, 'enanos'],
  nature: [9898, 'arcane'],
  olimpo: [4444, 'jade'],
  kalevala: [13938, 'arcane'],
  alba: [119389, 'corsarios'],
  order: [137468, 'sol'],
  sol: [10807, 'arcane'],
  orcos: [2424, 'grillete'],
  grillete: [144740, 'arcane'],
  shadow: [21412, 'fimbul'],
  bestiario: [27876, 'olimpo'],
  corsarios: [104845, 'sol'],
  void: [68384, 'arcane'],
  plaga: [36057, 'sol'],
  hongos: [122924, 'arcane'],
  duna: [15150, 'centauros'],
  marea: [12928, 'arcane'],
  enanos: [196452, 'fury'],
  fimbul: [28886, 'arcane'],
  forja: [27479, 'arcane'],
  centauros: [32926, 'arcane'],
}
