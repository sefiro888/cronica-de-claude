import { factionForScenario } from './scenarioForFaction'
import { isFactionStage } from './scenarios/factionStages'
import { cardFrameFor } from '../presentation/cardFrames'
import { CardFaceTextureProvider, useCardFaceTexture } from './useCardFaceTexture'
import { Html, OrbitControls, PerformanceMonitor, useCursor, useTexture } from '@react-three/drei'
import { BudgetSparkles } from './BudgetSparkles'
import { ScenePrecompile } from './ScenePrecompile'
import { breatheCellLights, cellLightMaterial } from './cellLight'
import { TERRAIN_STYLE } from './terrain/obstacleModels'
import { PARTICLE_BUDGET_LOW, ParticleBudgetContext } from './particleBudget'
import { summarizePerf, usePerfLog } from '../store/perfLog'
import { Canvas, type ThreeElements, type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AdditiveBlending, Color, DoubleSide, MathUtils, PerspectiveCamera as ThreePerspectiveCamera, Plane, PlaneGeometry, Raycaster, SRGBColorSpace, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PointLight, Texture } from 'three'
import { BOARD_CELL_COUNT, BOARD_SIZE, CARD_BY_ID, COMMANDER_BY_ID, isCenter } from '../game'
import { dwarvenCellElevation, isCorsairWater, isDwarvenVoid, isMyceliumChasm, isNewFactionVoid, NEW_FACTION_ROUTE_ROWS } from '../game/terrain'
import type { AnimationEvent, BoardPiece, FactionId, MatchState, PlayerId, Position } from '../game'
import { runoAttackBonus } from '../game/kalevala'
import { hordeContinuousAttackBonus } from '../game/horda'
import { formationAttackBonus } from '../game/tercios'
import type { MovementHazard } from '../game/movementHazard'
import { MovementHazardMarker } from './grid/MovementHazardMarker'
import { FactionGroundMarkers } from './grid/FactionGroundMarkers'
import { FieldRuleMarks } from './grid/FieldRuleMarks'
import type { GraphicsQuality, ScenarioId } from '../store/preferences'
import { withBase } from '../utils/assets'
import { GameIcon } from '../components/GameIcon'
import { boardSlabGeometry } from './grid/boardSlabGeometry'
import { BoardRim } from './grid/BoardRim'
import { stoneMaps } from './materials/stoneMaterial'
import { forgedMetalMaps } from './materials/forgedMetal'
import { DamageNumbers } from './DamageNumbers'
import { ImpactMarks } from './ImpactMarks'
import { Epitaphs } from './Epitaphs'
import type { CastImpact } from './castImpact'
import { FallenPieces } from './FallenPieces'
import { RecentHits } from './RecentHits'
import { CameraHotkeys } from './CameraHotkeys'
import { TurnTint } from './TurnTint'
import { KillStreak } from './KillStreak'
import { NexusMend } from './NexusMend'
import { FinalSnapshot } from './FinalSnapshot'
import { RoutePreview } from './RoutePreview'
import { EdgeMist } from './EdgeMist'
import { FactionTrail } from './FactionTrail'
import { FieldAir } from './FieldAir'
import { STILL, idleKindOf, idlePose } from './idlePose'
import { CounterStack } from './CounterStack'
import { AimLine } from './AimLine'
import { EventEffects } from './EventEffects'
import { TurnSweepLight } from './CombatVisualEffects'
import { PrepareCombatEffects } from './ImpactDebris'
import {
  BOARD_WORLD_HALF,
  CAMERA_FOV,
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  CAMERA_POSITION,
  CAMERA_TARGET,
  BOARD_WORLD_SIZE,
  gridToWorldX,
  gridToWorldZ,
  nexusWorldZ,
  TILE_SIZE,
  worldToGrid,
  NEXUS_WORLD,
} from './grid/gridCoordinates'
import { combatPose, impulsesForEvent, type Impulse } from './combatImpulse'
import { ImpactFlash } from './ImpactFlash'
import { attackKindFor } from './attackStyle'
import { ArenaReaction } from './ArenaReaction'
import { BackdropCrumble } from './BackdropCrumble'
import { WetPuddles } from './WetPuddles'
import { EssenceCrystals } from './EssenceCrystals'
import { PowerEmblem } from './PowerEmblem'
import { StatusSigils, activeSigils } from './StatusSigils'
import { REFLECTION_SKIP_CELLS, REFLECTION_SKIP_FALLEN, REFLECTION_SKIP_PIECES } from './materials/reflectionSkip'
import { BOARD_TILE_VARIANTS, boardTileNormal, boardTileRoughness, boardTileTexture, contactShadowTexture, glowTexture, masonryTexture, type BoardTileStyle } from './textures'
import styles from './Board3D.module.css'
import { BoardDrift } from './BoardDrift'
import { TerrainMarks } from './terrain/TerrainMarks'
import { ObstacleRupture } from './terrain/ObstacleRupture'
import { CardPlinth, CardSurfaceWear, CardWard } from './CardFinish'
import { CardSheen } from './CardSheen'
import { LIVING_ART_CACHE_KEY, LIVING_ART_TIME, livingArtCompiler, livingArtRect } from './livingArt'
import { CARD_FACE_HEIGHT, CARD_FACE_WIDTH, CARD_PLAIN_WIDTH, CARD_SCALE, CARD_STAND_RISE, CARD_STAND_TILT } from './cardStandee'
import { RitualSeal } from './RitualSeal'
import { NexusFractures } from './NexusFractures'
import { NEXUS_FORMS, nexusWear } from './nexusForms'
import { NexusCrown } from './NexusCrown'
import { BattleSkies } from './BattleSkies'
import type { PreviewVerdict } from './ui/battleHints'
import { ThreatArrows, type ThreatFocus } from './ThreatOverlay'
import { TraitFlourishes, type TraitFx } from './TraitFlourish'
import { FactionFrame } from './FactionFrame'
import { LavaRiver } from './LavaRiver'
import { MaterialEnvironment } from './MaterialEnvironment'
import { ARRIVAL_LANDING, arrivalMotion } from './arrivalMotion'
import { FACTION_BY_ID } from '../game/factions'
import { scenarioMaterialForFloor } from './scenarioEnvironments'
import { NexusRupture } from './NexusRupture'
import { useVisualTimers } from './useVisualTimers'
import { battleStrain, BattleClimateProvider } from './scenarios/BattleClimate'
import { ScenarioAtmosphere } from './scenarios/ScenarioAtmosphere'
import { NexusFocus } from './NexusFocus'
import { FactionMidline } from './FactionMidline'

const FactionStage = lazy(() => import('./scenarios/FactionStage'))
const AetherCitadel = lazy(() =>
  import('./scenarios/AetherCitadel').then((m) => ({ default: m.AetherCitadel })),
)
const SanctuaryScenario = lazy(() =>
  import('./scenarios/SanctuaryScenario').then((m) => ({ default: m.SanctuaryScenario })),
)
const CalderaScenario = lazy(() =>
  import('./scenarios/CalderaScenario').then((m) => ({ default: m.CalderaScenario })),
)
const DunaNecropolis = lazy(() =>
  import('./scenarios/DunaNecropolis').then((m) => ({ default: m.DunaNecropolis })),
)
const FimbulFjord = lazy(() =>
  import('./scenarios/FimbulFjord').then((m) => ({ default: m.FimbulFjord })),
)
const WheelGhat = lazy(() =>
  import('./scenarios/WheelGhat').then((m) => ({ default: m.WheelGhat })),
)
const JadeCourt = lazy(() =>
  import('./scenarios/JadeCourt').then((m) => ({ default: m.JadeCourt })),
)
const ForgeYard = lazy(() =>
  import('./scenarios/ForgeYard').then((m) => ({ default: m.ForgeYard })),
)
const TidalShore = lazy(() =>
  import('./scenarios/TidalShore').then((m) => ({ default: m.TidalShore })),
)
const CorsairHarbor = lazy(() =>
  import('./scenarios/CorsairHarbor').then((m) => ({ default: m.CorsairHarbor })),
)
const DwarvenGate = lazy(() =>
  import('./scenarios/DwarvenGate').then((m) => ({ default: m.DwarvenGate })),
)
const MyceliumCrossroads = lazy(() =>
  import('./scenarios/MyceliumCrossroads').then((m) => ({ default: m.MyceliumCrossroads })),
)
const NewFactionRoutes = lazy(() =>
  import('./scenarios/NewFactionRoutes').then((m) => ({ default: m.NewFactionRoutes })),
)
const VerdantGrove = lazy(() =>
  import('./scenarios/VerdantGrove').then((m) => ({ default: m.VerdantGrove })),
)
const SolarCourt = lazy(() =>
  import('./scenarios/SolarCourt').then((m) => ({ default: m.SolarCourt })),
)
const BestiaryRavine = lazy(() =>
  import('./scenarios/BestiaryRavine').then((m) => ({ default: m.BestiaryRavine })),
)

interface Board3DProps {
  displayedNexusHealth?: Readonly<Record<PlayerId, number>>
  nexusMaxHealth?: Readonly<Record<PlayerId, number>>
  state: MatchState
  /** Bando de la partida que controla este navegador: decide qué Nexo queda cerca de la cámara. */
  localPlayerId: PlayerId
  selectedPieceId?: string
  validCells: readonly Position[]
  breakableObstacles?: readonly Position[]
  movementHazards?: ReadonlyMap<string, MovementHazard>
  focusedHazard?: Position
  /**
   * Qué significan las casillas iluminadas ahora mismo. Antes «mover aquí» y
   * «desplegar aquí» compartían el mismo azul, aunque son acciones distintas
   * y llegan desde sitios distintos (una unidad del tablero o una carta de la
   * mano).
   */
  cellIntent: 'move' | 'deploy'
  /** Cambia el verde de despliegue por ámbar: no choca con el rojo de amenaza para daltonismo rojo-verde. */
  colorblindMode?: boolean
  /** Escala del texto sobre las cartas del tablero (nombre, ATQ/VID, estados). */
  boardTextScale?: number
  /** Mejora 81: casillas que el jugador ha marcado para planificar (clave «x,y»). */
  markedCells?: ReadonlySet<string>
  onCellMark?: (position: Position) => void
  /** Alto contraste en las etiquetas de las fichas (Ajustes). */
  highContrast?: boolean
  validTargets: readonly string[]
  /** Unidades propias con acciones disponibles: reciben el anillo de listas. */
  readyPieceIds: ReadonlySet<string>
  /** Preferencia «Reducir destellos»: sin fogonazos de pantalla (V97). */
  reduceFlashes?: boolean
  /**
   * Aviso sobre cada Nexo: «lethal» si el que mira puede derribarlo este
   * turno, «danger» si el rival podría derribar el propio al cerrar turno.
   */
  nexusAlert?: Partial<Record<PlayerId, 'lethal' | 'danger'>>
  onCell: (position: Position) => void
  onPiece: (pieceId: string) => void
  onNexus: (playerId: PlayerId) => void
  /** Doble clic en una ficha del tablero: abre su ilustración completa, igual que en la mano. */
  onInspectPiece?: (cardId: string, pieceId?: string) => void
  /** Casilla bajo el puntero, para saber dónde se suelta una carta arrastrada. */
  onCellHover?: (position?: Position) => void
  /** Ficha/Nexo bajo el cursor: alimenta la vista previa de daño. */
  onHoverPiece?: (pieceId?: string) => void
  onHoverNexus?: (playerId?: PlayerId) => void
  /** Objetivo (ficha o Nexo) sobre el que mostrar la vista previa, con sus líneas de texto ya redactadas. */
  pieceVerdicts?: ReadonlyMap<string, readonly PreviewVerdict[]>
  pushPreview?: { readonly origin: Position; readonly route: readonly Position[] }
  attackPreview?: { readonly targetId: string; readonly attackerId?: string; readonly lines: readonly string[]; readonly target?: readonly PreviewVerdict[]; readonly attacker?: readonly PreviewVerdict[] }
  /** Hay una carta en la mano siendo arrastrada: la cámara no debe orbitar. */
  dragging?: boolean
  /** Modo foto: cámara libre para admirar el tablero, sin límites de ángulo/distancia ni clics de juego. */
  photoMode?: boolean
  reducedMotion: boolean
  /** Una interfaz opaca cubre el campo: no gastar fotogramas detrás de ella. */
  renderPaused?: boolean
  quality: GraphicsQuality
  showPerfTelemetry?: boolean
  /** V96: multiplica partículas y temblor de cámara (1 = todo). */
  effectsIntensity?: number
  scenario: ScenarioId
  /** Evento visual en reproducción, entregado por el director de animaciones. */
  activeEvent?: AnimationEvent
  /** A quién afectó la carta o poder de `activeEvent`, si es un lanzamiento. */
  castImpact?: CastImpact
  waitingSpell?: CastImpact
  /** Unidad señalada y sus amenazas (flechas). */
  threatFocus?: ThreatFocus
  /** Animaciones de palabras clave que acaban de actuar. */
  traitFx?: readonly TraitFx[]
  /** Casilla enfocada con el teclado (flechas). Undefined = se está jugando con ratón. */
  cursorCell?: Position
  /** Cola de animaciones aún por reproducir: sirve para saber qué piezas van a morir. */
  pendingEvents?: readonly AnimationEvent[]
  /** F68: sensibilidad de giro y zoom. */
  cameraSensitivity?: number
  /** F69: invierte el sentido de giro horizontal de la cámara. */
  invertCameraOrbit?: boolean
  /** F66: cursor de casilla ampliado. */
  largeBoardCursor?: boolean
  /** F53: modo ahorro de batería (menos partículas y DPR contenido). */
  batterySaver?: boolean
  /** F19: coordenada [x, y] del tablero hacia donde centrar la cámara al pedirlo. */
  focusPoint?: readonly [number, number]
}

/** Referencia estable para cuando no hay cola: evita re-renderizar por una lista nueva vacía. */
const EMPTY_EVENTS: readonly AnimationEvent[] = []

const boardX = gridToWorldX
const boardZ = gridToWorldZ

/** Posiciones de las 64 casillas, estables entre renders para memoizar celdas. */
const CELL_POSITIONS: readonly Position[] = Array.from({ length: BOARD_CELL_COUNT }, (_, index) => ({
  x: index % BOARD_SIZE,
  y: Math.floor(index / BOARD_SIZE),
}))
const cellKey = (position: Position) => `${position.x},${position.y}`

// La forma del soporte y de su sombra no cambia entre fichas. Compartirlas
// evita crear y subir dos geometrías idénticas por cada carta desplegada.
const CARD_SHADOW_GEOMETRY = new PlaneGeometry(0.92, 0.92)

/** Separación de las dos caras: casi pegadas, como una carta de verdad. */
const CARD_FACE_GAP = 0.004

// Cada cara conserva sus UV y orientación: la trasera no puede reflejarse.
// Al compartir geometría y material, las dos se dibujan en una sola llamada.
const doubleCardArt = (width: number) => {
  const front = new PlaneGeometry(width, CARD_FACE_HEIGHT).rotateX(-Math.PI / 2).translate(0, CARD_FACE_GAP, 0)
  const back = new PlaneGeometry(width, CARD_FACE_HEIGHT).rotateY(Math.PI).rotateX(-Math.PI / 2).translate(0, -CARD_FACE_GAP, 0)
  const merged = mergeGeometries([front, back])!
  front.dispose()
  back.dispose()
  return merged
}
const CARD_ART_FACTION = doubleCardArt(CARD_FACE_WIDTH)
const CARD_ART_DEFAULT = doubleCardArt(CARD_PLAIN_WIDTH)


/**
 * Mitad del tablero que pertenece a quien mira la pantalla. El jugador
 * despliega en la fila 7 y el rival en la 0, así que las filas 4-7 son «casa»
 * para 'player' y las 0-3 lo son para el invitado ('ai').
 */
/** Quién manda en las casillas centrales; indefinido si están igualadas. */
const centerHolder = (state: MatchState, me: PlayerId): 'own' | 'rival' | undefined => {
  const lead = state.board.reduce((sum, piece) => sum + (isCenter(piece.position) ? piece.owner === me ? 1 : -1 : 0), 0)
  return lead > 0 ? 'own' : lead < 0 ? 'rival' : undefined
}

const isOwnHalf = (y: number, localPlayerId: PlayerId): boolean =>
  localPlayerId === 'player' ? y >= BOARD_SIZE / 2 : y < BOARD_SIZE / 2

/**
 * Tinte de territorio: cálido en tu mitad, frío en la del rival.
 *
 * El tablero eran 64 losas idénticas y no había forma de saber de un vistazo
 * dónde acababa tu campo — con 8 filas y unidades que avanzan una casilla por
 * turno, eso es información que hace falta en cada jugada. Se mantiene la
 * variación por casilla para que el suelo no quede plano.
 *
 * La relación cálido/frío se respeta en las cinco escenas (es la pista de
 * juego y no se toca), pero los tonos concretos salen de la paleta de cada
 * sitio: el ámbar genérico sobre hielo azul hacía que tu mitad pareciera
 * SUCIA frente a la del rival, en vez de simplemente más cálida.
 */
const ZONE_TINTS_BY_STYLE: Readonly<Record<BoardTileStyle, { readonly own: readonly string[]; readonly enemy: readonly string[] }>> = {
  stone: {
    own: ['#fff3df', '#f5e8d5', '#f1e4d1'],
    enemy: ['#dee8f1', '#d3e0eb', '#cddbe7'],
  },
  // En la lava todo es cálido: el bando se marca con la BRASA, no con el frío.
  basalt: {
    own: ['#ffd9b0', '#ffcc9c', '#f7c28e'],
    enemy: ['#c9c4d6', '#bcb8cc', '#b2aec4'],
  },
  // Con el granito musgoso fotográfico (oscuro y verde) el azul pálido
  // anterior se perdía y las dos mitades se leían iguales: el rival baja a
  // un azul pizarra claramente más frío y el propio sube a crema.
  moss: {
    own: ['#fff5dc', '#f6ecd0', '#ece2c4'],
    enemy: ['#9fb6d6', '#94abcc', '#8aa1c2'],
  },
  // La piedra rosada ya calienta el bando propio: un tinte azafrán fuerte
  // convertía toda la terraza en óxido. El rival conserva el índigo del río.
  sandstone: {
    own: ['#efddc9', '#e7d1bd', '#d8c3b1'],
    enemy: ['#adb3c8', '#a0a9c3', '#949db6'],
  },
  // El celadón ya contiene cálidos de su esmalte; el dorado anterior volvía
  // amarilla toda la mitad propia. Un crema apagado preserva el jade, con
  // la mitad rival más fría para que el límite siga leyéndose.
  glaze: {
    own: ['#eee9d6', '#e5e1cb', '#dad8c1'],
    // Azul de porcelana, un punto más saturado que en las otras escenas: la
    // luz de este patio es de amanecer y se come los tintes fríos suaves.
    enemy: ['#9db6e2', '#90a9d8', '#859ecd'],
  },
  // Sobre acero, el bando propio va con el ámbar del metal caliente y el rival
  // con un acero azulado, frío. Los dos tienen que seguir leyéndose como
  // plancha, no como pintura de color.
  forge: {
    own: ['#ffd9a0', '#f5cc93', '#e8c088'],
    enemy: ['#b6c2d2', '#a9b6c8', '#9eabbe'],
  },
  // La pizarra ya aporta azul verdoso. El ámbar anterior se multiplicaba
  // sobre ella y convertía el bando propio en una veta amarilla de madera;
  // un gris cálido discreto mantiene la separación del rival más azulado.
  // La pizarra fotográfica es verdosa y oscura: el rival necesita un azul
  // más hondo para separarse. El propio sigue en gris cálido (el ámbar la
  // volvía madera).
  tide: {
    own: ['#fbf8ec', '#f1efe0', '#e7e6d6'],
    enemy: ['#8fb2d2', '#84a7c8', '#7b9dbe'],
  },
  // El tablero de Duna quedaba EXACTAMENTE del mismo tono que la arena del
  // patio, asi que la zona de juego no se separaba del fondo. Los tintes bajan
  // un escalon: sigue siendo arena, pero pisada y algo mas oscura que el
  // desierto abierto que la rodea.
  sand: {
    own: ['#e9cda2', '#dfc094', '#d4b489'],
    enemy: ['#b6c2d8', '#aab6cd', '#a1adc4'],
  },
  // Sobre hielo, «cálido» es un blanco crema, no ámbar: los dos lados tienen
  // que seguir leyéndose como hielo limpio.
  ice: {
    own: ['#f6f0e6', '#efe8db', '#e6dfd2'],
    enemy: ['#d2e4f4', '#c4d9ee', '#b9d0e8'],
  },
  // En el claro, «cálido» es la luz del sol que entra por el dosel y «frío»
  // la penumbra verde de debajo de los árboles.
  // Bestiario usa este estilo con su piedra musgosa oscura; el verde pálido
  // del rival desaparecía sobre ella. Un verde azulado más frío separa las
  // mitades también en el Claro, que ya se leía bien y sigue haciéndolo.
  forest: {
    own: ['#fff3d2', '#f6e9c4', '#ecdfb8'],
    enemy: ['#a9c6c4', '#9dbab9', '#93afae'],
  },
}

