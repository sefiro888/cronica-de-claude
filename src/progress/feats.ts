import type { MatchRecord } from '../store/records'

/**
 * F81 · desafío de la partida: uno por escaramuza, elegido por la semilla. Es
 * opcional de verdad: no cambia reglas ni avisa si se pierde, solo suma si sale.
 */
export interface Feat {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly shards: number
  readonly check: (record: Pick<MatchRecord, 'won' | 'turns' | 'damageDealt' | 'nexusLeft' | 'losses' | 'kills' | 'cardsPlayed' | 'highlight'>) => boolean
}

export const FEATS: readonly Feat[] = [
  { id: 'intactos', title: 'Ni uno menos', description: 'Gana sin perder ninguna unidad.', shards: 40, check: (record) => record.won && record.losses === 0 },
  { id: 'pocas-bajas', title: 'Mano prudente', description: 'Gana perdiendo dos unidades o menos.', shards: 25, check: (record) => record.won && record.losses !== undefined && record.losses <= 2 },
  { id: 'nexo-firme', title: 'Nexo firme', description: 'Gana con 25 de Vida o más en tu Nexo.', shards: 25, check: (record) => record.won && (record.nexusLeft ?? 0) >= 25 },
  { id: 'al-filo', title: 'Al filo', description: 'Gana con 8 de Vida o menos en tu Nexo.', shards: 25, check: (record) => record.won && record.nexusLeft !== undefined && record.nexusLeft <= 8 },
  { id: 'relampago', title: 'Sin rodeos', description: 'Gana en 9 turnos o menos.', shards: 25, check: (record) => record.won && record.turns <= 9 },
  { id: 'cazador', title: 'Cazador', description: 'Derrota 10 unidades enemigas en esta partida.', shards: 20, check: (record) => (record.kills ?? 0) >= 10 },
  { id: 'golpe', title: 'El gran golpe', description: 'Haz 10 de daño o más de una sola vez.', shards: 20, check: (record) => (record.highlight?.amount ?? 0) >= 10 },
  { id: 'aluvion', title: 'Aluvión', description: 'Inflige 30 de daño o más en total.', shards: 20, check: (record) => record.damageDealt >= 30 },
  { id: 'austero', title: 'Con lo justo', description: 'Gana jugando 14 cartas o menos.', shards: 30, check: (record) => record.won && record.cardsPlayed !== undefined && record.cardsPlayed <= 14 },
]

export const featFor = (seed: number): Feat => FEATS[(Math.imul(seed ^ (seed >>> 15), 2654435761) >>> 0) % FEATS.length]!
