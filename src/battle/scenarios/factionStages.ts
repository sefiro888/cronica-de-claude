import type { ScenarioId } from '../../store/preferences'
import type { MusicTheme } from '../../services/audio'

export const factionStageMusic = {
  'bastion-alba': 'aether-citadel',
  'acropolis-olimpo': 'aether-citadel',
  'baluarte-tercios': 'duna',
  'umbral-vacio': 'sanctuary',
  'cripta-plaga': 'sanctuary',
  'desguace-goblin': 'foundry',
  'lago-kalevala': 'grove',
  'ciudadela-alba': 'aether-citadel',
  'carcel-grillete': 'sanctuary',
  'corte-de-las-lamparas': 'aether-citadel',
  'claro-de-la-luna': 'sanctuary',
} as const satisfies Partial<Record<ScenarioId, MusicTheme>>

/** Qué ambiente suena en cada escenario; los que no tienen uno suyo parten del más parecido. */
export const scenarioMusic = (id: Exclude<ScenarioId, 'auto'>): MusicTheme => {
  if (isFactionStage(id)) return factionStageMusic[id]
  switch (id) {
    case 'puerto-corsarios': return 'shore'
    case 'puerta-profunda': return 'foundry'
    case 'caverna-micelio':
    case 'llanura-centauros':
    case 'valle-colosos':
    case 'laberinto-minotauros':
    case 'bestiary-ravine': return 'grove'
    case 'bastion-orcos': return 'caldera'
    case 'solar-court': return 'duna'
    default: return id
  }
}

export type FactionStageId = keyof typeof factionStageMusic

export const isFactionStage = (id: ScenarioId): id is FactionStageId =>
  Object.hasOwn(factionStageMusic, id)