/**
 * Casilla del tablero. Memoizada: con los conjuntos precalculados y el handler
 * estable solo se re-renderiza cuando cambia su propio estado (válida,
 * ocupada, abrasada), no en cada evento visual de la partida.
 */
/**
 * Marco de foco del cursor de teclado. Late despacio para que se distinga de
 * los realces de "casilla válida" (que son fijos) sin llamar más la atención
 * que la propia jugada; con movimiento reducido se queda quieto.
 */
const CursorMarker = memo(function CursorMarker({ position, elevation = 0, reducedMotion, hazard, large }: { position: Position; elevation?: number; reducedMotion: boolean; hazard?: MovementHazard; large?: boolean }) {
  const color = hazard ? hazard.deaths > 0 ? '#ff554a' : '#ffbc4a' : '#ffe27a'
  const ring = useRef<Mesh>(null)
  const sizeMul = large ? 1.32 : 1
  useFrame(({ clock }) => {
    if (!ring.current || reducedMotion) return
    const pulse = (1 + Math.sin(clock.elapsedTime * 3.4) * 0.06) * sizeMul
    ring.current.scale.setScalar(pulse)
  })
  return (
    <group position={[boardX(position.x), 0.16 + elevation, boardZ(position.y)]} scale={sizeMul}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[TILE_SIZE * 0.46, TILE_SIZE * 0.56, 4, 1, Math.PI / 4]} />
        <meshBasicMaterial color={color} transparent opacity={0.95} depthWrite={false} depthTest={false} side={DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[0, TILE_SIZE * 0.5, 24]} />
        <meshBasicMaterial color={color} transparent opacity={hazard ? .32 : .16} depthWrite={false} depthTest={false} side={DoubleSide} />
      </mesh>
    </group>
  )
})

/**
 * Qué dibujo de losa le toca a cada casilla. Los dos factores son primos
 * entre sí y con el número de variantes, así que el patrón no se alinea con
 * las filas ni con las columnas: mirando el tablero no se encuentra la
 * repetición aunque solo haya seis dibujos distintos.
 */
const tileVariantFor = (position: Position): number =>
  (position.x * 5 + position.y * 11) % BOARD_TILE_VARIANTS

const photographicTileVariants = new WeakMap<Texture, readonly Texture[]>()
const NATURAL_TILE_MAPS = {
  ice: '/assets/terrain/hielo-fiordo-v1.webp',
  stone: '/assets/terrain/marmol-ciudadela-v1.webp',
  // Roca de lava creada por el propietario (Gemini), recortada de una imagen
  // suya sin el río; el río va aparte en la costura central (LavaRiver).
  basalt: '/assets/terrain/lava-caldera-roca-v1.webp',
  moss: '/assets/terrain/granito-santuario-v1.webp',
  sand: '/assets/terrain/arenisca-duna-v1.webp',
  forest: '/assets/terrain/suelo-bosque-v1.webp',
  bestiary: '/assets/terrain/piedra-bestiario-v1.webp',
  tide: '/assets/terrain/pizarra-rompiente-v1.webp',
  forge: '/assets/terrain/hierro-gremio-v1.webp',
  glaze: '/assets/terrain/celadon-jade-v1.webp',
  sandstone: '/assets/terrain/arenisca-escalinata-v2.webp',
} as const
/** Los 24 recortes girados y desplazados de una foto de terreno (uno por variante de losa). */
const tileVariantsOf = (source: Texture): readonly Texture[] => {
  let cached = photographicTileVariants.get(source)
  if (!cached) {
    cached = Array.from({ length: 24 }, (_, index) => {
      const map = source.clone()
      map.colorSpace = SRGBColorSpace
      map.anisotropy = 4
      map.repeat.set(0.48, 0.48)
      // Girar el recorte dentro de la textura evita que las vetas de las
      // 64 casillas formen diagonales repetidas. No se cruza el borde del
      // mapa, de modo que no aparecen costuras en mitad de una losa.
      map.center.set(0.5, 0.5)
      map.rotation = Math.floor(index / 6) * Math.PI / 2
      map.offset.set((index % 3) * 0.26 - 0.26, (Math.floor(index / 3) % 2) * 0.52 - 0.26)
      map.needsUpdate = true
      return map
    })
    photographicTileVariants.set(source, cached)
  }
  return cached
}

const FACTION_FLOORS: Partial<Record<FactionId, string>> = {
  alba: 'suelo-alba-v1.webp',
  arcane: 'suelo-arcane-v1.webp',
  colosos: 'suelo-colosos-v2.webp',
  corsarios: 'suelo-corsarios-v1.webp',
  enanos: 'suelo-enanos-v1.webp',
  hongos: 'suelo-hongos-v1.webp',
  centauros: 'suelo-centauros-v1.webp',
  minotauros: 'suelo-minotauros-v1.webp',
  orcos: 'suelo-orcos-v1.webp',
  bestiario: 'suelo-bestiario-v1.webp',
  duna: 'suelo-duna-v1.webp',
  fimbul: 'suelo-fimbul-v1.webp',
  forja: 'suelo-forja-v1.webp',
  goblins: 'suelo-goblins-v1.webp',
  grillete: 'suelo-grillete-v1.webp',
  jade: 'suelo-jade-v1.webp',
  kalevala: 'suelo-kalevala-v1.webp',
  marea: 'suelo-marea-v1.webp',
  nature: 'suelo-nature-v1.webp',
  olimpo: 'suelo-olimpo-v1.webp',
  order: 'suelo-order-v1.webp',
  plaga: 'suelo-plaga-v1.webp',
  samsara: 'suelo-samsara-v2.webp',
  sol: 'suelo-sol-v2.webp',
  shadow: 'suelo-shadow-v1.webp',
  tercios: 'suelo-tercios-v1.webp',
  void: 'suelo-void-v1.webp',
}

const DARK_FACTION_FLOORS = new Set([
  FACTION_FLOORS.forja, FACTION_FLOORS.goblins, FACTION_FLOORS.marea,
  FACTION_FLOORS.plaga, FACTION_FLOORS.shadow, FACTION_FLOORS.corsarios,
  FACTION_FLOORS.enanos, FACTION_FLOORS.hongos,
  FACTION_FLOORS.orcos, FACTION_FLOORS.minotauros, FACTION_FLOORS.grillete,
])

const factionTileMaps = new WeakMap<Texture, readonly Texture[]>()

// Cada losa muestra su fragmento de la talla completa. Las juntas siguen
// perteneciendo a la geometría del tablero y separan también los resaltados.
function FactionTileMaterial({ floor, position, material }: { floor: string; position: Position; material: ThreeElements['meshStandardMaterial'] }) {
  const source = useTexture(withBase(`/assets/terrain/${floor}`))
  // El maestro de Samsara incluye agua y escalones fuera del pavimento.
  // Recortarlos en UV mantiene el PNG y centra el mandala sobre las losas.
  const inset = floor === FACTION_FLOORS.samsara ? .13 : 0
  const span = (1 - 2 * inset) / BOARD_SIZE
  let maps = factionTileMaps.get(source)
  if (!maps) {
    maps = Array.from({ length: BOARD_CELL_COUNT }, (_, index) => {
      const map = source.clone()
      const { x, y } = CELL_POSITIONS[index]!
      map.colorSpace = SRGBColorSpace
      map.anisotropy = 4
      map.repeat.set(span, span)
      map.offset.set(inset + x * span, 1 - inset - (y + 1) * span)
      map.needsUpdate = true
      return map
    })
    factionTileMaps.set(source, maps)
  }
  const map = maps[position.y * BOARD_SIZE + position.x]
  const profile = scenarioMaterialForFloor(floor)
  const relief = { roughness: profile.roughness, metalness: profile.metalness, envMapIntensity: profile.environment, bumpMap: map, bumpScale: profile.bumpScale }
  // Un poco de luz del propio mapa recupera el grabado en los suelos oscuros.
  // En casillas con aviso, el color de juego tiene prioridad sobre el dibujo.
  if (material.emissiveIntensity === 0 && DARK_FACTION_FLOORS.has(floor)) {
    return <meshStandardMaterial key="relief" {...material} {...relief} map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.26} />
  }
  return <meshStandardMaterial key="markers" {...material} {...relief} map={map} emissiveMap={null} />
}

/** Mapa de brillo de las grietas de lava de la Caldera (mismos recortes que la roca). */
const LAVA_GLOW_MAP = '/assets/terrain/lava-caldera-brillo-v1.webp'

function DetailedTileMaterial({ variant, material, terrainStyle }: { variant: number; material: ThreeElements['meshStandardMaterial']; terrainStyle: keyof typeof NATURAL_TILE_MAPS }) {
  const source = useTexture(withBase(NATURAL_TILE_MAPS[terrainStyle]))
  const maps = useMemo(() => tileVariantsOf(source), [source])
  // En la Caldera, en reposo, solo brillan las grietas de lava. Cuando la
  // losa se resalta (despliegue, movimiento, peligro...) vuelve al brillo de
  // siempre en toda la losa, para que el resaltado se lea igual que en el
  // resto de escenarios. Va en un componente aparte para cargar el mapa de
  // brillo solo en la Caldera: cargarlo en todos los tableros retrasaba la
  // aparición de las fichas varios segundos en equipos lentos.
  const highlighted = typeof material.emissiveIntensity === 'number' && material.emissiveIntensity > 0
  if (terrainStyle === 'basalt' && !highlighted) {
    // Mientras llega el mapa de brillo, la losa se pinta con su roca sin
    // brillo: así la carga de la lava no detiene todo el tablero.
    return (
      <Suspense fallback={<meshStandardMaterial {...material} map={maps[variant]} />}>
        <LavaTileMaterial map={maps[variant]!} variant={variant} material={material} />
      </Suspense>
    )
  }
  return <meshStandardMaterial {...material} map={maps[variant]} emissiveMap={maps[variant]} />
}

function LavaTileMaterial({ map, variant, material }: { map: Texture; variant: number; material: ThreeElements['meshStandardMaterial'] }) {
  const glowSource = useTexture(withBase(LAVA_GLOW_MAP))
  const glows = useMemo(() => tileVariantsOf(glowSource), [glowSource])
  return <meshStandardMaterial {...material} map={map} emissiveMap={glows[variant]} emissive="#ff7a2a" emissiveIntensity={1.4} />
}

/**
 * Monta lo decorativo un momento después que el tablero. Con todo lo nuevo
 * (clima, coronas, marco, estandartes...) el primer fotograma tardaba tanto
 * en dibujarse que las fichas aparecían segundos tarde en equipos lentos.
 * Así se juega igual de pronto que antes y la decoración entra después.
 */
const DECOR_DELAY_MS = 1200
function useDeferredDecor(): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), DECOR_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [])
  return ready
}

/**
 * Mejora 9 · lectura al alejar la cámara. Las etiquetas usan `distanceFactor`,
 * así que su tamaño efectivo es 8.6 / (2·tan(22°)·distancia): ×0,96 en el
 * encuadre de partida, pero ×0,66 al alejarse del todo, y el nombre bajaba a
 * unos 8 px. Este suelo compensa por encima de ×0,8 ajustando `--label-zoom`
 * en el contenedor. No toca el acercamiento: el móvil acerca a propósito.
 */
export const LABEL_SCALE_FLOOR = 0.8
export const labelZoomFor = (distance: number): number => {
  const effective = 8.6 / (2 * Math.tan(MathUtils.degToRad(CAMERA_FOV / 2)) * distance)
  return Math.max(1, LABEL_SCALE_FLOOR / effective)
}

function LabelZoomFloor() {
  const camera = useThree((state) => state.camera)
  const controls = useThree((state) => state.controls) as unknown as { target?: Vector3 } | null
  const host = useThree((state) => state.gl.domElement)
  const last = useRef(1)
  useFrame(() => {
    const target = controls?.target
    if (!target) return
    const zoom = labelZoomFor(camera.position.distanceTo(target))
    if (Math.abs(zoom - last.current) < 0.02) return
    last.current = zoom
    host.closest<HTMLElement>('[data-testid="battle-board"]')?.style.setProperty('--label-zoom', zoom.toFixed(3))
  })
  return null
}

/** Marca de planificación: un rombo violeta que no tapa la losa ni capta clics. */
function PlanMarker({ surfaceY }: { surfaceY: number }) {
  return (
    <group position={[0, surfaceY, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]} raycast={() => null}>
        <ringGeometry args={[TILE_SIZE * .26, TILE_SIZE * .34, 4]} />
        <meshBasicMaterial color="#c58bff" toneMapped={false} transparent opacity={0.95} depthWrite={false} />
      </mesh>
      <mesh position={[0, .18, 0]} raycast={() => null}>
        <octahedronGeometry args={[.07]} />
        <meshBasicMaterial color="#e2c4ff" toneMapped={false} />
      </mesh>
    </group>
  )
}

const mixColor = (from: string, to: string, amount: number): string => `#${new Color(from).lerp(new Color(to), amount).getHexString()}`

/** El pulso de las casillas con luz: un solo reloj para todo el tablero. */
function CellLightBreath() {
  useFrame(({ clock }) => breatheCellLights(clock.elapsedTime))
  return null
}

const BoardCell = memo(function BoardCell({ position, elevation = 0, valid, hazard, occupied, scorched, rubble, cover, breach, ruinAccent, terrainStyle, floor, colossos, scenario, organicForest, own, deployRow, threatened, intent, colorblindMode, reducedMotion, onCell, onHover, marked = false, onMark }: { marked?: boolean; onMark?: (position: Position) => void; position: Position; elevation?: number; valid: boolean; hazard?: MovementHazard; occupied: boolean; scorched: boolean; rubble: boolean; cover: boolean; breach: boolean; ruinAccent?: string; terrainStyle: BoardTileStyle; floor?: string; colossos: boolean; scenario: ScenarioId; organicForest: boolean; own: boolean; deployRow: boolean; threatened: boolean; intent: 'move' | 'deploy'; colorblindMode?: boolean; reducedMotion: boolean; onCell: (position: Position) => void; onHover?: (position?: Position) => void }) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered && (valid || breach))
  const onClick = () => onCell(position)
  const zone = own ? 'own' : 'enemy'
  // Desplegar se marca en verde y mover en azul: son acciones distintas y
  // antes compartían color, así que la casilla iluminada no decía cuál era.
  // En modo daltonismo el verde de despliegue pasa a ámbar: puede aparecer
  // en el tablero a la vez que el rojo de "casilla amenazada" (en casillas
  // distintas), justo el par más difícil de distinguir para la forma más
  // común de daltonismo.
  const validColor = intent === 'deploy' ? (colorblindMode ? '#ffb648' : '#7ee6a8') : '#8fd4ff'
  const validEmissive = intent === 'deploy' ? (colorblindMode ? '#8a5411' : '#1c7a4a') : '#1f6f9e'
  // La losa es una piedra tallada de verdad: dibujo propio por casilla (seis
  // variantes repartidas para que no se vea el patrón), sombra de contacto
  // horneada en los bordes y mapa de rugosidad para que el material se lea
  // como la sustancia que es — basalto vitrificado, granito mojado o arena
  // seca reflejan la luz de forma muy distinta.
  const variant = tileVariantFor(position)
  const slab = boardTileTexture(terrainStyle, variant)
  const rough = boardTileRoughness(terrainStyle, variant)
  const normal = boardTileNormal(terrainStyle, variant)
  const tint = colossos
    ? own ? '#dce0d0' : '#becdc3'
    : ZONE_TINTS_BY_STYLE[terrainStyle][zone][(position.x * 7 + position.y * 13) % 3]!
  const hazardColor = hazard ? hazard.deaths > 0 ? '#ff5c52' : '#ffc04d' : undefined
  const color = hazardColor ?? (valid ? mixColor(tint, validColor, 0.3) : scorched ? '#c96a4a' : hovered && !occupied ? '#ffe9c0' : tint)
  const emissive = hazard ? (hazard.deaths > 0 ? '#a91e19' : '#8a4e0a') : valid
    ? validEmissive
    : scorched ? '#7a2c12'
    : hovered && !occupied ? '#4a3c22'
    : threatened ? '#5e1414'
    : deployRow ? '#4a3410'
    : '#000000'
  // Grosor real (antes 0.06-0.13 según estado): con más profundidad de losa
  // el canto lateral capta luz rasante y separa mejor una casilla de la
  // siguiente en vez de leerse como un plano pintado.
  const height = valid ? 0.16 : 0.11
  const material: ThreeElements['meshStandardMaterial'] = {
    map: slab, normalMap: normal, roughnessMap: rough, emissiveMap: slab,
    color, roughness: 1, metalness: terrainStyle === 'forge' ? 0.58 : 0.05,
    envMapIntensity: terrainStyle === 'forge' ? 2.2 : 1, emissive,
    emissiveIntensity: hazard ? 1.3 : valid ? 0.5 : scorched ? 1 : hovered ? 0.62 : threatened ? 0.7 : deployRow ? 0.38 : 0,
  }
  return (
    <mesh
      position={[boardX(position.x), elevation, boardZ(position.y)]}
      receiveShadow
      // Las 64 losas a la misma altura no se sombrean entre sí: proyectarlas
      // duplicaba 64 dibujos en el mapa de sombras sin cambiar la imagen.
      // Solo las terrazas elevadas (Puerta Profunda) dejan sombra útil.
      castShadow={elevation > 0}
      userData={{ validCell: valid, breakableObstacle: breach, cell: position }}
      onClick={(event) => { event.stopPropagation(); onClick() }}
      onContextMenu={(event) => {
        // Mejora 81: clic derecho marca la casilla para planificar (sin menú del navegador).
        if (!onMark) return
        event.stopPropagation()
        event.nativeEvent.preventDefault()
        onMark(position)
      }}
      onPointerEnter={() => { setHovered(true); onHover?.(position) }}
      onPointerLeave={() => { setHovered(false); onHover?.(undefined) }}
    >
      {terrainStyle === 'stone' || terrainStyle === 'basalt' || terrainStyle === 'moss' || terrainStyle === 'sand' || terrainStyle === 'ice' || terrainStyle === 'forest' || terrainStyle === 'tide' || terrainStyle === 'forge' || terrainStyle === 'glaze' || terrainStyle === 'sandstone'
        ? <primitive attach="geometry" object={boardSlabGeometry(height)} />
        : <boxGeometry args={[TILE_SIZE, height, TILE_SIZE]} />}
      {/* La normal se genera aparte: el color claro de una veta no debe
          convertirse en un relieve falso. El resplandor conserva el dibujo. */}
      <Suspense fallback={<meshStandardMaterial {...material} />}>
        {floor ? <FactionTileMaterial floor={floor} position={position} material={material} /> : <DetailedTileMaterial terrainStyle={terrainStyle === 'forest' && !organicForest ? 'bestiary' : terrainStyle} variant={((Math.imul(position.x + 1, 73856093) ^ Math.imul(position.y + 1, 19349663)) >>> 0) % 24} material={material} />}
      </Suspense>
      {valid && !hazard && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, height / 2 + 0.004, 0]} raycast={() => null} renderOrder={1}
        material={cellLightMaterial(intent === 'deploy' ? 'deploy' : 'move', hovered ? '#ffe9a8' : validColor)}>
        <planeGeometry args={[TILE_SIZE * 0.97, TILE_SIZE * 0.97]} />
      </mesh>}
      {hazard && <MovementHazardMarker hazard={hazard} surfaceY={height / 2 + .016} />}
      {breach && <>
        <mesh position={[0, .108, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} raycast={() => null}>
          <ringGeometry args={[TILE_SIZE * .61, TILE_SIZE * .72, 4]} />
          <meshBasicMaterial color={hovered ? '#fff3c3' : '#ffae43'} toneMapped={false} />
        </mesh>
        <mesh position={[0, .87, 0]} raycast={() => null}>
          <octahedronGeometry args={[hovered ? .082 : .062]} />
          <meshBasicMaterial color={hovered ? '#fff3c3' : '#ffae43'} toneMapped={false} />
        </mesh>
      </>}
      <TerrainMarks accent={ruinAccent} rubble={rubble} cover={cover} position={position} terrainStyle={terrainStyle} scenario={scenario} />
      {scorched && <ScorchMarks position={position} reducedMotion={reducedMotion} />}
      {marked && <PlanMarker surfaceY={height / 2 + .02} />}
    </mesh>
  )
})

/**
 * Terreno dibujado sobre la casilla: bloques de escombro para las ruinas y una
 * empalizada baja para la cobertura. Va como hijo de la losa, así que hereda su
 * posición y se mueve con ella.
 *
 * Las formas se derivan de la posición (no del azar) para que el mismo mapa se
 * vea siempre igual sin guardar nada extra en el estado.
 */
/**
 * Casilla abrasada: brasas subiendo y un rescoldo que respira en el suelo.
 *
 * Hasta ahora «abrasada» era solo un cambio de color de la losa. Es un efecto
 * que PERSISTE varios turnos y que cambia cómo se juega esa casilla, así que
 * merece leerse como fuego de verdad y no como una losa pintada de naranja —
 * sobre todo ahora que el resaltado sigue la textura y tiñe menos.
 *
 * Va como hijo de la losa, igual que el terreno, así que hereda su posición.
 */
