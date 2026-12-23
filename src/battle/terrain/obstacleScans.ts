import type { ScenarioId } from '../../store/preferences'
import type { BoardTileStyle } from '../textures'

/** Piedra de cada escenario para la losa de la casilla. */
export const TERRAIN_STYLE: Readonly<Record<Exclude<ScenarioId, 'auto'>, BoardTileStyle>> = {
  'aether-citadel': 'stone',
  caldera: 'basalt',
  sanctuary: 'moss',
  duna: 'sand',
  fimbul: 'ice',
  grove: 'forest',
  shore: 'tide',
  'puerto-corsarios': 'tide',
  'puerta-profunda': 'stone',
  'caverna-micelio': 'moss',
  'llanura-centauros': 'forest',
  'laberinto-minotauros': 'stone',
  'bastion-orcos': 'basalt',
  foundry: 'forge',
  'jade-court': 'glaze',
  'wheel-ghat': 'sandstone',
  'solar-court': 'stone',
  'bestiary-ravine': 'forest',
  'valle-colosos': 'forest',
  'bastion-alba': 'stone',
  'acropolis-olimpo': 'stone',
  'baluarte-tercios': 'sand',
  'umbral-vacio': 'moss',
  'cripta-plaga': 'moss',
  'desguace-goblin': 'forge',
  'lago-kalevala': 'forest',
  'ciudadela-alba': 'stone',
  'carcel-grillete': 'basalt',
}

/** Losas con obstáculo escaneado propio. */
export const SCANNED_STYLES: ReadonlySet<BoardTileStyle> = new Set<BoardTileStyle>(['stone', 'basalt', 'moss', 'sand', 'sandstone', 'tide', 'forest', 'ice', 'glaze', 'forge'])

/** Escenarios con obstáculo escaneado de su facción, por encima del de la losa. */
export const SCENARIO_SCANS: Partial<Record<ScenarioId, string>> = {
  'puerto-corsarios': 'corsair',
  'puerta-profunda': 'dwarf',
  'bastion-orcos': 'orc',
  'desguace-goblin': 'goblin',
  'caverna-micelio': 'mycelium',
  'llanura-centauros': 'centaur',
  'laberinto-minotauros': 'minotaur',
  'valle-colosos': 'colossos-fossil',
}

/**
 * Mejora 99 · segundo modelo que se alterna con el habitual en algunas
 * casillas, para que las ruinas de un mismo escenario no sean todas iguales.
 * El cráneo procedural `colossus-fossil.glb` se probó en el Valle y no se usa:
 * su forma redonda desentonaba junto a las rocas escaneadas.
 */
export const SCENARIO_VARIANTS: Partial<Record<ScenarioId, string>> = {
  'acropolis-olimpo': 'ancient-ruin',
  'solar-court': 'ancient-ruin',
  'bastion-alba': 'ancient-ruin',
  caldera: 'volcanic-ruin',
}

/** Casilla que lleva la variante: la mitad, en damero, siempre la misma. */
export const usesVariant = (position: { x: number; y: number }): boolean => (position.x + position.y) % 2 === 1

/** Modelo escaneado que usa un obstáculo, o `null` si se dibuja a mano. */
export const scanKindFor = (scenario: ScenarioId | undefined, terrainStyle: BoardTileStyle, colossos: boolean, position?: { x: number; y: number }): string | null => {
  const variant = scenario && position && usesVariant(position) ? SCENARIO_VARIANTS[scenario] : undefined
  return variant || (scenario && SCENARIO_SCANS[scenario]) || (colossos ? 'colossos' : SCANNED_STYLES.has(terrainStyle) ? terrainStyle : null)
}

export const obstacleScanPath = (kind: string): string => `/assets/obstacles/${kind}-scan.glb`

/** Todos los modelos que puede pedir algún escenario (para la prueba de publicación). */
export const ALL_SCAN_KINDS: readonly string[] = [...new Set([...SCANNED_STYLES, ...Object.values(SCENARIO_SCANS) as string[], ...Object.values(SCENARIO_VARIANTS) as string[], 'colossos'])]
