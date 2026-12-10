import type { DeckDefinition } from '../game'
import { CARD_BY_ID, COMMANDER_BY_ID } from '../game'
import type { ScenarioId } from '../store/preferences'
import { withBase } from '../utils/assets'
import { resolveScenario } from './scenarioForFaction'
import { SCENARIO_ENVIRONMENTS } from './scenarioEnvironments'
import { isFactionStage } from './scenarios/factionStages'
import { obstacleScanPath, scanKindFor, SCENARIO_VARIANTS, TERRAIN_STYLE } from './terrain/obstacleScans'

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
export function preloadBattleAssets(deck: DeckDefinition, scenario: ScenarioId, commanderId: string, opponent?: DeckDefinition): void {
  const stage = resolveScenario(scenario, deck.faction)
  void (isFactionStage(stage) ? import('./scenarios/FactionStage') : stageImports[stage]?.())?.catch(() => {
    // La carga normal de la batalla puede reintentar el módulo.
  })

  const warm = () => {
    const environment = SCENARIO_ENVIRONMENTS[stage]
    // Los dos mapas del escenario se leen con useTexture. Precargarlos en su
    // misma caché evita que Three.js vuelva a decodificarlos al abrir batalla.
    // Mejora 91: el modelo escaneado de los obstáculos también se anticipa;
    // sin él, las casillas con ruina esperaban a descargarlo al entrar.
    const scan = scanKindFor(stage, TERRAIN_STYLE[stage] ?? 'stone', stage === 'valle-colosos')
    const variant = SCENARIO_VARIANTS[stage]
    void Promise.all([import('@react-three/drei'), import('./ktx2')]).then(([{ useGLTF, useTexture }, { withKtx2 }]) => {
      if (environment) {
        useTexture.preload(withBase(environment.panorama))
        useTexture.preload(withBase(environment.floor))
      }
      if (scan) useGLTF.preload(withBase(obstacleScanPath(scan)), false, false, withKtx2)
      if (variant) useGLTF.preload(withBase(obstacleScanPath(variant)), false, false, withKtx2)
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
    for (const path of art) {
      if (!path || warmedImages.has(path)) continue
      warmedImages.add(path)
      const image = new Image()
      image.decoding = 'async'
      image.src = withBase(path)
    }
  }
  // La selección debe responder de inmediato; se calientan imágenes en tiempo ocioso.
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(warm, { timeout: 1500 })
  else window.setTimeout(warm, 180)
}