const ScorchMarks = memo(function ScorchMarks({ position, reducedMotion }: { position: Position; reducedMotion: boolean }) {
  const embers = useRef<Group>(null)
  const glow = useRef<Mesh>(null)
  const texture = useMemo(() => glowTexture('ember'), [])
  // El desfase por casilla evita que todas las brasas del tablero suban a la vez.
  const offset = useMemo(() => ((position.x * 7 + position.y * 13) % 10) / 10, [position.x, position.y])
  const seeds = useMemo(
    () => Array.from({ length: 5 }, (_, index) => ({
      x: Math.cos(index * 2.1 + offset * 6) * 0.22,
      z: Math.sin(index * 1.6 + offset * 6) * 0.22,
      speed: 0.5 + (index % 3) * 0.22,
      phase: (index / 5 + offset) % 1,
    })),
    [offset],
  )
  useFrame(({ clock }) => {
    if (reducedMotion) return
    const t = clock.elapsedTime
    embers.current?.children.forEach((child, index) => {
      const seed = seeds[index]!
      // Ciclo propio por brasa: sube, se apaga y vuelve a nacer abajo.
      const life = (t * seed.speed + seed.phase) % 1
      child.position.set(seed.x * (1 + life * 0.6), 0.06 + life * 0.5, seed.z * (1 + life * 0.6))
      child.scale.setScalar(Math.max(0.001, Math.sin(life * Math.PI) * 0.13))
    })
    if (glow.current) {
      const material = glow.current.material as MeshBasicMaterial
      material.opacity = 0.24 + Math.sin(t * 1.8 + offset * 6) * 0.1
    }
  })
  return (
    <group position={[0, 0.06, 0]}>
      {/* Rescoldo a ras: la mancha caliente sobre la piedra. */}
      <mesh ref={glow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.36, 20]} />
        <meshBasicMaterial map={texture} color="#ff7a2e" transparent opacity={0.24} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      {!reducedMotion && (
        <group ref={embers}>
          {seeds.map((_, index) => (
            <sprite key={index}>
              <spriteMaterial map={texture} color="#ffb14d" transparent blending={AdditiveBlending} depthWrite={false} />
            </sprite>
          ))}
        </group>
      )}
    </group>
  )
})

/**
 * Piedra del pedestal del Nexo, por escena. Era el ÚLTIMO elemento genérico
 * del tablero: el mismo granito azulado en las seis, mientras el suelo, los
 * obstáculos, la costura y la atmósfera ya eran propios de cada sitio. Un
 * Nexo tallado en piedra azul oscura en mitad de una cueva de lava o de un
 * claro del bosque se lee como traído de fuera.
 */
const NEXUS_STONE: Readonly<Record<BoardTileStyle, { readonly base: string; readonly shaft: string; readonly crown: string }>> = {
  stone: { base: '#78818a', shaft: '#8c949a', crown: '#a0a4a3' },
  basalt: { base: '#505563', shaft: '#646a77', crown: '#7c808a' },
  // La piedra fría del Santuario conserva tono propio bajo el cristal ámbar.
  moss: { base: '#586c72', shaft: '#708080', crown: '#8b9690' },
  sand: { base: '#9b825b', shaft: '#b89c70', crown: '#d2b589' },
  ice: { base: '#576a73', shaft: '#6b7d84', crown: '#8c9da1' },
  forest: { base: '#646755', shaft: '#858573', crown: '#aaa28b' },
  tide: { base: '#53666b', shaft: '#728487', crown: '#92a2a0' },
  // El mapa ya aporta el bronce: multiplicarlo por gris oscuro duplicaba
  // el tinte y borraba las caras del pedestal, sobre todo al deteriorarse.
  forge: { base: '#b7b09c', shaft: '#c7c0ad', crown: '#d5cbb5' },
  glaze: { base: '#91978a', shaft: '#aeb8a8', crown: '#c2c9b6' },
  sandstone: { base: '#8e837e', shaft: '#b5a194', crown: '#c9b2a0' },
}


/**
 * Atmósfera a ras del tablero: lo que hace que el suelo esté VIVO y no sea
 * una foto. Cada escena tiene la suya, y va justo por encima de las losas —
 * los efectos que ya existen viven a nivel de escenario (a 4 unidades de
 * altura o en el horizonte) y desde la cámara no se leen como parte del
 * campo de juego.
 *
 * Deliberadamente MUY sutil y lento: esto está debajo de las fichas durante
 * toda la partida, así que cualquier cosa vistosa cansaría a los diez
 * minutos y competiría con los avisos de daño, que sí tienen que llamar la
 * atención.
 */
const BoardAtmosphere = memo(function BoardAtmosphere({ terrainStyle, quality, reducedMotion }: { terrainStyle: BoardTileStyle; quality: GraphicsQuality; reducedMotion: boolean }) {
  // En calidad baja no se dibuja: es lo primero que sobra si hay que ahorrar.
  if (quality === 'low') return null
  const span = BOARD_WORLD_SIZE * 0.98
  const look = {
    // Pavesas subiendo de las juntas calientes.
    basalt: { count: 26, color: '#ff8a3d', size: 3.4, speed: 0.5, opacity: 0.6, height: 1.5, y: 0.55 },
    // Nieve fina barriendo el hielo, casi a ras.
    ice: { count: 40, color: '#eaf6ff', size: 2.2, speed: 0.28, opacity: 0.55, height: 0.9, y: 0.35 },
    // Polvo de arena levantándose del patio.
    sand: { count: 30, color: '#f0d9a8', size: 2.6, speed: 0.34, opacity: 0.4, height: 1.1, y: 0.4 },
    // Bruma baja entre las losas del santuario.
    moss: { count: 22, color: '#9fc4d8', size: 4.2, speed: 0.16, opacity: 0.32, height: 0.8, y: 0.3 },
    // Motas de luz flotando en la plaza al amanecer.
    stone: { count: 24, color: '#ffe6b0', size: 2.8, speed: 0.2, opacity: 0.42, height: 1.3, y: 0.5 },
    // Polen y bichillos subiendo por los haces de luz del claro.
    forest: { count: 34, color: '#f2ffc4', size: 2.6, speed: 0.19, opacity: 0.5, height: 1.4, y: 0.5 },
    // Salpicadura en suspensión sobre la roca mojada.
    tide: { count: 30, color: '#bff0ea', size: 2.4, speed: 0.24, opacity: 0.44, height: 1.2, y: 0.42 },
    // Chispas de la fragua, cortas y vivas.
    forge: { count: 32, color: '#ffc069', size: 2.6, speed: 0.42, opacity: 0.6, height: 1.6, y: 0.45 },
    // Pavesas de incienso: pocas, lentas y doradas.
    glaze: { count: 22, color: '#ffe0a0', size: 2.2, speed: 0.16, opacity: 0.42, height: 1.5, y: 0.5 },
    // Ceniza sagrada y polvo dorado del templo.
    sandstone: { count: 26, color: '#ffd08a', size: 2.4, speed: 0.18, opacity: 0.44, height: 1.4, y: 0.46 },
  }[terrainStyle]
  return (
    <BudgetSparkles
      count={quality === 'high' ? look.count : Math.round(look.count * 0.55)}
      scale={[span, look.height, span]}
      position={[0, look.y, 0]}
      size={look.size}
      speed={reducedMotion ? 0 : look.speed}
      opacity={look.opacity}
      color={look.color}
    />
  )
})

/**
 * Costura del mediocampo: separa visualmente las dos mitades del tablero.
 * Cae exactamente en z=0 (entre las filas 3 y 4) por cómo está centrada la
 * cuadrícula, así que no hace falta calcular nada.
 */
