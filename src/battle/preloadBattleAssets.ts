import type { DeckDefinition } from '../game'
import { CARD_BY_ID, COMMANDER_BY_ID } from '../game'
import type { ScenarioId } from '../store/preferences'
import { withBase } from '../utils/assets'
import { resolveScenario } from './scenarioForFaction'
import { isFactionStage } from './scenarios/factionStages'

const stageImports: Partial<Record<Exclude<ScenarioId, 'auto'>, () => Promise<unknown>>> = {
  'aether-citadel': () => import('./scenarios/AetherCitadel'),
  caldera: () => import('./scenarios/CalderaScenario'),
  sanctuary: () => import('./scenarios/SanctuaryScenario'),
  duna: () => import('./scenarios/DunaNecropolis'),
  fimbul: () => import('./scenarios/FimbulFjord'),
  grove: () => import('./scenarios/VerdantGrove'),
  shore: () => import('./scenarios/TidalShore'),
  'puerto-corsarios': () => import('./scenarios/CorsairHarbor'),
  'puerta-profunda': () => import('./scenarios/DwarvenGate'),
  'caverna-micelio': () => import('./scenarios/MyceliumCrossroads'),
  'llanura-centauros': () => import('./scenarios/NewFactionRoutes'),
  'laberinto-minotauros': () => import('./scenarios/NewFactionRoutes'),
  'bastion-orcos': () => import('./scenarios/NewFactionRoutes'),
  'valle-colosos': () => import('./scenarios/NewFactionRoutes'),
  foundry: () => import('./scenarios/ForgeYard'),
  'jade-court': () => import('./scenarios/JadeCourt'),
  'wheel-ghat': () => import('./scenarios/WheelGhat'),
  'solar-court': () => import('./scenarios/SolarCourt'),
  'bestiary-ravine': () => import('./scenarios/BestiaryRavine'),
}

const warmedImages = new Set<string>()

/** Anticipa solo los recursos de la partida elegida, sin descargar el catálogo entero. */
export function preloadBattleAssets(deck: DeckDefinition, scenario: ScenarioId, commanderId: string): void {
  const stage = resolveScenario(scenario, deck.faction)
  void (isFactionStage(stage) ? import('./scenarios/FactionStage') : stageImports[stage]?.())?.catch(() => {
    // La carga normal de la batalla puede reintentar el módulo.
  })

  const source = deck.cards.find(({ cardId }) => CARD_BY_ID[cardId]?.type === 'mana')
  const firstCards = deck.cards.filter(({ cardId }) => CARD_BY_ID[cardId]?.type !== 'mana').slice(0, 5)
  const art = [COMMANDER_BY_ID[commanderId]?.art.webp, source && CARD_BY_ID[source.cardId]?.art.webp,
    ...firstCards.map(({ cardId }) => CARD_BY_ID[cardId]?.art.webp)]
  for (const path of art) {
    if (!path || warmedImages.has(path)) continue
    warmedImages.add(path)
    const image = new Image()
    image.decoding = 'async'
    image.src = withBase(path)
  }
}
