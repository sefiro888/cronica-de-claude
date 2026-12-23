import type { FactionId, Position } from '../../game'

/** Montones de despojos distintos: escudo y hacha, yelmo con costillas y estandarte caído. */
export const SPOIL_VARIANTS = 3

/** Modelos que las facciones dejan en el suelo (`tools/obstaculos/marcas.py`). */
export const GROUND_MODELS = {
  spoils: ['/assets/obstacles/despojos-1.glb', '/assets/obstacles/despojos-2.glb', '/assets/obstacles/despojos-3.glb'],
  gate: ['/assets/obstacles/puerta-enana.glb'],
  sprout: ['/assets/obstacles/brote-micelio.glb'],
} as const

/** Qué modelos puede necesitar cada facción: se adelantan al elegir mazo. */
const MODELS_BY_FACTION: Partial<Record<FactionId, readonly string[]>> = {
  orcos: GROUND_MODELS.spoils,
  enanos: GROUND_MODELS.gate,
  hongos: GROUND_MODELS.sprout,
}

export const groundModelsFor = (faction: FactionId): readonly string[] => MODELS_BY_FACTION[faction] ?? []

/** Valor en [0,1) propio de la casilla: el mismo montón en los dos equipos y tras recargar. */
export const cellNoise = (position: Position, salt: number): number =>
  (Math.abs(position.x * 73856093 + position.y * 19349663 + salt * 83492791) % 1000) / 1000

/** Vecinas en fila o en columna nunca repiten montón. */
export const spoilVariant = (position: Position): number => (position.x + position.y * 2) % SPOIL_VARIANTS