function Midline({ terrainStyle, player, rival, reducedMotion = false }: { terrainStyle: BoardTileStyle; player?: FactionId; rival?: FactionId; reducedMotion?: boolean }) {
  // Altura: al engrosar las losas (0,11 normales y 0,16 resaltadas) esta
  // costura se quedó en 0,045, o sea POR DEBAJO de la cara superior de las
  // casillas — solo asomaba por la junta y perdía casi toda su fuerza. Sube
  // por encima de la losa más alta.
  const tone = {
    stone: '#e8c98a',
    basalt: '#ff9a4d',
    moss: '#9fd8c4',
    sand: '#f0d9a0',
    ice: '#b6e4ff',
    forest: '#cbe89a',
    tide: '#7fe3d4',
    forge: '#ffb347',
    glaze: '#f2c14e',
    sandstone: '#ffb454',
  }[terrainStyle]
  if (player && rival) return <FactionMidline player={player} rival={rival} fallback={tone} reducedMotion={reducedMotion} />
  return (
    <group position={[0, 0.092, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {/* Línea principal, del color de la escena en vez del ámbar de siempre:
          sobre el hielo del Fiordo el dorado desentonaba con todo lo demás. */}
      <mesh>
        <planeGeometry args={[BOARD_WORLD_HALF * 2, 0.045]} />
        <meshBasicMaterial color={tone} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      {/* Halo tenue a los lados: sin él la línea se corta en seco contra la
          piedra y parece pegada; así se funde con el suelo. */}
      <mesh>
        <planeGeometry args={[BOARD_WORLD_HALF * 2, 0.16]} />
        <meshBasicMaterial color={tone} transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </group>
  )
}

/**
 * Carta física sobre el tablero. Memoizada: el deslizamiento y los pulsos
 * viven en useFrame, así que el re-render solo hace falta cuando cambian
 * la pieza o sus marcas (selección, objetivo, disponibilidad).
 */
/** Cuánto dura cada salto de un paso de movimiento, en milisegundos. */
const HOP_STEP_MS = 190
/** Altura del arco de cada salto: sutil, solo para separar visualmente cada casilla cruzada. */
const HOP_HEIGHT = 0.16

interface HopPath {
  /** Casillas cruzadas, incluida la de salida y la de llegada. Siempre en línea recta: el motor nunca permite mover en diagonal. */
  readonly cells: readonly Position[]
  index: number
  segmentStart: number
}

/** Icono de cada veredicto de la previsión. */
const VERDICT_ICON: Readonly<Record<PreviewVerdict['tone'], string>> = {
  freeze: '❄', kill: '☠', hurt: '♥', counterKill: '☠', counter: '↩', safe: '✓', sink: '≈', pierce: '➶', nexus: '◆', lethal: '☠',
}

/**
 * Sellos de la previsión al apuntar: «Muere», «Sobrevive con 2», «Devuelve
 * 3»… cada uno con su color. Van sobre las dos fichas para que el jugador
 * vea de un vistazo qué gana y qué arriesga antes de confirmar el ataque.
 */
function VerdictBadges({ verdicts }: { verdicts: readonly PreviewVerdict[] }) {
  return (
    <div className={styles.verdicts}>
      {verdicts.map((verdict) => (
        <div key={verdict.title} className={styles.verdict} data-tone={verdict.tone}>
          <span className={styles.verdictIcon}>{VERDICT_ICON[verdict.tone]}</span>
          <strong>{verdict.title}</strong>
          {verdict.detail && <small>{verdict.detail}</small>}
        </div>
      ))}
    </div>
  )
}

/**
 * Ficha a la que va de verdad el puntero cuando hay varias cartas de pie una
 * detrás de otra: la primera que sea objetivo válido o, si ninguna lo es, la
 * más cercana. Cada grupo de ficha lleva en userData su id y si es objetivo.
 */
const preferredPiece = (event: ThreeEvent<MouseEvent | PointerEvent>): string | undefined => {
  let first: string | undefined
  for (const hit of event.intersections) {
    let node: Object3D | null = hit.object
    while (node && node.userData?.pieceId === undefined) node = node.parent
    if (!node) continue
    const id = node.userData.pieceId as string
    if (node.userData.targetable) return id
    first ??= id
  }
  return first
}

const HIT_FLASH_MS = 160

/**
 * Marca que deja el arma del atacante en la carta golpeada: los tajos cortan,
 * las garras desgarran, lo pesado agrieta y los proyectiles perforan.
 */
const markKindFor = (impact: AnimationEvent | undefined): number => {
  if (!impact || impact.type !== 'damage' || !impact.cardId) return 0
  const attacker = CARD_BY_ID[impact.cardId]
  if (!attacker || attacker.type !== 'unit') return 0
  const melee = !impact.from || !impact.to || Math.abs(impact.from.x - impact.to.x) + Math.abs(impact.from.y - impact.to.y) <= 1
  const kind = attackKindFor(attacker, melee)
  return kind === 'slash' ? 1 : kind === 'claw' ? 2 : kind === 'crush' ? 3
    : kind === 'arrow' || kind === 'shot' || kind === 'bolt' || kind === 'barbs' ? 4 : 0
}

/** Inclinación máxima (rad) de la ficha hacia donde se mueve. */
const MOVE_LEAN = 0.14
/** Cuánto dura el giro de las aliadas hacia el asesino (V36). */
const GLARE_MS = 1100
/** Cuánto dura el bamboleo de las vecinas al aterrizar una carta pesada. */
const TREMOR_MS = 700

const BoardCard = memo(function BoardCard({ glareKey, glareX = 0, tremorKey, tremorDelayMs = 0, outcome, trophy = false, deploying = false, piece, boardLayout, turn, runo, formationBonus, hordeBonus, selected, targetable, ready, active, mine, crowded, stackSafe, onPiece, onInspect, onHover, previewLines, reducedMotion, impulse, impact, arrival, waiting }: { glareKey?: string; glareX?: number; tremorKey?: string; tremorDelayMs?: number; outcome?: 'cheer' | 'kneel'; trophy?: boolean; deploying?: boolean; piece: BoardPiece; boardLayout?: MatchState['boardLayout']; turn: number; runo: number; formationBonus: number; hordeBonus: number; selected: boolean; targetable: boolean; ready: boolean; active: boolean; mine: boolean; crowded: boolean; stackSafe: boolean; onPiece: (pieceId: string) => void; onInspect?: (cardId: string, pieceId?: string) => void; onHover?: (pieceId?: string) => void; previewLines?: readonly PreviewVerdict[]; reducedMotion: boolean; impulse?: Impulse; impact?: AnimationEvent; arrival?: AnimationEvent; waiting: boolean }) {
  const card = CARD_BY_ID[piece.cardId]
  const displayedAttack = Math.max(0, (card?.attack ?? 0) + piece.attackModifier + (card?.type === 'unit' ? runoAttackBonus(runo) : 0) + formationBonus + hordeBonus)
  const factionFrame = cardFrameFor(card?.faction)
  const texture = useCardFaceTexture(card, card?.art.webp ?? '/assets/cards/art/fuente-furia.webp')
  // Venganza (V36): cuándo empieza a girarse hacia el asesino de una aliada.
  const glareAt = useRef(-Infinity)
  useEffect(() => {
    if (glareKey) glareAt.current = performance.now()
  }, [glareKey])
  // Onda al aterrizar (V6): cuándo empieza a mecerse por una carta pesada vecina.
  const tremorAt = useRef(-Infinity)
  useEffect(() => {
    if (tremorKey) tremorAt.current = performance.now() + tremorDelayMs
  }, [tremorKey, tremorDelayMs])
  const outcomePhase = useMemo(() => [...piece.instanceId].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 7, [piece.instanceId])
  const group = useRef<Group>(null)
  const presentation = useRef<Group>(null)
  const arrivalGroup = useRef<Group>(null)
  const label = useRef<HTMLDivElement>(null)
  const arrivingSince = useRef<number | null>(null)
  useEffect(() => {
    arrivingSince.current = arrival && !reducedMotion ? performance.now() : null
  }, [arrival, reducedMotion])
  const underglow = useRef<Mesh>(null)
  /** Lupa: al pasar el ratón la carta crece y se adelanta hacia la cámara. */
  const lupa = useRef<Group>(null)
  const readyRing = useRef<Mesh>(null)
  const stunOrbit = useRef<Group>(null)
  const contactShadow = useRef<Mesh>(null)
  const plinth = useRef<Group>(null)
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  const target = useMemo(() => ({ x: boardX(piece.position.x), z: boardZ(piece.position.y) }), [piece.position.x, piece.position.y])
  const cellElevation = boardLayout === 'dwarven-gate' ? dwarvenCellElevation(piece.position) : 0
  /**
   * Trayectoria de salto: antes un movimiento de varias casillas se veía como
   * un deslizamiento continuo hacia el destino final, sin distinguir cuántas
   * casillas cruzaba. Como el motor nunca permite mover en diagonal
   * (`pathIsClear` lo rechaza), la ruta entre la posición anterior y la
   * nueva es siempre una línea recta de casillas — se anima cruzándolas una
   * a una, con un pequeño arco por salto, en vez de una sola línea continua.
   */
  const prevGridPos = useRef(piece.position)
  const hop = useRef<HopPath | null>(null)
  /** Grupo intermedio del golpe: se desplaza sobre la posición de la casilla,
      sin tocarla — el amortiguado de `group` la persigue cada fotograma y
      sumarle el desplazamiento ahí lo haría converger de vuelta a medias. */
  const strike = useRef<Group>(null)
  /** Grupo que encara la ficha hacia la cámara girando solo sobre su eje vertical. */
  const facing = useRef<Group>(null)
  // Evita crear un vector nuevo por ficha y fotograma al orientar el arte.
  const localCamera = useMemo(() => new Vector3(), [])
  const impulseRun = useRef<{ start: number; dx: number; dz: number; kind: Impulse['kind']; durationMs: number; weight: number; lethal: boolean } | null>(null)
  useEffect(() => {
    if (!impulse || reducedMotion) return
    impulseRun.current = { start: performance.now(), dx: impulse.dx, dz: impulse.dz, kind: impulse.kind, durationMs: impulse.durationMs, weight: impulse.weight ?? 0.5, lethal: Boolean(impulse.lethal) }
  }, [impulse, reducedMotion])
  useEffect(() => {
    const prev = prevGridPos.current
    prevGridPos.current = piece.position
    if (reducedMotion || (prev.x === piece.position.x && prev.y === piece.position.y)) return
    const dx = Math.sign(piece.position.x - prev.x)
    const dy = Math.sign(piece.position.y - prev.y)
    const cells: Position[] = [prev]
    let x = prev.x
    let y = prev.y
    // Tope de seguridad (BOARD_SIZE pasos): si algún día un efecto teletransporta
    // en vez de mover, esto evita un bucle infinito en vez de una animación rara.
    for (let steps = 0; steps < BOARD_SIZE && (x !== piece.position.x || y !== piece.position.y); steps += 1) {
      x += dx
      y += dy
      cells.push({ x, y })
    }
    hop.current = { cells, index: 0, segmentStart: performance.now() }
    // Depende de x/y sueltos, no del objeto `piece.position`: MatchState es
    // inmutable, así que solo cambia de referencia cuando de verdad cambia el
    // valor, pero depender del objeto entero perdería la comparación
    // primitiva y volvería a disparar el efecto en cualquier otro cambio de
    // la ficha (Vida, estados...) que reconstruya `piece` sin mover nada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [piece.position.x, piece.position.y, reducedMotion])
  const frost = piece.statuses.find((status) => status.kind === 'frozen')
  const frostTurns = frost ? Math.max(0, Math.ceil((frost.expiresOnTurn - turn) / 2)) : 0
  const frozen = frostTurns > 0
  const stunned = piece.statuses.some((status) => status.kind === 'stunned')
  const cursed = piece.statuses.some((status) => status.kind === 'cursed')
  const infected = piece.statuses.some((status) => status.kind === 'infected')
  const shielded = piece.statuses.reduce((total, status) => total + (status.kind === 'shielded' ? status.amount : 0), 0)
  const sigils = useMemo(() => activeSigils(piece, turn), [piece, turn])
  const spent = active && piece.attackedThisTurn
  const hasGesta = (piece.gestaCount ?? 0) > 0
  const isLegendPiece = (piece.gestaCount ?? 0) >= 2
  const isHunted = piece.huntedOnTurn !== undefined
  const glowColor = targetable ? '#ffd257' : hasGesta ? '#ffe280' : mine ? '#f1c15f' : '#ff6b65'
  const artMaterial = useRef<MeshStandardMaterial>(null)
  // Luz propia del arte: sube de 0,6 a 0,72 para que la ilustración no se
  // apague en escenarios oscuros (Caldera, Puerta Profunda). La agotada sigue
  // claramente más apagada para que se note que ya actuó.
  const artGlowBase = useRef(0.72)
  useEffect(() => { artGlowBase.current = spent ? 0.34 : 0.72 }, [spent])
  const flyer = Boolean(card?.keywords.includes('flying') || piece.grantedKeywords?.includes('flying'))
  // Arte vivo solo en míticas y nunca con movimiento reducido.
  const livingArt = card?.rarity === 'mythic' && !reducedMotion
  const livingCompiler = useMemo(() => livingArtCompiler(livingArtRect(factionFrame?.art), [...piece.instanceId].length * 0.7), [factionFrame, piece.instanceId])
  const idleKind = useMemo(() => idleKindOf(piece.cardId, flyer), [piece.cardId, flyer])
  const idlePhase = useMemo(() => [...piece.instanceId].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 628 / 100, [piece.instanceId])
  useFrame(({ clock, camera }, delta) => {
    if (livingArt) LIVING_ART_TIME.value = clock.elapsedTime
    const node = group.current
    if (!node) return
    const pose = arrival && arrivingSince.current !== null && !reducedMotion && card
      ? arrivalMotion(card.faction, Math.min(1, (performance.now() - arrivingSince.current) / Math.max(1, arrival.durationMs)), card.type === 'structure')
      : undefined
    const visible = reducedMotion || (!waiting && (pose?.visible ?? !arrival))
    if (presentation.current) presentation.current.visible = visible
    // Html tiene su propia capa DOM y no hereda Group.visible de Three.
    if (label.current) {
      const visibility = visible ? 'visible' : 'hidden'
      const opacity = String(pose?.labelOpacity ?? 1)
      if (label.current.style.visibility !== visibility) label.current.style.visibility = visibility
      if (label.current.style.opacity !== opacity) label.current.style.opacity = opacity
    }
    if (arrivalGroup.current) {
      // F35: sin llegada en curso manda el gesto de reposo de su especie. Una
      // agotada, congelada o que se está leyendo de cerca se queda quieta.
      const idle = pose || reducedMotion || spent || frozen || hovered || hop.current ? STILL : idlePose(idleKind, clock.elapsedTime, idlePhase)
      const rest = pose ? 1 : 1 - Math.exp(-delta * 7)
      const body = arrivalGroup.current
      body.position.y = pose ? pose.height : MathUtils.lerp(body.position.y, idle.rise, rest)
      if (pose) body.scale.setScalar(pose.scale)
      else body.scale.set(1, MathUtils.lerp(body.scale.y, idle.stretch, rest), 1)
      body.rotation.set(
        pose ? pose.lean : MathUtils.lerp(body.rotation.x, idle.lean, rest),
        pose ? pose.turn : MathUtils.lerp(body.rotation.y, idle.turn, rest),
        pose ? 0 : MathUtils.lerp(body.rotation.z, idle.roll, rest),
      )
    }
    const speed = 8
    const lift = selected ? 0.3 : hovered ? 0.22 : 0.15
    const path = hop.current
    // Inclinación al moverse (V16): la ficha se ladea hacia donde va, como si
    // tuviera peso, y se endereza al llegar.
    let leanX = 0
    let leanZ = 0
    if (reducedMotion) {
      // Bajo demanda puede haber un solo fotograma. Amortiguar muy rápido
      // aún dejaba un pequeño desplazamiento pendiente hasta otro evento.
      hop.current = null
      impulseRun.current = null
      node.position.set(target.x, lift + cellElevation, target.z)
    } else if (path && path.index < path.cells.length - 1) {
      const elapsed = performance.now() - path.segmentStart
      const progress = Math.min(1, elapsed / HOP_STEP_MS)
      const from = path.cells[path.index]!
      const to = path.cells[path.index + 1]!
      node.position.x = MathUtils.lerp(boardX(from.x), boardX(to.x), progress)
      node.position.z = MathUtils.lerp(boardZ(from.y), boardZ(to.y), progress)
      const stepX = boardX(to.x) - boardX(from.x)
      const stepZ = boardZ(to.y) - boardZ(from.y)
      const stepLength = Math.max(0.001, Math.hypot(stepX, stepZ))
      leanX = (stepZ / stepLength) * MOVE_LEAN
      leanZ = -(stepX / stepLength) * MOVE_LEAN
      // Arco por salto: sube y baja dentro de cada casilla cruzada, para que
      // se lean como pasos separados en vez de un deslizamiento continuo.
      const stepElevation = boardLayout === 'dwarven-gate'
        ? MathUtils.lerp(dwarvenCellElevation(from), dwarvenCellElevation(to), progress) : 0
      node.position.y = MathUtils.damp(node.position.y, lift + stepElevation + Math.sin(progress * Math.PI) * (flyer ? HOP_HEIGHT * 1.75 : HOP_HEIGHT), speed, delta)
      if (progress >= 1) {
        path.index += 1
        path.segmentStart = performance.now()
        if (path.index >= path.cells.length - 1) hop.current = null
      }
    } else {
      node.position.x = MathUtils.damp(node.position.x, target.x, speed, delta)
      node.position.z = MathUtils.damp(node.position.z, target.z, speed, delta)
      // Reposo vivo: las voladoras flotan más altas y se mecen; el resto
      // respira apenas. El desfase por ficha evita que todo el tablero suba
      // y baje a la vez como un único bloque.
      const idle = flyer
        ? 0.09 + Math.sin(clock.elapsedTime * 1.7 + idlePhase) * 0.05
        : Math.sin(clock.elapsedTime * 1.1 + idlePhase) * 0.012
      node.position.y = MathUtils.damp(node.position.y, lift + cellElevation + idle, speed, delta)
    }
    const turnAngle = selected ? (piece.owner === 'player' ? -0.08 : 0.08) : 0
    node.rotation.y = reducedMotion ? turnAngle : MathUtils.damp(node.rotation.y, turnAngle, speed, delta)
    // La ficha encara a la cámara girando SOLO sobre su eje vertical, como un
    // standee de mesa al que se le da la vuelta para mirarlo: desde un lateral
    // exacto, una lámina plana se vería de canto y la ilustración desaparecía.
    // Va en un grupo propio, por dentro del que hace la embestida: si girase el
    // grupo exterior, el desplazamiento del golpe giraría con él y saldría
    // disparado en la dirección equivocada.
    const face = facing.current
    if (face && face.parent) {
      const local = face.parent.worldToLocal(localCamera.copy(camera.position))
      const wanted = Math.atan2(local.x, local.z)
      // Camino más corto: sin esto, cruzar ±PI da una vuelta entera de más.
      const current = face.rotation.y
      const shortest = current + Math.atan2(Math.sin(wanted - current), Math.cos(wanted - current))
      face.rotation.y = reducedMotion ? wanted : MathUtils.damp(current, shortest, 6, delta)
    }
    // Agotada: la carta descansa ligeramente girada, como una carta «tapeada».
    node.rotation.z = reducedMotion ? (spent ? 0.16 : 0) : MathUtils.damp(node.rotation.z, (spent ? 0.16 : 0) + leanZ, speed, delta)
    node.rotation.x = reducedMotion ? 0 : MathUtils.damp(node.rotation.x, leanX, speed, delta)
    if (contactShadow.current) {
      // La sombra vive en el mundo, fuera del giro y la elevación de la carta:
      // así tampoco se inclina al agotarse ni acompaña la embestida.
      contactShadow.current.position.set(node.position.x, 0.103 + cellElevation, node.position.z + 0.04)
      const height = Math.max(0, node.position.y - cellElevation - 0.15 + (pose?.height ?? 0))
      contactShadow.current.scale.setScalar(1 + height * 0.6)
      ;(contactShadow.current.material as MeshBasicMaterial).opacity = 0.72 / (1 + height * 2)
    }
    if (plinth.current) {
      plinth.current.position.set(node.position.x, 0.15 + cellElevation, node.position.z)
      plinth.current.rotation.y = node.rotation.y + (facing.current?.rotation.y ?? 0)
    }
    const zoom = lupa.current
    if (zoom) {
      // Solo con el ratón encima y sin estar colocando una carta: al desplegar,
      // una carta crecida taparía justo la casilla en la que se quiere soltar.
      const magnify = hovered && !deploying && !selected
      const scale = magnify ? 1.3 : 1
      // El grupo `facing` ya mira a la cámara: su +Z apunta hacia ella, así que
      // adelantar en Z acerca la carta sin depender de dónde esté la vista.
      const forward = magnify ? 0.32 : 0
      const up = magnify ? 0.12 : 0
      if (reducedMotion) {
        zoom.scale.setScalar(scale)
        zoom.position.set(0, up, forward)
      } else {
        zoom.scale.setScalar(MathUtils.damp(zoom.scale.x, scale, 12, delta))
        zoom.position.z = MathUtils.damp(zoom.position.z, forward, 12, delta)
        zoom.position.y = MathUtils.damp(zoom.position.y, up, 12, delta)
      }
    }
    if (underglow.current) {
      // El resplandor del suelo hace el trabajo que antes hacía el marco:
      // dice de quién es la ficha y late cuando se puede atacar.
      underglow.current.position.set(node.position.x, 0.106 + cellElevation, node.position.z)
      const material = underglow.current.material as MeshBasicMaterial
      const base = selected ? 0.95 : hovered ? 0.7 : 0.42
      // A 1 de Vida el resplandor late en rojo (salvo que sea objetivo, que
      // manda el dorado): se ve de un vistazo qué ficha está a un golpe.
      const dying = piece.currentHealth === 1 && !targetable && !reducedMotion
      // Aura de mejora (V43): con Ataque potenciado el resplandor vira a
      // naranja y respira despacio, para ver qué ficha viene cargada.
      const empowered = !dying && !targetable && displayedAttack > (card?.attack ?? 0)
      material.color.set(dying ? '#ff2a1f' : empowered ? '#ff9a2e' : glowColor)
      material.opacity = targetable && !reducedMotion ? 0.65 + Math.sin(clock.elapsedTime * 5.2) * 0.3
        : dying ? 0.5 + Math.sin(clock.elapsedTime * 4) * 0.35
        : empowered && !reducedMotion ? Math.max(base, 0.55 + Math.sin(clock.elapsedTime * 1.6) * 0.2) : base
    }
    if (readyRing.current) {
      const material = readyRing.current.material as MeshBasicMaterial
      material.opacity = reducedMotion ? 0.32 : 0.24 + (Math.sin(clock.elapsedTime * 2.1) + 1) * 0.09
    }
    // Aturdida: chispas dando vueltas por encima, la señal de siempre para
    // «esta no va a poder pegar». Giran despacio y suben y bajan un poco.
    if (stunOrbit.current && !reducedMotion) {
      const t = clock.elapsedTime
      stunOrbit.current.rotation.y = t * 1.6
      stunOrbit.current.children.forEach((child, index) => {
        child.position.y = Math.sin(t * 3 + index * 2.1) * 0.06
        // Escala del primer intento: 0,10. A la distancia real de la cámara
        // las chispas eran puntitos que no se distinguían del ruido de la
        // escena; hay que irse a más del doble para que se lean como chispas.
        child.scale.setScalar(0.24 + Math.sin(t * 4 + index * 1.7) * 0.06)
      })
    }
    // Embestida / retroceso: ida y vuelta con seno, para que salga y regrese
    // en el mismo gesto sin dejar la ficha descolocada si se corta a medias.
    // Destello blanco del arte al recibir el golpe: el mismo material sube su
    // autoiluminación unos 160 ms y vuelve. Marca el instante del impacto sin
    // añadir ninguna malla ni dibujo a la escena.
    const art = artMaterial.current
    if (art) {
      const run = impulseRun.current
      const since = run?.kind === 'recoil' ? performance.now() - run.start : Infinity
      const flash = reducedMotion ? 0 : Math.max(0, 1 - since / HIT_FLASH_MS)
      const wanted = artGlowBase.current + flash * flash * (1.1 + (run?.weight ?? 0.5) * 0.9)
      if (art.emissiveIntensity !== wanted) art.emissiveIntensity = wanted
    }
    const strikeNode = strike.current
    if (strikeNode) {
      const run = impulseRun.current
      if (reducedMotion) {
        strikeNode.position.set(0, 0, 0)
        strikeNode.rotation.set(0, 0, 0)
        strikeNode.scale.setScalar(1)
      } else if (run) {
        const progress = Math.min(1, (performance.now() - run.start) / Math.max(1, run.durationMs))
        const pose = combatPose(run.kind, progress, run.weight, run.lethal)
        strikeNode.position.set(run.dx * pose.reach, pose.lift, run.dz * pose.reach)
        strikeNode.rotation.set(run.dz * pose.lean, 0, -run.dx * pose.lean)
        // Aplastamiento breve al encajar el golpe: la carta se achata y se
        // ensancha en el primer cuarto del retroceso. Sin él, el impacto
        // movía la ficha entera como un bloque rígido y no se notaba el choque.
        const squash = run.kind === 'recoil' ? Math.max(0, 1 - progress / 0.25) * Math.min(1, progress / 0.04) * (0.05 + 0.07 * run.weight) : 0
        strikeNode.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5)
        if (progress >= 1) {
          impulseRun.current = null
          strikeNode.scale.setScalar(1)
        }
      } else if (!reducedMotion && performance.now() - glareAt.current < GLARE_MS) {
        const progress = (performance.now() - glareAt.current) / GLARE_MS
        const turnTo = Math.sign(glareX - target.x) || 1
        strikeNode.rotation.set(0, turnTo * Math.sin(progress * Math.PI) * 0.6, 0)
        strikeNode.position.set(0, 0, 0)
      } else if (!reducedMotion && performance.now() - tremorAt.current < TREMOR_MS && performance.now() >= tremorAt.current) {
        const progress = (performance.now() - tremorAt.current) / TREMOR_MS
        const sway = Math.sin(progress * Math.PI * 5) * (1 - progress) * 0.07
        strikeNode.rotation.set(sway * 0.4, 0, sway)
        strikeNode.position.set(0, Math.abs(sway) * 0.4, 0)
      } else if (outcome) {
        // Tablero que se vacía (V87): al acabar la partida las supervivientes
        // del ganador saltan, cada una a su ritmo, y las del perdedor se
        // inclinan despacio hacia delante, como arrodilladas.
        const t = clock.elapsedTime + outcomePhase
        if (outcome === 'cheer') {
          strikeNode.position.set(0, Math.abs(Math.sin(t * 4.2)) * 0.22, 0)
          strikeNode.rotation.set(0, 0, Math.sin(t * 4.2) * 0.05)
        } else {
          strikeNode.rotation.x += (-0.38 - strikeNode.rotation.x) * 0.04
          strikeNode.position.y += (-0.08 - strikeNode.position.y) * 0.04
        }
      } else if (strikeNode.position.lengthSq() > 0.00001 || strikeNode.scale.x !== 1) {
        strikeNode.position.set(0, 0, 0)
        strikeNode.rotation.set(0, 0, 0)
        strikeNode.scale.setScalar(1)
      }
    }
  })
  if (!card) return null
  const onClick = () => onPiece(piece.instanceId)
  const onDoubleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onInspect?.(piece.cardId, piece.instanceId)
  }
  const maxHealth = Math.max(1, (card.health ?? card.resistance ?? 1) + (piece.formationHealthApplied ?? 0) + (piece.herdHealthApplied ?? 0) + (piece.myceliumHealthApplied ?? 0) + (piece.hordeHealthApplied ?? 0) + (piece.permanentHealthBonus ?? 0) - (piece.permanentHealthPenalty ?? 0))
  const damaged = piece.currentHealth < maxHealth
  // Propia o rival se distinguía por el color del marco (a petición del
  // usuario: costaba distinguirlas). Sin marco, lo dice el resplandor del
  // suelo bajo la ficha: dorado las propias, rojo las rivales, ámbar al poder
  // atacarla. No toca la carta, que se ve tal cual.
  return (
    <group ref={presentation} visible={reducedMotion || (!waiting && !arrival)}>
      {card.type === 'structure' && <group ref={plinth} position={[target.x, 0.15 + cellElevation, target.z]}><CardPlinth mine={mine} /></group>}
      <mesh ref={contactShadow} rotation={[-Math.PI / 2, 0, 0]} position={[target.x, 0.103 + cellElevation, target.z + 0.04]}>
        <primitive attach="geometry" object={CARD_SHADOW_GEOMETRY} dispose={null} />
        <meshBasicMaterial map={contactShadowTexture()} transparent depthWrite={false} opacity={0.72} />
      </mesh>
      <mesh ref={underglow} rotation={[-Math.PI / 2, 0, 0]} position={[target.x, 0.106 + cellElevation, target.z]} scale={isLegendPiece ? 1.28 : 1.18} raycast={() => null}>
        <primitive attach="geometry" object={CARD_SHADOW_GEOMETRY} dispose={null} />
        <meshBasicMaterial map={glowTexture(mine ? 'gold' : 'ember')} color={glowColor} transparent opacity={isLegendPiece ? 0.62 : 0.42}
          blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {selected && !reducedMotion && <FactionTrail color={FACTION_BY_ID[card.faction].accentColor} anchor={group} />}
      {isHunted && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[target.x, 0.112 + cellElevation, target.z]} raycast={() => null}>
          <ringGeometry args={[0.42, 0.49, 24]} />
          <meshBasicMaterial color="#ffb84d" transparent opacity={0.85} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      )}
    <group
      ref={group}
      position={[target.x, 0.15 + cellElevation, target.z]}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        // Al colocar una carta desde la mano ninguna ficha es objetivo: el
        // clic sobre una carta de pie que tapa una casilla válida sigue hasta
        // la casilla (si no, no se podía desplegar entre dos fichas).
        if (deploying && !targetable && event.intersections.some((hit) => hit.object.userData?.validCell)) return
        // Un objetivo tapado por otra carta (la propia atacante, casi siempre:
        // el rival está justo detrás desde la cámara) tiene prioridad. Esta
        // ficha deja pasar el clic y lo recibe el objetivo de detrás.
        const preferred = preferredPiece(event)
        if (preferred && preferred !== piece.instanceId) return
        event.stopPropagation()
        onClick()
      }}
      onDoubleClick={onDoubleClick}
      onPointerEnter={(event: ThreeEvent<PointerEvent>) => { setHovered(true); onHover?.(preferredPiece(event) ?? piece.instanceId) }}
      onPointerMove={(event: ThreeEvent<PointerEvent>) => {
        // Se recalcula al moverse: al pasar por encima de dos cartas solapadas
        // el aviso de ataque sale para el objetivo aunque asome poco.
        const preferred = preferredPiece(event)
        if (preferred) onHover?.(preferred)
      }}
      onPointerLeave={() => { setHovered(false); onHover?.(undefined) }}
      userData={{ pieceId: piece.instanceId, targetable }}
    >
      <group ref={strike} name="embestida">
      <group ref={arrivalGroup}>
      {/* Aura de rareza en reposo: la rara suelta alguna mota; la mítica, un
          enjambre dorado. Así una mítica se reconoce en el tablero de lejos. */}
      {card && !reducedMotion && (card.rarity === 'mythic' || card.rarity === 'rare') && (
        // Sin raycast: los puntos cuentan como parte de la ficha para el clic y
        // three los toca con un margen de 1 unidad de mundo, así que el aura se
        // tragaba los clics y el hover de las casillas y fichas vecinas.
        <BudgetSparkles count={card.rarity === 'mythic' ? 14 : 5} scale={[0.9, 1.1, 0.5]} position={[0, 0.55, 0]} size={card.rarity === 'mythic' ? 3.2 : 2.2}
          speed={0.35} opacity={0.8} color={card.rarity === 'mythic' ? '#ffd76a' : '#9fd0ff'} raycast={() => null} />
      )}
      <group ref={facing}>
      {/* Standee: frame + arte, inclinados (prueba) en vez de tumbados del todo.
          Se eleva CARD_STAND_RISE para que, al girar desde su centro, el borde
          inferior quede a ras de la casilla en vez de hundirse en ella. */}
      <group ref={lupa}>
      <group position={[0, CARD_STAND_RISE, 0]} scale={CARD_SCALE} rotation={[CARD_STAND_TILT, 0, 0]}>
        {/* El arte NUNCA se gira según el dueño de la pieza: sin rotación del
            grupo exterior (partida en solitario, o el anfitrión en PvP), la
            orientación de este plano es independiente de dónde esté en el
            tablero — solo depende de su propia jerarquía de rotaciones, no
            de la posición. Un giro condicionado al dueño ("pieza rival →
            180°") llevaba tiempo dejando el arte de las piezas rivales al
            revés tanto en solitario como en PvP (confirmado por captura del
            usuario), verificado numéricamente con Three.js real antes de
            quitarlo: con el giro fijo en 0 para TODAS las piezas, los cuatro
            casos (propia/rival × anfitrión/invitado) dan la misma
            orientación "hacia arriba", la correcta. */}
        {/* El arte se auto-ilumina (emissiveMap con el mismo mapa): con solo
            `map` dependía de la luz del escenario y en Aether Citadel o la
            Caldera las unidades salían casi negras — ilegibles en la captura
            real. Así la ilustración se lee igual en los tres escenarios sin
            tocar la iluminación de ninguno. */}
        {/*
            DOS caras con arte, una a cada lado de la losa del marco.

            Antes había un solo plano apoyado sobre la cara superior, con
            `side={DoubleSide}`. Eso no bastaba: la losa del marco es SÓLIDA y
            tapa el plano desde el otro lado, así que al orbitar la cámara (o
            simplemente siendo el invitado de una partida en línea, que ve la
            escena girada 180°) la ficha se veía como un rectángulo dorado liso
            sin ilustración — reportado con capturas por el usuario.

            La cara de atrás va rotada [-PI/2, PI, 0], verificado con Three.js
            real: dejar la normal opuesta a la del frente manteniendo el mismo
            vector "arriba" solo lo consigue esa rotación (y su equivalente
            [PI/2, 0, PI]). Al ser una rotación pura, no hay reflexión: la
            ilustración se ve DERECHA desde los dos lados, no en espejo, que es
            lo que pasaba antes con la cara doble del plano único.
        */}
          <mesh castShadow userData={{ cardFace: true }}>
            <primitive attach="geometry" object={factionFrame ? CARD_ART_FACTION : CARD_ART_DEFAULT} dispose={null} />
            {/* alphaTest recorta la silueta impresa de cada facción (esquinas
                y picos del marco) también en la sombra, sin pasar a transparente. */}
            <meshStandardMaterial
              key={livingArt ? 'living' : 'still'}
              ref={artMaterial}
              alphaTest={0.5}
              onBeforeCompile={livingArt ? livingCompiler : undefined}
              customProgramCacheKey={livingArt ? LIVING_ART_CACHE_KEY : undefined}
              map={texture}
              emissiveMap={texture}
              emissive="#ffffff"
              emissiveIntensity={spent ? 0.34 : 0.72}
              roughness={0.62}
              color={frozen ? '#9fd4ef' : spent ? '#8f8f96' : '#ffffff'}
            />
          </mesh>
          {(card.rarity === 'rare' || card.rarity === 'mythic') && (
            <CardSheen texture={texture} rarity={card.rarity} width={factionFrame ? CARD_FACE_WIDTH : CARD_PLAIN_WIDTH}
              height={CARD_FACE_HEIGHT} phase={idlePhase} reducedMotion={reducedMotion} />
          )}
        <CardSurfaceWear markKind={markKindFor(impact)} width={factionFrame ? CARD_FACE_WIDTH : CARD_PLAIN_WIDTH} height={CARD_FACE_HEIGHT} damage={Math.max(0, 1 - piece.currentHealth / maxHealth)} frozen={frozen} infected={infected}
          cursed={cursed} impact={impact} reducedMotion={reducedMotion} />
      </group>
      </group>
      {/* Escudo: cúpula traslúcida alrededor de la ficha.

          Llevar escudo solo se veía en una insignia HTML diminuta encima de
          la carta, y es información que hace falta ANTES de decidir un
          ataque — de un vistazo al tablero no había forma de saber qué
          unidades absorbían daño. La opacidad sube con los puntos de escudo
          (tope a los 4), así que un escudo grande se nota más que uno de 1.

          Va fuera del grupo del arte y con `depthWrite={false}` para no
          tapar la ilustración ni pelearse con ella por la profundidad. */}
      {shielded > 0 && <CardWard strength={shielded} scale={CARD_SCALE} reducedMotion={reducedMotion} />}
      {/* Contadores 3D (V44): escudo en fichas azules a un lado y huevos del
          Nido en fichas de hueso al otro. */}
      <CounterStack count={shielded} color="#5fb6ff" rim="#d8eeff" x={0.46} z={-0.02} />
      {card.subtype === 'Nido' && <CounterStack count={piece.nestEggs ?? 2} color="#efe4c8" rim="#c9b48a" x={-0.46} z={-0.02} />}
      <StatusSigils kinds={sigils} height={CARD_STAND_RISE * 2 + .26} reducedMotion={reducedMotion} phase={idlePhase} />
      {/* Aturdida: chispas orbitando por encima de la ficha. */}
      {stunned && !reducedMotion && (
        <group ref={stunOrbit} position={[0, 0.78, 0]} scale={CARD_SCALE}>
          {[0, 1, 2].map((index) => {
            const angle = (index / 3) * Math.PI * 2
            return (
              <sprite key={index} position={[Math.cos(angle) * 0.34, 0, Math.sin(angle) * 0.34]}>
                <spriteMaterial map={glowTexture('gold')} color="#ffe27a" transparent blending={AdditiveBlending} depthWrite={false} />
              </sprite>
            )
          })}
        </group>
      )}
      </group>
      </group>
      </group>
      {/* Anillos de selección/disponibilidad: se quedan tumbados en la casilla
          aunque la carta se incline — y tampoco acompañan a la embestida: son
          marcas del tablero, no parte de la ficha. */}
      <group scale={CARD_SCALE}>
        {selected && (
          <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.62, 0.72, 36]} />
            <meshBasicMaterial color={glowColor} transparent opacity={0.85} depthWrite={false} />
          </mesh>
        )}
        {ready && !selected && (
          <mesh ref={readyRing} position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.56, 0.63, 36]} />
            <meshBasicMaterial color="#efe3bd" transparent opacity={0.3} depthWrite={false} />
          </mesh>
        )}
      </group>
      {/* zIndexRange bajo: sin él, drei usa z-index millonarios que tapan los modales.
          A la altura del borde superior del standee (2×CARD_STAND_RISE), no de la
          carta tumbada de antes: si no, el nombre y las estadísticas quedan
          flotando muy por encima de la carta en vez de justo sobre ella. */}
      <Html position={[0, 0.045, 0]} style={{ transform: 'translate(-50%, 5px)' }} distanceFactor={8.6} zIndexRange={[14, 0]} className={styles.cardLabel}>
        {/* Contenedor propio para el marcador de «elegida»: `<Html>` de drei no
            propaga los data-* al div que crea, así que el atributo tiene que
            vivir aquí dentro para que el CSS pueda usarlo. */}
        <div ref={label} style={{ visibility: !reducedMotion && (waiting || arrival) ? 'hidden' : undefined, '--piece-accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties} className={styles.labelInner} data-faction={card.faction} data-selected={selected || hovered || targetable || undefined} data-crowded={crowded || undefined} data-compact={crowded && !selected && !hovered && !targetable || undefined} data-wide={stackSafe && (piece.currentHealth >= 10 || displayedAttack >= 10) || undefined}>
        <div className={styles.cardName} data-mine={mine || undefined} data-frozen={frozen || undefined} data-spent={spent || undefined}>{card.name}</div>
        <div className={styles.cardStats} data-unique={card.unique || undefined}>
          {card.unique && <span className={styles.uniqueMark} role="img" aria-label="Carta única">◆</span>}
          {card.attack !== undefined && <span className={styles.attackStat} aria-label={`Ataque ${displayedAttack}`}><GameIcon name="attack" /> {displayedAttack}</span>}
          <span className={damaged ? styles.damagedStat : styles.healthStat} data-critical={piece.currentHealth <= 2 || undefined} aria-label={`Vida ${piece.currentHealth} de ${maxHealth}`} title={`Vida actual ${piece.currentHealth} / máxima ${maxHealth} · impresa ${card.health ?? card.resistance ?? 1}`}><GameIcon name={card.type === 'structure' ? 'shield' : 'health'} /> {piece.currentHealth}<small className={styles.maximumHealth}>/{maxHealth}</small></span>
        </div>
        {/* Estados: solo aparecen cuando los hay, en su propia fila para que no
            empujen a las estadísticas. «Aturdida» faltaba desde que se añadió
            la palabra clave: la unidad no podía atacar y nada lo indicaba. */}
        {(frozen || stunned || shielded > 0 || cursed || infected || spent || trophy || card.subtype === 'Nido') && (
          <div className={styles.cardStatuses}>
            {card.subtype === 'Nido' && <span className={styles.nestStat} aria-label={piece.nestEggs === 0 ? 'Cría lista; necesita una casilla libre' : `Cría en ${piece.nestEggs ?? 2} turnos`} title={piece.nestEggs === 0 ? 'La cría saldrá cuando haya una casilla adyacente libre' : `Faltan ${piece.nestEggs ?? 2} turnos propios para la eclosión`}>🥚 {piece.nestEggs === 0 ? 'lista' : piece.nestEggs ?? 2}</span>}
            {frozen && <span className={styles.frozenStat} aria-label={`Congelada · ${frostTurns} ${frostTurns === 1 ? 'turno' : 'turnos'}`} title="Congelada: no puede mover ni atacar">❄ {frostTurns} t</span>}
            {stunned && <span className={styles.stunnedStat} title="Aturdida: no puede atacar este turno (sí moverse)">✷</span>}
            {shielded > 0 && <span className={styles.shieldStat} title={`Escudo: absorbe ${shielded} de daño`}>⛨ {shielded}</span>}
            {cursed && <span className={styles.cursedStat} title="Maldita: pierde Vida al final de cada turno">☠</span>}
            {infected && <span className={styles.infectedStat} title="Infectada: pierde Vida al final de cada turno y puede convertirse al morir">☣</span>}
            {spent && <span className={styles.spentStat} title="Ya ha actuado este turno">◒</span>}
            {trophy && <span className={styles.trophyStat} title="Ha rematado a una unidad en esta ronda">☠</span>}
          </div>
        )}
        </div>
      </Html>
      {/* Vista previa de daño: solo aparece con el cursor encima de un objetivo
          válido mientras hay una ficha atacante seleccionada. Muestra el
          resultado real (con reducciones y escudos ya aplicados), no el
          Ataque impreso — para eso reutiliza `previewAttackPiece`. */}
      {previewLines && previewLines.length > 0 && (
        <Html center position={[0, CARD_STAND_RISE * 2 + 0.42, 0]} distanceFactor={8.6} zIndexRange={[15, 0]} className={styles.attackPreview}>
          <VerdictBadges verdicts={previewLines} />
        </Html>
      )}
    </group>
    </group>
  )
})

