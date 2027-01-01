import { lycanDefinition } from '../game/geniosLicantropos'
import { canReturnCommander, getCommanderDeploymentPositions, creatureCount, fieldCommander } from '../game'
import { DiscardFlight, EssenceGain, EssenceSpend } from '../battle/ui/EssenceSpend'
import { EssenceBursts } from '../battle/ui/EssenceBursts'
import { scenarioMusic } from '../battle/scenarios/factionStages'
import { cardFrameFor } from '../presentation/cardFrames'
import { currentAttack } from '../game/attack'
import { FactionPowers } from './battle/FactionPowers'
import { QuickSettings } from './battle/QuickSettings'
import { CardVerdict } from './battle/CardVerdict'
import { Notebook } from './battle/Notebook'
import { tidePhase } from '../game/marea'
import { EssenceSeal } from './battle/EssenceSeal'
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  BOARD_SIZE,
  BATTLE_CARD_BY_ID as CARD_BY_ID,
  applyAction,
  getWorksPositions,
  reactionBlockReason,
  createMatch,
  canTakeMulligan,
  COMMANDER_BY_ID,
  FACTION_BY_ID,
  canPlayHandCard,
  chooseNextAiAction,
  HEAD_START_PREFIX,
  headStartEssence,
  handCardCost,
  handCardBlockReason,
  handCardCostDetails,
  getValidAttacks,
  getValidDevourTargets,
  getBreakableObstacles,
  getValidDeploymentPositions,
  getValidMoves,
  mulliganOpeningHand,
  needsSacrifice,
  planManaPayment,
  previewAttackNexus,
  incomingNexusDamage,
  lostNexusDamage,
  previewAttackPiece,
  sacrificeCandidates,
  healthOverPrinted,
  STARTER_DECKS,
  commanderForDeck,
  deckLedBy,
  summarizeMana,
  validSpellTargets,
  type GameAction,
  type FactionId,
  type MatchState,
  type PlayerId,
  type Position,
  REFILL_EFFECT,
} from '../game'
import { Board3D } from '../battle/Board3D'
import { previewMovementHazard, type MovementHazard } from '../game/movementHazard'
import { previewFactionSpell } from '../battle/ui/factionSpellPreview'
import type { PreviewVerdict } from '../battle/ui/battleHints'
import { MovementHazardWarning } from './battle/MovementHazardWarning'
import { useAiTurn } from '../battle/hooks/useAiTurn'
import { useCardDrag } from '../battle/hooks/useCardDrag'
import { cellName, useBoardCursor } from '../battle/hooks/useBoardCursor'
import { useSettled } from '../battle/hooks/useSettled'
import { useEventDirector } from '../battle/hooks/useEventDirector'
import { eventDuration } from '../battle/eventTiming'
import { useMatchRecorder } from '../battle/hooks/useMatchRecorder'
import { preloadOpponents } from '../battle/preloadBattleAssets'
import { downloadMatchLog, downloadTape } from '../battle/matchLog'
import { currentTape, tapeToReview, useMatchTape } from '../store/matchTape'
import { HandFan } from '../battle/ui/HandFan'
import { HistoryLog } from '../battle/ui/HistoryLog'
import { FirstSteps } from '../battle/ui/FirstSteps'
import { HowToPlay, hasSeenHowTo, markHowToSeen } from '../battle/ui/HowToPlay'
import { GuidedTutorial } from '../battle/ui/GuidedTutorial'
import { LESSON_BY_ID, LESSON_LOADED_KEY, isLessonMatch, type LessonId } from '../game/tutorialLessons'
import { LessonPanel, markLessonCompleted } from './battle/LessonPanel'
import { GlossaryPanel } from '../components/GlossaryPanel'
import { actionHintFor, lostNexusHint, attackNexusPreviewLines, attackNexusVerdicts, attackPieceVerdicts, attackPiecePreviewLines, cardStatLine, isBoardCard, pieceStatLine, requiresPieceTarget } from '../battle/ui/battleHints'
import { expertAdvice, type ExpertAdvice } from '../game/expertAdvice'
import { planOrder, startPlan, sureAttacks, undoOrder, type BattlePlan } from '../battle/orders'
import { cardReach, reachVerdicts, turnForesight } from '../battle/foresight'
import { TurnForesightNote } from './battle/TurnForesightNote'
import { OrdersDock } from './battle/OrdersDock'
import { RuleControls, type WorksKind } from './battle/RuleControls'
import { ExpertNote } from './battle/ExpertNote'
import { describePendingActions, pendingTurnActions } from '../battle/ui/pendingTurnActions'
import { CardInspector, FactionSigil, formatManaCost } from '../components'
import { GameIcon } from '../components/GameIcon'
import { inspectionStatuses } from '../battle/inspectionStatuses'
import { onlineDeck } from '../multiplayer/onlineDeck'
import { useNetworkSync } from '../multiplayer/useNetworkSync'
import { useYourTurnCall, waitsFor } from '../multiplayer/useYourTurnCall'
import { useBattleTension, useSoundtrack } from '../services/useAudioMix'
import { playSynthCue } from '../services/audio'
import { usePowerCall } from './battle/usePowerCall'
import { rumble } from '../input/padStore'
import { useFactionCursor } from '../layout/factionCursor'
import { REPLAY_MARK } from '../store/match'
import { threatLinks } from '../battle/threats'
import { reachSummary, whoReachesCell, whoReachesTarget } from '../battle/reach'
import { supportsOf } from '../battle/supports'
import { TRAIT_FX_MS, type TraitFx } from '../battle/TraitFlourish'
import { gridToWorldX, gridToWorldZ, nexusWorldZ } from '../battle/grid/gridCoordinates'
import { battleStrain } from '../battle/scenarios/BattleClimate'
import { useMatchStore } from '../store/match'
import { canPayOffering, offeringCost, offeringOf } from '../game/duna'
import { boardLayoutForScenario, resolveScenario } from '../battle/scenarioForFaction'
import { useNetworkStore } from '../store/network'
import { rejoinRoom } from '../multiplayer/room'
import { clearTicket, readTicket } from '../multiplayer/ticket'
import { HIDDEN_RIVAL, MIRROR_RIVAL, usePreferences } from '../store/preferences'
import { fixtureSeed, playerMatchUp, useLeague } from '../store/league'
import { isLeagueStamped, leagueStandingNote, leagueMatchIsPrepared, leagueMatchKey, leagueStartOf, playerLeagueResult, prepareLeagueMatch } from '../league/battle'
import { nextOpponents, opponentForFloor, towerBattleSetup, prepareTowerMatch, towerCanEnter, towerMatchIsPrepared, useTower } from '../store/tower'
import { adaptiveDifficulty } from '../store/adaptiveDifficulty'
import { summarizeRecords, useRecords } from '../store/records'
import { evaluateDailyChallenge } from '../store/dailyChallenge'
import { withBase } from '../utils/assets'
import { AI_GAP_SCALE, PACE_LABELS, PRESENTATION_PACES } from '../battle/presentation'
import { TYPE_LABELS } from '../utils/cardLabels'
import { BattlePlate } from './battle/BattlePlate'
import { BattleDeckDock } from './battle/BattleDeckDock'
import { CastSpotlight } from './battle/CastSpotlight'
import { NEXUS_DANGER_RATIO } from '../battle/nexusForms'
import { matchSources } from '../battle/strikeWarmup'
import { CombatDuel } from './battle/CombatDuel'
import { StrikeStage } from './battle/StrikeStage'
import { ClashForecast } from './battle/ClashForecast'
import { DevPanel } from './battle/DevPanel'
import { DragGhost } from './battle/DragGhost'
import { EnemyPanel } from './battle/EnemyPanel'
import { canConcedeWithHonor, HONOR_TURN } from '../game/concede'
import { LEADER_DUEL_BONUS } from '../game/commanderTrial'
import { HONOR_SHARDS } from '../store/collection'
import { useTrio } from '../store/trio'
import { trioGameSeed, trioKey } from '../series/trio'
import { MoonDial } from './battle/MoonDial'
import { PortraitWounds } from './battle/PortraitWounds'
import { DiscardDialog } from './battle/DiscardDialog'
import { ESSENCE_LABELS, PHASE_LABELS } from './battle/labels'
import { MatchResultDialog } from './battle/MatchResultDialog'
import { MatchReviewDialog } from './battle/MatchReviewDialog'
import { canFilm } from './battle/clip/clipRecorder'
import type { MatchTape } from '../game/tape'
import { MulliganDialog } from './battle/MulliganDialog'
import { BattleIntro } from './battle/BattleIntro'
import { CommanderQuote } from './battle/CommanderQuote'
import { FinishingBlow } from './battle/FinishingBlow'
import { FinaleScene } from './battle/FinaleScene'
import { useProfile } from '../components/useProfile'
import { useDuel } from '../store/duel'
import { useKeepsakes } from '../store/keepsakes'
import { resolvePlayerDeck } from '../store/decks'
import { StreakEmblem } from '../components/ProfileBadges'
import { RankLaurel } from '../components/RankLaurel'
import { featFor } from '../progress/feats'
import { useProgress } from '../progress/store'
import { CardsHome, cardsLeavingHand, homeDuration, type CardHome } from './battle/CardsHome'
import { useThreshold } from '../layout/thresholdStore'
import { rankFromWins } from '../store/factionRank'
import { Narrator } from './battle/Narrator'
import { SparkDialog } from './battle/SparkDialog'
import { DecisionBar } from './battle/DecisionBar'
import decisionStyles from './battle/DecisionBar.module.css'
import { chooseAt, choosePiece, choiceForecast, decisionView, resolveChoice, type DecisionAxis } from '../battle/decisionPicker'
import { TurnBanner } from './battle/TurnBanner'
import { FreshHand } from './battle/FreshHand'
import { RecentPlays } from './battle/RecentPlays'
import { EffectChronicle } from './battle/EffectChronicle'
import { SelectionPanel } from './battle/SelectionPanel'
import { DevourChoices } from './battle/DevourChoices'
import { GateControls } from './battle/GateControls'
import { useEmptyHand } from './battle/useEmptyHand'
import styles from './BattlePage.module.css'
import { loadSeenFieldTips, loadSeenTips, markFieldTipSeen, markTipSeen, nextFieldTip, nextMechanicTip } from '../battle/mechanicTips'
import { useStableCallback } from '../utils/useStableCallback'

const TIP_PREFIX = 'Nueva mecánica · '
/** Lo que tiene que pararse el ratón para que el tablero conteste «¿quién llega aquí?». */
const HOVER_REST_MS = 220
const EMPTY_MARKS: ReadonlySet<string> = new Set()
const EMPTY_CELLS: readonly Position[] = []

const ClipStudio = lazy(() => import('./battle/clip/ClipStudio').then((module) => ({ default: module.ClipStudio })))

