import type { DeckDefinition } from '../game'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID } from '../game'
import type { ScenarioId } from '../store/preferences'
import { withBase } from '../utils/assets'
import { resolveScenario } from './scenarioForFaction'
import { SCENARIO_ENVIRONMENTS } from './scenarioEnvironments'
import { isFactionStage } from './scenarios/factionStages'
import { SMOKE_ATLAS } from './arrivalMatter'
import { groundModelsFor } from './ground/groundModels'
import { nexusModelPath } from './nexus/nexusPaths'
import { obstacleModelPath } from './terrain/obstacleModels'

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

const warmImage = (path: string | undefined): void => {
  if (!path || warmedImages.has(path)) return
  warmedImages.add(path)
  const image = new Image()
  image.decoding = 'async'
  image.src = withBase(path)
}

/** Retratos y primeras cartas de los próximos rivales de la Torre (F57), mientras se juega el piso de ahora. */
export function preloadOpponents(decks: readonly DeckDefinition[]): void {
  for (const deck of decks) {
    warmImage(COMMANDER_BY_ID[deck.commanderId]?.art.webp)
    for (const { cardId } of deck.cards.filter((entry) => CARD_BY_ID[entry.cardId]?.type !== 'mana').slice(0, 6)) warmImage(CARD_BY_ID[cardId]?.art.webp)
  }
}

/** Anticipa solo los recursos de la partida elegida, sin descargar el catálogo entero. */
export function preloadBattleAssets(deck: DeckDefinition, scenario: ScenarioId, commanderId: string, opponent?: DeckDefinition): void {
  const stage = resolveScenario(scenario, deck.faction)
  void (isFactionStage(stage) ? import('./scenarios/FactionStage') : stageImports[stage]?.())?.catch(() => {
    // La carga normal de la batalla puede reintentar el módulo.
  })

  const warm = () => {
    const environment = SCENARIO_ENVIRONMENTS[stage]
    // Los dos mapas del escenario se leen con useTexture. Precargarlos en su
    // misma caché evita que Three.js vuelva a decodificarlos al abrir batalla.
    // Mejora 91: los dos modelos de obstáculo del escenario también se
    // anticipan; sin ellos, las casillas esperaban a descargarlos al entrar.
    void Promise.all([import('./dreiLoaders'), import('./ktx2')]).then(([{ useGLTF, useTexture }, { withKtx2 }]) => {
      if (environment) {
        useTexture.preload(withBase(environment.panorama))
        useTexture.preload(withBase(environment.floor))
      }
      for (const kind of ['ruina', 'cobertura'] as const) useGLTF.preload(withBase(obstacleModelPath(stage, kind)), false, false, withKtx2)
      // Y lo propio de cada facción: su Nexo y lo que deja en el suelo (despojos, puertas y setas).
      for (const faction of new Set([deck.faction, opponent?.faction])) {
        if (!faction) continue
        useGLTF.preload(withBase(nexusModelPath(faction)), false, false)
        for (const model of groundModelsFor(faction)) useGLTF.preload(withBase(model), false, false, withKtx2)
      }
    }).catch(() => {
      // Suspense repetirá la carga si se abandona la pantalla demasiado pronto.
    })
    // El fragmento de la pantalla de batalla también se anticipa mientras
    // el jugador elige mazo, sin bloquear la respuesta de los selectores.
    void import('../pages/BattlePage').catch(() => {})
    const art = [COMMANDER_BY_ID[commanderId]?.art.webp]
    for (const selected of [deck, opponent]) {
      if (!selected) continue
      if (selected !== deck) art.push(COMMANDER_BY_ID[selected.commanderId]?.art.webp)
      const source = selected.cards.find(({ cardId }) => CARD_BY_ID[cardId]?.type === 'mana')
      art.push(source && CARD_BY_ID[source.cardId]?.art.webp)
      art.push(...selected.cards.filter(({ cardId }) => CARD_BY_ID[cardId]?.type !== 'mana').slice(0, 5)
        .map(({ cardId }) => CARD_BY_ID[cardId]?.art.webp))
    }
    // El humo y el polvo con los que llega cada criatura: sin él, la primera entrada salía sin una sola bocanada.
    warmImage(SMOKE_ATLAS)
    art.forEach(warmImage)
  }
  // La selección debe responder de inmediato; se calientan imágenes en tiempo ocioso.
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(warm, { timeout: 1500 })
  else window.setTimeout(warm, 180)
}