/**
 * Nexo: antes era ~20 mallas por bando rotando/pulsando cada fotograma sin
 * parar (icosaedro + núcleo + 3 anillos + 4 esquirlas orbitando, x2 Nexos),
 * lo que costaba fotogramas todo el partido para un adorno de fondo. Ahora
 * es un pedestal estático (sin useFrame) con el retrato del comandante como
 * superposición HTML —no como textura WebGL: cargar dos texturas más de
 * comandante saturaba el renderizado por software en equipos modestos—.
 * El destello al recibir daño es una clase CSS puntual, no una animación
 * continua en el hilo de render de Three.js.
 */
function Nexus({
  playerId,
  elevation = 0,
  mine,
  health,
  maxHealth,
  targetable,
  onClick,
  onHover,
  previewLines,
  commanderArt,
  faction,
  activeEvent,
  terrainStyle,
  reducedMotion,
  terminal,
  alert,
  units = 0,
}: {
  playerId: PlayerId
  elevation?: number
  /** Si este Nexo es el de quien mira la pantalla (no siempre coincide con el bando 'player' del motor: en multijugador el invitado es 'ai'). */
  mine: boolean
  health: number
  maxHealth: number
  targetable: boolean
  onClick: () => void
  onHover?: (playerId?: PlayerId) => void
  previewLines?: readonly PreviewVerdict[]
  commanderArt: string
  faction?: FactionId
  activeEvent?: AnimationEvent
  /** Piedra del sitio: el pedestal se talla en el material de la escena. */
  terrainStyle: BoardTileStyle
  reducedMotion: boolean
  terminal: boolean
  alert?: 'lethal' | 'danger'
  /** Unidades vivas de este bando, para el recuento junto al Nexo. */
  units?: number
}) {
  const decorReady = useDeferredDecor()
  const [hovered, setHovered] = useState(false)
  useCursor(hovered && targetable)
  const [justHit, setJustHit] = useState(false)
  const [collapse, setCollapse] = useState<{ id: string; durationMs: number; settled?: boolean }>()
  const schedule = useVisualTimers()
  const lastEvent = useRef<AnimationEvent | undefined>(undefined)
  /**
   * Golpe recibido: hasta ahora el Nexo solo cambiaba un dato en su etiqueta
   * HTML y en 3D no pasaba absolutamente nada — la parte más importante de la
   * partida (quitarle Vida al rival) era la menos vistosa. Ahora encaja el
   * golpe: se hunde, tiembla, sus cristales se encienden y sale una onda por
   * la base.
   */
  const structure = useRef<Group>(null)
  const shock = useRef<Mesh>(null)
  const crystals = useRef<Group>(null)
  const hitAt = useRef(-10)
  const hitDuration = useRef(620)
  const nexusLight = useRef<PointLight>(null)
  const portraitLabel = useRef<HTMLDivElement>(null)
  const portraitWorld = useMemo(() => new Vector3(), [])
  useEffect(() => {
    if (
      activeEvent &&
      activeEvent.id !== lastEvent.current?.id &&
      activeEvent.targetId === `${playerId}-nexus` &&
      (activeEvent.type === 'nexus-damage' || activeEvent.type === 'victory')
    ) {
      lastEvent.current = activeEvent
      hitAt.current = performance.now()
      hitDuration.current = Math.min(620, Math.max(1, activeEvent.durationMs))
      schedule(() => {
        setJustHit(true)
        if (activeEvent.type === 'victory' && health <= 0) {
          setCollapse({ id: activeEvent.id, durationMs: activeEvent.durationMs })
        }
      }, 0)
      schedule(() => {
        if (lastEvent.current?.id === activeEvent.id) setJustHit(false)
      }, Math.min(380, Math.max(40, activeEvent.durationMs)))
    }
    return undefined
  }, [activeEvent, playerId, health, schedule])
  useEffect(() => {
    if (health > 0 && collapse) {
      schedule(() => { setCollapse(undefined); setJustHit(false) }, 0)
      lastEvent.current = undefined
      hitAt.current = -10
    } else if (terminal && health <= 0 && !collapse) {
      // Fatiga y partidas restauradas pueden llegar sin un evento de victoria.
      // El resultado ya está resuelto: conservar la ruina, sin inventar daño.
      schedule(() => setCollapse({ id: `settled-${playerId}`, durationMs: 1, settled: true }), 0)
    }
  }, [health, collapse, terminal, playerId, schedule])
  const z = nexusWorldZ(playerId)
  const stone = NEXUS_STONE[terrainStyle]
  const nexusMetal = terrainStyle === 'forge' ? forgedMetalMaps('bronze') : undefined
  const stoneMap = terrainStyle === 'stone' || terrainStyle === 'moss' || terrainStyle === 'forest' || terrainStyle === 'glaze' ? stoneMaps('limestone').map : terrainStyle === 'basalt' ? stoneMaps('basalt').map : terrainStyle === 'sand' || terrainStyle === 'sandstone' ? stoneMaps('sandstone').map : terrainStyle === 'ice' || terrainStyle === 'tide' ? stoneMaps('granite').map : nexusMetal?.map ?? masonryTexture()
  const color = mine ? '#f2a24a' : '#58c9ff'
  const ringEmissive = mine ? '#9a7326' : '#3f7fb0'
  const integrity = MathUtils.clamp(health / Math.max(1, maxHealth), 0, 1)
  const damage = 1 - integrity
  const form = faction ? NEXUS_FORMS[faction] : undefined
  /**
   * Nexo agonizando: con 10 de Vida o menos late como un corazón. Los
   * cristales se encienden en rojo a cada latido, la luz vira a alarma y el
   * pedestal da un respingo. El latido se acelera cuanto menos le queda, para
   * que el final de la partida se sienta inminente sin leer ninguna cifra.
   */
  const agony = !collapse && health > 0 && health <= 10 ? 1 - (health - 1) / 10 : 0
  const crystalTint = useMemo(() => new Color(color), [color])
  const alarm = useMemo(() => new Color('#ff2a1f'), [])
  const beatColor = useMemo(() => new Color(), [])
  useFrame(({ camera, clock }) => {
    const since = performance.now() - hitAt.current
    const rate = 0.9 + agony * 1.1
    const phase = (clock.elapsedTime * rate) % 1
    // Doble latido (lub-dub) que se apaga rápido.
    const beat = agony > 0 && !reducedMotion
      ? Math.exp(-phase * 14) + Math.exp(-Math.max(0, phase - 0.22) * 16) * (phase > 0.22 ? 0.6 : 0)
      : 0
    // Html reinicia su estilo al conectar el portal y solo recalcula escala
    // cuando cambia la proyección. Con cámara quieta quedaba a tamaño CSS
    // hasta el primer movimiento: restaurar la escala que omite ese reinicio.
    const wrapper = portraitLabel.current?.parentElement
    if (wrapper && !wrapper.style.transform.includes('scale(') && camera instanceof ThreePerspectiveCamera) {
      portraitWorld.set(0, 0.66, 0)
      structure.current?.parent?.localToWorld(portraitWorld)
      wrapper.style.transform += ` scale(${6.5 / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(portraitWorld))})`
    }
    const progress = Math.min(1, since / hitDuration.current)
    const golpe = !reducedMotion && progress < 1 ? 1 - progress : 0
    const node = structure.current
    if (node) {
      node.visible = !collapse
      // Se hunde de golpe y vuelve, con una vibración que se apaga.
      node.position.y = -0.16 * golpe * golpe - beat * 0.012 * agony
      node.rotation.z = Math.sin(since * 0.06) * 0.05 * golpe + beat * 0.008 * agony
      node.position.x = Math.sin(since * 0.09) * 0.06 * golpe
    }
    if (crystals.current) {
      for (const [index, shard] of crystals.current.children.entries()) {
        const material = (shard as Mesh).material as MeshStandardMaterial
        material.emissiveIntensity = 0.25 + integrity * 0.6 + golpe * 3.2 + beat * 2.2 * agony
        if (agony > 0) material.emissive.copy(beatColor.copy(crystalTint).lerp(alarm, Math.min(1, 0.35 * agony + beat * 0.65)))
        else if (!material.emissive.equals(crystalTint)) material.emissive.copy(crystalTint)
        shard.rotation.z = 0.16 + Math.sin(index * 2.4) * damage * 0.25
        shard.position.y = 0.56 - (index % 3) * damage * 0.04
      }
    }
    if (shock.current) {
      // Onda que sale de la base y se desvanece.
      const material = shock.current.material as MeshBasicMaterial
      material.opacity = golpe * 0.55
      shock.current.scale.setScalar(0.6 + (1 - golpe) * 2.4)
      shock.current.visible = !collapse && golpe > 0.01
    }
    // La intensidad 5 teñía las piedras renovadas de un oro plano. La energía queda en los cristales; la piedra sigue recibiendo sol.
    if (nexusLight.current) {
      nexusLight.current.color.copy(agony > 0 ? beatColor.copy(crystalTint).lerp(alarm, 0.4 + beat * 0.6) : crystalTint)
    }
    if (nexusLight.current) nexusLight.current.intensity = beat * 2.4 * agony + (collapse ? 0
      : terrainStyle === 'stone' || terrainStyle === 'basalt' || terrainStyle === 'moss' || terrainStyle === 'sand' || terrainStyle === 'ice' || terrainStyle === 'forest' || terrainStyle === 'tide' || terrainStyle === 'forge' || terrainStyle === 'glaze' || terrainStyle === 'sandstone' ? 0.65 + integrity * 0.35 + golpe * 1.4 : 3.5 + integrity * 1.5)
  })

  return (
    <group position={[0, elevation, z]}>
      {/* Onda expansiva del impacto, a ras de suelo. */}
      <mesh ref={shock} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.7, 0.95, 40]} />
        <meshBasicMaterial color={mine ? '#ff9a5a' : '#8fdcff'} transparent opacity={0} depthWrite={false} side={DoubleSide} />
      </mesh>
      <group ref={structure}>
      {/* El bronce rugoso del Gremio quedaba casi negro con intensidad1.
          Recibe el mismo entorno2,2 que el hierro; no añadir emisión plana. */}
      <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.98, 1.2, 0.22, 8]} />
        <meshStandardMaterial map={stoneMap} bumpMap={nexusMetal?.bumpMap ?? stoneMap} roughnessMap={nexusMetal?.roughnessMap} bumpScale={nexusMetal ? 0.012 : 0.035} color={stone.base} roughness={0.9} metalness={nexusMetal ? 0.55 : 0.04} envMapIntensity={nexusMetal ? 2.2 : 1} emissive="#0a0e18" emissiveIntensity={nexusMetal ? 0 : 0.15} />
      </mesh>
      <mesh position={[0, 0.26, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.82, 0.3, 8]} />
        <meshStandardMaterial map={stoneMap} bumpMap={nexusMetal?.bumpMap ?? stoneMap} roughnessMap={nexusMetal?.roughnessMap} bumpScale={nexusMetal ? 0.012 : 0.035} color={stone.shaft} roughness={0.82} metalness={nexusMetal ? 0.55 : 0.04} envMapIntensity={nexusMetal ? 2.2 : 1} emissive="#0c1120" emissiveIntensity={nexusMetal ? 0 : 0.15} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.74, 0.6, 0.12, 8]} />
        <meshStandardMaterial map={stoneMap} roughnessMap={nexusMetal?.roughnessMap} color={stone.crown} roughness={0.7} metalness={nexusMetal ? 0.6 : 0.04} envMapIntensity={nexusMetal ? 2.2 : 1} emissive={ringEmissive} emissiveIntensity={nexusMetal ? 0.08 : 0.15 + integrity * 0.2} />
      </mesh>
      <NexusFractures damage={damage} />
      {/* Corona de esquirlas de cristal alrededor del borde del pedestal. */}
      <group ref={crystals}>
      {[...Array(8).keys()].map((index) => {
        const angle = (index / 8) * Math.PI * 2
        return (
          <mesh key={index} position={[Math.cos(angle) * 0.66, 0.56, Math.sin(angle) * 0.66]} rotation={[0, -angle, 0.16]}>
            <coneGeometry args={[0.07, 0.24, 4]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.85} roughness={0.3} metalness={0.04} />
          </mesh>
        )
      })}
      </group>
      </group>
      <NexusMend health={health} reducedMotion={reducedMotion} />
      {decorReady && !collapse?.settled && <NexusCrown color={form?.tint ?? color} form={form} damage={damage} hitAt={hitAt} collapsing={Boolean(collapse)} reducedMotion={reducedMotion} />}
      {collapse && <NexusRupture key={collapse.id} durationMs={collapse.durationMs} tone={color}
        stoneColors={[stone.base, stone.shaft, stone.crown]} reducedMotion={reducedMotion || Boolean(collapse.settled)} />}
      {/* Volumen invisible: conserva el clic/hover en 3D sin gastar una textura. */}
      <mesh
        position={[0, 0.66, 0]}
        visible={false}
        onClick={(event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onClick() }}
        onPointerEnter={() => { setHovered(true); onHover?.(playerId) }}
        onPointerLeave={() => { setHovered(false); onHover?.(undefined) }}
      >
        <boxGeometry args={[0.9, 0.5, 1.1]} />
      </mesh>
      <Html ref={portraitLabel} center position={[0, 0.66, 0]} distanceFactor={6.5} zIndexRange={[14, 0]} className={styles.nexusCard}>
        <div data-nexus-form={faction} title={form?.name} data-wear={nexusWear(integrity)} data-targetable={targetable || undefined} data-hit={justHit || undefined} data-integrity={damage > 0.65 ? 'critical' : damage > 0.2 ? 'wounded' : undefined}
          data-collapsed={collapse ? true : undefined} data-reduced-motion={reducedMotion || collapse?.settled || undefined}
          style={collapse ? { '--rupture-duration': `${collapse.durationMs}ms` } as CSSProperties : undefined}>
          <img src={withBase(commanderArt)} alt="" />
          {damage > .2 && <svg className={styles.nexusPortraitFractures} viewBox="0 0 100 100" aria-hidden="true">
            <path d="M54 2 46 25 55 41 47 57" />
            {damage > .45 && <path d="M46 25 28 34 16 53M55 41 72 45 87 63" />}
            {damage > .7 && <path d="M47 57 39 73 51 98M47 57 64 76 60 94M28 34 14 22" />}
          </svg>}
        </div>
      </Html>
      <Html center position={[0, 1.28, 0]} distanceFactor={7} zIndexRange={[14, 0]} className={styles.nexusLabel}>
        <div data-targetable={targetable || undefined} data-fallen={collapse ? true : undefined} data-alert={!collapse && alert ? alert : undefined}>
          {/* Texto principal en su propio elemento: el recuento y los avisos van
              aparte y no cambian lo que se lee (ni lo que buscan las pruebas). */}
          <span>{mine ? 'TU NEXO' : 'NEXO RIVAL'} · {collapse ? 'CAÍDO' : health}</span>
          {!collapse && <span className={styles.nexusUnits} title={`${units} ${units === 1 ? 'unidad' : 'unidades'} en el tablero`}> · ⚔{units}</span>}
          {!collapse && alert === 'lethal' && <span className={styles.nexusAlertTag}>¡Puedes rematarlo!</span>}
          {!collapse && alert === 'danger' && <span className={styles.nexusAlertTag}>¡En peligro!</span>}
        </div>
      </Html>
      {previewLines && previewLines.length > 0 && (
        <Html center position={[0, 1.7, 0]} distanceFactor={7} zIndexRange={[15, 0]} className={styles.attackPreview}>
          <VerdictBadges verdicts={previewLines} />
        </Html>
      )}
      <pointLight ref={nexusLight} position={[0, 1.1, 0]} color={color} intensity={5} distance={4} decay={2} />
    </group>
  )
}