export function BattlePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preferences = usePreferences()
  const store = useMatchStore()
  const profile = useProfile()
  const room = useNetworkStore((state) => state.room)
  const sharedScenario = useNetworkStore((state) => state.scenario)
  const role = useNetworkStore((state) => state.role)
  // En solitario y para el anfitrión, «yo» soy el bando 'player' del motor;
  // el invitado ocupa siempre el bando 'ai' (así el motor no cambia nada).
  const ME: PlayerId = role === 'guest' ? 'ai' : 'player'
  const RIVAL: PlayerId = ME === 'player' ? 'ai' : 'player'
  /**
   * Billete de vuelta leído UNA sola vez, antes del primer render.
   *
   * Tiene que ser síncrono: si esperásemos a un efecto, durante ese primer
   * render `room` valdría `undefined` y esta pantalla trataría la partida como
   * individual — arrancaría una partida nueva encima de la de red y pondría a
   * la IA a jugar el bando del rival humano.
   */
  const [ticket] = useState(() => (room ? undefined : readTicket()))
  /** Hay billete pero aún no hay sala: la partida es de red, solo que a medio volver. */
  const rejoining = Boolean(ticket) && !room

  useEffect(() => {
    // La sala se consulta al store, no a la variable del render: así el
    // segundo pase de StrictMode (y cualquier re-ejecución del efecto) no
    // abre un canal duplicado.
    if (!ticket || useNetworkStore.getState().room) return
    const back = rejoinRoom(ticket.code, ticket.role)
    useNetworkStore.getState().setRoom(back, back.role)
  }, [ticket])

  const hasTape = useMatchTape((state) => Boolean(state.opening) && state.moves.length > 0)
  const canReview = useMatchTape((state) => Boolean(state.source)) || hasTape
  /** Con quién se juega en la sala; en solitario no hay nadie. */
  const duel = useDuel((state) => (room ? state.duel : undefined))
  const duelName = useDuel((state) => (room ? state.name.trim() : ''))
  const ownStandard = useKeepsakes((state) => state.standard)
  const rivalStandard = duel?.rival.standard
  const standards = useMemo(() => ({ [ME]: ownStandard, [RIVAL]: rivalStandard }), [ME, RIVAL, ownStandard, rivalStandard])
  const finishedSeed = room && store.match?.winner ? store.match.seed : undefined
  const finishedWon = store.match?.winner === ME
  // Con qué mazos se ha jugado se lee en la mesa: vale igual para los dos lados y tras una recarga.
  const ownTableDeck = store.match && deckLedBy(store.match.players[ME].commanderId)?.id
  const rivalTableDeck = store.match && deckLedBy(store.match.players[RIVAL].commanderId)?.id
  useEffect(() => {
    if (finishedSeed === undefined) return
    useDuel.getState().recordEnd(finishedSeed, finishedWon, ownTableDeck && rivalTableDeck ? { mine: ownTableDeck, theirs: rivalTableDeck } : undefined)
  }, [finishedSeed, finishedWon, ownTableDeck, rivalTableDeck])

  const { sendIntent, link, peerLeft, requestRematch, rematchSelf, rematchPeer } = useNetworkSync(
    room,
    role,
    onlineDeck(preferences.selectedDeckId).id,
    preferences.commanderByDeck[onlineDeck(preferences.selectedDeckId).id],
  )
  // «?seed=N» reproduce una partida concreta; sin él cada escaramuza es distinta.
  /** «?tower=1»: esta partida es un piso de la Torre del Nexo. */
  const isTowerMatch = searchParams.get('tower') === '1'
  /** «?liga=1»: el partido de la jornada (o del cruce de copa) de la Liga. */
  const isLeagueMatch = searchParams.get('liga') === '1'
  const isTrioMatch = searchParams.get('serie') === '1'
  /** Volver a intentarlo desde un turno ya jugado (G20). */
  const isRetry = searchParams.get('intento') === '1'
  /** La mesa del intento ya está puesta y la dirección aún no ha cambiado: que nadie reparta otra. */
  const retryOnItsWay = useRef(false)
  const [reviewing, setReviewing] = useState(false)
  const closeReview = useCallback(() => setReviewing(false), [])
  /** La cinta con la que se hace el vídeo de la mejor jugada (G39). */
  const [filming, setFilming] = useState<MatchTape>()
  const closeStudio = useCallback(() => setFilming(undefined), [])
  const leagueSeason = useLeague((state) => state.season)
  // Se calcula solo cuando cambia la temporada, no en cada redibujado de la batalla.
  const leagueNote = useMemo(() => (isLeagueMatch ? leagueStandingNote(leagueSeason) : undefined), [isLeagueMatch, leagueSeason])
  // Lección del tutorial jugable (`/battle?leccion=…`): partida preparada y
  // determinista, así que el estado de partida «al empezar» se reconstruye
  // siempre igual para comparar las metas.
  const lessonParam = searchParams.get('leccion')
  const lesson = lessonParam && lessonParam in LESSON_BY_ID ? LESSON_BY_ID[lessonParam as LessonId] : undefined
  const lessonStart = useMemo(() => lesson?.build(), [lesson])
  const forcedSeed = useMemo(() => {
    const raw = searchParams.get('seed')
    if (raw === null) return undefined
    const parsed = Number.parseInt(raw, 10)
    return Number.isFinite(parsed) ? parsed >>> 0 : undefined
  }, [searchParams])
  // Repetir una partida del historial: el rival y su comandante, no solo la semilla.
  const forcedRival = COMMANDER_BY_ID[searchParams.get('rival') ?? '']
  const [mulliganIds, setMulliganIds] = useState<readonly string[]>([])
  /** Modo foto: cámara libre para admirar el tablero, sin clics de juego mientras está activo. */
  const [deployingCommander, setDeployingCommander] = useState(false)
  const [photoMode, setPhotoMode] = useState(false)
  /** Cartas de la mano fijadas al principio del abanico: solo orden visual, no afecta a la partida. */
  const [favoriteHandIds, setFavoriteHandIds] = useState<ReadonlySet<string>>(new Set())
  const toggleFavoriteHand = useCallback((instanceId: string) => {
    setFavoriteHandIds((current) => {
      const next = new Set(current)
      if (next.has(instanceId)) next.delete(instanceId)
      else next.add(instanceId)
      return next
    })
  }, [])
  const [devOpen, setDevOpen] = useState(false)
  /** La primera vez, tres dibujos; las reglas enteras, solo cuando se piden. */
  const [howToOpen, setHowToOpen] = useState<'steps' | 'rules' | false>(() => !hasSeenHowTo() && 'steps')
  /** Coach interactivo de la primera partida: arranca solo tras cerrar la guía la primerísima vez. */
  const [tutorialActive, setTutorialActive] = useState(false)
  const handBarRef = useRef<HTMLElement>(null)
  const endTurnRef = useRef<HTMLButtonElement>(null)
  /** Mano recogida: despeja el tablero; al soltar el botón vuelve a subir. */
  const [handTucked, setHandTucked] = useState(false)
  const [confirmAbandon, setConfirmAbandon] = useState(false)
  const [glossaryOpen, setGlossaryOpen] = useState(false)
  /** Panel de datos del rival: vida, esencia, mazo y descarte — plegado por defecto para no robarle sitio al tablero. */
  const [enemyPanelOpen, setEnemyPanelOpen] = useState(false)
  const [discardOwner, setDiscardOwner] = useState<PlayerId | null>(null)
  /** Panel propio (comandante/mazo/descarte/reto) en móvil: su vida y esencia ya se ven
      en el tablero y en la píldora inferior, así que se oculta por defecto para dejar
      sitio al tablero. En PC siempre está visible, este estado no se usa ahí. */
  const [ownPanelOpenMobile, setOwnPanelOpenMobile] = useState(false)
  /** Aviso breve tras cambiar el ritmo desde la propia partida. */
  // Semilla de la partida cuya presentación ya se vio (o se saltó).
  const [introSeed, setIntroSeed] = useState<number>()
  // F31: el cara a cara espera a que se abra la puerta que viene del menú.
  const behindGate = useThreshold((state) => state.holding)
  const sceneReady = useThreshold((state) => state.ready)
  useEffect(() => {
    // Avisa el escenario al terminar de prepararse; si no puede (sin WebGL), se abre igual.
    const timer = window.setTimeout(() => useThreshold.setState({ ready: true }), 4500)
    return () => { window.clearTimeout(timer); useThreshold.setState({ ready: false }) }
  }, [])
  // F42 y F41: las cartas devueltas vuelan al mazo y el mazo se baraja al recibirlas.
  const [homeward, setHomeward] = useState<readonly CardHome[]>([])
  const [shuffle, setShuffle] = useState<{ key: number; delayMs: number }>()
  const landHomeward = useCallback(() => setHomeward([]), [])
  const finishIntro = useCallback(() => setIntroSeed(useMatchStore.getState().match?.seed), [])
  const [paceHint, setPaceHint] = useState<string>()
  const [paused, setPaused] = useState(false)
  const [quickSettings, setQuickSettings] = useState(false)
  const closeQuickSettings = useCallback(() => setQuickSettings(false), [])
  const [notebook, setNotebook] = useState(false)
  const closeNotebook = useCallback(() => setNotebook(false), [])
  const [seenPanelOpen, setSeenPanelOpen] = useState(false)
  const [tacticalHint, setTacticalHint] = useState<{ readonly advice: ExpertAdvice; readonly for: MatchState }>()
  const [focusPoint, setFocusPoint] = useState<readonly [number, number]>()
  const prevActivePlayerRef = useRef<PlayerId | undefined>(undefined)
  const lastDrawCueRef = useRef<string | undefined>(undefined)
  // Con temporizador y no con el fin de la animación: con movimiento reducido
  // no hay animación y el aviso se quedaba para siempre.
  useEffect(() => {
    if (!paceHint) return
    const timer = window.setTimeout(() => setPaceHint(undefined), 2600)
    return () => window.clearTimeout(timer)
  }, [paceHint])

  /**
   * Plan de órdenes (F17). Mientras hay uno abierto, la mesa enseña el ensayo
   * y no la partida: `match` es el estado del plan, y nada llega al motor
   * hasta que se ejecuta. Si la partida cambia por otro lado, el plan se cae.
   */
  const [openPlan, setPlan] = useState<BattlePlan>()
  const plan = openPlan && openPlan.base === store.match ? openPlan : undefined
  const match = plan?.state ?? store.match
  const strikeSources = useMemo(() => match ? matchSources(match) : [], [match])
  useYourTurnCall(room !== undefined, waitsFor(store.match, ME))
  const currentEvent = store.currentEvent

  useEffect(() => {
    if (!match) return
    const keywords = new Set<string>()
    for (const unit of match.board) {
      for (const kw of CARD_BY_ID[unit.cardId]?.keywords ?? []) keywords.add(kw)
    }
    for (const card of match.players[ME].hand) {
      for (const kw of CARD_BY_ID[card.cardId]?.keywords ?? []) keywords.add(kw)
    }
    if (keywords.size > 0) preferences.markSeenKeywords([...keywords])
  }, [match, ME, preferences])

  useEffect(() => {
    if (!match) return
    const prev = prevActivePlayerRef.current
    prevActivePlayerRef.current = match.activePlayer
    if (prev && prev !== ME && match.activePlayer === ME && !match.winner && !preferences.muted) {
      playSynthCue('ai-turn-end')
    }
  }, [match, ME, preferences.muted])

  usePowerCall(match, ME)
  useFactionCursor(match && COMMANDER_BY_ID[match.players[ME].commanderId]?.faction, Boolean(match))

  useEffect(() => {
    if (!match || match.winner !== ME) return
    const ownFaction = COMMANDER_BY_ID[match.players[ME].commanderId]?.faction
    if (ownFaction) preferences.markFactionFirstWin(ownFaction)
  }, [match, ME, preferences])
  const cue = currentEvent?.id.split(REPLAY_MARK)[0]
  const resolvedPlates = cue ? store.resolvedEffects.filter(({ id, cueId }) => id === cue || cueId === cue) : []
  const resolvedImpact = resolvedPlates[0]
  const visualEvent = useMemo(() => currentEvent ? {
    ...currentEvent, durationMs: eventDuration(currentEvent, {
      animationSpeed: preferences.animationSpeed, reducedMotion: preferences.reducedMotion,
      presentationPace: preferences.presentationPace,
    }),
  } : undefined, [currentEvent, preferences.animationSpeed, preferences.reducedMotion, preferences.presentationPace])

  useEffect(() => {
    if (visualEvent?.type !== 'nexus-damage') return
    // Se nota más el golpe que recibes que el que das.
    const mine = visualEvent.targetId === `${ME}-nexus`
    rumble(mine ? 0.9 : 0.45, mine ? 320 : 160)
  }, [visualEvent, ME])
  useEffect(() => {
    if (!visualEvent || visualEvent.type !== 'draw' || visualEvent.actorId !== ME || !match || preferences.muted) return
    if (lastDrawCueRef.current === visualEvent.id) return
    lastDrawCueRef.current = visualEvent.id
    const drawn = match.players[ME].hand.find((card) => card.instanceId === visualEvent.targetId)
    const rarity = drawn ? CARD_BY_ID[drawn.cardId]?.rarity : undefined
    if (rarity === 'mythic') playSynthCue('draw-mythic')
    else if (rarity === 'rare') playSynthCue('draw-rare')
  }, [visualEvent, match, ME, preferences.muted])
  const arrivingDraws = useMemo(() => preferences.reducedMotion ? undefined : new Set(
    [currentEvent, ...store.pendingAnimations].flatMap((event) => event?.type === 'draw' && event.actorId === ME && event.targetId ? [event.targetId] : []),
  ), [currentEvent, store.pendingAnimations, ME, preferences.reducedMotion])
  const nextSpell = !preferences.reducedMotion && store.pendingAnimations.find(({ type, cast }) => type === 'spell' && cast)
  const waitingSpell = nextSpell && !currentEvent?.cast ? store.castImpacts[nextSpell.id] : undefined
  const pendingCount = store.pendingAnimations.length
  const queueBusy = Boolean(currentEvent) || pendingCount > 0
  // Un respiro antes del resumen (V87): el tablero final, con las cartas del
  // ganador saltando y las del perdedor inclinadas, se ve dos segundos antes
  // de que lo tape el diálogo. Con movimiento reducido el respiro es mínimo.
  const finishKey = match?.winner && !queueBusy ? `${match.winner}-${match.turn}` : null
  const [resultFor, setResultFor] = useState<string | null>(null)
  // Mejora 235: antes del resumen, tu mejor jugada de la partida se repite
  // sola a cámara lenta, una vez. Mientras se reproduce la cola está ocupada
  // y `finishKey` vale null; al acabar vuelve y entonces sí sale el resumen.
  const [bestReplayedFor, setBestReplayedFor] = useState<string | null>(null)
  const wantsBestReplay = Boolean(finishKey && !preferences.reducedMotion && bestReplayedFor !== finishKey
    && store.bestPlay?.by === ME && store.bestPlayEvents?.length)
  useEffect(() => {
    if (!finishKey) return undefined
    const timer = window.setTimeout(() => {
      if (wantsBestReplay) {
        setBestReplayedFor(finishKey)
        useMatchStore.getState().replayBestPlay()
      } else setResultFor(finishKey)
    }, preferences.reducedMotion ? 400 : wantsBestReplay ? 1400 : 2000)
    return () => window.clearTimeout(timer)
  }, [finishKey, preferences.reducedMotion, wantsBestReplay])

  // G35: la escena del final acompaña a la caída del Nexo y al respiro de después.
  const finaleOn = Boolean(match?.winner && store.finale && !preferences.reducedMotion
    && (currentEvent?.type === 'victory' || (finishKey && resultFor !== finishKey && bestReplayedFor !== finishKey)))

  // ── Arrastrar una carta de la mano hasta su casilla ───────────────────────
  // La casilla bajo el cursor se guarda además en un ref porque la consultan
  // manejadores de evento (soltar) que no deben depender de un render nuevo;
  // el estado solo se actualiza mientras se arrastra, para no re-renderizar la
  // pantalla entera cada vez que el ratón cruza una casilla.
  const hoveredCellRef = useRef<Position | undefined>(undefined)
  const draggingRef = useRef(false)
  const [hoveredCell, setHoveredCell] = useState<Position>()
  const playDraggedRef = useRef<((instanceId: string, position: Position) => void) | undefined>(undefined)
  const onCellHover = useCallback((position?: Position) => {
    hoveredCellRef.current = position
    setHoveredCell((previous) => previous?.x === position?.x && previous?.y === position?.y ? previous : position)
  }, [])
  const drag = useCardDrag({
    onDrop: useCallback((instanceId: string) => {
      const cell = hoveredCellRef.current
      if (cell) playDraggedRef.current?.(instanceId, cell)
    }, []),
    onDragStart: useCallback(() => { draggingRef.current = true }, []),
    onDragEnd: useCallback(() => { draggingRef.current = false; setHoveredCell(undefined) }, []),
  })

  // Reproducción de la cola de animaciones, avisos y canales laterales
  // (revelaciones, rótulos de combate): todo eso vive en su propio hook.
  const director = useEventDirector(ME, preferences)
  // Mientras el duelo enseña las dos cartas, el tablero señala qué fichas son
  // con los mismos anillos de selección y objetivo del juego: sin esto las
  // cartas de los costados no se asociaban a ninguna pieza concreta. Solo
  // durante la pausa, cuando el propio duelo intercepta los clics y un
  // objetivo falso no puede provocar una jugada.
  // El motor ya ha restado el golpe cuando el duelo se presenta: se suman
  // los daños al Nexo que aún esperan en la cola para que la cifra baje
  // cuando el golpe se ve caer, no antes.
  const displayedNexusHealth = useMemo(() => {
    const pending = (owner: PlayerId) => store.pendingAnimations
      .filter((event) => event.targetId === `${owner}-nexus` && !event.id.includes(REPLAY_MARK))
      .reduce((total, event) => {
        const amount = event.amount ?? 0
        if (event.type === 'nexus-damage') return total + amount
        if (event.effectId === 'nexo-curacion' || event.effectId === 'vinculo-vital') return total - amount
        return total
      }, 0)
    return {
      player: (store.match?.players.player.nexusHealth ?? 0) + pending('player'),
      ai: (store.match?.players.ai.nexusHealth ?? 0) + pending('ai'),
    }
  }, [store.match, store.pendingAnimations])
  const nexusMaxHealth = {
    player: Math.max(COMMANDER_BY_ID[match?.players.player.commanderId ?? '']?.nexusHealth ?? 35, store.healthHistory[0]?.player ?? 0, displayedNexusHealth.player),
    ai: Math.max(COMMANDER_BY_ID[match?.players.ai.commanderId ?? '']?.nexusHealth ?? 35, store.healthHistory[0]?.ai ?? 0, displayedNexusHealth.ai),
  }
  const duelOnBoard = director.duelHolding && director.exchange
    ? { attacker: director.exchange.attacker.id, defender: director.exchange.defender.id }
    : undefined
  // Lo mismo para el objetivo de una carta lanzada mientras su efecto llega
  // al tablero: la carta grande ya se ha cerrado y el anillo dice dónde mirar.
  const castTargetOnBoard = store.currentEvent?.cast && store.currentEvent.targetId && store.currentEvent.cast.kind !== 'power'
    ? store.currentEvent.targetId
    : undefined

  // Escenario efectivo: con «Según tu facción» lo decide el mazo con el que
  // juegas, y si no, manda la elección manual. Se lee del propio MatchState y
  // no del jugador, que se deriva más abajo.
  const scenario = resolveScenario(
    (room ? sharedScenario : undefined) ?? preferences.scenario,
    match ? COMMANDER_BY_ID[match.players[ME].commanderId]?.faction : undefined,
  )
  // Capa ambiental generativa del escenario activo (se apaga sola al salir).
  useSoundtrack(scenarioMusic(scenario), Boolean(match), match ? COMMANDER_BY_ID[match.players[ME].commanderId]?.faction : undefined, scenario)
  // La música se intensifica con la partida: misma tensión que la luz y el clima.
  const musicTension = match ? Math.round(battleStrain(match.turn, (['player', 'ai'] as const).map((id) => ({
    health: match.players[id].nexusHealth, maxHealth: COMMANDER_BY_ID[match.players[id].commanderId]?.nexusHealth ?? 35,
  }))) * 20) / 20 : 0
  useBattleTension(musicTension, Boolean(match) && !match?.winner)

  /**
   * Resultado del piso de Torre. Se apunta una sola vez por partida: el
   * `matchKey` es el estado en el que se detectó el ganador, así que una
   * revancha o una partida nueva vuelven a permitirlo.
   */
  const towerReported = useRef<MatchState | undefined>(undefined)
  useEffect(() => {
    if (!isTowerMatch || !match?.winner) return
    const run = useTower.getState().run
    if (!run || !towerCanEnter(run) || !towerMatchIsPrepared(match, run)) return
    if (towerReported.current === match) return
    towerReported.current = match
    useTower.getState().finishFloor(match.winner === ME, match.players[ME].nexusHealth)
  }, [isTowerMatch, match, ME])

  // F57: con la partida ya en marcha se van trayendo los rivales del piso siguiente.
  const towerUnderway = isTowerMatch && (match?.turn ?? 0) >= 3
  useEffect(() => {
    const run = useTower.getState().run
    if (!towerUnderway || !run) return undefined
    const next = nextOpponents(run).flatMap((id) => STARTER_DECKS.filter((deck) => deck.id === id))
    const timer = window.setTimeout(() => preloadOpponents(next), 1500)
    return () => window.clearTimeout(timer)
  }, [towerUnderway])

  // Partida de la serie terminada: la marca lleva el número de partida, así que recargar no la cuenta dos veces.
  useEffect(() => {
    if (!isTrioMatch || !match?.winner) return
    const { series, record } = useTrio.getState()
    if (series?.next && match.arranged === trioKey(series)) record(match.winner === ME)
  }, [isTrioMatch, match, ME])

  // Partido de Liga terminado: se anota una sola vez en el calendario.
  const leagueReported = useRef<MatchState | undefined>(undefined)
  useEffect(() => {
    if (!isLeagueMatch || !match?.winner) return
    const season = useLeague.getState().season
    const matchUp = season && playerMatchUp(season)
    if (!season || !matchUp || !leagueMatchIsPrepared(match, leagueMatchKey(season.id, matchUp))) return
    if (leagueReported.current === match) return
    leagueReported.current = match
    useLeague.getState().recordPlayerResult(playerLeagueResult(matchUp, season.playerTeam, leagueStartOf(match), match))
  }, [isLeagueMatch, match])

  const difficulty = preferences.dynamicDifficulty ? adaptiveDifficulty(preferences.aiDifficulty, useRecords.getState().records) : preferences.aiDifficulty
  const recorder = useMatchRecorder({
    me: ME,
    rival: RIVAL,
    fallbackDeckId: preferences.selectedDeckId,
    isPvp: Boolean(room),
    peerLeft,
    queueBusy,
    scenario,
    difficulty,
  })

  const ai = useAiTurn({
    // En multijugador el bando 'ai' del motor es un humano de verdad (el
    // invitado): este bot nunca debe jugar por él.
    enabled: !room && !rejoining,
    difficulty,
    learns: preferences.aiLearns,
    // En la Torre y en las lecciones el rival tiene su propio papel.
    habits: !isTowerMatch && !lesson,
    personality: preferences.rivalPersonality,
    // En ritmo cinemático la IA respira entre jugadas: si encadena una carta
    // detrás de otra, la segunda tapa el resultado de la primera.
    delayMs: preferences.aiDelayMs * AI_GAP_SCALE[preferences.presentationPace],
    // Al retomar una partida en su turno, el rival movía mientras la escena aún
    // se compilaba: la jugada y la carta robada pasaban sin que nadie las viera.
    blocked: queueBusy || Boolean(director.spotlight) || paused || !sceneReady || behindGate,
  })

  useEffect(() => {
    // En multijugador la partida la siembra el anfitrión vía useNetworkSync,
    // no este efecto: aquí no hay mazo de IA que elegir ni semilla que forzar.
    if (room || rejoining) return
    if (lesson) {
      // Se recarga la lección si no hay partida, si la guardada no es una
      // lección o si es otra lección distinta de la pedida.
      const loaded = localStorage.getItem(LESSON_LOADED_KEY)
      if (!store.match || !isLessonMatch(store.match) || loaded !== lesson.id) {
        useMatchStore.getState().startFromMatch(lesson.build())
        localStorage.setItem(LESSON_LOADED_KEY, lesson.id)
      }
      return
    }
    if (retryOnItsWay.current && !isRetry) return
    if (isRetry) {
      retryOnItsWay.current = false
      if (store.match?.practiceTurn === undefined) navigate('/play', { replace: true })
      return
    }
    // Crea partida nueva si no hay ninguna o si la que persiste en el store no
    // corresponde al mazo elegido. Sin la segunda condición, la primera facción
    // con la que se juega quedaba fija al volver a entrar con otra distinta.
    const selectedDeck = STARTER_DECKS.find((deck) => deck.id === preferences.selectedDeckId)
    // La Torre manda sobre los ajustes normales: fija rival, Vida de entrada y
    // castigo del rival según la bendición elegida en el piso anterior.
    // Liga: el rival y el escenario (el del local) los pone el calendario.
    if (isLeagueMatch) {
      const season = useLeague.getState().season
      const matchUp = season && playerMatchUp(season)
      if (!season || !matchUp) {
        if (!store.match?.winner) navigate('/liga', { replace: true })
        return
      }
      const key = leagueMatchKey(season.id, matchUp)
      if (leagueMatchIsPrepared(store.match, key)) return
      // El partido recién anotado sigue en pantalla con su resultado.
      if (store.match?.winner && isLeagueStamped(store.match)) return
      const playerDeck = STARTER_DECKS.find((deck) => deck.id === season.playerTeam)
      const rivalId = matchUp.home === season.playerTeam ? matchUp.away : matchUp.home
      const rivalDeck = STARTER_DECKS.find((deck) => deck.id === rivalId)
      const homeDeck = STARTER_DECKS.find((deck) => deck.id === matchUp.home)
      if (!playerDeck || !rivalDeck || !homeDeck) { navigate('/liga', { replace: true }); return }
      const prepared = createMatch(resolvePlayerDeck(playerDeck), rivalDeck, forcedSeed ?? fixtureSeed(season, matchUp.home, matchUp.away, [...matchUp.label].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) | 0, 0)), {
        playerCommanderId: preferences.commanderByDeck[playerDeck.id],
        boardLayout: boardLayoutForScenario(resolveScenario('auto', homeDeck.faction)),
      })
      useMatchStore.getState().startFromMatch(prepareLeagueMatch(prepared, key))
      return
    }
    // Serie de tres mazos: los dos vienen elegidos de su pantalla.
    if (isTrioMatch) {
      const series = useTrio.getState().series
      if (!series?.next) {
        if (!store.match?.winner) navigate('/serie', { replace: true })
        return
      }
      const key = trioKey(series)
      if (store.match?.arranged === key) return
      const own = STARTER_DECKS.find((deck) => deck.id === series.next!.mine)!
      const foe = STARTER_DECKS.find((deck) => deck.id === series.next!.theirs)!
      useMatchStore.getState().startArranged(resolvePlayerDeck(own), foe, key, { playerCommanderId: preferences.commanderByDeck[own.id] },
        // Una partida en tu tierra y la siguiente en la suya.
        (series.games.length % 2 ? foe : own).faction, trioGameSeed(series))
      return
    }
    const towerRun = isTowerMatch ? useTower.getState().run : undefined
    if (isTowerMatch && (!towerRun || !towerCanEnter(towerRun))) {
      if (!store.match?.winner) navigate('/tower', { replace: true })
      return
    }
    const towerOpponentId = towerRun ? opponentForFloor(towerRun, towerRun.floor) : undefined
    // Además del mazo propio, cuenta el rival elegido: si se cambia de rival
    // en «Jugar» y la partida guardada era contra otro, hay que empezar una
    // nueva o el ajuste no tendría ningún efecto hasta terminar la anterior.
    const mirrored = !towerRun && !forcedRival && preferences.opponentDeckId === MIRROR_RIVAL
    const chosenOpponent = towerOpponentId
      ? STARTER_DECKS.find((deck) => deck.id === towerOpponentId)
      : forcedRival
        ? deckLedBy(forcedRival.id)
      : preferences.opponentDeckId === 'random'
        ? undefined
        : STARTER_DECKS.find((deck) => deck.id === preferences.opponentDeckId)
    // Cada facción tiene dos comandantes: hay que comparar con el elegido, no
    // con el de la baraja, o cambiar de líder no empezaría partida nueva.
    const deckIdEnJuego = towerRun?.deckId ?? preferences.selectedDeckId
    const commanderElegido = selectedDeck
      ? commanderForDeck(selectedDeck, preferences.commanderByDeck[deckIdEnJuego]).id
      : undefined
    const swapKey = `cambio|${preferences.selectedDeckId}|${commanderElegido}|${preferences.opponentDeckId}`
    // Con los mazos cambiados no coincide nada con lo elegido: vale mientras no se toque la elección.
    if (!towerRun && store.match?.arranged === swapKey && store.match.practiceTurn === undefined) return
    const matchesSelection = Boolean(
      store.match
      && !store.match.arranged
      && selectedDeck
      && !('towerPreparation' in store.match)
      && store.match.practiceTurn === undefined
      && !isLeagueStamped(store.match)
      && store.match.players.player.commanderId === commanderElegido
      // Cambiar las reglas en Ajustes empieza otra partida, como cambiar de escenario.
      && (store.match.rules ?? []).join() === preferences.optionalRules.join()
      && store.match.boardLayout === boardLayoutForScenario(resolveScenario(preferences.scenario, selectedDeck.faction))
      && (mirrored ? store.match.players.ai.commanderId === commanderElegido
        : forcedRival ? store.match.players.ai.commanderId === forcedRival.id && store.match.seed === forcedSeed
          : !chosenOpponent || COMMANDER_BY_ID[store.match.players.ai.commanderId]?.faction === chosenOpponent.faction),
    )
    if (towerRun) {
      if (!store.match || !towerMatchIsPrepared(store.match, towerRun)) {
        const playerDeck = STARTER_DECKS.find((deck) => deck.id === towerRun.deckId)
        if (!playerDeck || !chosenOpponent) { navigate('/tower', { replace: true }); return }
        const prepared = createMatch(resolvePlayerDeck(playerDeck), chosenOpponent, forcedSeed ?? towerRun.seed + towerRun.floor, {
          ...towerBattleSetup(towerRun, preferences.commanderByDeck[towerRun.deckId]),
          boardLayout: boardLayoutForScenario(resolveScenario(preferences.scenario, playerDeck.faction)),
        })
        useMatchStore.getState().startFromMatch(prepareTowerMatch(prepared, towerRun))
      }
      return
    }
    // Un mazo guardado que ya no existe no puede coincidir nunca: empezaría una
    // partida tras otra hasta dejar la pantalla en blanco. Se vuelve al primero.
    if (!selectedDeck) {
      usePreferences.getState().setSelectedDeck(STARTER_DECKS[0]!.id)
      return
    }
    // Una lección que quedó guardada no debe continuar como escaramuza normal.
    if (!matchesSelection || store.mode === 'adventure' || (store.match && isLessonMatch(store.match))) {
      useMatchStore.getState().startMatch(
        deckIdEnJuego,
        forcedSeed,
        mirrored ? MIRROR_RIVAL : chosenOpponent?.id,
        { playerCommanderId: preferences.commanderByDeck[deckIdEnJuego], ...(forcedRival ? { aiCommanderId: forcedRival.id } : {}) },
      )
    }
  }, [preferences.selectedDeckId, preferences.opponentDeckId, preferences.commanderByDeck, preferences.scenario, preferences.optionalRules, store.match, store.mode, forcedSeed, room, rejoining, isTowerMatch, isLeagueMatch, isTrioMatch, isRetry, navigate, lesson, forcedRival])

  // Lección superada: se recuerda en este navegador para marcarla en «Jugar».
  useEffect(() => {
    if (lesson && store.match?.winner === 'player') markLessonCompleted(lesson.id)
  }, [lesson, store.match?.winner])

  // Los avisos de acción inválida se disuelven solos para no exigir un clic.
  useEffect(() => {
    if (!store.message) return
    // Un consejo de mecánica nueva se lee con calma; un aviso, de un vistazo.
    const timer = window.setTimeout(() => useMatchStore.getState().setMessage(undefined), store.message.startsWith(TIP_PREFIX) ? 7000 : 3600)
    return () => window.clearTimeout(timer)
  }, [store.message])

  // Mejora 69: la primera vez que una palabra clave aparece en el tablero, se explica una vez.
  const tipBoard = store.match?.board
  const tipFinished = Boolean(store.match?.winner)
  useEffect(() => {
    if (!tipBoard || tipFinished) return
    const tip = nextMechanicTip(tipBoard, (piece) => [...(CARD_BY_ID[piece.cardId]?.keywords ?? []), ...(piece.grantedKeywords ?? []), ...(piece.grantedGuard ? ['guard' as const] : [])], loadSeenTips())
    if (tip) {
      markTipSeen(tip.keyword)
      useMatchStore.getState().setMessage(`${TIP_PREFIX}${tip.text}`)
      return
    }
    const field = store.match && nextFieldTip(store.match, loadSeenFieldTips())
    if (!field) return
    markFieldTipSeen(field.mechanic)
    useMatchStore.getState().setMessage(`${TIP_PREFIX}${field.text}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- basta con reaccionar a los cambios del tablero y del campo
  }, [tipBoard, tipFinished, store.match?.mist, store.match?.spoils, store.match?.gates])

  /** Obra de campo elegida (regla opcional), a la espera de casilla. */
  const [worksKind, setWorksKind] = useState<WorksKind>()
  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (import.meta.env.DEV && event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'd') {
        event.preventDefault()
        setDevOpen((open) => !open)
        return
      }
      if (event.key === 'Escape') {
        setDeployingCommander(false)
        store.selectHand(undefined)
        store.selectPiece(undefined)
        store.inspect(undefined)
        setWorksKind(undefined)
      }
      if (event.key.toLowerCase() === usePreferences.getState().keyBindings.inspect) {
        if (store.inspectedCardId) return
        const current = store.match
        const hand = current?.players[ME].hand.find((card) => card.instanceId === store.selectedHandId)
        const piece = current?.board.find((card) => card.instanceId === store.selectedPieceId)
        store.inspect(hand?.cardId ?? piece?.cardId, hand ? undefined : piece?.instanceId)
      }
    }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [store, ME])

  // Captura errores de JS mientras dura la partida para el registro exportable
  // (botón "Descargar registro" en la pantalla de resultado): son la señal más
  // directa de un bug real, y sin esto solo quedarían en la consola del
  // navegador del jugador, invisibles para cualquiera que no sea él.
  useEffect(() => {
    const onError = (event: ErrorEvent) => useMatchStore.getState().logError(event.message)
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason instanceof Error ? event.reason.message : String(event.reason)
      useMatchStore.getState().logError(reason)
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])

  const player = match?.players[ME]
  const rival = match?.players[RIVAL]
  // La carta «activa» es la que se está arrastrando o, si no hay ninguna en
  // vuelo, la seleccionada con un clic: así las casillas válidas se iluminan
  // igual con las dos formas de jugar.
  const activeHandId = drag.draggingId ?? store.selectedHandId
  const selectedInstance = player?.hand.find((instance) => instance.instanceId === activeHandId)
  const selectedCard = selectedInstance ? CARD_BY_ID[selectedInstance.cardId] : undefined
  const selectedPiece = match?.board.find((piece) => piece.instanceId === store.selectedPieceId)
  const selectedBoardBase = selectedPiece ? CARD_BY_ID[selectedPiece.cardId] : undefined
  const selectedBeast = Boolean(selectedPiece?.lycanBeast)
  const selectedBoardCard = useMemo(() => selectedBoardBase ? lycanDefinition({ lycanBeast: selectedBeast }, selectedBoardBase) : undefined, [selectedBeast, selectedBoardBase])
  // Ficha "consultada" con un clic normal, propia o rival: solo para verla,
  // no implica poder actuar con ella (eso sigue siendo selectedPiece).
  const viewedPiece = match?.board.find((piece) => piece.instanceId === store.viewedPieceId)
  const viewedBoardBase = viewedPiece ? CARD_BY_ID[viewedPiece.cardId] : undefined
  const viewedBeast = Boolean(viewedPiece?.lycanBeast)
  const viewedBoardCard = useMemo(() => viewedBoardBase ? lycanDefinition({ lycanBeast: viewedBeast }, viewedBoardBase) : undefined, [viewedBeast, viewedBoardBase])
  const moves = useMemo(
    () => (match && selectedPiece ? getValidMoves(match, selectedPiece.instanceId) : []),
    [match, selectedPiece],
  )
  const breakableObstacles = useMemo(
    () => match && selectedPiece ? getBreakableObstacles(match, selectedPiece.instanceId) : [],
    [match, selectedPiece],
  )
  const devourTargets = useMemo(
    () => match && selectedPiece && match.activePlayer === ME && !selectedCard
      ? getValidDevourTargets(match, selectedPiece.instanceId) : [],
    [match, selectedPiece, selectedCard, ME],
  )
  const attacks = useMemo(
    () => (match && selectedPiece
      ? getValidAttacks(match, selectedPiece.instanceId)
      : { pieceIds: [] as readonly string[], canAttackNexus: false }),
    [match, selectedPiece],
  )
  const deployCells = useMemo<Position[]>(() => {
    if (match && deployingCommander) return [...getCommanderDeploymentPositions(match, ME)]
    if (!match || !selectedInstance || !selectedCard || !isBoardCard(selectedCard)) return []
    if (!canPlayHandCard(match, ME, selectedCard, selectedInstance)) return []
    return [...getValidDeploymentPositions(match, ME)]
  }, [match, selectedCard, selectedInstance, ME, deployingCommander])
  // Vista de jugadas (tecla J, configurable): sin nada seleccionado, todas las casillas a
  // las que puede moverse y todos los objetivos que puede atacar cada unidad
  // propia que aún puede actuar, para ver de golpe el turno entero.
  const [playsOverview, setPlaysOverview] = useState(false)
  // Mejora 81: marcas de planificación con clic derecho; se borran al empezar otra partida.
  const [marks, setMarks] = useState<{ seed?: number; cells: ReadonlySet<string> }>({ cells: new Set() })
  // ── Elección pendiente de una carta: se responde en el propio tablero ─────
  // La respuesta a medias (a quién muevo, antes de decir adónde) lleva el id de
  // la decisión: al llegar otra, se olvida sola sin necesidad de un efecto.
  const [deciding, setDeciding] = useState<{ readonly id?: string; readonly picked?: string; readonly axis?: DecisionAxis }>({})
  const [decisionAim, setDecisionAim] = useState<{ readonly id?: string; readonly cell?: Position }>()
  const decisionKey = match?.pendingDecisions?.[0] ? `${match.pendingDecisions[0].id}-${match.pendingDecisions[0].remaining}` : undefined
  const choice = useMemo(() => {
    // Con la entrada de la carta aún en escena, la mesa no se puede leer.
    if (!match || queueBusy || match.winner) return undefined
    const partial = deciding.id === decisionKey ? deciding : {}
    return decisionView(match, ME, partial.picked, partial.axis)
  }, [match, queueBusy, ME, deciding, decisionKey])
  // Sin movimiento no hay estallido que esperar.
  const handEmptied = useEmptyHand(player?.hand.length ?? 0, preferences.reducedMotion ? 0 : undefined)
  const handFolded = !choice && (handTucked || handEmptied)
  const markedCells = marks.seed === match?.seed ? marks.cells : EMPTY_MARKS
  const toggleCellMark = useCallback((position: Position) => {
    const key = `${position.x},${position.y}`
    setMarks((current) => {
      const cells = new Set(current.seed === match?.seed ? current.cells : [])
      if (cells.has(key)) cells.delete(key)
      else cells.add(key)
      return { seed: match?.seed, cells }
    })
  }, [match?.seed])
  const overviewActive = playsOverview && !selectedPiece && !selectedCard
    && match?.activePlayer === ME && !match?.winner
  const overviewPlays = useMemo(() => {
    const cells: Position[] = []
    const targets = new Set<string>()
    if (!overviewActive || !match) return { cells, targets: [] as string[] }
    for (const piece of match.board) {
      if (piece.owner !== ME || CARD_BY_ID[piece.cardId]?.type !== 'unit') continue
      for (const cell of getValidMoves(match, piece.instanceId)) {
        if (!cells.some((entry) => entry.x === cell.x && entry.y === cell.y)) cells.push(cell)
      }
      const options = getValidAttacks(match, piece.instanceId)
      options.pieceIds.forEach((id) => targets.add(id))
      if (options.canAttackNexus) targets.add(`${RIVAL}-nexus`)
    }
    return { cells, targets: [...targets] }
  }, [overviewActive, match, ME, RIVAL])
  // Reglas opcionales: obra elegida a la espera de casilla. Coger una carta o
  // una unidad la deja en suspenso, para no levantar un muro sin querer.
  const works = worksKind && match && !selectedCard && !selectedPiece && match.activePlayer === ME ? worksKind : undefined
  const worksCells = useMemo(() => works && match ? getWorksPositions(match, ME) : [], [works, match, ME])
  const reactionCard = match && selectedCard && selectedInstance && match.activePlayer === ME
    && reactionBlockReason(match, ME, selectedInstance) === undefined
    ? { instanceId: selectedInstance.instanceId, name: selectedCard.name } : undefined
  const validCells = works ? worksCells : selectedCard ? deployCells : overviewActive ? overviewPlays.cells : moves
  const movementHazards = useMemo<ReadonlyMap<string, MovementHazard>>(() => {
    const hazards = new Map<string, MovementHazard>()
    if (!match || !selectedPiece || selectedCard || match.activePlayer !== ME || match.winner) return hazards
    for (const position of moves) {
      const hazard = previewMovementHazard(match, ME, selectedPiece.instanceId, position)
      if (hazard) hazards.set(`${position.x},${position.y}`, hazard)
    }
    return hazards
  }, [match, selectedPiece, selectedCard, ME, moves])
  const mana = summarizeMana(player?.resources ?? [])
  const rivalExtra = headStartEssence(rival ?? { resources: [] })
  const rivalMana = summarizeMana(rivalExtra.own)
  const selectedCost = match && selectedCard && selectedInstance
    ? handCardCost(match, ME, selectedCard, selectedInstance) : undefined
  const selectedPlayable = match && selectedCard && selectedInstance
    ? canPlayHandCard(match, ME, selectedCard, selectedInstance) : undefined
  const payment = selectedCost
    ? planManaPayment(player?.resources ?? [], selectedCost)
    : undefined
  /**
   * Duna — Ofrenda: si el jugador ha decidido pagar Vida por el efecto
   * mejorado de la carta que tiene elegida. Se guarda por id de carta y no
   * como un simple booleano para que cambiar de carta no arrastre la decisión
   * tomada sobre la anterior.
   */
  const [offeringFor, setOfferingFor] = useState<string>()
  const offeringBase = selectedCard ? offeringOf(selectedCard) : undefined
  const offeringAffordable = Boolean(
    match && offeringBase !== undefined && canPayOffering(match, ME, offeringBase),
  )
  const offeringToll = match && offeringBase !== undefined ? offeringCost(match, ME, offeringBase) : 0
  const hybrisClosingLoss = useMemo(() => {
    if (!match || match.activePlayer !== ME || match.winner || !(match.players[ME].hybris || match.board.some(
      (piece) => piece.owner === ME && CARD_BY_ID[piece.cardId]?.effects.some(
        (effect) => effect.kind === 'passive' && effect.id === 'upkeep-gain-hybris',
      ),
    ))) return undefined
    const result = applyAction({ ...match, animations: [] }, { type: 'end-turn', playerId: ME })
    if (!result.ok) return undefined
    return result.state.animations.find((event) => event.effectId === 'olimpo-hybris-backlash' && event.targetId === `${ME}-nexus`)?.amount
  }, [match, ME])
  const offering = Boolean(selectedInstance && offeringFor === selectedInstance.instanceId && offeringAffordable)
  /**
   * Quinto Sol — Sacrificio: a quién se entrega para pagar la carta elegida.
   * Va atado a esa carta por lo mismo que la Ofrenda. Hasta que se elige otra,
   * cae la que tiene menos Vida.
   */
  const [tribute, setTribute] = useState<{ readonly handId: string; readonly pieceId: string }>()
  const sacrificeOptions = useMemo(() => (match && match.activePlayer === ME && selectedCard && needsSacrifice(selectedCard)
    ? sacrificeCandidates(match, ME) : []), [match, selectedCard, ME])
  const sacrificeId = (sacrificeOptions.find((piece) => tribute?.handId === selectedInstance?.instanceId && piece.instanceId === tribute?.pieceId)
    ?? sacrificeOptions[0])?.instanceId
  const chooseSacrifice = (pieceId: string): boolean => {
    if (!selectedInstance || !sacrificeOptions.some((piece) => piece.instanceId === pieceId)) return false
    setTribute({ handId: selectedInstance.instanceId, pieceId })
    return true
  }
  const commander = player ? COMMANDER_BY_ID[player.commanderId] : undefined
  // Rival tapado: hasta su primer turno, la pantalla no sabe más que el jugador.
  const hiddenRival = preferences.opponentDeckId === HIDDEN_RIVAL && !room && !isTowerMatch && !isLeagueMatch && !lesson
  // La mano inicial espera a que acabe el cara a cara: antes salían a la vez y lo tapaba entero.
  const introPending = Boolean(match && match.turn <= 1 && introSeed !== match.seed && !photoMode
    && COMMANDER_BY_ID[match.players.player.commanderId] && COMMANDER_BY_ID[match.players.ai.commanderId])
  const rivalVeiled = Boolean(hiddenRival && match && match.turn <= 1 && !match.winner)
  const rivalCommander = rival && !rivalVeiled ? COMMANDER_BY_ID[rival.commanderId] : undefined
  const inspectedBase = store.inspectedCardId ? CARD_BY_ID[store.inspectedCardId] : undefined
  const currentInspectedPiece = match?.board.find((piece) => piece.instanceId === store.inspectedPieceId)
  const inspectedBeast = Boolean(currentInspectedPiece?.lycanBeast)
  const inspected = useMemo(() => inspectedBase ? lycanDefinition({ lycanBeast: inspectedBeast }, inspectedBase) : undefined, [inspectedBeast, inspectedBase])
  const [inspectedHandId, setInspectedHandId] = useState<string>()
  const inspectedHand = player?.hand.find(({ instanceId }) => instanceId === inspectedHandId)
  const inspectedCost = match && inspected && inspectedHand && inspectedHand.cardId === inspected.id
    ? handCardCost(match, ME, inspected, inspectedHand) : undefined
  const inspectedCostExplanation = match && inspected && inspectedHand && inspectedHand.cardId === inspected.id
    ? handCardCostDetails(match, ME, inspected, inspectedHand).reasons.join(' · ') : undefined
  const inspectedPiece = match?.board.find((piece) => piece.instanceId === store.inspectedPieceId)
  const inspectedStats = inspected && cardFrameFor(inspected.faction) && inspectedPiece && match ? {
    maxHealth: Math.max(1, (inspected.health ?? inspected.resistance ?? 1) + healthOverPrinted(inspectedPiece)),
    attack: inspected.attack === undefined ? undefined : currentAttack(match, inspectedPiece),
    health: inspected.health === undefined ? undefined : inspectedPiece.currentHealth,
    resistance: inspected.resistance === undefined ? undefined : inspectedPiece.currentHealth,
  } : undefined
  const storedRecords = useRecords((state) => state.records)
  const tally = useMemo(() => summarizeRecords(storedRecords), [storedRecords])
  const daily = useMemo(() => evaluateDailyChallenge(storedRecords), [storedRecords])
  // F81: un desafío por escaramuza. Fuera de ellas (red, lecciones) no tendría premio.
  const feat = match && !room && !lesson ? featFor(match.seed) : undefined
  const factionWins = useProgress((state) => (commander ? state.factionWins[commander.faction] ?? 0 : 0))
  const rank = rankFromWins(factionWins)
  // Antes esto reimplementaba a mano las reglas de objetivo (enemigo, propio,
  // solo unidades...) y se desincronizó del motor en dos cartas reales:
  // Maldición Sombra resaltaba también las fichas propias, y Juicio Divino
  // resaltaba cualquier enemigo en vez de solo los de 2 Vida o menos —
  // clicar una ficha "válida" así fallaba igual que una que no lo fuera, sin
  // explicación. `validSpellTargets` es la misma comprobación que usa el
  // motor para aceptar o rechazar la jugada, así que nunca puede
  // desincronizarse de ella.
  const spellTargets = useMemo(() => {
    if (!match || !selectedCard) return []
    return validSpellTargets(match, ME, selectedCard).map((piece) => piece.instanceId)
  }, [match, selectedCard, ME])

  const boardTargets = useMemo(() => {
    if (overviewActive) return overviewPlays.targets
    const base = selectedCard ? spellTargets : attacks.pieceIds
    return attacks.canAttackNexus && !selectedCard ? [...base, `${RIVAL}-nexus`] : base
  }, [selectedCard, spellTargets, attacks, RIVAL, overviewActive, overviewPlays])

  // ── Vista previa de daño: qué pasaría si se confirma el ataque ────────────
  // Solo tiene sentido con una ficha propia seleccionada (modo ataque, no
  // despliegue) y el cursor sobre uno de sus objetivos válidos.
  const [hoveredTargetId, setHoveredTargetId] = useState<string>()
  const onHoverPiece = useCallback((pieceId?: string) => setHoveredTargetId(pieceId), [])
  const onHoverNexus = useCallback((playerId?: PlayerId) => setHoveredTargetId(playerId ? `${playerId}-nexus` : undefined), [])
  // La casilla de un objetivo cuenta como el objetivo: desde la cámara, la
  // carta rival que está justo detrás de la propia puede quedar tapada del
  // todo, pero su losa casi siempre asoma.
  const hoveredOccupantId = useMemo(() => {
    if (!match || !hoveredCell) return undefined
    return match.board.find((piece) => piece.position.x === hoveredCell.x && piece.position.y === hoveredCell.y)?.instanceId
  }, [match, hoveredCell])
  const aimedTargetId = hoveredTargetId ?? hoveredOccupantId
  const attackPreview = useMemo(() => {
    const hoveredTargetId = aimedTargetId
    if (!match || !selectedPiece || selectedCard || !hoveredTargetId) return undefined
    if (hoveredTargetId === `${RIVAL}-nexus` && attacks.canAttackNexus) {
      const preview = previewAttackNexus(match, selectedPiece.instanceId)
      return preview ? {
        targetId: hoveredTargetId, attackerId: selectedPiece.instanceId, lines: attackNexusPreviewLines(preview),
        target: attackNexusVerdicts(preview), attacker: [{ tone: 'safe' as const, title: 'Sin contragolpe' }],
        nexusPreview: preview,
      } : undefined
    }
    if (attacks.pieceIds.includes(hoveredTargetId)) {
      const preview = previewAttackPiece(match, selectedPiece.instanceId, hoveredTargetId)
      if (!preview) return undefined
      const verdicts = attackPieceVerdicts(preview)
      return { targetId: hoveredTargetId, attackerId: selectedPiece.instanceId, lines: attackPiecePreviewLines(preview), ...verdicts, piecePreview: preview }
    }
    return undefined
  }, [match, selectedPiece, selectedCard, aimedTargetId, attacks, RIVAL])

  // Golpe de gracia: la unidad propia que puede derribar el Nexo rival ya,
  // con el golpe más fuerte. Usa la misma previsión del motor que el sello
  // «¡Golpe letal!», así que el botón solo sale si el remate es seguro.
  const finisher = useMemo(() => {
    if (!match || match.winner || match.activePlayer !== ME || queueBusy) return undefined
    let best: { readonly pieceId: string; readonly damage: number } | undefined
    for (const piece of match.board) {
      if (piece.owner !== ME || !getValidAttacks(match, piece.instanceId).canAttackNexus) continue
      const preview = previewAttackNexus(match, piece.instanceId)
      if (preview?.lethal && (!best || preview.damage > best.damage)) best = { pieceId: piece.instanceId, damage: preview.damage }
    }
    return best
  }, [match, ME, queueBusy])
  const [finishing, setFinishing] = useState<string>()

  // Avisos sobre los Nexos: remate disponible (el del rival brilla) o peligro
  // de caer en el turno rival si se cierra ahora (el propio late en rojo).
  // La cota del peligro es la misma que usa la IA para defenderse.
  const nexusAlert = useMemo(() => {
    if (!match || match.winner || match.activePlayer !== ME || queueBusy) return undefined
    if (finisher) return { [RIVAL]: 'lethal' as const }
    const incoming = incomingNexusDamage(match, ME)
    return incoming >= match.players[ME].nexusHealth ? { [ME]: 'danger' as const } : undefined
  }, [match, ME, RIVAL, queueBusy, finisher])

  // Habilidades que «hablan»: cada palabra clave que actúa en el duelo lanza
  // su animación sobre el tablero una sola vez (ver TraitFlourish).
  const [traitFx, setTraitFx] = useState<readonly TraitFx[]>([])
  const seenTraitFx = useRef(new Set<string>())
  useEffect(() => {
    const exchange = director.exchange
    if (!exchange || exchange.phase !== 'clash') return
    const at = (position?: Position): readonly [number, number] | undefined => position && [gridToWorldX(position.x), gridToWorldZ(position.y)]
    const defenderAt = at(exchange.defender.piece?.position)
    const attackerAt = at(exchange.attacker.piece?.position)
    const found: TraitFx[] = []
    const add = (kind: TraitFx['kind'], where?: readonly [number, number], to?: readonly [number, number]) => {
      const id = `${exchange.key}-${kind}`
      if (!where || seenTraitFx.current.has(id)) return
      seenTraitFx.current.add(id)
      found.push({ id, kind, at: where, to })
    }
    const triggered = exchange.attacker.triggered
    if (triggered.includes('pierce') && defenderAt) add('pierce', defenderAt, [defenderAt[0], nexusWorldZ(exchange.defender.owner)])
    if (triggered.includes('lifelink') && defenderAt && attackerAt) add('lifelink', defenderAt, [attackerAt[0], nexusWorldZ(exchange.attacker.owner)])
    if (triggered.includes('stun')) add('stun', defenderAt)
    if (exchange.defender.triggered.includes('shield')) add('shield', defenderAt)
    if (exchange.attacker.triggered.includes('shield')) add('shield', attackerAt)
    const defenderCard = exchange.defender.cardId ? CARD_BY_ID[exchange.defender.cardId] : undefined
    if (defenderCard?.keywords.includes('guard') || exchange.defender.piece?.grantedKeywords?.includes('guard') || exchange.defender.piece?.grantedGuard) add('guard', defenderAt)
    if (found.length === 0) return
    const show = window.setTimeout(() => setTraitFx((list) => [...list, ...found]), 0)
    const hide = window.setTimeout(() => setTraitFx((list) => list.filter((fx) => !found.includes(fx))), TRAIT_FX_MS + 200)
    return () => { window.clearTimeout(show); window.clearTimeout(hide) }
  }, [director.exchange])

  // Flechas de amenaza: la unidad seleccionada o, si no hay, la señalada con
  // el cursor (propia o rival). Sin carta en la mano elegida, que entonces el
  // tablero habla de despliegue.
  const threatFocus = useMemo(() => {
    if (!match || selectedCard || match.winner) return undefined
    const pieceId = selectedPiece?.instanceId ?? (hoveredTargetId && !hoveredTargetId.endsWith('-nexus') ? hoveredTargetId : undefined)
    if (!pieceId) return undefined
    const links = threatLinks(match, pieceId)
    if (links.targets.length === 0 && links.attackers.length === 0 && !links.hitsNexus) return undefined
    return { pieceId, ...links }
  }, [match, selectedPiece, selectedCard, hoveredTargetId])

  // Con las manos vacías, señalar pregunta «¿quién llega aquí?» (G17); con el
  // ratón sobre una unidad, además, quién la ayuda y a quién ayuda (G19). Se
  // espera a que el ratón se pare: cruzar el tablero no debe encenderlo todo.
  // Quien ha quitado las ayudas emergentes en Ajustes tampoco quiere estas.
  const idleHands = preferences.hintDelay !== 'never' && Boolean(match) && !match!.winner && !queueBusy && !selectedCard && !works && !choice && !drag.draggingId
  const pointedAt = useSettled(idleHands ? aimedTargetId ?? (hoveredCell && `${hoveredCell.x},${hoveredCell.y}`) : undefined, HOVER_REST_MS)
  const reachFocus = useMemo(() => {
    if (!match || !pointedAt || !idleHands || selectedPiece || match.activePlayer !== ME) return undefined
    if (pointedAt === `${RIVAL}-nexus`) {
      const reachers = whoReachesTarget(match, ME, 'nexus')
      return { target: { nexus: RIVAL }, reachers, text: reachSummary(reachers, 'nexus') }
    }
    const piece = match.board.find(({ instanceId }) => instanceId === pointedAt)
    if (piece) {
      if (piece.owner === ME) return undefined
      const reachers = whoReachesTarget(match, ME, { piece })
      return { target: piece.position, reachers, text: reachSummary(reachers, 'enemy') }
    }
    const [x, y] = pointedAt.split(',').map(Number)
    if (x === undefined || y === undefined || Number.isNaN(x) || Number.isNaN(y)) return undefined
    const reachers = whoReachesCell(match, ME, { x, y })
    return reachers.length ? { target: { x, y }, reachers, text: reachSummary(reachers, 'cell') } : undefined
  }, [match, pointedAt, idleHands, selectedPiece, ME, RIVAL])
  const supports = useMemo(() => {
    if (!match || !pointedAt || !idleHands || !match.board.some(({ instanceId }) => instanceId === pointedAt)) return undefined
    const links = supportsOf(match, pointedAt)
    return links.length ? { pieceId: pointedAt, links } : undefined
  }, [match, pointedAt, idleHands])

  // Unidades propias que aún pueden mover o atacar: reciben un anillo de
  // disponibilidad en el tablero. Se recalcula solo cuando cambia la partida.
  const readyPieceIds = useMemo(() => {
    const ready = new Set<string>()
    if (!match || match.activePlayer !== ME || match.winner) return ready
    for (const piece of match.board) {
      if (piece.owner !== ME) continue
      if (CARD_BY_ID[piece.cardId]?.type !== 'unit') continue
      if (getValidMoves(match, piece.instanceId).length > 0) {
        ready.add(piece.instanceId)
        continue
      }
      const options = getValidAttacks(match, piece.instanceId)
      if (options.pieceIds.length > 0 || options.canAttackNexus || getBreakableObstacles(match, piece.instanceId).length > 0) ready.add(piece.instanceId)
    }
    return ready
  }, [match, ME])

  // Handlers estables (useCallback): permiten memoizar las celdas y cartas del
  // tablero 3D para que la reproducción de eventos no re-renderice el canvas.
  // El invitado nunca es la autoridad de la partida: en vez de aplicar la
  // acción localmente, se la envía al anfitrión y confía en que la
  // retransmisión de estado (useNetworkSync) la refleje enseguida.
  /**
   * Deshacer: solo el último MOVIMIENTO, y solo mientras no se haya
   * confirmado nada más después. No ataques ni cartas jugadas —esas cambian
   * el estado del rival o consumen recursos de forma más difícil de
   * explicar al deshacerla— y no en multijugador: el invitado no tiene
   * autoridad sobre la partida, y para el anfitrión deshacer en local
   * dejaría su estado desincronizado del que ya vio el rival.
   */
  const [undoState, setUndoState] = useState<{ snapshot: MatchState; pieceId: string }>()
  const doAction = useStableCallback((action: GameAction) => {
    if (plan) {
      const next = planOrder(plan, action)
      if (typeof next === 'string') useMatchStore.getState().setMessage(next)
      else setPlan(next)
      return typeof next !== 'string'
    }
    if (role === 'guest') return sendIntent({ kind: 'action', action })
    const before = useMatchStore.getState().match
    const ok = useMatchStore.getState().dispatch(action)
    setUndoState(ok && action.type === 'move' && before ? { snapshot: before, pieceId: action.pieceId } : undefined)
    return ok
  })
  const undoLastMove = useCallback(() => {
    if (!undoState || room) return
    useMatchStore.getState().replaceMatch(undoState.snapshot, 'Deshaces tu último movimiento.')
    useMatchStore.getState().setMessage(undefined)
    setUndoState(undefined)
  }, [undoState, room])
  const finishSelection = useCallback(() => {
    setDeployingCommander(false)
    const state = useMatchStore.getState()
    state.selectHand(undefined)
    state.selectPiece(undefined)
  }, [])
  // Al acabar la escena del golpe de gracia se lanza el ataque al Nexo de verdad.
  // Identidad estable a propósito (11 dic.): la escena cuenta su tiempo en un
  // efecto que dependía de esta función, y como la página se redibuja con
  // cada cambio del almacén, el temporizador se reiniciaba y el ataque podía
  // no llegar nunca. El propietario lo vio: «Rematar» no hacía nada.
  const launchFinisher = useStableCallback(() => {
    const pieceId = finishing
    setFinishing(undefined)
    if (pieceId && doAction({ type: 'attack-nexus', playerId: ME, attackerId: pieceId })) finishSelection()
  })

  // Soltar una carta sobre una casilla la juega ahí directamente. Se mantiene
  // en un ref porque quien lo dispara es el hook de arrastre, montado antes de
  // que existan `doAction` y compañía.
  useEffect(() => {
    playDraggedRef.current = (instanceId, position) => {
      const instance = player?.hand.find((candidate) => candidate.instanceId === instanceId)
      const card = instance ? CARD_BY_ID[instance.cardId] : undefined
      if (!card || !match || match.activePlayer !== ME || match.winner) return
      // Las fuentes no ocupan casilla: soltarlas en cualquier punto del tablero
      // las juega, que es lo que espera quien las arrastra.
      if (card.type === 'mana') {
        if (doAction({ type: 'play-resource', playerId: ME, cardInstanceId: instanceId })) finishSelection()
        return
      }
      // Los hechizos con objetivo siguen pidiendo clic sobre la ficha: una
      // casilla vacía no les dice a quién apuntar.
      if (!isBoardCard(card)) return
      if (doAction({ type: 'play-card', playerId: ME, cardInstanceId: instanceId, position, target: { kind: 'none' }, offering, sacrificeId })) {
        finishSelection()
      }
    }
    // `offering` entra en las dependencias a propósito: sin él, marcar la
    // Ofrenda y soltar la carta arrastrándola la jugaría sin pagarla, en
    // silencio y sin que el jugador se enterase.
  }, [player, match, ME, doAction, finishSelection, offering, sacrificeId])

  const consumeDragged = drag.consumeDragged
  const onHandSelect = useCallback((instanceId: string) => {
    // Al soltar tras un arrastre el navegador dispara además un clic; sin esto
    // ese clic alternaría la selección de la carta recién jugada.
    if (consumeDragged()) return
    setDeployingCommander(false)
    if (!match || !player) return
    // Elegir carta es solo interfaz: se permite aunque haya una animación en
    // curso. Antes se ignoraba en silencio y, con animaciones largas, el
    // jugador pulsaba una carta y no pasaba nada.
    if (match.activePlayer !== ME || match.winner) return
    const instance = player.hand.find((candidate) => candidate.instanceId === instanceId)
    const card = instance ? CARD_BY_ID[instance.cardId] : undefined
    if (!instance || !card) return
    if (card.type === 'mana') {
      if (doAction({ type: 'play-resource', playerId: ME, cardInstanceId: instanceId })) finishSelection()
      return
    }
    if (preferences.autoSingleTarget && requiresPieceTarget(card)) {
      const targets = validSpellTargets(match, ME, card)
      if (targets.length === 1 && doAction({
        type: 'play-card',
        playerId: ME,
        cardInstanceId: instanceId,
        target: { kind: 'piece', pieceId: targets[0]!.instanceId },
        offering,
      })) {
        finishSelection()
        return
      }
    }
    useMatchStore.getState().selectHand(store.selectedHandId === instanceId ? undefined : instanceId)
  }, [match, player, store.selectedHandId, doAction, finishSelection, ME, consumeDragged, preferences.autoSingleTarget, offering])

  const inspectCard = useCallback((cardId?: string, pieceId?: string) => {
    setInspectedHandId(undefined)
    useMatchStore.getState().inspect(cardId, pieceId)
  }, [])
  const inspectHandCard = useCallback((cardId: string, instanceId: string) => {
    setInspectedHandId(instanceId)
    useMatchStore.getState().inspect(cardId)
  }, [])
  const closeInspection = useCallback(() => inspectCard(), [inspectCard])

  /**
   * Poder del comandante. Los que piden objetivo entran en un modo de
   * señalamiento: el siguiente clic sobre una unidad enemiga lo lanza. Así no
   * hace falta una interfaz aparte para elegir, se reutiliza el tablero.
   */
  const [aimingPower, setAimingPower] = useState(false)
  const power = commander?.power
  const powerPayment = useMemo(
    () => (power && match ? planManaPayment(match.players[ME].resources, power.cost) : undefined),
    [power, match, ME],
  )
  const powerUsed = match?.players[ME].commanderPowerUsed ?? false
  const canUsePower = Boolean(
    power && !powerUsed && match && !match.winner && match.activePlayer === ME && !queueBusy && powerPayment?.payable,
  )
  // Sin memoizar a propósito: solo la usa el botón del panel, que se
  // re-renderiza con la partida de todas formas. El disparo con objetivo va
  // por `onPiece`, que sí está memoizado porque lo consume el tablero 3D.
  const castPower = (target?: { kind: 'piece'; pieceId: string }) => {
    if (!power) return
    if (power.needsEnemyTarget && !target) {
      setAimingPower(true)
      useMatchStore.getState().setMessage(`${power.name}: señala una unidad enemiga.`)
      return
    }
    setAimingPower(false)
    if (doAction({ type: 'commander-power', playerId: ME, target })) finishSelection()
  }

  const answer = useStableCallback((picked: ReturnType<typeof chooseAt>) => {
    if (!choice) return
    if (picked.pick) setDeciding({ id: decisionKey, picked: picked.pick, axis: choice.axis })
    if (picked.choice) doAction(resolveChoice(choice, picked.choice))
    if (picked.pick || picked.choice) setDecisionAim(undefined)
  })
  const onCell = useStableCallback((position: Position) => {
    if (photoMode) return
    if (choice) {
      answer(chooseAt(choice, position))
      return
    }
    if (deployingCommander) {
      if (doAction({ type: 'deploy-commander', playerId: ME, position })) finishSelection()
      return
    }
    // Pulsar la losa de un objetivo es pulsar el objetivo (ver hoveredOccupantId).
    const occupant = match?.board.find((piece) => piece.position.x === position.x && piece.position.y === position.y)
    if (occupant && match?.activePlayer === ME) {
      if (chooseSacrifice(occupant.instanceId)) return
      if (selectedInstance && selectedCard && !isBoardCard(selectedCard)) {
        if (doAction({ type: 'play-card', playerId: ME, cardInstanceId: selectedInstance.instanceId, target: { kind: 'piece', pieceId: occupant.instanceId }, offering, sacrificeId })) finishSelection()
        return
      }
      if (selectedPiece && attacks.pieceIds.includes(occupant.instanceId)) {
        if (doAction({ type: 'attack-piece', playerId: ME, attackerId: selectedPiece.instanceId, defenderId: occupant.instanceId })) finishSelection()
        return
      }
    }
    if (selectedInstance && selectedCard && isBoardCard(selectedCard)) {
      if (doAction({ type: 'play-card', playerId: ME, cardInstanceId: selectedInstance.instanceId, position, target: { kind: 'none' }, offering, sacrificeId })) finishSelection()
      return
    }
    if (works) {
      if (doAction({ type: 'build-terrain', playerId: ME, kind: works, position })) setWorksKind(undefined)
      return
    }
    if (selectedPiece && breakableObstacles.some((cell) => cell.x === position.x && cell.y === position.y)) {
      if (doAction({ type: 'break-obstacle', playerId: ME, attackerId: selectedPiece.instanceId, position })) finishSelection()
      return
    }
    if (selectedPiece && moves.some((cell) => cell.x === position.x && cell.y === position.y)) {
      if (doAction({ type: 'move', playerId: ME, pieceId: selectedPiece.instanceId, to: position })) finishSelection()
      return
    }
    // Pulsar una casilla que no sirve ya no es silencioso: se dice por qué.
    if (selectedPiece && selectedPiece.owner === ME && match?.activePlayer === ME) {
      useMatchStore.setState({ message: moves.length > 0 ? 'No puede ir ahí: elige una de las casillas resaltadas.' : 'Esta unidad ya no puede moverse este turno.' })
    }
  })

  const onPiece = useStableCallback((pieceId: string) => {
    if (photoMode || !match) return
    const piece = match.board.find((candidate) => candidate.instanceId === pieceId)
    if (!piece) return
    if (choice) {
      const picked = chooseAt(choice, piece.position)
      if (picked.choice || picked.pick) {
        answer(picked)
        return
      }
    } else if (match.activePlayer === ME) {
      if (chooseSacrifice(pieceId)) return
      if (selectedInstance && selectedCard && !isBoardCard(selectedCard)) {
        if (doAction({ type: 'play-card', playerId: ME, cardInstanceId: selectedInstance.instanceId, target: { kind: 'piece', pieceId }, offering, sacrificeId })) finishSelection()
        return
      }
      if (selectedPiece && attacks.pieceIds.includes(pieceId)) {
        if (doAction({ type: 'attack-piece', playerId: ME, attackerId: selectedPiece.instanceId, defenderId: pieceId })) finishSelection()
        return
      }
      if (piece.owner === ME) {
        setDeployingCommander(false)
        useMatchStore.getState().selectPiece(store.selectedPieceId === pieceId ? undefined : pieceId)
        return
      }
    }
    // Consultar información completa de cualquier ficha (propia o rival) con
    // un clic normal, sin desencadenar ninguna acción — también fuera de tu
    // turno, para poder planear mientras observas la jugada del rival.
    const state = useMatchStore.getState()
    state.viewPiece(state.viewedPieceId === pieceId ? undefined : pieceId)
  })

  const onNexus = useStableCallback((playerId: PlayerId) => {
    if (photoMode) return
    if (playerId === RIVAL && selectedPiece && attacks.canAttackNexus) {
      if (doAction({ type: 'attack-nexus', playerId: ME, attackerId: selectedPiece.instanceId })) finishSelection()
    }
  })

  // ── Cursor de teclado sobre el tablero ────────────────────────────────────
  // Se apaga solo mientras haya un modal por encima (mulligan,
  // guía) o en modo foto: ahí las flechas pertenecen a esa otra interfaz.
  const cursorEnabled = Boolean(match) && !match?.pendingSpark && (!match?.pendingDecisions?.length || Boolean(choice)) && !match?.winner && !photoMode && !howToOpen && !inspected
    && !(match && canTakeMulligan(match, ME))
  const cursorHome = useMemo(() => {
    const own = match?.board.filter((piece) => piece.owner === ME) ?? []
    return choice?.cells[0] ?? choice?.candidates.find(({ position }) => position)?.position ?? own[0]?.position
  }, [match?.board, ME, choice])
  const boardCursor = useBoardCursor({
    enabled: cursorEnabled,
    me: ME,
    board: match?.board ?? [],
    attackOf: match ? (piece) => currentAttack(match, piece) : undefined,
    home: cursorHome,
    onCell,
    onPiece,
    onNexus,
  })

  const focusedCell = hoveredCell ?? boardCursor.cell
  // Lo que se señala, en el tablero o en la barra, y lo que haría elegirlo.
  const aimedChoice = useMemo(() => {
    if (!choice) return undefined
    const cell = decisionAim?.cell ?? (decisionAim?.id ? undefined : match?.board.find(({ instanceId }) => instanceId === hoveredTargetId)?.position ?? focusedCell)
    const picked = decisionAim?.id ? choosePiece(choice, decisionAim.id) : cell ? chooseAt(choice, cell) : {}
    return picked.choice || picked.pick ? { ...picked, cell } : undefined
  }, [choice, decisionAim, focusedCell, hoveredTargetId, match?.board])
  const aimedChoiceId = aimedChoice?.pick ?? aimedChoice?.choice?.pieceId
  const forecast = useMemo(() => (match && choice && aimedChoice?.choice ? choiceForecast(match, choice, aimedChoice.choice) : undefined), [match, choice, aimedChoice])
  const choiceCells = useMemo(() => {
    if (!choice) return undefined
    if (choice.step !== 'line') return choice.cells
    const line = aimedChoice?.choice
    return line?.index === undefined ? EMPTY_CELLS : Array.from({ length: BOARD_SIZE }, (_, step) => line.axis === 'row' ? { x: step, y: line.index! } : { x: line.index!, y: step })
  }, [choice, aimedChoice])
  const choiceTargets = useMemo(() => {
    if (!choice) return undefined
    // Pasar por la ficha de una candidata deja solo su anillo: así se ve cuál es.
    return decisionAim?.id && choice.targets.includes(decisionAim.id) ? [decisionAim.id] : choice.step === 'cell' && choice.picked ? [] : choice.targets
  }, [choice, decisionAim])
  const spellAim = aimedTargetId ?? (boardCursor.cell && match?.board.find(
    ({ position }) => position.x === boardCursor.cell?.x && position.y === boardCursor.cell.y,
  )?.instanceId)
  const factionPreview = useMemo(() => {
    if (!match || !selectedCard || !selectedInstance || !selectedPlayable || queueBusy || !cursorEnabled || match.activePlayer !== ME) return undefined
    const deployment = focusedCell && deployCells.find(({ x, y }) => x === focusedCell.x && y === focusedCell.y)
    const target = spellAim && spellTargets.includes(spellAim) ? spellAim : undefined
    return previewFactionSpell(match, ME, selectedInstance.instanceId, selectedCard.id, deployment, target)
  }, [match, selectedCard, selectedInstance, selectedPlayable, queueBusy, cursorEnabled, ME, focusedCell, deployCells, spellAim, spellTargets])
  const focusedMovement = !queueBusy && cursorEnabled && focusedCell ? movementHazards.get(`${focusedCell.x},${focusedCell.y}`) : undefined
  // F16: a quién tocaría la carta elegida, ensayada tal y como se jugaría.
  const reach = useMemo(() => {
    if (!match || !selectedCard || !selectedInstance || !selectedPlayable || queueBusy || !cursorEnabled || match.activePlayer !== ME) return undefined
    const position = isBoardCard(selectedCard)
      ? focusedCell && deployCells.find(({ x, y }) => x === focusedCell.x && y === focusedCell.y) : undefined
    const targetId = requiresPieceTarget(selectedCard) && spellAim && spellTargets.includes(spellAim) ? spellAim : undefined
    if (isBoardCard(selectedCard) ? !position : requiresPieceTarget(selectedCard) && !targetId) return undefined
    return cardReach(match, ME, selectedCard, selectedInstance.instanceId, { position, targetId, offering, sacrificeId })
  }, [match, selectedCard, selectedInstance, selectedPlayable, queueBusy, cursorEnabled, ME, focusedCell, deployCells, spellAim, spellTargets, offering, sacrificeId])
  const pieceVerdicts = useMemo(() => {
    const verdicts = new Map<string, readonly PreviewVerdict[]>()
    for (const loss of focusedMovement?.losses ?? []) {
      verdicts.set(loss.pieceId, [{
        tone: loss.dies ? 'kill' : 'hurt',
        title: loss.dies ? 'Cae al mover' : loss.losesFormation ? 'Pierde Formación' : 'Pierde apoyo',
        detail: `${loss.dies && loss.losesFormation ? 'Pierde Formación · ' : ''}−${loss.amount} Vida`,
      }])
    }
    if (factionPreview?.kind === 'freeze' && factionPreview.targetId) {
      verdicts.set(factionPreview.targetId, [{ tone: 'freeze', title: `Congelación · ${factionPreview.turns} turnos` }])
    } else if (factionPreview?.kind === 'push') {
      const end = factionPreview.route.at(-1)
      verdicts.set(factionPreview.targetId, [{ tone: 'sink', title: end ? `Empuje → ${cellName(end)}` : 'No se desplaza',
        detail: end ? `${factionPreview.route.length} de ${factionPreview.limit} casillas${factionPreview.falls ? ' · Cae' : ''}` : undefined }])
    }
    if (reach) for (const [id, marks] of reachVerdicts(reach)) if (!verdicts.has(id)) verdicts.set(id, marks)
    if (sacrificeId && !queueBusy) verdicts.set(sacrificeId, [{ tone: 'kill', title: 'Sacrificada' }])
    return verdicts
  }, [focusedMovement, factionPreview, reach, sacrificeId, queueBusy])
  const sure = useMemo(() => (match && !plan && !queueBusy && !canTakeMulligan(match, ME) ? sureAttacks(match, ME) : []), [match, plan, queueBusy, ME])
  const foresight = useMemo(() => (match && !queueBusy && !canTakeMulligan(match, ME) ? turnForesight(match, ME) : undefined), [match, queueBusy, ME])

  /**
   * Aviso de acciones sin usar. Ceder el turno con una unidad parada, con
   * Esencia de sobra o sin haber jugado la fuente del turno es el despiste más
   * caro del juego (la fuente no se recupera: solo se puede jugar una por
   * turno). La primera pulsación avisa y la segunda cede igualmente; el aviso
   * se arma de nuevo en cuanto cambia la partida, para que no arrastre un
   * permiso concedido hace tres jugadas.
   */
  // El permiso se ata al ESTADO exacto de la partida en el que se avisó, en
  // vez de a un booleano que haya que reiniciar por efecto: cualquier jugada
  // posterior crea un estado nuevo y el aviso vuelve a armarse solo.
  const [warnedFor, setWarnedFor] = useState<MatchState>()
  const endTurn = useCallback(() => {
    if (preferences.confirmEndTurn && match && warnedFor !== match) {
      const pending = pendingTurnActions(match, ME)
      if (pending.anything) {
        setWarnedFor(match)
        useMatchStore.getState().setMessage(describePendingActions(pending))
        return
      }
    }
    if (doAction({ type: 'end-turn', playerId: ME })) finishSelection()
  }, [doAction, finishSelection, ME, match, preferences.confirmEndTurn, warnedFor])

  // Atajos de teclado adicionales a Esc/I (ver el otro efecto de teclado):
  // van aparte porque necesitan `endTurn`, definido después de aquel.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (inspected) return
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const key = event.key.toLowerCase()
      // Mientras se elige, las flechas y Entrar son del tablero y no hay mano.
      if (choice && key !== 'p') return
      if ((key === 'p' || (key === 'escape' && paused)) && !room && !match?.winner) {
        event.preventDefault()
        setPaused((current) => !current)
        return
      }
      if (key === preferences.keyBindings.endTurn && match?.activePlayer === ME && !match.winner && !queueBusy && !paused) {
        event.preventDefault()
        endTurn()
        return
      }
      if (key === preferences.keyBindings.tuckHand) {
        event.preventDefault()
        setHandTucked((current) => !current)
        return
      }
      if (key === preferences.keyBindings.overview) {
        event.preventDefault()
        setPlaysOverview((current) => !current)
        return
      }
      // Solo con el foco en el tablero o en ninguna parte: si está en un botón,
      // Tab sigue recorriendo la interfaz y nadie queda atrapado.
      if (key === 'tab' && !event.shiftKey && (document.activeElement === document.body || document.activeElement?.closest('[data-testid="battle-board"]')) && match?.activePlayer === ME && readyPieceIds.size > 0 && player?.mulliganTaken) {
        const ids = Array.from(readyPieceIds)
        const current = store.selectedPieceId
        const nextId = ids[(current ? ids.indexOf(current) + 1 : 0) % ids.length]
        if (nextId) {
          event.preventDefault()
          onPiece(nextId)
        }
        return
      }
      // 1–9 eligen la carta de la mano en esa posición, de izquierda a
      // derecha: en PC jugar sin llevar el ratón hasta la mano. Una fuente se
      // juega directamente, igual que al hacer clic en ella.
      if (/^[1-9]$/.test(key) && player?.mulliganTaken) {
        const instance = player.hand[Number(key) - 1]
        if (instance) {
          event.preventDefault()
          onHandSelect(instance.instanceId)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [match?.activePlayer, match?.winner, queueBusy, ME, endTurn, inspected, player, onHandSelect, preferences.keyBindings, readyPieceIds, store.selectedPieceId, onPiece, paused, room, choice])

  const closeHowTo = useCallback(() => {
    const firstTime = !hasSeenHowTo()
    markHowToSeen()
    setHowToOpen(false)
    // El coach interactivo solo arranca la primerísima vez, justo tras la
    // guía de bienvenida; reabrir la guía luego con el botón de ayuda no lo repite.
    if (firstTime) setTutorialActive(true)
  }, [])

  const leaveToHome = useCallback((to: string) => {
    room?.leave()
    clearTicket()
    useNetworkStore.getState().clear()
    useMatchStore.getState().reset()
    navigate(to)
  }, [room, navigate])

  if (!match || !player || !rival) {
    return (
      <div className={styles.battle} data-motion={preferences.reducedMotion ? 'reduced' : 'full'}>
        {(room || rejoining) && (
          <div className={styles.resultBackdrop}>
            <section className={styles.result}>
              <small>Multijugador</small>
              <h2>{rejoining ? 'Volviendo a la sala…' : 'Preparando la partida…'}</h2>
            </section>
          </div>
        )}
      </div>
    )
  }

  const playSelectedWithoutTarget = () => {
    if (!selectedInstance || !selectedCard) return
    if (doAction({ type: 'play-card', playerId: ME, cardInstanceId: selectedInstance.instanceId, target: { kind: 'none' }, offering, sacrificeId })) finishSelection()
  }

  const canHonor = !room && !lesson && canConcedeWithHonor(match, ME, nexusMaxHealth[ME])

  const abandonMatch = () => {
    recorder.recordAbandon(match)
    setConfirmAbandon(false)
    leaveToHome('/play')
  }

  const clearTable = () => {
    setMulliganIds([])
    setFavoriteHandIds(new Set())
    setUndoState(undefined)
    setPhotoMode(false)
    ai.reset()
    recorder.reset()
    director.resetBanners()
  }

  const retryFrom = (state: MatchState) => {
    const source = tapeToReview()
    if (!source) return
    setReviewing(false)
    clearTable()
    if (!isRetry) {
      retryOnItsWay.current = true
      navigate('/battle?intento=1')
    }
    store.startRetry(state, source)
  }

  /** H11 · Contra la IA: la siguiente, con el mazo y el comandante que llevaba el rival, y él con los tuyos. */
  const swapDecks = () => {
    const base = STARTER_DECKS.find((deck) => deck.id === preferences.selectedDeckId)
    const crossed = match?.arranged?.startsWith('cambio|')
    const foeLeader = match?.players[crossed ? ME : RIVAL].commanderId
    const ownLeader = match?.players[crossed ? RIVAL : ME].commanderId
    const foe = foeLeader && deckLedBy(foeLeader)
    if (!base || !foe || !ownLeader) return
    store.reset()
    clearTable()
    const mine = resolvePlayerDeck(base)
    // Volver a cambiar devuelve cada mazo a su dueño, contra el mismo rival.
    if (crossed) { store.startMatch(base.id, undefined, foe.id, { playerCommanderId: ownLeader, aiCommanderId: foeLeader }); return }
    store.startArranged(foe, mine, `cambio|${base.id}|${ownLeader}|${preferences.opponentDeckId}`, { playerCommanderId: foeLeader, aiCommanderId: ownLeader }, base.faction)
  }

  const repeat = () => {
    const attempt = match?.practiceTurn === undefined ? undefined : useMatchTape.getState().opening
    if (attempt) { retryFrom(attempt); return }
    store.reset()
    clearTable()
    if (lesson) {
      store.startFromMatch(lesson.build())
      return
    }
    // La revancha respeta el rival elegido igual que la primera partida.
    store.startMatch(
      preferences.selectedDeckId,
      forcedSeed,
      forcedRival ? deckLedBy(forcedRival.id)?.id : preferences.opponentDeckId === 'random' ? undefined : preferences.opponentDeckId,
      { playerCommanderId: preferences.commanderByDeck[preferences.selectedDeckId], ...(forcedRival ? { aiCommanderId: forcedRival.id } : {}) },
    )
  }

  const confirmMulligan = () => {
    // El invitado no tiene autoridad sobre la partida: pide el mulligan al
    // anfitrión y espera a que la retransmisión de estado lo refleje.
    if (role === 'guest') {
      if (sendIntent({ kind: 'mulligan', ids: mulliganIds })) setMulliganIds([])
      return
    }
    const result = mulliganOpeningHand(match, ME, mulliganIds)
    if (!result.ok) {
      store.setMessage(result.error?.message ?? 'No se pudo completar el mulligan.')
      return
    }
    if (!preferences.reducedMotion) {
      const leaving = cardsLeavingHand(mulliganIds)
      setHomeward(leaving)
      setShuffle({ key: match.seed, delayMs: homeDuration(leaving.length) })
    }
    store.replaceMatch(result.state, mulliganIds.length > 0 ? `Cambias ${mulliganIds.length} cartas de la mano inicial.` : 'Conservas tu mano inicial.', { type: 'mulligan', playerId: ME, ids: mulliganIds })
    // Ya lo cuenta el aviso central: el recuadro rojo se queda para los errores.
    store.setMessage(undefined)
    setMulliganIds([])
  }

  const devApply = (mutate: (current: MatchState) => MatchState) => {
    store.replaceMatch(mutate(match))
  }

  // La ficha "consultada" manda sobre la propia seleccionada: así se puede
  // asomarse a una pieza rival (o repasar la propia) sin perder la selección
  // de acción que ya tenías en marcha por debajo.
  const activeInfo = viewedBoardCard ?? selectedCard ?? selectedBoardCard
  const readyHandCount = player.hand.filter((instance) => {
    const card = CARD_BY_ID[instance.cardId]
    return card && canPlayHandCard(match, ME, card, instance)
  }).length
  const viewingForeign = Boolean(viewedPiece && viewedPiece.owner !== ME)
  const canCastDirectly = Boolean(!viewedBoardCard && selectedCard && !isBoardCard(selectedCard) && !requiresPieceTarget(selectedCard))
  const revealedCard = director.revealedCardId ? CARD_BY_ID[director.revealedCardId] : undefined

  /** Estado visual del botón de turno: listo, resolviendo, turno rival o fin. */
  // Con una elección pendiente el turno no se puede acabar: el botón lo dice.
  const turnState = match.winner ? 'over' : match.activePlayer !== ME ? 'enemy' : queueBusy || match.pendingDecisions?.length ? 'busy' : 'ready'

  const addSeen = (seen: Map<string, number>, cardId: string) => seen.set(cardId, (seen.get(cardId) ?? 0) + 1)
  const inPlay = new Map<string, number>()
  const played = new Map<string, number>()
  for (const unit of match.board) if (unit.owner === RIVAL) addSeen(inPlay, unit.cardId)
  for (const item of rival.discard) addSeen(inPlay, item.cardId)
  for (const entry of store.chronicle) if (entry.by === RIVAL && entry.cardId) addSeen(played, entry.cardId)
  // La misma copia sale en la crónica al jugarla y en la mesa después: se
  // toma la mayor de las dos cuentas, no la suma.
  const rivalSeenCards = [...new Set([...inPlay.keys(), ...played.keys()])].flatMap((cardId) => {
    const name = CARD_BY_ID[cardId]?.name
    return name ? [{ cardId, name, count: Math.max(inPlay.get(cardId) ?? 0, played.get(cardId) ?? 0) }] : []
  })

  const turnDamageDealt = store.turnDamage?.turn === match.turn && store.turnDamage.by === ME ? store.turnDamage.amount : 0

  const rivalSpot = store.lastSpots[RIVAL]
  const lastRivalPos = rivalSpot ? ([rivalSpot.x, rivalSpot.y] as const) : undefined

  const commanderMood = displayedNexusHealth[ME] <= 8
    ? { id: 'danger', label: 'En apuros' }
    : displayedNexusHealth[ME] >= displayedNexusHealth[RIVAL] + 4
      ? { id: 'dominant', label: 'Dominante' }
      : { id: 'steady', label: 'Decidido' }

  const askTacticalHint = () => {
    if (match.activePlayer !== ME || match.winner) return
    const advice = expertAdvice(match, chooseNextAiAction(match, new Set(), 'master', ME), ME, cellName)
    setTacticalHint({ advice, for: match })
    // Se deja elegida la carta o la unidad del consejo, para verla sobre la mesa.
    if (advice.handId) useMatchStore.getState().selectHand(advice.handId)
    else if (advice.pieceId) useMatchStore.getState().selectPiece(advice.pieceId)
  }

  const runSureAttacks = () => {
    for (const action of sure) if (!doAction(action)) break
    finishSelection()
  }
  const closePlan = () => { setPlan(undefined); finishSelection() }
  const runPlan = () => {
    const orders = plan?.orders ?? []
    setPlan(undefined)
    // Directo al almacén: `doAction` todavía ve el plan hasta el próximo dibujo.
    for (const order of orders) if (!useMatchStore.getState().dispatch(order)) break
    setUndoState(undefined)
    finishSelection()
  }

  const contextStatsBase = viewedPiece && viewedBoardCard
    ? pieceStatLine(viewedPiece, viewedBoardCard, match)
    : selectedPiece && selectedBoardCard
      ? pieceStatLine(selectedPiece, selectedBoardCard, match)
      : selectedCard
        ? cardStatLine(selectedCard)
        : undefined
  const activePiece = viewedPiece ?? selectedPiece
  const enteredTurn = activePiece?.enteredOnTurn
  const contextStats = contextStatsBase && enteredTurn !== undefined
    ? `${contextStatsBase} · T${Math.max(1, match.turn - enteredTurn + 1)} en mesa`
    : contextStatsBase

  const tide = tidePhase(match)
  const sunDamage = selectedCard?.effects.find((effect) => effect.kind === 'damage-all-enemies-by-sun-count')
  const sunCount = player.sunCount ?? 0
  let factionHint: string | undefined
  if (!viewedBoardCard) {
    if (attackPreview) factionHint = attackPreview.lines.join(' · ')
    else if (factionPreview?.kind === 'push') {
      const end = factionPreview.route.at(-1)
      factionHint = end ? `${factionPreview.name} retrocede ${factionPreview.route.length} de ${factionPreview.limit} casillas hasta ${cellName(end)}.`
        : `${factionPreview.name} permanece en ${cellName(factionPreview.origin)}.`
    } else if (factionPreview?.kind === 'freeze') {
      factionHint = factionPreview.targetId ? `Mandato · congela a ${factionPreview.name} durante ${factionPreview.turns} turnos.`
        : 'Mandato · en este despliegue ninguna unidad recibe Congelación.'
    }
    else if (selectedCard?.effects.some((effect) => effect.kind === 'tide')) {
      factionHint = `Se resuelve en ${tide === 'high' ? 'Pleamar' : 'Bajamar'}. Consulta esa rama en la carta.`
    } else if (selectedCard?.id === 'dragon-del-rio-amarillo') {
      factionHint = match.mandate === ME
        ? 'Con Mandato · al entrar intenta congelar 2 turnos a la unidad enemiga con más Ataque.'
        : 'Sin Mandato · el Dragón entra sin congelar.'
    } else if (selectedCard?.effects.some((effect) => effect.kind === 'mandate')) {
      factionHint = `Rama de Mandato ${match.mandate === ME ? 'activa' : 'inactiva'} con el estado actual.`
    } else if (sunDamage && !selectedCard?.effects.some((effect) => effect.kind === 'sacrifice')) {
      const amount = Math.min(sunCount, sunDamage.cap ?? sunCount)
      factionHint = `Cuenta del Sol · ${sunCount}. Inflige ${amount} de daño a cada unidad rival, antes de protecciones.`
    }
  }

  const actionHint = actionHintFor({
    finished: Boolean(match.winner),
    isMyTurn: match.activePlayer === ME,
    choosing: choice && (['scry', 'discard'].includes(choice.decision.kind) ? 'cards' : true),
    viewedPiece,
    viewingForeign,
    selectedCard,
    canPaySelectedCard: payment?.payable !== false,
    canPlaySelectedCard: selectedPlayable,
    selectedBlockReason: selectedCard && selectedInstance ? handCardBlockReason(match, ME, selectedCard, selectedInstance) : undefined,
    selectedPiece,
    moveCount: moves.length,
    canAttackPiece: attacks.pieceIds.length > 0,
    canAttackNexus: attacks.canAttackNexus,
    canBreakObstacle: breakableObstacles.length > 0,
  })

  return (
    <div className={styles.battle} data-motion={preferences.reducedMotion ? 'reduced' : 'full'}
      data-nexus-fall={finaleOn || (currentEvent?.type === 'victory' && !preferences.reducedMotion) || undefined}
      data-finale={finaleOn ? store.finale?.kind : undefined}
      data-cinema={(preferences.cinemaRivalTurn && match.activePlayer !== ME && !match.winner) || undefined}
      data-hand-collapsed={handFolded || undefined}
      data-left-handed={preferences.leftHanded || undefined}
      style={{ '--battle-accent': FACTION_BY_ID[commander?.faction ?? 'fury'].accentColor } as CSSProperties}>
      <header className={styles.topbar}>
        {!photoMode && <FactionPowers match={match} me={ME} ownFaction={commander?.faction} rivalFaction={rivalCommander?.faction} hold={queueBusy || Boolean(director.spotlight) || Boolean(director.exchange) || Boolean(director.eventBanner)} />}
        <button
          className={styles.exit}
          onClick={() => {
            if (!match.winner) { setConfirmAbandon(true); return }
            room?.leave()
            clearTicket()
            useNetworkStore.getState().clear()
            navigate('/play')
          }}
        >
          {/* Dos rótulos: el largo se recorta a «ABANDONA…» en móvil, que no
              dice nada. Ahí se usa el corto entero en vez de un texto a medias. */}
          <span className={styles.exitLong}>← Abandonar batalla</span>
          <span className={styles.exitShort}>← Salir</span>
        </button>
        <div className={styles.turn} data-testid="battle-turn">
          <strong>{match.activePlayer === ME ? 'Tu turno' : 'Turno rival'}</strong>
          <span>Turno {match.turn} · {PHASE_LABELS[match.phase] ?? match.phase}{match.practiceTurn !== undefined ? ' · Prueba' : ''}</span>
        </div>
        <div className={styles.headerRight}>
        <button
          type="button"
          className={styles.enemySummary}
          onClick={() => setEnemyPanelOpen((open) => !open)}
          aria-expanded={enemyPanelOpen}
          title="Ver los datos del rival: vida, esencia, mazo y descarte"
        >
          <div className={styles.enemyStats}>
            <div className={styles.enemyName}>
              {rivalCommander && <FactionSigil faction={rivalCommander.faction} size="small" decorative />}
              <strong>{rivalCommander?.name ?? 'Rival tapado'}</strong>
            </div>
            <div className={styles.enemyChips}>
              <span className={styles.enemyChip} data-kind="mana" title="Esencia disponible del rival">
                <GameIcon name="mana" /> {rivalMana.available}/{rivalMana.total}
                {rivalExtra.turnsLeft > 0 && (
                  <b
                    className={styles.headStartBadge}
                    data-spent={rivalExtra.spent || undefined}
                    title={`Juega segundo: tiene 1 de Esencia más en sus primeros turnos. Le ${rivalExtra.turnsLeft === 1 ? 'queda 1' : `quedan ${rivalExtra.turnsLeft}`}.`}
                  >
                    +1
                  </b>
                )}
              </span>
              <span className={styles.enemyChip} data-kind="hand" title="Cartas en la mano del rival">
                <GameIcon name="hand" /> {rival.hand.length}
              </span>
              <span className={styles.enemyChip} data-kind="deck" title="Cartas en el mazo del rival">
                <GameIcon name="deck" /> {rival.deck.length}
              </span>
              {rivalSeenCards.length > 0 && (
                <span className={styles.enemyChip} title={`Cartas vistas del rival: ${rivalSeenCards.map((c) => `${c.name}${c.count > 1 ? ` ×${c.count}` : ''}`).join(', ')}`}>
                  👁 {rivalSeenCards.length}
                </span>
              )}
            </div>
          </div>
          <div className={styles.nexusOrb} title="Vida del Nexo rival"><GameIcon name="health" />{displayedNexusHealth[RIVAL]}</div>
        </button>
          <div className={styles.battleTools}>
      <button
        className={styles.photoModeButton}
        type="button"
        data-active={photoMode || undefined}
        onClick={() => setPhotoMode((current) => !current)}
        aria-pressed={photoMode}
        aria-label={photoMode ? 'Salir del modo foto' : 'Modo foto: cámara libre para admirar el tablero'}
        title={photoMode ? 'Salir del modo foto' : 'Modo foto: cámara libre para admirar el tablero, sin poder jugar mientras está activo'}
      >
        📷
      </button>


      <button
        className={styles.helpButton}
        type="button"
        onClick={() => setHowToOpen('rules')}
        aria-label="Cómo jugar"
        title="Cómo jugar"
      >
        ?
      </button>

      <button
        className={styles.glossaryButton}
        type="button"
        onClick={() => setGlossaryOpen(true)}
        aria-label="Glosario de términos"
        title="Glosario de términos"
      >
        §
      </button>

      <button
        className={styles.glossaryButton}
        type="button"
        data-active={quickSettings || undefined}
        onClick={() => { setNotebook(false); setQuickSettings((open) => !open) }}
        aria-expanded={quickSettings}
        aria-label="Ajustes rápidos"
        title="Ajustes rápidos: sonido, ritmo e imagen sin salir de la batalla"
      >
        ⚙
      </button>

      {!room && !match.winner && (
        <button
          className={styles.glossaryButton}
          type="button"
          data-active={paused || undefined}
          onClick={() => setPaused((current) => !current)}
          aria-pressed={paused}
          aria-label={paused ? 'Reanudar partida' : 'Pausar partida (P)'}
          title={paused ? 'Reanudar partida (P)' : 'Pausar partida (P)'}
        >
          {paused ? '▶' : '⏸'}
        </button>
      )}

      {lastRivalPos && !photoMode && (
        <button
          className={styles.glossaryButton}
          type="button"
          onClick={() => { setFocusPoint(lastRivalPos); window.setTimeout(() => setFocusPoint(undefined), 1500) }}
          aria-label="Centrar la cámara en la última acción del rival"
          title="Centrar la cámara en la última acción del rival"
        >
          ⌖
        </button>
      )}

      {!room && turnState === 'ready' && !photoMode && (
        <button
          className={styles.glossaryButton}
          type="button"
          onClick={askTacticalHint}
          aria-label="Pedir pista táctica"
          title="¿Qué haría un experto aquí?"
        >
          💡
        </button>
      )}

      {rivalSeenCards.length > 0 && !photoMode && (
        <button
          className={styles.glossaryButton}
          type="button"
          data-active={seenPanelOpen || undefined}
          onClick={() => setSeenPanelOpen((current) => !current)}
          aria-pressed={seenPanelOpen}
          aria-label="Ver cartas reveladas del rival"
          title="Cartas del rival vistas en esta partida"
        >
          👁
        </button>
      )}

          </div>
        </div>
      </header>

      {enemyPanelOpen && <EnemyPanel rival={rival} veiled={rivalVeiled} human={Boolean(room)} maxHealth={nexusMaxHealth[RIVAL]} onClose={() => setEnemyPanelOpen(false)} onInspectDiscard={() => { setEnemyPanelOpen(false); setDiscardOwner(RIVAL) }} />}
      {director.spotlight && !photoMode && (
        <CastSpotlight
          key={director.spotlight.eventId}
          spotlight={director.spotlight}
          me={ME}
          reducedMotion={preferences.reducedMotion}
          onDismiss={director.dismissSpotlight}
        />
      )}

      {/* Fase de peligro: con tu Nexo a un cuarto de Vida o menos, los bordes
          de la pantalla laten en rojo. La corona 3D del Nexo late a la vez. */}
      {match && !photoMode && preferences.nexusWarning !== 'off' && displayedNexusHealth[ME] > 0
        && displayedNexusHealth[ME] <= nexusMaxHealth[ME] * NEXUS_DANGER_RATIO
        && <div className={styles.dangerVignette} data-warning-style={preferences.nexusWarning ?? 'subtle'} data-reduced-motion={preferences.reducedMotion || undefined} aria-hidden="true" />}
      {!preferences.reducedMotion && !photoMode && <StrikeStage exchange={director.exchange} spotlight={director.spotlight} shake={director.impact?.strength} lowQuality={preferences.graphicsQuality === 'low'} sources={strikeSources} />}
      <div className={styles.arena}>
        <div
          className={styles.boardFrame}
          data-strike-frame="duel"
          data-impact={!preferences.reducedMotion && director.impact ? director.impact.strength : undefined}
          data-impact-key={director.impact?.key}
        >
          <Board3D
            state={match}
            displayedNexusHealth={displayedNexusHealth}
            nexusMaxHealth={nexusMaxHealth}
            localPlayerId={ME}
            rivalVeiled={rivalVeiled}
            standards={standards}
            selectedPieceId={duelOnBoard?.attacker ?? (choice ? choice.source : store.selectedPieceId)}
            validCells={choiceCells ?? validCells}
            breakableObstacles={breakableObstacles}
            movementHazards={movementHazards}
            focusedHazard={hoveredCell ?? boardCursor.cell}
            cellIntent={deployingCommander || selectedCard || works || (choice && choice.decision.kind !== 'move') ? 'deploy' : 'move'}
            colorblindMode={preferences.colorblindMode}
            boardTextScale={preferences.boardTextScale}
            highContrast={preferences.highContrastPieces}
            markedCells={markedCells}
            onCellMark={toggleCellMark}
            validTargets={duelOnBoard ? [duelOnBoard.defender] : castTargetOnBoard ? [castTargetOnBoard] : choiceTargets ?? boardTargets}
            pointTargets={Boolean(choice || (selectedCard && !isBoardCard(selectedCard)))}
            readyPieceIds={readyPieceIds}
            nexusAlert={nexusAlert}
            reduceFlashes={preferences.reduceFlashes}
            onCell={onCell}
            onPiece={onPiece}
            onInspectPiece={inspectCard}
            onNexus={onNexus}
            onCellHover={onCellHover}
            dragging={Boolean(drag.draggingId)}
            onHoverPiece={onHoverPiece}
            onHoverNexus={onHoverNexus}
            attackPreview={attackPreview}
            pieceVerdicts={pieceVerdicts}
            pushPreview={factionPreview?.kind === 'push' ? factionPreview : undefined}
            photoMode={photoMode}
            reducedMotion={preferences.reducedMotion}
            renderPaused={Boolean(paused || filming || inspected || discardOwner || howToOpen || glossaryOpen || confirmAbandon || match.pendingSpark || canTakeMulligan(match, ME))}
            quality={preferences.graphicsQuality}
            showPerfTelemetry={preferences.showPerfTelemetry}
            effectsIntensity={preferences.effectsIntensity}
            cameraSensitivity={preferences.cameraSensitivity}
            invertCameraOrbit={preferences.invertCameraOrbit}
            largeBoardCursor={preferences.largeBoardCursor}
            batterySaver={preferences.batterySaver}
            focusPoint={focusPoint}
            scenario={scenario}
            activeEvent={visualEvent}
            waitingSpell={waitingSpell}
            castImpact={visualEvent ? store.castImpacts[visualEvent.id] : undefined}
            // Lo que llega a un enemigo señalado ya lo cuentan los hilos: sin flechas repetidas.
            threatFocus={queueBusy || (reachFocus && threatFocus?.pieceId === pointedAt) ? undefined : threatFocus}
            reachFocus={reachFocus}
            supports={supports}
            traitFx={traitFx}
            pendingEvents={store.pendingAnimations}
            // Casilla que se prepara (V5): el marco que late del cursor de
            // teclado aparece también bajo el ratón sobre un destino válido.
            cursorCell={decisionAim?.cell ?? boardCursor.cell ?? (hoveredCell && (choiceCells ?? validCells).some((cell) => cell.x === hoveredCell.x && cell.y === hoveredCell.y) ? hoveredCell : undefined)}
          />
          {/* Voz del cursor de teclado para lectores de pantalla: el tablero 3D
              es un lienzo WebGL, así que su contenido no existe como texto. */}
          <h1 className={styles.srOnly}>Batalla</h1>
          <p className={styles.srOnly} role="status" aria-live="polite">{boardCursor.announcement}</p>
          {(match.mist?.length || match.spoils?.length || match.gates?.length) ? <p className={styles.srOnly}>
            {match.mist?.length ? `Niebla en ${match.mist.map(({ position }) => `columna ${position.x + 1}, fila ${position.y + 1}`).join('; ')}. ` : ''}
            {match.spoils?.length ? `Despojos en ${match.spoils.map((position) => `columna ${position.x + 1}, fila ${position.y + 1}`).join('; ')}.` : ''}
            {match.gates?.length ? ` Puertas: ${match.gates.map((gate) => `${gate.open ? 'abierta' : 'cerrada'} en columna ${gate.position.x + 1}, fila ${gate.position.y + 1}`).join('; ')}.` : ''}
          </p> : null}
          {!photoMode && !queueBusy && !inspected && breakableObstacles.some((cell) => cell.x === focusedCell?.x && cell.y === focusedCell.y) &&
            <div className={styles.breachHint} role="status"><strong>Romper obstáculo</strong><span>Gasta el ataque · Abre el paso de un golpe</span></div>}
          {!photoMode && !queueBusy && !inspected && <MovementHazardWarning hazards={movementHazards} focused={hoveredCell ?? boardCursor.cell} />}
          {attackPreview && selectedPiece && !photoMode && !(director.exchange && queueBusy) && (
            <ClashForecast match={match} attacker={selectedPiece}
              defender={match.board.find((piece) => piece.instanceId === attackPreview.targetId)}
              piecePreview={'piecePreview' in attackPreview ? attackPreview.piecePreview : undefined}
              nexusPreview={'nexusPreview' in attackPreview ? attackPreview.nexusPreview : undefined}
              nexusCommanderId={match.players[RIVAL].commanderId} nexusHealth={displayedNexusHealth[RIVAL]} />
          )}
          {director.freshHand && !photoMode && (
            <FreshHand
              key={director.freshHand.key}
              mine={director.freshHand.owner === ME}
              total={director.freshHand.total}
              left={[currentEvent, ...store.pendingAnimations].filter((event) => event?.effectId === REFILL_EFFECT && event.actorId === director.freshHand?.owner).length}
              faction={COMMANDER_BY_ID[match.players[director.freshHand.owner].commanderId]?.faction ?? 'fury'}
              reducedMotion={preferences.reducedMotion}
            />
          )}
          {director.banner && !photoMode && (
            <TurnBanner
              key={`${match.turn}-${director.banner}`}
              text={director.banner}
              unveiled={hiddenRival && match.turn === 2 && director.banner !== 'Tu turno'}
              mine={director.banner === 'Tu turno'}
              commander={director.banner === 'Tu turno' ? commander : rivalCommander}
              turn={match.turn}
              reducedMotion={preferences.reducedMotion}
            />
          )}
          {/* Ritmo a mano, sin salir a Ajustes: cinco segundos por carta se
              disfrutan en una partida tranquila y pesan en una de cincuenta
              turnos; el jugador decide en el momento. */}
          <button
            className={styles.paceButton}
            type="button"
            data-pace={preferences.presentationPace}
            onClick={() => {
              const next = PRESENTATION_PACES[(PRESENTATION_PACES.indexOf(preferences.presentationPace) + 1) % PRESENTATION_PACES.length]!
              preferences.setPresentationPace(next)
              setPaceHint(`Ritmo ${PACE_LABELS[next].name.toLowerCase()}: ${PACE_LABELS[next].hint}`)
            }}
            aria-label={`Ritmo de la partida: ${PACE_LABELS[preferences.presentationPace].name}. Pulsa para cambiarlo`}
            title={`Ritmo: ${PACE_LABELS[preferences.presentationPace].name}. ${PACE_LABELS[preferences.presentationPace].hint}`}
          >
            {preferences.presentationPace === 'cinematic' ? '🎬' : preferences.presentationPace === 'normal' ? '▶' : '⏩'}
          </button>
          {/* Rematar: sale cuando una unidad propia puede derribar el Nexo
              rival este turno; lanza la escena del comandante y luego el golpe. */}
          {finisher && !finishing && !photoMode && (
            <button type="button" className={styles.finishButton} data-testid="rematar"
              onClick={() => {
                if (!preferences.muted) playSynthCue('spotlight')
                // Sin comandante no hay escena: se golpea directamente.
                if (COMMANDER_BY_ID[match.players[ME].commanderId]) setFinishing(finisher.pieceId)
                else if (doAction({ type: 'attack-nexus', playerId: ME, attackerId: finisher.pieceId })) finishSelection()
              }}>
              <span className={styles.finishEmbers} aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <i key={index} style={{ '--i': index } as CSSProperties} />)}</span>
              <span className={styles.finishSwords} aria-hidden="true">⚔</span>
              <span className={styles.finishLabel}>Rematar</span>
              <small>Golpe de gracia al Nexo rival ({finisher.damage} de daño)</small>
            </button>
          )}
          {/* Repetir la última jugada a cámara lenta: el estado no cambia, solo
              se vuelven a reproducir sus eventos con el ritmo cinemático. */}
          {store.lastPlay && !photoMode && (
            <button
              className={`${styles.paceButton} ${styles.replayButton}`}
              type="button"
              disabled={queueBusy}
              onClick={() => store.replayLastPlay()}
              aria-label="Repetir la última jugada"
              title="Repetir la última jugada"
            >
              ↺
            </button>
          )}
          {paceHint && !photoMode && (
            <div key={paceHint} className={styles.paceHint} role="status">
              {paceHint}
            </div>
          )}
          {!photoMode && !finaleOn && <><RecentPlays plays={director.recentPlays} me={ME} onInspect={inspectCard} /><EffectChronicle effects={store.resolvedEffects} /></>}
          {preferences.narrator && !lesson && !photoMode && (
            <Narrator match={match} me={ME} scenario={scenario} waiting={queueBusy || finaleOn || Boolean(director.eventBanner) || canTakeMulligan(match, ME) || introSeed !== match.seed && match.turn <= 1 || Boolean(howToOpen) || tutorialActive} />
          )}
          {/* El comandante habla: poder, golpe fuerte a su Nexo o victoria. */}
          {director.quote && !photoMode && COMMANDER_BY_ID[match.players[director.quote.owner].commanderId] && (
            <CommanderQuote
              key={`frase-${director.quote.key}`}
              commander={COMMANDER_BY_ID[match.players[director.quote.owner].commanderId]!}
              text={director.quote.text}
              duel={Boolean(director.exchange)}
              aside={finaleOn}
              mine={director.quote.owner === ME}
              rank={director.quote.owner === ME ? rank.name : undefined}
            />
          )}
          {/* Respuesta: sello lateral con el tipo de reacción. */}
          {director.reaction && !director.exchange && !photoMode && (
            <div key={`reaccion-${director.reaction.key}`} className={styles.reaction} data-kind={director.reaction.kind} role="status">
              <small>Respuesta</small>
              <strong>{director.reaction.title}</strong>
              <span>{director.reaction.detail}</span>
            </div>
          )}
          {/* Reacción en cadena: crece y se calienta con cada muerte encadenada. */}
          {director.chain && !photoMode && (
            <div key={`cadena-${director.chain.key}`} className={styles.chain} data-level={Math.min(director.chain.count, 5)} role="status">
              <span>¡Reacción en cadena!</span>
              <strong>×{director.chain.count}</strong>
            </div>
          )}
          {director.exchange && !photoMode && !(attackPreview && selectedPiece && !queueBusy) && (
            <CombatDuel
              exchange={director.exchange}
              me={ME}
              commanderIds={{ player: match.players.player.commanderId, ai: match.players.ai.commanderId }}
              nexusHealth={displayedNexusHealth}
              reducedMotion={preferences.reducedMotion}
              nexusMaxHealth={nexusMaxHealth}
              holding={director.duelHolding}
              reading={director.duelReading}
              onSkip={director.dismissDuel}
              combo={director.combo?.key === director.exchange.key ? director.combo.count : undefined}
            />
          )}
          {/* Si el duelo ya cuenta el golpe al Nexo, la placa sobra: salía justo encima del Nexo golpeado. */}
          {resolvedImpact && !photoMode && !director.spotlight && !(currentEvent?.type === 'nexus-damage' && director.exchange) && (
            <div className={styles.liveEffect} data-duel={Boolean(director.exchange) || undefined} data-nexus={currentEvent?.type === 'nexus-damage' || undefined} role="status" aria-live="polite">
              {resolvedPlates.slice(0, 2).map((effect) => (
                <BattlePlate key={`${currentEvent?.id}-${effect.id}`} label={effect.label ?? effect.text}
                  detail={[effect.source, effect.target === effect.source ? undefined : effect.target,
                    effect.label && effect.label !== effect.text ? effect.text : undefined].filter(Boolean).join(' · ')}
                  metric={effect.metric} keyword={effect.keyword} faction={effect.faction} active />
              ))}
            </div>
          )}
          {!photoMode && <MoonDial match={match} />}
          {!resolvedImpact && !director.freshHand && director.eventBanner && !director.exchange && !photoMode && (
            <div key={director.eventBanner} className={styles.eventBanner} data-kind={director.eventBannerKind} role="status">{director.eventBanner}</div>
          )}
          {director.nexusFlash && <div className={styles.nexusFlash} data-who={director.nexusFlash} aria-hidden="true" />}
          {queueBusy && pendingCount >= 2 && (
            <button className={styles.skipQueue} onClick={() => { director.dismissSpotlight(); director.dismissDuel(); store.skipAnimations() }}>
              Saltar animaciones ({pendingCount})
            </button>
          )}

        </div>
        <aside className={styles.leftPanel} data-mobile-open={ownPanelOpenMobile || undefined}>
          <section className={styles.panelSection}>
            <span className={styles.panelLabel}>Comandante</span>
            <div className={`${styles.commander} ${styles.ownCommander}`}>
              <div className={styles.portraitFrame} data-profile-frame={profile.frame.id} data-mood={commanderMood.id}>
                <img className={styles.portrait} src={commander ? withBase(commander.art.webp) : undefined} alt="" />
                <PortraitWounds health={displayedNexusHealth[ME]} maxHealth={nexusMaxHealth[ME]} />
                <RankLaurel name={rank.name} />
                {commander && <FactionSigil faction={commander.faction} size="large" decorative className={styles.commanderSigil} />}
              </div>
              <div className={styles.commanderIdentity}>
                <strong>{commander?.name}</strong>
                <small>{commander?.title} · {commanderMood.label}</small>
              </div>
            </div>
            {/* Tu perfil: el título elegido y la racha, ganados con logros y victorias. */}
            <div className={styles.profileStrip}>
              <span className={styles.profileTitle}>{profile.title.label}</span>
              <StreakEmblem streak={profile.streak} compact />
            </div>
            {match.commanderTrial && <div data-testid="commander-trial" className={styles.commanderTrial}>
              <strong>Criaturas: {creatureCount(match, ME)}/6</strong>
              <span>{fieldCommander(match, ME) ? 'En campo · Nexo vacío inmune' : 'Dentro del Nexo'}</span>
              {!fieldCommander(match, ME) ? <button type="button" data-testid="commander-deploy" className={styles.commanderMove}
                disabled={match.activePlayer !== ME || queueBusy || match.phase === 'finished' || (!deployingCommander && !getCommanderDeploymentPositions(match, ME).length)}
                onClick={() => { const opening = !deployingCommander; finishSelection(); setDeployingCommander(opening) }}>
                {deployingCommander ? 'Cancelar salida · elige tu fila inicial' : 'Sacar comandante'}
              </button> : <>
                <button type="button" className={styles.commanderMove} onClick={() => { finishSelection(); store.selectPiece(fieldCommander(match, ME)!.instanceId) }}>Elegir comandante</button>
                <button type="button" className={styles.commanderMove} disabled={queueBusy || !canReturnCommander(match, ME)}
                  title="Regresa desde tu fila inicial gastando su movimiento, sin curarse."
                  onClick={() => { if (doAction({ type: 'return-commander', playerId: ME })) finishSelection() }}>Volver al Nexo</button>
              </>}
            </div>}
            {commander && <p className={styles.commanderRules}>{commander.rules}</p>}
            {player.runo !== undefined && <p className={styles.commanderBoon}>Runo: {player.runo} · +{Math.floor(player.runo / 3)} Ataque a tus unidades</p>}
            {player.unitDiscountPending && <p className={styles.commanderBoon}>Pasiva activa: tu siguiente unidad cuesta 1 menos.</p>}
            {/* Poder del comandante: una vez por partida, y la única jugada
                del juego que no sale de una carta. */}
            {power && (
              <button
                type="button"
                className={styles.commanderPower}
                data-aiming={aimingPower || undefined}
                data-used={powerUsed || undefined}
                onClick={() => (aimingPower ? setAimingPower(false) : castPower())}
                disabled={!canUsePower && !aimingPower}
                title={powerUsed ? 'Ya usado en esta partida' : `Una vez por partida. ${power.description}`}
              >
                {/* El coste va con el rótulo y no con el nombre: al lado, «Erupción de la Caldera» se partía en tres líneas. */}
                <span className={styles.powerHead}>
                  <span className={styles.powerCaption}>{powerUsed ? 'Poder único · usado' : 'Poder único'}</span>
                  {!powerUsed && <span className={styles.powerCost}>
                    {power.cost.generic > 0 && <span>{power.cost.generic}</span>}
                    {Object.entries(power.cost.colored).map(([faction, amount]) => (
                      <span key={faction} data-faction={faction}
                        style={{ '--resource-color': FACTION_BY_ID[faction as FactionId].accentColor } as CSSProperties}>{amount}</span>
                    ))}
                  </span>}
                </span>
                <strong className={styles.powerName}>{power.name}</strong>
                <small>
                  {powerUsed
                    ? 'Ya lo has usado en esta partida.'
                    : aimingPower
                      ? 'Elige el objetivo abajo · pulsa para cancelar'
                      : power.description}
                </small>
              </button>
            )}
            {/* Objetivos del poder: se eligen aquí en vez de interceptando el
                clic del tablero, que obligaría a leer estado dentro del
                manejador memoizado que consume la escena 3D. */}
            {aimingPower && power && (
              <div className={styles.powerTargets}>
                {match.board.filter((piece) => piece.owner === RIVAL).map((piece) => (
                  <button
                    key={piece.instanceId}
                    type="button"
                    onClick={() => castPower({ kind: 'piece', pieceId: piece.instanceId })}
                  >
                    {CARD_BY_ID[piece.cardId]?.name ?? 'Unidad'}
                  </button>
                ))}
                {match.board.every((piece) => piece.owner !== RIVAL) && (
                  <p>No hay unidades enemigas a las que apuntar.</p>
                )}
              </div>
            )}
            {/* Siempre es lo mismo y ocupaba medio panel: con ello abierto, el poder
                único quedaba fuera de la vista incluso a pantalla completa. */}
            {match.commanderTrial && <details className={styles.commanderHelp}>
              <summary>Cómo actúa el comandante</summary>
              <p>Ataque 2 · alcance 1 · movimiento 1. No cuenta entre las seis criaturas y comparte la Vida con tu Nexo.</p>
              <p>Estandarte: +1 al primer ataque de una criatura aliada pegada por turno. Duelo: contra el comandante rival, los dos golpean con +{LEADER_DUEL_BONUS}.</p>
              <p>Salir o volver consume el movimiento. Mantiene su pasiva y su poder único, que se usa una vez por partida.</p>
            </details>}
          </section>
          <section className={styles.panelSection}>
            <div className={styles.lifeRow}>
              <span>Vida del Nexo</span>
              <span key={displayedNexusHealth[ME]} className={styles.life}><GameIcon name="health" /> {displayedNexusHealth[ME]}</span>
            </div>
            <div className={styles.deckCounters}>
              <div className={styles.counter}><strong key={player.deck.length}>{player.deck.length}</strong><span>Mazo</span></div>
              <button type="button" className={`${styles.counter} ${styles.counterButton}`} onClick={() => setDiscardOwner(ME)} aria-label={`Ver tu descarte: ${player.discard.length} cartas`}><strong key={player.discard.length}>{player.discard.length}</strong><span>Descarte</span></button>
            </div>
            <p className={styles.essenceNote} title={ESSENCE_LABELS[commander?.faction ?? 'fury']}>
              Esencia: <strong>{mana.available} / {mana.total}</strong>{mana.exhausted > 0 ? ` · ${mana.exhausted} agotadas` : ''}
            </p>
          </section>
          <section className={styles.panelSection}>
            <div className={styles.dailyBattleNote} data-done={daily.done}>
              <span className={styles.dailyBattleBadge}>{daily.done ? '✓' : '◆'}</span>
              <div>
                <small>Reto de hoy</small>
                <strong>{daily.title}</strong>
              </div>
            </div>
            {feat && <div className={styles.dailyBattleNote} data-testid="desafio-partida">
              <span className={styles.dailyBattleBadge}>✦</span>
              <div>
                <small>Desafío de esta partida</small>
                <strong>{feat.description}</strong>
              </div>
            </div>}
          </section>
        </aside>
        {/* `data-context-empty` es para el CSS de móvil: sin nada seleccionado,
            el panel se reduce a su línea de guía en vez de ocupar media
            pantalla para decir «selecciona una carta». */}
        <aside className={styles.rightPanel} data-context-empty={!activeInfo || undefined}>
          <SelectionPanel
            card={activeInfo}
            cost={viewedBoardCard ? undefined : selectedCost}
            heading={viewedBoardCard ? (viewingForeign ? 'Ficha rival' : 'Consulta') : activeInfo ? 'Selección' : 'Contexto'}
            stats={contextStats}
            hint={actionHint}
            warning={viewingForeign ? undefined : lostNexusHint(lostNexusDamage(match, ME, activeInfo))}
            canCast={canCastDirectly && selectedPlayable === true}
            onCast={playSelectedWithoutTarget}
            factionHint={factionHint}
            offering={offeringBase === undefined ? undefined : {
              cost: offeringToll,
              health: player.nexusHealth,
              rivalHealth: rival.nexusHealth,
              checksJudgement: Boolean(selectedCard?.effects.some((effect) => effect.kind === 'judgement')),
              paying: offering,
              affordable: offeringAffordable,
              onToggle: () => setOfferingFor(
                offering ? undefined : selectedInstance?.instanceId,
              ),
            }}
            sacrifice={sacrificeId === undefined || viewedBoardCard ? undefined : {
              chosen: sacrificeId,
              options: sacrificeOptions.map((piece) => ({ id: piece.instanceId, name: CARD_BY_ID[piece.cardId]?.name ?? 'Unidad', attack: currentAttack(match, piece), health: piece.currentHealth })),
              onChoose: chooseSacrifice,
            }}
          />
          {selectedPiece && <DevourChoices
            targets={devourTargets.map((id) => {
              const target = match.board.find((entry) => entry.instanceId === id)
              return { id, name: target ? CARD_BY_ID[target.cardId]?.name ?? 'Unidad aliada' : 'Unidad aliada' }
            })}
            onSelect={(targetId) => {
              if (doAction({ type: 'devour-ally', playerId: ME, attackerId: selectedPiece.instanceId, targetId })) finishSelection()
            }}
          />}
          <GateControls match={match} owner={ME} canAct={turnState === 'ready' && !match.pendingDecisions?.length && !match.pendingSpark} onAction={doAction} />
          {/* En móvil se oculta: el aviso central de eventos ya anuncia cada
              acción, así que este registro es redundante ahí y solo le quita
              sitio al tablero. En PC se conserva, plegado por defecto. */}
          <div className={styles.historyLogWrap}>
            {!photoMode && store.history.length > 0 && (
              <ul className={styles.recentActionsStrip} aria-label="Últimas acciones">
                {store.history.slice(-3).map((item, idx) => (
                  <li key={`${store.history.length - 3 + idx}-${item.slice(0, 12)}`}>{item}</li>
                ))}
              </ul>
            )}
            <HistoryLog chronicle={store.chronicle} entries={store.history} turnBoards={store.turnBoards} seed={match.seed} />
          </div>
          <div className={styles.turnDock}>
            {turnDamageDealt > 0 && <p className={styles.turnDamageCounter}>⚔ Daño este turno: <strong>{turnDamageDealt}</strong></p>}
            {foresight && !plan && <TurnForesightNote foresight={foresight} />}
            {match.rules?.length && turnState === 'ready' && !plan && !photoMode && !canTakeMulligan(match, ME) ? (
              <RuleControls match={match} owner={ME} works={works} onWorks={(kind) => { finishSelection(); setWorksKind(kind) }} reactionCard={reactionCard}
                onAction={(action) => { const ok = doAction(action); if (ok) finishSelection(); return ok }} />
            ) : null}
            {turnState === 'ready' && !room && !photoMode && !canTakeMulligan(match, ME) && (
              <OrdersDock plan={plan} sureCount={sure.length} canPlan={readyPieceIds.size > 1}
                onSure={runSureAttacks} onOpen={() => { finishSelection(); setTacticalHint(undefined); setPlan(startPlan(match)) }}
                onRun={runPlan} onUndo={() => { finishSelection(); if (plan) setPlan(undoOrder(plan)) }} onCancel={closePlan} />
            )}
            {hybrisClosingLoss !== undefined && <p className={styles.hybrisNotice}>Hybris · perderías {hybrisClosingLoss} de Vida al cerrar el turno</p>}
            {undoState && !plan && !room && turnState === 'ready' && (
              <button
                className={styles.undoMove}
                onClick={undoLastMove}
                title="Deshace tu último movimiento. Deja de estar disponible en cuanto haces cualquier otra cosa."
              >
                ↺ Deshacer movimiento
              </button>
            )}
            <button
              ref={endTurnRef}
              className={styles.endTurn}
              data-state={turnState}
              data-idle={turnState === 'ready' && readyPieceIds.size === 0 && !player.hand.some((instance) => { const card = CARD_BY_ID[instance.cardId]; return card ? canPlayHandCard(match, ME, card, instance) : false }) || undefined}
              onClick={endTurn}
              disabled={turnState !== 'ready'}
              aria-label="Finalizar turno"
              title={
                turnState === 'enemy' ? 'Espera: la IA está jugando su turno.'
                  : turnState === 'busy' ? choice ? 'Antes tienes que responder a la elección de la carta.' : 'Espera a que terminen las animaciones en curso.'
                  : turnState === 'over' ? 'La partida ha terminado.'
                  : 'Cede el turno al rival (tecla E). Tus fuentes se recargan al empezar tu próximo turno.'
              }
            >
              {turnState === 'enemy' ? 'Turno rival…' : turnState === 'busy' ? choice ? 'Te toca elegir' : 'Resolviendo…' : turnState === 'over' ? 'Crónica concluida' : 'Finalizar turno'}
            </button>
            {!photoMode && <button type="button" className={styles.notebookButton} aria-expanded={notebook} data-testid="abrir-cuaderno" title="Guarda esta posición con tu comentario, o repasa las cartas que has marcado" onClick={() => { setQuickSettings(false); setNotebook((open) => !open) }}>⚑ Esto está mal</button>}
          </div>
        </aside>
        {!photoMode && !director.exchange && currentEvent?.type !== 'victory' && <BattleDeckDock
          count={player.deck.length}
          faction={commander?.faction ?? 'fury'}
          scenario={scenario}
          reducedMotion={preferences.reducedMotion}
          shuffle={shuffle?.key === match.seed ? shuffle : undefined}
          draw={visualEvent?.type === 'draw' && visualEvent.actorId === ME ? (() => {
            const drawn = player.hand.find((card) => card.instanceId === visualEvent.targetId)
            const definition = drawn && CARD_BY_ID[drawn.cardId]
            return definition ? { eventId: visualEvent.id, targetId: visualEvent.targetId!, card: definition, durationMs: visualEvent.durationMs } : undefined
          })() : undefined}
        />}
      </div>

      <footer ref={handBarRef} className={styles.handBar} data-tucked={handFolded || undefined} data-deciding={choice ? true : undefined}>
        {choice && (
          <DecisionBar key={decisionKey} view={choice} forecast={forecast} aimed={aimedChoiceId}
            onPiece={(id) => answer(choosePiece(choice, id))} onCell={(cell) => answer(chooseAt(choice, cell))}
            onAxis={(axis) => setDeciding({ id: decisionKey, axis })} onAim={setDecisionAim}
            onSkip={() => { setDecisionAim(undefined); doAction(resolveChoice(choice, 'skip')) }} onBack={() => setDeciding({ id: decisionKey })}
            onScry={(order, bottom) => doAction(resolveChoice(choice, { order, bottom }))} />
        )}
        {room && !queueBusy && match.pendingDecisions?.[0]?.owner === RIVAL && <p className={decisionStyles.waiting} role="status">Tu rival está eligiendo…</p>}
        <button
          className={styles.handToggle}
          type="button"
          onClick={() => setHandTucked((current) => !current)}
          aria-pressed={handTucked || player.hand.length === 0}
          disabled={player.hand.length === 0}
          aria-label={player.hand.length === 0 ? 'Sin cartas en mano' : handTucked ? 'Mostrar la mano' : 'Recoger la mano'}
          title={player.hand.length === 0 ? 'Tu mano está vacía.' : handTucked ? 'Mostrar la mano (tecla H)' : 'Recoger la mano para despejar el tablero (tecla H)'}
        >
          {player.hand.length === 0 ? 'Sin cartas en mano' : handTucked ? '▲ Mano' : '▼ Recoger'}
        </button>
        <section className={styles.handLedger} aria-label="Tu reserva de Esencia">
          <span className={styles.ledgerWatermark} aria-hidden="true"><EssenceSeal /><FactionSigil faction={commander?.faction ?? 'fury'} decorative size="large" /></span>
          <span className={styles.ledgerTitle}>Reserva de Esencia</span>
          <div className={styles.essencePill} data-empty={mana.available === 0 || undefined}
            style={{ '--essence-charge': `${mana.total ? mana.available / mana.total * 100 : 0}%`,
              '--reserve-source-count': Math.max(1, Math.min(12, player.resources.length)) } as CSSProperties}
            aria-label={`Esencia disponible: ${mana.available} de ${mana.total}`}>
            <span className={styles.essenceSigil} aria-hidden="true">
              <EssenceSeal />
              {commander?.faction ? (
                <img
                  className={styles.essenceMedallionImg}
                  src={withBase(`/assets/essences/${commander.faction}.webp`)}
                  alt=""
                />
              ) : (
                <FactionSigil faction="fury" decorative size="large" />
              )}
            </span>
            <div className={styles.reserveReadout}>
              <small>Esencia disponible</small>
              <strong key={`${mana.available}/${mana.total}`} className={styles.essenceCount}>{mana.available} / {mana.total}</strong>
              <EssenceSpend available={mana.available} />
              <EssenceGain total={mana.total} />
              <span>{mana.total === 0 ? 'Invoca tus fuentes' : mana.available === 0 ? 'Reserva agotada' : `Agotadas · ${mana.total - mana.available}`}</span>
            </div>
            <span className={styles.essencePips} aria-hidden="true">
              {player.resources.slice(0, 12).map((resource) => (
                <span
                  key={resource.instanceId}
                  data-faction={resource.faction}
                  style={{ '--resource-color': FACTION_BY_ID[resource.faction].accentColor } as CSSProperties}
                  data-exhausted={resource.exhausted}
                  data-spend={(payment?.payable && payment.resourceIds.includes(resource.instanceId)) || undefined}
                >
                  <img
                    className={styles.essenceGemImg}
                    src={withBase(`/assets/essences/${resource.faction}.webp`)}
                    alt=""
                  />
                </span>
              ))}
              <EssenceBursts resources={player.resources} reducedMotion={preferences.reducedMotion} folded={handFolded} />
            </span>
            <span className={styles.essenceChannel} aria-hidden="true"><i /></span>
          </div>
          <small className={styles.sourceStatus} data-used={player.resourcePlayedThisTurn || undefined}>
            {player.resources.some(({ instanceId }) => instanceId.startsWith(HEAD_START_PREFIX))
              ? `+1 de Esencia por jugar segundo${player.headStart ? `: ${player.headStart} ${player.headStart === 1 ? 'turno' : 'turnos'} más` : ': último turno'}`
              : player.resourcePlayedThisTurn ? 'Fuente del turno utilizada' : player.hand.some(({ cardId }) => CARD_BY_ID[cardId]?.type === 'mana') ? 'Puedes jugar una fuente' : 'Sin fuentes en la mano'}
          </small>
        </section>
        <HandFan
          reducedMotion={preferences.reducedMotion}
          arriving={arrivingDraws}
          match={match}
          localPlayerId={ME}
          selectedHandId={store.selectedHandId}
          onSelect={onHandSelect}
          onInspect={inspectHandCard}
          onDragStart={drag.start}
          draggingId={drag.draggingId}
          favoriteIds={favoriteHandIds}
          onToggleFavorite={toggleFavoriteHand}
          large={preferences.largeHand}
        />
        <section className={styles.handContext} aria-label="Información de la mano">
          <span className={styles.ledgerTitle}>{selectedCard ? 'Carta elegida' : selectedPiece || viewedPiece ? 'Ficha consultada' : 'Tu mano'}</span>
          <strong>{selectedCard?.name ?? selectedBoardCard?.name ?? viewedBoardCard?.name ?? `${player.hand.length} cartas`}</strong>
          <p>{selectedCard && selectedInstance
            ? handCardBlockReason(match, ME, selectedCard, selectedInstance) ?? (selectedCard.type === 'mana' ? 'Puedes incorporar esta fuente a tu reserva.' : selectedCard.type === 'instant' ? 'Lista: elige un objetivo si la carta lo requiere.' : 'Lista: elige una casilla iluminada para desplegar.')
            : selectedPiece && selectedBoardCard ? pieceStatLine(selectedPiece, selectedBoardCard, match)
            : viewedPiece && viewedBoardCard ? pieceStatLine(viewedPiece, viewedBoardCard, match)
            : match.activePlayer === ME ? `${readyHandCount} cartas listas · ${mana.available} de ${mana.total} Esencia. Selecciona una carta para ver sus opciones.` : 'El rival está jugando su turno. Puedes inspeccionar cartas y consultar tus recursos.'}</p>
          {selectedCard && selectedInstance && <small className={styles.costContext}>Coste efectivo: {formatManaCost(selectedCost ?? selectedCard.cost)}{handCardCostDetails(match, ME, selectedCard, selectedInstance).reasons.length > 0 && ` · ${handCardCostDetails(match, ME, selectedCard, selectedInstance).reasons.join(' · ')}`}</small>}
          <dl className={styles.handFacts}>
            <div data-ready={readyHandCount > 0 || undefined}><dt>Listas</dt><dd aria-label="Cartas que puedes jugar">{readyHandCount}</dd></div>
            <div><dt>En mesa</dt><dd>{match.board.filter(({ owner }) => owner === ME).length}</dd></div>
            <div><dt>Mazo</dt><dd>{player.deck.length}</dd></div>
            <div style={{ position: 'relative' }}><dt>Descarte</dt><dd>{player.discard.length}</dd><DiscardFlight count={player.discard.length} /></div>
          </dl>
        </section>
      </footer>

      {drag.draggingId && drag.pointer && selectedCard && (
        <DragGhost
          card={selectedCard}
          pointer={drag.pointer}
          overValidCell={Boolean(hoveredCell && validCells.some((cell) => cell.x === hoveredCell.x && cell.y === hoveredCell.y))}
        />
      )}

      {store.message && <button className={styles.message} data-tone={store.message.startsWith(TIP_PREFIX) ? 'tip' : undefined} onClick={() => store.setMessage(undefined)}>{store.message}</button>}
      {tacticalHint?.for === match && (
        <ExpertNote advice={tacticalHint.advice} portrait={commander && withBase(commander.art.webp)} onClose={() => setTacticalHint(undefined)} />
      )}
      {seenPanelOpen && (
        <div className={styles.seenRivalDrawer} role="dialog" aria-label="Cartas vistas del rival">
          <div className={styles.seenRivalHead}>
            <strong>Cartas vistas del rival ({rivalSeenCards.length})</strong>
            <button type="button" onClick={() => setSeenPanelOpen(false)}>✕</button>
          </div>
          <ul>
            {rivalSeenCards.map((entry) => (
              <li key={entry.cardId}>
                <button type="button" onClick={() => inspectCard(entry.cardId)}>
                  {entry.name}{entry.count > 1 ? ` ×${entry.count}` : ''}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {paused && (
        <div className={styles.pauseOverlay} role="dialog" aria-modal="true" aria-label="Partida en pausa">
          <div className={styles.pauseCard}>
            <h2>Partida en pausa</h2>
            <p>Las animaciones y el turno de la IA están detenidos.</p>
            <button type="button" onClick={() => setPaused(false)}>▶ Reanudar partida</button>
            <button type="button" onClick={() => { setNotebook(false); setQuickSettings(true) }}>⚙ Ajustes rápidos</button>
          </div>
        </div>
      )}
      {quickSettings && <QuickSettings onClose={closeQuickSettings} />}
      {notebook && <Notebook match={match} me={ME} recent={store.chronicle.slice(-12).map(({ turn, text }) => `Turno ${turn}: ${text}`)} onClose={closeNotebook} onInspect={(cardId) => store.inspect(cardId)} />}

      {revealedCard && (
        <div className={styles.revealToast} role="status">
          <small>Observas la primera carta de tu mazo</small>
          <strong>{revealedCard.name}</strong>
          <span>{TYPE_LABELS[revealedCard.type]}{revealedCard.subtype ? ` — ${revealedCard.subtype}` : ''}</span>
        </div>
      )}

      {/* Solo visible en móvil (CSS): tu vida y esencia ya se ven en el tablero y
          la píldora inferior, así que el panel propio queda oculto por defecto. */}
      <button
        className={styles.ownPanelToggle}
        type="button"
        onClick={() => setOwnPanelOpenMobile((open) => !open)}
        aria-pressed={ownPanelOpenMobile}
        aria-label={ownPanelOpenMobile ? 'Ocultar tus datos' : 'Ver tus datos: comandante, mazo, descarte y reto de hoy'}
        title={ownPanelOpenMobile ? 'Ocultar tus datos' : 'Ver tus datos: comandante, mazo, descarte y reto de hoy'}
      >
        ⛨
      </button>

      {photoMode && (
        <div className={styles.photoModeHint} role="status">
          Modo foto: mueve la cámara libremente. Pulsa 📷 para volver a jugar.
        </div>
      )}

      {glossaryOpen && <GlossaryPanel onClose={() => setGlossaryOpen(false)} />}

      {howToOpen === 'rules' && <HowToPlay onClose={closeHowTo} commanderTrial={Boolean(match?.commanderTrial)} />}
      {howToOpen === 'steps' && !introPending && (
        <FirstSteps player={player} faction={commander?.faction ?? 'fury'} reducedMotion={preferences.reducedMotion}
          onClose={closeHowTo} onRules={() => setHowToOpen('rules')} />
      )}

      {confirmAbandon && (
        <div className={styles.resultBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmAbandon(false) }}>
          <section className={styles.abandonDialog} role="alertdialog" aria-modal="true" aria-labelledby="abandon-title">
            <small>Antes de irte</small>
            <h2 id="abandon-title">¿Abandonar esta crónica?</h2>
            <p>Contará como una derrota en tu historial. La partida no se puede retomar después.</p>
            {canHonor && <p className={styles.honorNote}>Has peleado hasta el turno {match.turn} y la partida se te va. Si te rindes con honor también cuenta como derrota, pero te llevas <strong>{HONOR_SHARDS} Esquirlas</strong> y un consejo.</p>}
            {!canHonor && !room && !lesson && match.practiceTurn === undefined && <p className={styles.honorNote}>Rendirse con honor, con parte del premio, se puede desde el turno {HONOR_TURN}, con la mitad o menos de tu Vida y por detrás del rival.</p>}
            <div className={styles.abandonActions}>
              {canHonor && <button className={styles.honorConfirm} data-testid="rendirse-con-honor" onClick={() => { setConfirmAbandon(false); store.concedeMatch(ME) }}>Rendirme con honor</button>}
              <button className={styles.abandonCancel} onClick={() => setConfirmAbandon(false)}>Seguir jugando</button>
              <button className={styles.abandonConfirm} onClick={abandonMatch}>Abandonar</button>
            </div>
          </section>
        </div>
      )}

      {/* Dos avisos, no uno: antes cualquier parpadeo de la conexión daba la
          partida por muerta sin margen para volver. Ahora primero se reintenta
          durante un minuto y solo después se ofrece la salida. */}
      {link === 'reconnecting' && (
        <div className={styles.resultBackdrop}>
          <section className={styles.result} role="status">
            <small>Multijugador</small>
            <h2>Reconectando…</h2>
            <p>Se ha perdido el contacto con tu rival. La partida sigue guardada: si vuelve en menos de un minuto, continuaréis donde lo dejasteis.</p>
            <div className={styles.resultActions}>
              <button onClick={() => leaveToHome('/')}>Volver al inicio</button>
            </div>
          </section>
        </div>
      )}

      {peerLeft && (
        <div className={styles.resultBackdrop}>
          <section className={styles.result}>
            <small>Multijugador</small>
            <h2>Tu rival se ha desconectado</h2>
            <p>Ha pasado más de un minuto sin señal suya. La partida no se puede continuar sin él.</p>
            <div className={styles.resultActions}>
              <button onClick={() => leaveToHome('/')}>Volver al inicio</button>
            </div>
          </section>
        </div>
      )}

      {lesson && lessonStart && <LessonPanel lesson={lesson} start={lessonStart} match={match} />}
      {!room && !lesson && tutorialActive && player.mulliganTaken && !match.winner && (
        <GuidedTutorial
          match={match}
          handBarRef={handBarRef}
          endTurnRef={endTurnRef}
          onFinish={() => setTutorialActive(false)}
          suspended={photoMode || Boolean(match.pendingSpark) || Boolean(match.pendingDecisions?.length)}
        />
      )}

      {match.pendingSpark?.owner === ME && <SparkDialog key={match.pendingSpark.cardInstanceId} match={match} onChoose={doAction} />}
      {!introPending && canTakeMulligan(match, ME) && !match.pendingSpark && !match.pendingDecisions?.length && !match.winner && !howToOpen && (
        <MulliganDialog
          ownCommander={commander}
          rivalCommander={rivalCommander}
          scenario={scenario}
          reducedMotion={preferences.reducedMotion}
          feat={feat}
          hand={player.hand}
          selectedIds={mulliganIds}
          onToggle={(instanceId) => setMulliganIds((current) =>
            current.includes(instanceId) ? current.filter((id) => id !== instanceId) : [...current, instanceId],
          )}
          onConfirm={confirmMulligan}
        />
      )}

      {homeward.length > 0 && <CardsHome cards={homeward} faction={commander?.faction ?? 'fury'} onDone={landHomeward} />}

      {finaleOn && store.finale && (
        <FinaleScene finale={store.finale} match={match} me={ME} muted={preferences.muted} reduceFlashes={Boolean(preferences.reduceFlashes)}
          durationMs={eventDuration({ id: 'final', type: 'victory', durationMs: 900 }, preferences)} />
      )}
      {finishing && COMMANDER_BY_ID[match.players[ME].commanderId] && (
        <FinishingBlow
          commander={COMMANDER_BY_ID[match.players[ME].commanderId]!}
          attackerName={CARD_BY_ID[match.board.find((piece) => piece.instanceId === finishing)?.cardId ?? '']?.name ?? 'Tu unidad'}
          onDone={launchFinisher}
        />
      )}
      {/* Cara a cara al empezar: una vez por partida, antes del mulligan. */}
      {introPending && !behindGate && (
        <BattleIntro
          seed={match.seed}
          own={COMMANDER_BY_ID[match.players[ME].commanderId]!}
          ownTitle={profile.title.label}
          ownName={duelName}
          rivalName={duel?.rival.name}
          rivalTitle={duel?.rival.title}
          rival={rivalVeiled ? undefined : COMMANDER_BY_ID[match.players[ME === 'player' ? 'ai' : 'player'].commanderId]!}
          onDone={finishIntro}
        />
      )}
      {discardOwner && <DiscardDialog owner={match.players[discardOwner]} mine={discardOwner === ME} onClose={() => setDiscardOwner(null)} onInspect={(cardId) => inspectCard(cardId)} />}
      {inspected && <CardInspector card={inspected} statusEffects={inspectionStatuses(inspectedPiece)} combatStats={inspectedStats} cost={inspectedCost} costExplanation={inspectedCostExplanation} extra={<CardVerdict cardId={inspected.id} />} onClose={closeInspection} />}

      {match.winner && !queueBusy && resultFor === finishKey && !(lesson && match.winner === ME) && (
        <MatchResultDialog
          match={match}
          me={ME}
          reducedMotion={preferences.reducedMotion}
          stats={player.stats}
          elapsedSeconds={store.elapsedSeconds}
          tally={tally}
          daily={daily}
          achievements={recorder.achievements}
          healthHistory={store.healthHistory}
          bestPlay={store.bestPlay}
          finale={store.finale}
          isPvp={Boolean(room)}
          isTower={isTowerMatch}
          isLeague={isLeagueMatch}
          leagueNote={leagueNote}
          onLeague={() => { store.reset(); navigate('/liga') }}
          onTower={() => { store.reset(); navigate('/tower') }}
          rematchSelf={rematchSelf}
          rematchPeer={rematchPeer}
          onRematch={requestRematch}
          onSwap={room ? () => requestRematch(undefined, true) : isTowerMatch || isLeagueMatch || isTrioMatch || lesson || match.practiceTurn !== undefined ? undefined : swapDecks}
          isTrio={isTrioMatch}
          onTrio={() => { store.reset(); navigate('/serie') }}
          onRepeat={repeat}
          onReplay={store.lastPlay ? () => store.replayLastPlay() : undefined}
          onFilm={hasTape && player.stats.damageDealt > 0 && canFilm() ? () => setFilming(currentTape()) : undefined}
          practiceTurn={match.practiceTurn}
          onReview={canReview ? () => setReviewing(true) : undefined}
          onWatch={hasTape ? () => leaveToHome('/aprender?partida=ultima') : undefined}
          onSaveTape={hasTape ? () => downloadTape(match) : undefined}
          onHome={() => leaveToHome('/')}
          onDownloadLog={() => downloadMatchLog({
            match,
            me: ME,
            rival: RIVAL,
            preferences,
            isPvp: Boolean(room),
            dailyChallengeId: daily.done ? daily.id : undefined,
            elapsedSeconds: store.elapsedSeconds,
            log: store.matchLog,
          })}
        />
      )}

      {filming && match.winner && <Suspense fallback={null}><ClipStudio tape={filming} me={ME} onClose={closeStudio} /></Suspense>}

      {reviewing && match.winner && (() => {
        const tape = tapeToReview()
        return tape && <MatchReviewDialog tape={tape} me={ME} onClose={closeReview} onRetry={room ? undefined : retryFrom} />
      })()}

      {import.meta.env.DEV && devOpen && !room && (
        <DevPanel
          match={match}
          faction={commander?.faction ?? 'fury'}
          onApply={devApply}
          onForceEndTurn={() => doAction({ type: 'end-turn', playerId: match.activePlayer })}
          onRestart={repeat}
        />
      )}
    </div>
  )
}
