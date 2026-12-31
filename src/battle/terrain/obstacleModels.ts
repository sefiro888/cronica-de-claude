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
  'corte-de-las-lamparas': 'glaze',
  'claro-de-la-luna': 'forest',
}

/** Ruina que bloquea el paso o parapeto que cubre. */
export type ObstacleKind = 'ruina' | 'cobertura'

/**
 * Cuánto se aclara (o se apaga) cada modelo respecto a su textura. Los tableros
 * oscuros se tragaban sus obstáculos y los de mármol los confundían con la
 * losa: un obstáculo tiene que verse de un vistazo, porque decide movimientos.
 */
export const OBSTACLE_LIFT: Partial<Record<ScenarioId, number>> = {
  caldera: 1.6, grove: 2, sanctuary: 2, 'carcel-grillete': 2.4, shore: 2.2, 'puerta-profunda': 2, 'llanura-centauros': 1.9,
  'laberinto-minotauros': 1.6, 'puerto-corsarios': 1.8, 'desguace-goblin': 1.7, 'baluarte-tercios': 1.5,
  'lago-kalevala': 1.5, foundry: 1.7, 'bastion-orcos': 1.5, 'cripta-plaga': 1.3, 'bestiary-ravine': 1.3,
  'umbral-vacio': 1.5, 'ciudadela-alba': .72, 'bastion-alba': .85, duna: .85,
}

/** Cada escenario tiene sus dos modelos propios (`tools/obstaculos`). */
export const obstacleModelPath = (scenario: Exclude<ScenarioId, 'auto'>, kind: ObstacleKind): string => `/assets/obstacles/${scenario}-${kind}.glb`