/** Sacudida sutil de cámara en los golpes al Nexo. Respeta el movimiento reducido. */
/**
 * CAMERA_FOV/CAMERA_POSITION se afinaron mirando una pantalla ancha (desktop):
 * a ese aspect ratio el tablero llena el encuadre sin recortarse. En un móvil
 * en vertical el aspect ratio es muy estrecho (p. ej. 0.46) y una cámara en
 * perspectiva a esa misma distancia y FOV recorta los lados del tablero — solo
 * se ve entero si el jugador aleja la cámara a mano.
 *
 * En vertical sobra alto de sobra (la pantalla es más alta que ancha), así que
 * en vez de alejar la cámara (que encoge el tablero en pantalla) se acerca
 * (MOBILE_DISTANCE, menor que la distancia de escritorio) para que el tablero
 * se vea grande, y se ensancha el FOV vertical lo justo para que ese ancho
 * quepa entero a esa distancia más corta — el hueco vertical de sobra que deja
 * un FOV más ancho es justo el que regala una pantalla vertical.
 */
/**
 * Puntos que el encuadre debe contener sí o sí.
 *
 * Es una lista y no una caja a propósito: una caja obliga a meter en cuadro
 * las cuatro esquinas a la altura del Nexo, donde no hay absolutamente nada, y
 * eso empujaba la cámara casi un metro más atrás encogiendo el tablero un 8%
 * para nada. Aquí las esquinas del tablero solo piden el alto de una unidad
 * de pie, y los Nexos —que solo ocupan el centro en X— piden su altura
 * completa únicamente ahí.
 */
const FRAME_POINTS: readonly (readonly [number, number, number])[] = (() => {
  const points: [number, number, number][] = []
  const edge = BOARD_WORLD_HALF + 0.15
  /** Alto de una unidad de pie con su chapa de nombre encima. */
  const pieceTop = 1.05
  for (const x of [-edge, edge]) {
    for (const z of [-edge, edge]) {
      for (const y of [0, pieceTop]) points.push([x, y, z])
    }
  }
  const nexusZ = Math.abs(nexusWorldZ('player')) + 0.3
  for (const x of [-0.75, 0.75]) {
    for (const z of [-nexusZ, nexusZ]) {
      for (const y of [0, 1.45]) points.push([x, y, z])
    }
  }
  return points
})()
/** Aire alrededor del tablero: 1 = pegado al borde exacto. */
const FRAME_MARGIN = 1.05
/** FOV vertical máximo en pantallas muy estrechas, antes de que deforme. */
const MOBILE_FOV_MAX = 82

/**
 * Distancia mínima (a lo largo de la dirección de cámara) para que todos los
 * FRAME_POINTS entren en el encuadre.
 *
 * Antes esto eran dos casos cosidos a mano —un encuadre fijo para escritorio y
 * un apaño para móvil vertical—, y el fijo se quedaba corto: el Nexo propio
 * salía cortado por abajo. Aquí se calcula de verdad: para una cámara a
 * distancia `d` sobre una dirección fija, cada punto P impone
 * `d >= dot(P-objetivo, dir) + max(|x|/tanH, |y|/tanV)` en coordenadas de
 * cámara. El máximo sobre todos los puntos es la distancia buscada, exacta
 * para cualquier proporción de pantalla.
 */
const frameBasis = () => {
  const target = new Vector3(...CAMERA_TARGET)
  const dir = new Vector3(...CAMERA_POSITION).sub(target).normalize()
  const right = new Vector3(0, 1, 0).cross(dir).normalize()
  const up = new Vector3().copy(dir).cross(right).normalize()
  return { target, dir, right, up }
}

const fitDistance = (fovDegrees: number, aspect: number): number => {
  const { target, dir, right, up } = frameBasis()
  const tanV = Math.tan(MathUtils.degToRad(fovDegrees) / 2)
  const tanH = tanV * aspect
  let needed = 0
  for (const point of FRAME_POINTS) {
    const relative = new Vector3(...point).sub(target)
    const lateral = Math.abs(relative.dot(right)) / tanH
    const vertical = Math.abs(relative.dot(up)) / tanV
    needed = Math.max(needed, relative.dot(dir) + Math.max(lateral, vertical) * FRAME_MARGIN)
  }
  return needed
}

/** La otra cara del cálculo: ángulo mínimo para que todo quepa SIN alejarse más. */
const fitFov = (distance: number, aspect: number): number => {
  const { target, dir, right, up } = frameBasis()
  let tanV = 0
  for (const point of FRAME_POINTS) {
    const relative = new Vector3(...point).sub(target)
    const depth = distance - relative.dot(dir)
    if (depth <= 0.1) return MOBILE_FOV_MAX
    tanV = Math.max(
      tanV,
      (Math.abs(relative.dot(up)) * FRAME_MARGIN) / depth,
      (Math.abs(relative.dot(right)) * FRAME_MARGIN) / (depth * aspect),
    )
  }
  return MathUtils.radToDeg(Math.atan(tanV) * 2)
}

function ResponsiveCamera() {
  // Se aplica desde useFrame (no useEffect+useThree) a propósito: mutar
  // directamente el objeto `camera` que devuelve el hook useThree() choca con
  // la regla de lint react-hooks/immutability. Tomarlo del parámetro de
  // useFrame (como ya hace CameraRig más abajo) es el escape hatch estándar
  // de R3F para este tipo de mutación imperativa; la comparación con
  // appliedKey evita recalcular en cada frame, solo cuando cambia el tamaño.
  const appliedKey = useRef<string | null>(null)
  useFrame(({ camera, size, gl }) => {
    if (!(camera instanceof ThreePerspectiveCamera)) return
    const key = `${size.width}x${size.height}`
    if (appliedKey.current === key) return
    appliedKey.current = key
    // El escenario llega bajo los paneles, pero las esquinas jugables siguen
    // pidiendo el mismo ancho seguro que cuando el lienzo acababa junto a ellos.
    const inset = Number.parseFloat(getComputedStyle(gl.domElement).getPropertyValue('--scene-bleed')) || 0
    const aspect = Math.max(1, size.width - inset * 2) / size.height
    // Se prefiere SIEMPRE el ángulo estrecho por defecto y ajustar la
    // distancia: un ángulo ancho encoge todo lo que hay en pantalla. Solo si
    // ni retrocediendo al máximo cabe el tablero —el caso del móvil en
    // vertical, donde el ancho es lo que aprieta— se abre el ángulo, y solo
    // lo justo. Medido: en vertical, abrir el ángulo «porque sobra alto»
    // dejaba las casillas en 11 px; así se quedan en 17.
    let fov = CAMERA_FOV
    let distance = fitDistance(fov, aspect)
    if (distance > CAMERA_MAX_DISTANCE) {
      distance = CAMERA_MAX_DISTANCE
      fov = MathUtils.clamp(fitFov(distance, aspect), CAMERA_FOV, MOBILE_FOV_MAX)
    }
    distance = MathUtils.clamp(distance, CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE)
    const { target, dir } = frameBasis()
    camera.fov = fov
    camera.position.copy(target).addScaledVector(dir, distance)
    camera.updateProjectionMatrix()
  }, -0.75)
  return null
}

/**
 * Antes solo sacudía la cámara con el golpe al Nexo o un golpe de 4+ de
 * daño: la inmensa mayoría de los combates (la mayoría de las unidades
 * pegan 1-3) no sacudían nada, así que un ataque normal se sentía exigido
 * igual que antes de cualquier mejora. Ahora CUALQUIER daño sacude un poco,
 * y la magnitud crece con la cantidad — un golpazo se siente claramente más
 * fuerte que un pinchazo sin dejar de notarse ninguno de los dos.
 */
function CameraRig({ event, reducedMotion, flip, intensity = 1 }: { event?: AnimationEvent; reducedMotion: boolean; flip: number; intensity?: number }) {
  const shakeStart = useRef(-10)
  const shakeMagnitude = useRef(0.05)
  const direction = useRef(new Vector3(0, 0, -1))
  const base = useRef(new Vector3())
  const captured = useRef(false)
  useEffect(() => {
    if (!event) return
    const kick = (magnitude: number) => {
      shakeStart.current = performance.now()
      shakeMagnitude.current = magnitude * intensity
      // La sacudida sigue la dirección del golpe. El temblor aleatorio
      // anterior se leía como ruido de cámara; un vaivén en el sentido del
      // impacto se lee como el peso del golpe llegando a la mesa.
      const from = event.from
      const to = event.to
      if (from && to && (from.x !== to.x || from.y !== to.y)) {
        direction.current.set((boardX(to.x) - boardX(from.x)) * flip, 0, (boardZ(to.y) - boardZ(from.y)) * flip).normalize()
      } else direction.current.set(0, 0, -flip)
    }
    if (event.type === 'victory') {
      shakeStart.current = -10
      captured.current = false
    } else if (event.type === 'nexus-damage') kick(0.14)
    else if (event.type === 'destroy') kick(0.11)
    else if (event.type === 'damage' && (event.amount ?? 0) > 0) kick(0.035 + Math.min(1, (event.amount ?? 0) / 6) * 0.08)
    // El poder de comandante también sacude: es un momento raro (una o dos
    // veces por partida) y merece sentirse especial.
    else if (event.type === 'spell' && /^commander-[a-z]+-power$/.test(event.effectId ?? '')) kick(0.08)
  }, [event, flip, intensity])
  useFrame(({ camera }) => {
    if (reducedMotion) return
    const since = (performance.now() - shakeStart.current) / 1000
    if (since > 0.55) {
      if (captured.current) camera.position.copy(base.current)
      captured.current = false
      return
    }
    if (!captured.current) {
      base.current.copy(camera.position)
      captured.current = true
    }
    // Muelle amortiguado: un primer empujón fuerte y dos rebotes que se apagan.
    const envelope = Math.exp(-since * 7.5) * shakeMagnitude.current
    const along = Math.sin(since * 40) * envelope
    const vertical = Math.sin(since * 31 + 1.2) * envelope * 0.55
    camera.position.set(
      base.current.x + direction.current.x * along,
      base.current.y + vertical,
      base.current.z + direction.current.z * along,
    )
  }, -0.6)
  return null
}

/**
 * Acercamiento breve de cámara en cada ataque. Usa `camera.zoom` y no la
 * posición: así no pelea con el encuadre calculado por ResponsiveCamera ni
 * con la sacudida de CameraRig, que sí mueven la posición. Un 7 % basta para
 * que el golpe «tire» de la vista; con un 15 % las esquinas del tablero se
 * salían de cuadro a 1366 × 768.
 */
const COMBAT_PUNCH = 0.07
function CombatPunch({ event, reducedMotion }: { event?: AnimationEvent; reducedMotion: boolean }) {
  const start = useRef<{ at: number; durationMs: number; amount: number } | null>(null)
  useEffect(() => {
    if (!event) return
    // También la entrada de una mítica: llega con un rayo y la cámara se acerca.
    const mythicArrival = event.type === 'summon' && event.cardId && CARD_BY_ID[event.cardId]?.rarity === 'mythic'
    if (event.type === 'attack' || mythicArrival) start.current = { at: performance.now(), durationMs: Math.max(200, event.durationMs), amount: COMBAT_PUNCH }
    // La baja y el golpe al Nexo rematan con un segundo empujón más corto y
    // algo más fuerte: el remate debe sentirse distinto de un golpe que se
    // aguanta. Por debajo del 10 % las esquinas siguen dentro a 1366 × 768.
    // La baja aguanta el acercamiento algo más (520 ms) mientras la carta se
    // hace añicos: la vista se queda «clavada» en el remate un instante.
    else if (event.type === 'destroy') start.current = { at: performance.now(), durationMs: 520, amount: COMBAT_PUNCH * 1.4 }
    else if (event.type === 'nexus-damage') start.current = { at: performance.now(), durationMs: 320, amount: COMBAT_PUNCH * 1.35 }
  }, [event])
  useFrame(({ camera }) => {
    if (!(camera instanceof ThreePerspectiveCamera)) return
    const run = start.current
    if (reducedMotion || !run) {
      if (camera.zoom !== 1) {
        camera.zoom = 1
        camera.updateProjectionMatrix()
      }
      return
    }
    const progress = (performance.now() - run.at) / run.durationMs
    if (progress >= 1) {
      start.current = null
      camera.zoom = 1
      camera.updateProjectionMatrix()
      return
    }
    // Entra rápido y sale despacio: el pico coincide con la embestida.
    const shape = progress < 0.35 ? Math.sin((progress / 0.35) * Math.PI / 2) : Math.cos(((progress - 0.35) / 0.65) * Math.PI / 2)
    camera.zoom = 1 + run.amount * shape
    camera.updateProjectionMatrix()
  }, -0.55)
  return null
}

/**
 * Cámara que acompaña la acción: en cada jugada importante el encuadre se
 * desliza un poco hacia donde ocurre y vuelve. Usa `setViewOffset` (desplaza
 * el recorte de la imagen) en vez de mover la cámara, para no pelear con los
 * controles de órbita ni con el encuadre que elige el jugador.
 */
const ACTION_PAN = 0.11
function ActionCamera({ event, reducedMotion }: { event?: AnimationEvent; reducedMotion: boolean }) {
  const run = useRef<{ at: number; durationMs: number; point: Vector3 } | null>(null)
  const offset = useRef(new Vector2())
  const projected = useMemo(() => new Vector3(), [])
  useEffect(() => {
    if (!event?.to) return
    const important = event.type === 'attack' || event.type === 'destroy' || event.type === 'summon' || Boolean(event.cast)
    if (!important) return
    run.current = { at: performance.now(), durationMs: Math.max(600, event.durationMs * 1.6), point: new Vector3(boardX(event.to.x), 0.4, boardZ(event.to.y)) }
  }, [event])
  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof ThreePerspectiveCamera)) return
    const active = run.current
    let wantX = 0
    let wantY = 0
    if (active && !reducedMotion) {
      const progress = (performance.now() - active.at) / active.durationMs
      if (progress >= 1) run.current = null
      else {
        // Va hacia la acción y vuelve: pico en el primer tercio.
        const shape = progress < 0.3 ? progress / 0.3 : 1 - (progress - 0.3) / 0.7
        projected.copy(active.point).project(camera)
        wantX = projected.x * size.width * 0.5 * ACTION_PAN * shape
        wantY = -projected.y * size.height * 0.5 * ACTION_PAN * shape
      }
    }
    const current = offset.current
    current.x = MathUtils.damp(current.x, wantX, 5, delta)
    current.y = MathUtils.damp(current.y, wantY, 5, delta)
    if (Math.abs(current.x) < 0.2 && Math.abs(current.y) < 0.2 && !run.current) {
      if (camera.view?.enabled) camera.clearViewOffset()
      return
    }
    camera.setViewOffset(size.width, size.height, current.x, current.y, size.width, size.height)
  }, -0.5)
  return null
}

/**
 * Casilla sobre la que se está soltando una carta arrastrada desde la mano.
 *
 * Lo calcula por su cuenta en vez de fiarse del `hover` de las casillas: el
 * gesto empieza en un elemento HTML fuera del lienzo, y en ese caso react-three
 * no llega a emitir los eventos de entrada/salida sobre las mallas, así que el
 * tablero nunca se enteraba de dónde estaba el puntero. Aquí se lanza un rayo
 * contra el plano del suelo y se traduce el punto a coordenadas de casilla.
 */
function DropTargeting({ active, localPlayerId, boardLayout, onCell }: { active: boolean; localPlayerId: PlayerId; boardLayout?: MatchState['boardLayout']; onCell: (position?: Position) => void }) {
  const { camera, gl } = useThree()
  useEffect(() => {
    if (!active) return
    const raycaster = new Raycaster()
    const pointer = new Vector2()
    const ground = (boardLayout === 'dwarven-gate' ? [.42, .21, 0] : [0])
      .map((height) => ({ height, plane: new Plane(new Vector3(0, 1, 0), -height) }))
    const hit = new Vector3()
    const onMove = (event: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      if (Math.abs(pointer.x) > 1 || Math.abs(pointer.y) > 1) {
        onCell(undefined)
        return
      }
      raycaster.setFromCamera(pointer, camera)
      // El invitado ve la escena girada 180°: el punto del mundo hay que
      // deshacerle ese giro antes de traducirlo a casilla.
      const flip = localPlayerId === 'ai' ? -1 : 1
      for (const { height, plane } of ground) {
        if (!raycaster.ray.intersectPlane(plane, hit)) continue
        const cell = worldToGrid(hit.x * flip, hit.z * flip)
        if (!cell || boardLayout === 'dwarven-gate' && (isDwarvenVoid(cell) || dwarvenCellElevation(cell) !== height)) continue
        onCell(cell)
        return
      }
      onCell(undefined)
    }
    window.addEventListener('pointermove', onMove)
    return () => {
      window.removeEventListener('pointermove', onMove)
      onCell(undefined)
    }
  }, [active, boardLayout, camera, gl, localPlayerId, onCell])
  return null
}

/** Base mínima mientras el GLB de Aether Citadel se descarga. */
function LoadingStage() {
  return (
    <>
      <ambientLight intensity={1.3} color="#aeb9d8" />
      <mesh position={[0, -0.58, 0]}>
        <boxGeometry args={[11.6, 1.1, 11.6]} />
        <meshStandardMaterial color="#5f6577" roughness={0.9} />
      </mesh>
    </>
  )
}

function Scene(props: Board3DProps) {
  const decorReady = useDeferredDecor()
  // Mejora 109: el evento de victoria dura menos de un segundo; la escena la
  // recuerda para que el emblema del ganador se quede sobre el Nexo caído.
  const [victory, setVictory] = useState<AnimationEvent>()
  if (props.activeEvent?.type === 'victory' && victory?.id !== props.activeEvent.id) setVictory(props.activeEvent)
  const winnerFaction = props.state.winner ? COMMANDER_BY_ID[props.state.players[props.state.winner].commanderId]?.faction : undefined
  const victoryAt = victory?.targetId ? NEXUS_WORLD[victory.targetId] : undefined
  // Conjuntos O(1) precalculados una vez por cambio de estado: evitan el
  // barrido .some() por cada una de las 64 casillas en cada render.
  const breachSet = useMemo(() => new Set(props.breakableObstacles?.map(cellKey)), [props.breakableObstacles])
  const rupture = props.activeEvent?.type === 'obstacle-break' ? props.activeEvent : undefined
  const validSet = useMemo(() => new Set(props.validCells.map(cellKey)), [props.validCells])
  const occupiedSet = useMemo(() => new Set(props.state.board.map((piece) => cellKey(piece.position))), [props.state.board])
  const scorchedSet = useMemo(
    () => new Set(props.state.tileEffects.filter((tile) => tile.kind === 'scorched').map((tile) => cellKey(tile.position))),
    [props.state.tileEffects],
  )
  // Terreno del mapa: parte fija del campo, no un efecto pasajero.
  const rubbleSet = useMemo(
    () => new Set([
      ...props.state.terrain.filter((tile) => tile.kind === 'rubble').map((tile) => cellKey(tile.position)),
      ...(props.pendingEvents ?? EMPTY_EVENTS).flatMap((event) => event.type === 'obstacle-break' && event.to ? [cellKey(event.to)] : []),
    ]),
    [props.state.terrain, props.pendingEvents],
  )
  const coverSet = useMemo(
    () => new Set(props.state.terrain.filter((tile) => tile.kind === 'cover').map((tile) => cellKey(tile.position))),
    [props.state.terrain],
  )
  const targetSet = useMemo(() => new Set(props.validTargets), [props.validTargets])
  /**
   * Casillas que una unidad rival ya alcanza desde donde está: pisar ahí es
   * ofrecerse a que te golpeen. Antes esto solo se podía deducir contando
   * casillas a mano, carta por carta.
   *
   * Es una lectura geométrica (distancia Manhattan ≤ Alcance), no una
   * simulación del turno rival: no descuenta Guardias ni caminos bloqueados,
   * pero como aviso de «aquí te ven» acierta en lo que importa y se recalcula
   * gratis. Deliberadamente NO incluye a dónde podrían moverse antes de
   * atacar: marcaría medio tablero y dejaría de decir nada.
   */
  const threatenedSet = useMemo(() => {
    const cells = new Set<string>()
    for (const piece of props.state.board) {
      if (piece.owner === props.localPlayerId) continue
      const definition = CARD_BY_ID[piece.cardId]
      if (definition?.type !== 'unit' || definition.attack === undefined) continue
      const range = definition.range ?? 1
      for (let dx = -range; dx <= range; dx += 1) {
        for (let dy = -range; dy <= range; dy += 1) {
          const steps = Math.abs(dx) + Math.abs(dy)
          if (steps === 0 || steps > range) continue
          const x = piece.position.x + dx
          const y = piece.position.y + dy
          if (x < 0 || y < 0 || x >= BOARD_SIZE || y >= BOARD_SIZE) continue
          cells.add(`${x},${y}`)
        }
      }
    }
    return cells
  }, [props.state.board, props.localPlayerId])
  const ownDeployRow = props.localPlayerId === 'player' ? BOARD_SIZE - 1 : 0
  // Solo cambia si cambia la composición de los mazos, no en cada robo.
  const matchSpellIds = useMemo(() => [...new Set((['player', 'ai'] as const).flatMap((side) => {
    const player = props.state.players[side]
    return [...player.deck, ...player.hand, ...player.discard].map((card) => card.cardId)
  }))].sort(), [props.state.players])
  const terrainStyle = TERRAIN_STYLE[props.scenario as Exclude<ScenarioId, 'auto'>] ?? 'stone'
  const homeFaction = factionForScenario(props.scenario)
  const ruinAccent = homeFaction ? FACTION_BY_ID[homeFaction].accentColor : undefined
  const faction = factionForScenario(props.scenario)
  const floor = faction ? FACTION_FLOORS[faction] : undefined

  /**
   * Quién se mueve en el golpe que está sonando ahora: el atacante embiste
   * hacia su objetivo y el que lo recibe retrocede. Solo las dos fichas
   * implicadas reciben una prop distinta, así que el resto no se
   * re-renderiza (`BoardCard` está memoizada).
   */
  const lethalTargets = useMemo(() => new Set((props.pendingEvents ?? EMPTY_EVENTS)
    .flatMap((event) => event.type === 'destroy' && event.targetId ? [event.targetId] : [])), [props.pendingEvents])
  const impulses = useMemo(
    () => impulsesForEvent(props.activeEvent, props.state.board, lethalTargets),
    [props.activeEvent, props.state.board, lethalTargets],
  )
  // Trofeo de remate (V37): el evento de baja no dice quién mató. En la cola
  // pendiente cada ataque va seguido de la baja de su objetivo, así que se
  // anota ahí quién remata a quién y el trofeo aparece cuando la baja llega
  // al tablero (no antes, para no adelantar el desenlace).
  const pendingKills = useRef(new Map<string, string>())
  useEffect(() => {
    // El ataque en curso ya no está en la cola: se antepone al resto.
    const queue = [...(props.activeEvent ? [props.activeEvent] : []), ...(props.pendingEvents ?? EMPTY_EVENTS)]
    queue.forEach((event, index) => {
      if (event.type !== 'attack' || !event.actorId || !event.targetId) return
      const killed = queue.slice(index + 1).find((later) => later.type === 'destroy' && later.targetId === event.targetId)
      if (killed && event.actorId !== event.targetId) pendingKills.current.set(event.targetId, event.actorId)
    })
  }, [props.pendingEvents, props.activeEvent])
  const [trophies, setTrophies] = useState<ReadonlyMap<string, number>>(new Map())
  // Resumen del turno rival (V75): se apuntan sus movimientos y ataques y,
  // al volver tu turno, se dibujan como flechas fantasma unos segundos.
  // Estado derivado durante el render: se compara con el último evento visto.
  const [rivalTrail, setRivalTrail] = useState<{ readonly seen?: string; readonly routes: readonly (readonly [readonly [number, number], readonly [number, number]])[]; readonly shown: boolean; readonly turnOf: PlayerId }>({ routes: [], shown: false, turnOf: props.state.activePlayer })
  {
    const event = props.activeEvent
    const rivalTurn = props.state.activePlayer !== props.localPlayerId
    if (props.state.activePlayer !== rivalTrail.turnOf) {
      // Cambio de turno: al empezar el tuyo se muestran; al empezar el suyo se vacían.
      setRivalTrail({ seen: rivalTrail.seen, routes: rivalTurn ? [] : rivalTrail.routes, shown: !rivalTurn && rivalTrail.routes.length > 0, turnOf: props.state.activePlayer })
    } else if (event && event.id !== rivalTrail.seen && rivalTurn) {
      const actor = event.type === 'attack' ? props.state.board.find((unit) => unit.instanceId === event.actorId)?.position ?? event.from : event.from
      const cell = event.type === 'attack' ? props.state.board.find((unit) => unit.instanceId === event.targetId)?.position ?? event.to : event.to
      const target = cell ? [boardX(cell.x), boardZ(cell.y)] as const : event.targetId ? NEXUS_WORLD[event.targetId] : undefined
      const route = (event.type === 'move' || event.type === 'attack') && actor && target
        ? [[boardX(actor.x), boardZ(actor.y)], target] as const : undefined
      setRivalTrail({ ...rivalTrail, seen: event.id, routes: route ? [...rivalTrail.routes, route].slice(-8) : rivalTrail.routes })
    }
  }
  useEffect(() => {
    if (!rivalTrail.shown) return undefined
    const timer = window.setTimeout(() => setRivalTrail((current) => ({ ...current, routes: [], shown: false })), 4500)
    return () => window.clearTimeout(timer)
  }, [rivalTrail.shown])
  // Venganza (V36): las aliadas vecinas de la caída se giran hacia quien la
  // mató. El tablero se lee por ref para no reiniciar el efecto (y perder el
  // temporizador) cada vez que cambia una ficha.
  const boardRef = useRef(props.state.board)
  useEffect(() => { boardRef.current = props.state.board }, [props.state.board])
  const [vengeance, setVengeance] = useState<{ key: string; ids: ReadonlySet<string>; x: number }>()
  useEffect(() => {
    const event = props.activeEvent
    if (event?.type !== 'destroy' || !event.targetId) return undefined
    const killer = pendingKills.current.get(event.targetId)
    if (!killer) return undefined
    pendingKills.current.delete(event.targetId)
    const turn = props.state.turn
    const killerPiece = boardRef.current.find((piece) => piece.instanceId === killer)
    const fallenAt = event.to
    const avengers = killerPiece && fallenAt ? new Set(boardRef.current
      .filter((piece) => piece.owner !== killerPiece.owner && Math.hypot(piece.position.x - fallenAt.x, piece.position.y - fallenAt.y) <= 1.5)
      .map((piece) => piece.instanceId)) : undefined
    const timer = window.setTimeout(() => {
      setTrophies((current) => new Map(current).set(killer, turn))
      if (killerPiece && avengers?.size) setVengeance({ key: event.id, ids: avengers, x: boardX(killerPiece.position.x) })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [props.activeEvent, props.state.turn])
  const waitingSummons = useMemo(() => new Set((props.pendingEvents ?? EMPTY_EVENTS)
    .filter((event) => event.type === 'summon').map((event) => event.targetId)), [props.pendingEvents])
  // Invocación pesada (rara, mítica o estructura): sus vecinas se mecen (V6).
  const heavyLanding = (() => {
    const event = props.activeEvent
    if (event?.type !== 'summon' || !event.to) return undefined
    const landed = CARD_BY_ID[event.cardId ?? '']
    return landed && (landed.type === 'structure' || landed.rarity === 'rare' || landed.rarity === 'mythic') ? event : undefined
  })()
  const terminal = Boolean(props.state.winner) && !props.activeEvent && (props.pendingEvents?.length ?? 0) === 0
  // La ficha espera el lanzamiento en su casilla de origen durante el primer plano de la carta.
  const spellOrigins = new Map(props.waitingSpell?.pieces.flatMap(({ instanceId, movedFrom }) => movedFrom ? [[instanceId, movedFrom] as const] : []))
  return (
    <>
      {/* Todo el contenido jugable gira 180° cuando el invitado ('ai') mira la
          escena: así su propio Nexo queda cerca de la cámara, igual que le
          pasa al anfitrión con el suyo. La cámara y sus controles no son
          hijos de este grupo, así que el punto de vista real no se mueve. */}
      <MaterialEnvironment quality={props.quality} />
      <ScenarioAtmosphere scenario={props.scenario} />
      {/* El tejado de Jade tapaba el Nexo del invitado al girar también el
          decorado. La arquitectura conserva la composición de cámara; solo
          el contenido táctico cambia de orientación para cada jugador. */}
      <BattleClimateProvider strain={battleStrain(props.state.turn, [
        { health: props.displayedNexusHealth?.player ?? props.state.players.player.nexusHealth,
          maxHealth: props.nexusMaxHealth?.player ?? COMMANDER_BY_ID[props.state.players.player.commanderId]?.nexusHealth ?? 35 },
        { health: props.displayedNexusHealth?.ai ?? props.state.players.ai.nexusHealth,
          maxHealth: props.nexusMaxHealth?.ai ?? COMMANDER_BY_ID[props.state.players.ai.commanderId]?.nexusHealth ?? 35 },
      ])}>
      <group name="scenario-stage">
      <Suspense fallback={<LoadingStage />}>
        {isFactionStage(props.scenario) ? (
          <FactionStage scenario={props.scenario} quality={props.quality} reducedMotion={props.reducedMotion} />
        ) : props.scenario === 'aether-citadel' ? (
          <AetherCitadel quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'caldera' ? (
          <CalderaScenario quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'duna' ? (
          <DunaNecropolis quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'fimbul' ? (
          <FimbulFjord quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'wheel-ghat' ? (
          <WheelGhat quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'jade-court' ? (
          <JadeCourt quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'foundry' ? (
          <ForgeYard quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'shore' ? (
          <TidalShore quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'puerto-corsarios' ? (
          <CorsairHarbor quality={props.quality} reducedMotion={props.reducedMotion} />
        ) : props.scenario === 'puerta-profunda' ? (
          <DwarvenGate quality={props.quality} reducedMotion={props.reducedMotion} />
        ) : props.scenario === 'caverna-micelio' ? (
          <MyceliumCrossroads quality={props.quality} reducedMotion={props.reducedMotion} />
        ) : props.scenario === 'llanura-centauros' || props.scenario === 'laberinto-minotauros' || props.scenario === 'bastion-orcos' || props.scenario === 'valle-colosos' ? (
          <NewFactionRoutes layout={props.scenario === 'llanura-centauros' ? 'centaur-steppe' : props.scenario === 'laberinto-minotauros' ? 'minotaur-maze' : props.scenario === 'bastion-orcos' ? 'orc-bastion' : 'colossus-valley'} quality={props.quality} reducedMotion={props.reducedMotion} />
        ) : props.scenario === 'solar-court' ? (
          <SolarCourt quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'bestiary-ravine' ? (
          <BestiaryRavine quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : props.scenario === 'grove' ? (
          <VerdantGrove quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        ) : (
          <SanctuaryScenario quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} />
        )}
        <ScenePrecompile key={props.scenario} />
      </Suspense>
      </group>
      {/* Clima, luz de tensión, criaturas lejanas y cicatrices: dentro del
          proveedor de clima porque leen su tensión. */}
      {decorReady && <BattleSkies style={terrainStyle} scenario={props.scenario} quality={props.quality} reducedMotion={props.reducedMotion} event={props.activeEvent} turn={props.state.turn} />}
      </BattleClimateProvider>
      <group name="battle-view" rotation={[0, props.localPlayerId === 'ai' ? Math.PI : 0, 0]}>
      <BoardRim style={terrainStyle} />
      <RitualSeal cell={{ x: 3, y: 4 }} tone="#ffffff" durationMs={1} reducedMotion={false} warmup />
      {decorReady && props.quality !== 'low' && <FieldAir key={props.scenario} scenario={props.scenario} board={props.state.board} reducedMotion={props.reducedMotion} />}
      {decorReady && !props.photoMode && <PrepareCombatEffects cardIds={matchSpellIds} />}
      {/* Nombrado para que el reflejo del agua lo omita (ver ReflectiveWater). */}
      <group name={REFLECTION_SKIP_CELLS}>
      {CELL_POSITIONS.map((position) => {
        const key = cellKey(position)
        if ((props.state.boardLayout === 'corsair-harbor' || props.photoMode && props.scenario === 'puerto-corsarios') && isCorsairWater(position)) return null
        if ((props.state.boardLayout === 'dwarven-gate' || props.photoMode && props.scenario === 'puerta-profunda') && isDwarvenVoid(position)) return null
        if ((props.state.boardLayout === 'mycelium-crossroads' || props.photoMode && props.scenario === 'caverna-micelio') && isMyceliumChasm(position)) return null
        const routeLayout = props.state.boardLayout && props.state.boardLayout in NEW_FACTION_ROUTE_ROWS
          ? props.state.boardLayout as keyof typeof NEW_FACTION_ROUTE_ROWS
          : props.photoMode ? ({ 'llanura-centauros': 'centaur-steppe', 'laberinto-minotauros': 'minotaur-maze', 'bastion-orcos': 'orc-bastion', 'valle-colosos': 'colossus-valley' } as Partial<Record<ScenarioId, keyof typeof NEW_FACTION_ROUTE_ROWS>>)[props.scenario] : undefined
        if (routeLayout && isNewFactionVoid(routeLayout, position)) return null
        return (
          <BoardCell
            key={key}
            position={position}
            elevation={props.state.boardLayout === 'dwarven-gate' || props.photoMode && props.scenario === 'puerta-profunda' ? dwarvenCellElevation(position) : 0}
            valid={validSet.has(key)}
            hazard={props.photoMode ? undefined : props.movementHazards?.get(key)}
            occupied={occupiedSet.has(key)}
            scorched={scorchedSet.has(key)}
            rubble={rubbleSet.has(key) && (!rupture?.to || key !== cellKey(rupture.to))}
            breach={!props.photoMode && breachSet.has(key)}
            cover={coverSet.has(key)}
            ruinAccent={ruinAccent}
            terrainStyle={terrainStyle}
            floor={floor}
            colossos={props.scenario === 'valle-colosos'}
            scenario={props.scenario}
            organicForest={props.scenario === 'grove'}
            own={isOwnHalf(position.y, props.localPlayerId)}
            deployRow={position.y === ownDeployRow}
            threatened={!occupiedSet.has(key) && threatenedSet.has(key)}
            intent={props.cellIntent}
            colorblindMode={props.colorblindMode}
            reducedMotion={props.reducedMotion}
            onCell={props.onCell}
            onHover={props.onCellHover}
            marked={props.markedCells?.has(key) ?? false}
            onMark={props.photoMode ? undefined : props.onCellMark}
          />
        )
      })}
      </group>
      <FactionGroundMarkers mist={props.state.mist} spoils={props.state.spoils} gates={props.state.gates} board={props.state.board} />
      <FieldRuleMarks rules={props.state.rules} highGround={props.state.highGround} holder={centerHolder(props.state, props.localPlayerId)} />
      {!props.photoMode && props.focusedHazard && props.movementHazards?.get(cellKey(props.focusedHazard))?.losses.map((loss) => {
        const piece = props.state.board.find((candidate) => candidate.instanceId === loss.pieceId)
        if (!piece) return null
        return <mesh key={loss.pieceId} position={[gridToWorldX(piece.position.x), 0.13, gridToWorldZ(piece.position.y)]}
          rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[0.39, 0.46, 32]} />
          <meshBasicMaterial color={loss.dies ? '#ff7764' : '#ffe096'} transparent opacity={0.85} depthWrite={false} side={DoubleSide} />
        </mesh>
      })}
      {!props.photoMode && props.pushPreview?.route.map((cell, index, route) => {
        const previous = route[index - 1] ?? props.pushPreview!.origin
        const last = index === route.length - 1
        return <group key={cellKey(cell)} position={[boardX(cell.x), .15, boardZ(cell.y)]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
            <ringGeometry args={last ? [.28, .37, 32] : [.19, .23, 24]} />
            <meshBasicMaterial color={last ? '#bffff0' : '#64eddd'} transparent opacity={.9} depthWrite={false} />
          </mesh>
          {[-.34, .34].map((edge) => (
            <mesh key={edge} position={[edge, 0, (boardZ(previous.y) - boardZ(cell.y)) / 2]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
              <planeGeometry args={[.055, .72]} />
              <meshBasicMaterial color="#80ffea" transparent opacity={.88} depthWrite={false} />
            </mesh>
          ))}
        </group>
      })}
      {(() => {
        // Línea de apuntado (V29): del atacante elegido al objetivo bajo el ratón.
        const preview = props.attackPreview
        const attackerId = preview?.attackerId ?? props.selectedPieceId
        const attacker = attackerId ? props.state.board.find((unit) => unit.instanceId === attackerId) : undefined
        if (!preview || !attacker) return null
        const target = props.state.board.find((unit) => unit.instanceId === preview.targetId)
        const to = target ? [boardX(target.position.x), boardZ(target.position.y)] as const : NEXUS_WORLD[preview.targetId]
        const aimTint = preview.target?.some((v) => v.tone === 'kill' || v.tone === 'nexus')
          ? 'ember'
          : preview.attacker?.some((v) => v.tone === 'counterKill' || v.tone === 'hurt' || v.tone === 'counter')
            ? 'gold'
            : 'nature'
        return to ? <AimLine from={[boardX(attacker.position.x), boardZ(attacker.position.y)]} to={to} tint={aimTint} reducedMotion={props.reducedMotion} /> : null
      })()}
      {(() => {
        const mover = props.cellIntent === 'move' && props.cursorCell && props.selectedPieceId
          ? props.state.board.find((unit) => unit.instanceId === props.selectedPieceId) : undefined
        return mover && props.cursorCell && validSet.has(cellKey(props.cursorCell))
          ? <RoutePreview key={`${mover.instanceId}-${cellKey(props.cursorCell)}`} from={mover.position} to={props.cursorCell} reducedMotion={props.reducedMotion} />
          : null
      })()}
      {rivalTrail.shown && !props.photoMode && rivalTrail.routes.map(([from, to], index) => (
        <AimLine key={`rival-${index}`} from={from} to={to} tint="arcane" opacity={0.5} reducedMotion={props.reducedMotion} />
      ))}
      {props.cursorCell && <CursorMarker position={props.cursorCell} elevation={props.state.boardLayout === 'dwarven-gate' ? dwarvenCellElevation(props.cursorCell) : 0} reducedMotion={props.reducedMotion} hazard={props.movementHazards?.get(cellKey(props.cursorCell))} large={props.largeBoardCursor} />}
      {/* En la Caldera, la costura es un río de lava que parte el tablero. */}
      {props.scenario === 'caldera' ? <Suspense fallback={<Midline terrainStyle={terrainStyle} />}><LavaRiver reducedMotion={props.reducedMotion} /></Suspense> : <Midline terrainStyle={terrainStyle}
        player={COMMANDER_BY_ID[props.state.players.player.commanderId]?.faction}
        rival={COMMANDER_BY_ID[props.state.players.ai.commanderId]?.faction} reducedMotion={props.reducedMotion} />}
      {decorReady && <FactionFrame
        factions={{
          player: COMMANDER_BY_ID[props.state.players.player.commanderId]?.faction,
          ai: COMMANDER_BY_ID[props.state.players.ai.commanderId]?.faction,
        }}
        reducedMotion={props.reducedMotion}
      />}
      <BoardAtmosphere terrainStyle={terrainStyle} quality={props.quality} reducedMotion={props.reducedMotion} />
      {/* Y encima, lo que se mueve con dirección: la brasa sube, la nieve cae
          de lado, la hoja baja dando tumbos. `BoardAtmosphere` solo titila en
          el sitio; esto es lo que hace que el aire del sitio se note. */}
      <BoardDrift terrainStyle={terrainStyle} quality={props.quality} reducedMotion={props.reducedMotion} />
      <group name={REFLECTION_SKIP_PIECES}>
      <Suspense fallback={null}>
        {props.state.board.map((piece) => (
          <BoardCard
            key={piece.instanceId}
            boardLayout={props.state.boardLayout}
            deploying={props.cellIntent === 'deploy' && props.validCells.length > 0}
            piece={spellOrigins.has(piece.instanceId) ? { ...piece, position: spellOrigins.get(piece.instanceId)! } : piece}
            turn={props.state.turn}
            runo={props.state.players[piece.owner].runo ?? 0}
            formationBonus={formationAttackBonus(props.state, piece)}
            hordeBonus={hordeContinuousAttackBonus(props.state, piece)}
            selected={piece.instanceId === props.selectedPieceId}
            targetable={targetSet.has(piece.instanceId)}
            ready={props.readyPieceIds.has(piece.instanceId)}
            trophy={(props.state.turn - (trophies.get(piece.instanceId) ?? -9)) < 2}
            glareKey={vengeance?.ids.has(piece.instanceId) ? vengeance.key : undefined}
            glareX={vengeance?.ids.has(piece.instanceId) ? vengeance.x : 0}
            tremorKey={heavyLanding && heavyLanding.to && heavyLanding.targetId !== piece.instanceId
              && Math.hypot(heavyLanding.to.x - piece.position.x, heavyLanding.to.y - piece.position.y) <= 1.5 ? heavyLanding.id : undefined}
            tremorDelayMs={heavyLanding ? heavyLanding.durationMs * ARRIVAL_LANDING : 0}
            outcome={props.state.winner && !props.reducedMotion && !props.activeEvent ? (piece.owner === props.state.winner ? 'cheer' : 'kneel') : undefined}
            active={piece.owner === props.state.activePlayer}
            mine={piece.owner === props.localPlayerId}
            crowded={props.state.board.some((other) => other.instanceId !== piece.instanceId && Math.abs(other.position.x - piece.position.x) <= 2 && Math.abs(other.position.y - piece.position.y) <= 1)}
            stackSafe={!props.state.board.some((other) => other.instanceId !== piece.instanceId && Math.abs(other.position.x - piece.position.x) <= 1 && Math.abs(other.position.y - piece.position.y) === 1)}
            onPiece={props.onPiece}
            onInspect={props.onInspectPiece}
            onHover={props.onHoverPiece}
            // Solo el veredicto principal sobre la carta: el detalle (contragolpe,
            // Perforar...) va en el parte de choque y aquí se montaban unos sobre otros.
            previewLines={props.attackPreview?.targetId === piece.instanceId ? props.attackPreview.target?.slice(0, 1)
              : props.attackPreview?.attackerId === piece.instanceId ? props.attackPreview.attacker?.slice(0, 1) : props.pieceVerdicts?.get(piece.instanceId)}
            reducedMotion={props.reducedMotion}
            impulse={impulses.get(piece.instanceId)}
            impact={props.activeEvent?.targetId === piece.instanceId ? props.activeEvent : undefined}
            arrival={props.activeEvent?.type === 'summon' && props.activeEvent.targetId === piece.instanceId ? props.activeEvent : undefined}
            waiting={waitingSummons.has(piece.instanceId)}
          />
        ))}
      </Suspense>
      </group>
      <Nexus
        key={`nexus-player-${props.state.seed}`}
        playerId="player"
        elevation={props.state.boardLayout === 'dwarven-gate' ? .42 : 0}
        mine={props.localPlayerId === 'player'}
        health={props.displayedNexusHealth?.player ?? props.state.players.player.nexusHealth}
        maxHealth={props.nexusMaxHealth?.player ?? COMMANDER_BY_ID[props.state.players.player.commanderId]?.nexusHealth ?? 35}
        targetable={props.validTargets.includes('player-nexus')}
        onClick={() => props.onNexus('player')}
        onHover={props.onHoverNexus}
        previewLines={props.attackPreview?.targetId === 'player-nexus' ? props.attackPreview.target : undefined}
        faction={COMMANDER_BY_ID[props.state.players.player.commanderId]?.faction}
        alert={props.nexusAlert?.player}
        units={props.state.board.filter((unit) => unit.owner === 'player' && CARD_BY_ID[unit.cardId]?.type === 'unit').length}
        commanderArt={COMMANDER_BY_ID[props.state.players.player.commanderId]?.art.webp ?? '/assets/cards/art/fuente-furia.webp'}
        activeEvent={props.activeEvent}
        terrainStyle={terrainStyle}
        reducedMotion={props.reducedMotion}
        terminal={terminal}
      />
      <Nexus
        key={`nexus-ai-${props.state.seed}`}
        playerId="ai"
        elevation={props.state.boardLayout === 'dwarven-gate' ? .42 : 0}
        mine={props.localPlayerId === 'ai'}
        health={props.displayedNexusHealth?.ai ?? props.state.players.ai.nexusHealth}
        maxHealth={props.nexusMaxHealth?.ai ?? COMMANDER_BY_ID[props.state.players.ai.commanderId]?.nexusHealth ?? 35}
        targetable={props.validTargets.includes('ai-nexus')}
        onClick={() => props.onNexus('ai')}
        onHover={props.onHoverNexus}
        previewLines={props.attackPreview?.targetId === 'ai-nexus' ? props.attackPreview.target : undefined}
        faction={COMMANDER_BY_ID[props.state.players.ai.commanderId]?.faction}
        alert={props.nexusAlert?.ai}
        units={props.state.board.filter((unit) => unit.owner === 'ai' && CARD_BY_ID[unit.cardId]?.type === 'unit').length}
        commanderArt={COMMANDER_BY_ID[props.state.players.ai.commanderId]?.art.webp ?? '/assets/cards/art/fuente-arcana.webp'}
        activeEvent={props.activeEvent}
        terrainStyle={terrainStyle}
        reducedMotion={props.reducedMotion}
        terminal={terminal}
      />
      {rupture?.to && <ObstacleRupture accent={ruinAccent} key={`derrumbe-${rupture.id}`} event={rupture} position={rupture.to} terrainStyle={terrainStyle} scenario={props.scenario} reducedMotion={props.reducedMotion} />}
      <ArenaReaction event={props.activeEvent} reducedMotion={props.reducedMotion} />
      <BackdropCrumble event={props.activeEvent} reducedMotion={props.reducedMotion} />
      <WetPuddles scenario={props.scenario} state={props.state} event={props.activeEvent} reducedMotion={props.reducedMotion} />
      {victory && victoryAt && winnerFaction && props.state.phase === 'finished' && !props.reducedMotion && (
        <PowerEmblem key={victory.id} at={victoryAt} faction={winnerFaction} durationMs={4200} size={1.3} column={false} base={.45} rise={.3} name="emblema-victoria" />
      )}
      <EssenceCrystals owner="player" resources={props.state.players.player.resources} reducedMotion={props.reducedMotion} />
      <EssenceCrystals owner="ai" resources={props.state.players.ai.resources} reducedMotion={props.reducedMotion} />
      {props.activeEvent && <group name="battle-event-effects"><EventEffects key={props.activeEvent.id} event={props.activeEvent} reducedMotion={props.reducedMotion} impact={props.castImpact} winnerFaction={winnerFaction} /></group>}
      <group name={REFLECTION_SKIP_FALLEN}>
        {/* Las bajas usan la textura de su carta. Si llegan antes de que acabe
            de cargar (un ataque nada más abrir la batalla), sin este límite
            la suspensión salía del lienzo y R3F desmontaba su raíz: la escena
            quedaba en blanco para siempre. */}
        <Suspense fallback={null}><FallenPieces
          event={props.activeEvent}
          pendingEvents={props.pendingEvents ?? EMPTY_EVENTS}
          board={props.state.board}
          localPlayerId={props.localPlayerId}
          reducedMotion={props.reducedMotion}
        /></Suspense>
      </group>
      <TurnTint mine={props.state.activePlayer === props.localPlayerId} />
      {!props.reducedMotion && (
        <TurnSweepLight
          turnKey={props.state.turn * 2 + (props.state.activePlayer === props.localPlayerId ? 0 : 1)}
          isPlayerTurn={props.state.activePlayer === props.localPlayerId}
        />
      )}
      {props.quality !== 'low' && <EdgeMist count={props.quality === 'high' ? 22 : 14} reducedMotion={props.reducedMotion} />}
      <FinalSnapshot active={terminal} won={props.state.winner === props.localPlayerId} delayMs={props.reducedMotion ? 200 : 1100} />
      <DamageNumbers event={props.activeEvent} reducedMotion={props.reducedMotion} />
      <ImpactMarks event={props.activeEvent} impact={props.castImpact} reducedMotion={props.reducedMotion} />
      <Epitaphs event={props.activeEvent} reducedMotion={props.reducedMotion} />
      {!props.photoMode && <ThreatArrows focus={props.threatFocus} board={props.state.board} nexusZ={nexusWorldZ} reducedMotion={props.reducedMotion} />}
      <TraitFlourishes effects={props.traitFx ?? []} reducedMotion={props.reducedMotion} />
      <RecentHits event={props.activeEvent} reducedMotion={props.reducedMotion} />
      </group>
      <ShadowScheduler busy={Boolean(props.activeEvent) || Boolean(props.dragging) || (props.pendingEvents?.length ?? 0) > 0} />
      <CameraRig event={props.activeEvent} reducedMotion={props.reducedMotion} flip={props.localPlayerId === 'ai' ? -1 : 1} intensity={props.effectsIntensity} />
      <CombatPunch event={props.activeEvent} reducedMotion={props.reducedMotion} />
      <ActionCamera event={props.activeEvent} reducedMotion={props.reducedMotion} />
      <ResponsiveCamera />
      <NexusFocus event={props.activeEvent} localPlayerId={props.localPlayerId} reducedMotion={props.reducedMotion} photoMode={props.photoMode} />
      {props.onCellHover && (
        <DropTargeting active={Boolean(props.dragging)} localPlayerId={props.localPlayerId} boardLayout={props.state.boardLayout} onCell={props.onCellHover} />
      )}
      {/* Con una carta en la mano siendo arrastrada, orbitar convertiría el
          gesto de soltarla en un giro de cámara. */}
      {/* Modo foto: se sueltan los límites de ángulo/distancia (pensados para
          mantener siempre el tablero legible durante la partida) y se
          permite desplazar la cámara, no solo orbitar. */}
      <CameraHotkeys disabled={Boolean(props.photoMode)} focus={(() => {
        if (props.focusPoint) return [boardX(props.focusPoint[0]), boardZ(props.focusPoint[1])] as const
        const chosen = props.selectedPieceId ? props.state.board.find((unit) => unit.instanceId === props.selectedPieceId) : undefined
        return chosen ? [boardX(chosen.position.x), boardZ(chosen.position.y)] as const : undefined
      })()} />
      <OrbitControls
        makeDefault
        enabled={!props.dragging}
        enablePan={Boolean(props.photoMode)}
        enableZoom
        rotateSpeed={(props.invertCameraOrbit ? -1 : 1) * (props.cameraSensitivity ?? 1)}
        zoomSpeed={props.cameraSensitivity ?? 1}
        minPolarAngle={props.photoMode ? 0.08 : 0.72}
        maxPolarAngle={props.photoMode ? Math.PI - 0.08 : 1.03}
        minDistance={props.photoMode ? 3 : CAMERA_MIN_DISTANCE}
        maxDistance={props.photoMode ? 26 : CAMERA_MAX_DISTANCE}
        target={[...CAMERA_TARGET]}
      />
      <LabelZoomFloor />
      {!props.reducedMotion && <CellLightBreath />}
    </>
  )
}

/**
 * Las sombras se recalculaban en cada fotograma aunque la mesa estuviera
 * quieta: el mapa de sombras repite el dibujo de casi todo el tablero. La luz
 * que las proyecta es fija y girar la cámara no las cambia, así que solo hace
 * falta rehacerlas a pleno ritmo mientras algo se mueve (una acción o una
 * carta arrastrada). En reposo basta un refresco cada pocos fotogramas para
 * los vaivenes sutiles de las fichas.
 */
const IDLE_SHADOW_EVERY = 4
function ShadowScheduler({ busy }: { busy: boolean }) {
  // Se toca el renderizador desde useFrame, como ResponsiveCamera: mutar el
  // objeto que devuelve useThree() choca con la regla react-hooks/immutability.
  const frame = useRef(0)
  const busyRef = useRef(busy)
  const renderer = useRef<{ shadowMap: { autoUpdate: boolean } } | null>(null)
  useEffect(() => { busyRef.current = busy }, [busy])
  useEffect(() => () => { if (renderer.current) renderer.current.shadowMap.autoUpdate = true }, [])
  useFrame(({ gl }) => {
    if (!renderer.current) {
      renderer.current = gl
      gl.shadowMap.autoUpdate = false
      gl.shadowMap.needsUpdate = true
    }
    frame.current += 1
    if (busyRef.current || frame.current % IDLE_SHADOW_EVERY === 0) gl.shadowMap.needsUpdate = true
  })
  return null
}

/** Solo escribe en el HUD cada segundo; no provoca re-renderizados de React. */
function PerfTelemetry({ scenario, quality }: { scenario: string; quality: string }) {
  const { gl } = useThree()
  const sample = useRef({ frames: 0, seconds: 0, slow: 0 })
  // Mejora 147: FPS de cada segundo y pausas de toda la visita, para el
  // resumen que se guarda solo en este navegador al salir del tablero.
  const visit = useRef({ fps: [] as number[], pauses: 0 })
  useEffect(() => () => {
    const summary = summarizePerf(visit.current.fps, visit.current.pauses)
    if (summary) usePerfLog.getState().record({ at: new Date().toISOString(), scenario, quality, ...summary })
  }, [scenario, quality])
  useFrame((_, delta) => {
    if (delta <= 0) return
    const current = sample.current
    // Un bloqueo largo cuenta como pausa, pero no se promedia como si el
    // usuario hubiera mirado una pestaña oculta durante minutos.
    if (delta > .25) {
      current.slow += 1
      visit.current.pauses += 1
      return
    }
    current.frames += 1
    current.seconds += delta
    if (delta > .05) current.slow += 1
    if (current.seconds < 1) return
    const hud = document.getElementById('battle-perf-telemetry')
    visit.current.fps.push(current.frames / current.seconds)
    const perfMem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
    const memLabel = perfMem ? ` · ${Math.round(perfMem.usedJSHeapSize / (1024 * 1024))} MB JS` : ''
    if (hud) hud.textContent = `${Math.round(current.frames / current.seconds)} FPS · ${gl.info.render.calls} dibujos · ${gl.info.memory.textures} tex · ${gl.info.memory.geometries} geom${memLabel} · ${current.slow} pausas · DPR ${gl.getPixelRatio().toFixed(2)}`
    sample.current = { frames: 0, seconds: 0, slow: 0 }
  })
  return null
}

const hasWebGL = (): boolean => {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

export function Board3D(props: Board3DProps) {
  const [resolutionFactor, setResolutionFactor] = useState(1)
  const webglReady = useMemo(() => hasWebGL(), [])
  // Calidad automática (V100): la primera vez que se baja la resolución por
  // fotogramas lentos se avisa unos segundos, para que no parezca un fallo.
  const [lowResNotice, setLowResNotice] = useState<'shown' | 'done' | null>(null)
  useEffect(() => {
    if (lowResNotice !== 'shown') return undefined
    const timer = window.setTimeout(() => setLowResNotice('done'), 4500)
    return () => window.clearTimeout(timer)
  }, [lowResNotice])
  if (!webglReady) {
    return (
      <div className={styles.viewport} data-testid="battle-board" style={{ display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
        <div style={{ maxWidth: 420, padding: 24, borderRadius: 16, background: 'rgba(12,15,24,0.92)', border: '1px solid rgba(239,202,119,0.4)' }}>
          <h2 style={{ margin: '0 0 8px', color: 'var(--gold)' }}>WebGL no disponible</h2>
          <p style={{ margin: 0, fontSize: 14, opacity: 0.85 }}>Tu navegador o tarjeta gráfica tiene la aceleración 3D desactivada. Activa la aceleración por hardware en el navegador para ver el tablero 3D.</p>
        </div>
      </div>
    )
  }
  const baseDpr: [number, number] = props.batterySaver ? [0.75, 1] : props.quality === 'high' ? [1, 2] : props.quality === 'medium' ? [1, 1.5] : [0.75, 1]
  // La escena llena limita la GPU integrada. Reducir solo el lienzo conserva
  // nítidos los textos HTML y evita cambiar de decorado durante un combate.
  const scale = props.photoMode ? 1 : .75 + .25 * resolutionFactor
  const dpr = MathUtils.clamp(window.devicePixelRatio || 1, ...baseDpr) * scale
  return (
    <div
      className={styles.viewport}
      data-testid="battle-board"
      data-contrast={props.highContrast ? '' : undefined}
      style={{ '--label-scale': `calc(${props.boardTextScale ?? 1} * var(--label-zoom, 1))` } as CSSProperties}
    >
      {/* Con movimiento reducido el campo es estático; tras un modal opaco
          tampoco se ve. Dibujar sin pausa bloqueaba incluso el foco del
          inspector por software. React y OrbitControls invalidan los cambios. */}
      <Canvas style={{ position: 'absolute', left: 'calc(-1 * var(--scene-bleed, 0px))', width: 'calc(100% + 2 * var(--scene-bleed, 0px))' }}
        frameloop={props.reducedMotion || props.renderPaused ? 'demand' : 'always'}
        shadows={props.quality === 'low' || props.batterySaver ? false : 'percentage'} dpr={dpr} camera={{ position: [...CAMERA_POSITION], fov: CAMERA_FOV }} gl={{ antialias: props.quality !== 'low' && !props.batterySaver, alpha: false }}>
        {!props.reducedMotion && !props.renderPaused && !props.photoMode && <PerformanceMonitor
          key={props.quality} factor={1} step={.25} ms={300} iterations={10}
          bounds={() => [26, 45]}
          onDecline={() => { setResolutionFactor(0); setLowResNotice((current) => current ?? 'shown') }}
          onIncline={() => setResolutionFactor(1)}
        />}
        {props.showPerfTelemetry && <PerfTelemetry scenario={props.scenario} quality={props.quality} />}
        <ParticleBudgetContext.Provider value={(props.effectsIntensity ?? 1) * (props.batterySaver ? 0.5 : 1) * (resolutionFactor ? 1 : PARTICLE_BUDGET_LOW)}>
          <CardFaceTextureProvider><Scene {...props} /></CardFaceTextureProvider>
        </ParticleBudgetContext.Provider>
      </Canvas>
      {!props.photoMode && !props.reduceFlashes && <ImpactFlash event={props.activeEvent} reducedMotion={props.reducedMotion} />}
      {lowResNotice === 'shown' && !props.photoMode && <output className={styles.lowResNotice} role="status">Resolución reducida para mantener la fluidez</output>}
      {!props.photoMode && <KillStreak event={props.activeEvent} reducedMotion={props.reducedMotion} />}
      {props.showPerfTelemetry && <output id="battle-perf-telemetry" className={styles.perfTelemetry} aria-label="Rendimiento de batalla" />}
    </div>
  )
}
