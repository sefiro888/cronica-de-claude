import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PresentationPace } from '../battle/presentation'
import type { NightSound } from '../services/nightSound'
import { isOptionalRule, OPTIONAL_RULE_IDS, type OptionalRuleId } from '../game/optionalRules'

export type GraphicsQuality = 'low' | 'medium' | 'high'
/**
 * 'auto' no es un escenario: es «el que le pegue a mi facción», y lo resuelve
 * `resolveScenario`. Vive aquí y no como un ajuste aparte para que el selector
 * siga siendo una sola lista.
 */
export type ScenarioId = 'auto' | 'aether-citadel' | 'sanctuary' | 'caldera' | 'duna' | 'fimbul' | 'grove' | 'shore' | 'puerto-corsarios' | 'puerta-profunda' | 'caverna-micelio' | 'foundry' | 'jade-court' | 'wheel-ghat' | 'solar-court' | 'bestiary-ravine'
  | 'bastion-alba' | 'acropolis-olimpo' | 'baluarte-tercios' | 'umbral-vacio' | 'cripta-plaga' | 'desguace-goblin' | 'lago-kalevala' | 'valle-colosos'
  | 'llanura-centauros' | 'laberinto-minotauros' | 'bastion-orcos' | 'ciudadela-alba' | 'carcel-grillete'
  | 'corte-de-las-lamparas' | 'claro-de-la-luna'
export type AiDifficulty = 'easy' | 'normal' | 'hard' | 'master'
export type UiTextScale = 'normal' | 'large' | 'xlarge'
export type HintDelay = 'instant' | 'normal' | 'calm' | 'never'
export const HINT_DELAY_MS: Readonly<Record<HintDelay, number>> = { instant: 0, normal: 450, calm: 1100, never: 0 }
/** Rival espejo (2.7): valor de `opponentDeckId` que pide jugar contra tu propio mazo. */
export const MIRROR_RIVAL = 'espejo'

/** Rival tapado (G26): se sortea como «al azar», pero no se enseña hasta que juega su primer turno. */
export const HIDDEN_RIVAL = 'tapado'

export const DIFFICULTY_OPTIONS: readonly { value: AiDifficulty; label: string; hint: string }[] = [
  { value: 'easy', label: 'Fácil', hint: 'Pelea en el tablero, pero no remata tu Nexo. Ideal para aprender.' },
  { value: 'normal', label: 'Normal', hint: 'Juega bien lo que tiene a la vista, pero no mira más allá. Remata si le dejas.' },
  { value: 'hard', label: 'Difícil', hint: 'Planea el turno entero, protege a los suyos y mide tus amenazas.' },
  { value: 'master', label: 'Maestro', hint: 'Además imagina tu respuesta antes de decidirse. El rival más duro.' },
]

export type RivalPersonality = 'auto' | 'aggressive' | 'guarded' | 'opportunist'
/** Mejora 77: atajos de la batalla que el jugador puede cambiar. */
export type BindableAction = 'endTurn' | 'tuckHand' | 'overview' | 'inspect'
export const DEFAULT_KEY_BINDINGS: Readonly<Record<BindableAction, string>> = { endTurn: 'e', tuckHand: 'h', overview: 'j', inspect: 'i' }
/** Teclas fijas de la batalla (cámara, crónica, Nexo, cursor): no se pueden reasignar. */
export const RESERVED_KEYS: ReadonlySet<string> = new Set(['n', 'c', 'z', 'v', '1', '2', '3', '4', '5', '6', '7', '8', '9'])

/** V96 · multiplicador de partículas y temblor de cámara: alta, media o baja. */
export type EffectsIntensity = 1 | 0.6 | 0.3

export interface PreferencesState {
  masterVolume: number
  musicVolume: number
  effectsVolume: number
  muted: boolean
  /** G42: aplasta los golpes y sube lo flojo; siempre, solo de noche o nunca. */
  nightSound: NightSound
  /** G43: el puntero cambia con el pueblo que llevas. */
  factionCursor: boolean
  /** G49 · el mando vibra con los golpes al Nexo. */
  padRumble: boolean
  reducedMotion: boolean
  /** Quita los destellos de pantalla de los golpes sin apagar el resto de efectos (V97). */
  reduceFlashes: boolean
  /** Narrador en texto al empezar y en los giros de la partida (mejora 113). */
  narrator: boolean
  /** Modo cine (V99): la interfaz se atenúa sola mientras juega el rival. */
  cinemaRivalTurn: boolean
  nexusWarning: 'off' | 'subtle' | 'pulse'
  aiDelayMs: number
  aiDifficulty: AiDifficulty
  /** Mejora 24: carácter del rival; `auto` usa el de su facción. */
  rivalPersonality: RivalPersonality
  /** 2.5: la IA tiene en cuenta cómo sueles jugar (solo en Difícil y Maestro). */
  aiLearns: boolean
  /** 2.6: la dificultad sube o baja un peldaño según tus últimas partidas. */
  dynamicDifficulty: boolean
  /** Reglas opcionales de la escaramuza; vacío, el juego de siempre. */
  optionalRules: readonly OptionalRuleId[]
  keyBindings: Readonly<Record<BindableAction, string>>
  selectedDeckId: string
  /**
   * Mazo del rival en las escaramuzas contra la IA. 'random' conserva el
   * comportamiento de siempre (lo elige la semilla entre las otras cinco
   * facciones); cualquier otro valor fija contra quién quieres pelear.
   */
  opponentDeckId: string
  /**
   * Comandante elegido para cada mazo, por id de mazo. Cada facción tiene dos
   * líderes y la pasiva cambia cómo se juega la misma lista de cartas; sin
   * esto no habría forma de usar los alternativos. Los mazos que no aparezcan
   * usan el comandante de siempre.
   */
  commanderByDeck: Readonly<Record<string, string>>
  graphicsQuality: GraphicsQuality
  /** Diagnóstico local de la batalla: FPS y carga WebGL, desactivado por defecto. */
  showPerfTelemetry: boolean
  /** Escenario 3D de la batalla. */
  scenario: ScenarioId
  /** Multiplicador de velocidad de las animaciones de partida (1 = normal). */
  animationSpeed: 1 | 1.5 | 2
  /**
   * Cuánto se detiene la partida para enseñar lo que ocurre: cartas lanzadas
   * en grande y golpes a cámara lenta. Va aparte de `animationSpeed` porque
   * decide QUÉ se presenta, no solo a qué velocidad corre.
   */
  presentationPace: PresentationPace
  /**
   * Sustituye el verde de "casilla de despliegue" por ámbar. El rojo de
   * "casilla amenazada" (una unidad rival ya la alcanza) puede aparecer en
   * el tablero a la vez que el verde de despliegue, en casillas distintas
   * pero visibles juntas — justo el par rojo/verde más difícil de
   * distinguir para el daltonismo más común (deuteranopia/protanopia). El
   * resto de colores del tablero (azul de mover, dorado de objetivo) ya no
   * chocan entre sí.
   */
  colorblindMode: boolean
  /** Escala del texto sobre las cartas del tablero (nombre, ATQ/VID, estados). 1 = tamaño original. */
  boardTextScale: 1 | 1.2 | 1.4
  /** Alto contraste en las fichas: cifras y nombres sobre fondo negro opaco con borde marcado (mejora 10). */
  highContrastPieces: boolean
  /** Mejora 82: la carta de la mano bajo el ratón crece mucho más para leerla. */
  largeHand: boolean
  /** V96: intensidad de efectos (partículas y temblor de cámara), aparte de la calidad gráfica. */
  effectsIntensity: EffectsIntensity
  /**
   * Avisar al ceder el turno si quedan acciones sin usar (unidades sin mover,
   * cartas jugables, la fuente de Esencia del turno sin jugar). Pide una
   * segunda pulsación; quien juega rápido y sabe lo que hace puede apagarlo.
   */
  confirmEndTurn: boolean
  /** Presentación en vídeo al abrir el juego por la portada, una vez por visita. */
  openingCinematic: boolean
  /** Nieve, luces, faroles y hogueras en las fiestas del calendario (G34). */
  festivals: boolean
  /** F63: tamaño de texto global en toda la interfaz. */
  uiTextScale: UiTextScale
  /** F67: alto contraste en toda la interfaz. */
  uiHighContrast: boolean
  /** F65: invierte los paneles laterales en batalla para zurdos. */
  leftHanded: boolean
  /** F66: agranda el marcador de casilla sobre el tablero 3D. */
  largeBoardCursor: boolean
  /** F68: multiplicador de sensibilidad al girar o acercar la cámara. */
  cameraSensitivity: number
  /** Cuánto se espera antes de enseñar una ayuda emergente (F70). */
  hintDelay: HintDelay
  /** F69: invierte el sentido del giro horizontal de la cámara. */
  invertCameraOrbit: boolean
  /** F64: subtítulos discretos en pantalla para señales sonoras tácticas. */
  soundCaptions: boolean
  /** F53: limita partículas y tasa de refresco para ahorrar batería. */
  batterySaver: boolean
  /** F21: lanza automáticamente un hechizo si solo tiene un blanco válido. */
  autoSingleTarget: boolean
  /** F27: palabras clave vistas al menos una vez en partida. */
  seenKeywords: readonly string[]
  /** F79: cartas marcadas como favoritas en Galería o Álbum. */
  favoriteCards: readonly string[]
  /** F72: mazos marcados como favoritos en el selector. */
  favoriteDecks: readonly string[]
  /** F73: notas personales por id de mazo. */
  deckNotes: Readonly<Record<string, string>>
  /** F85: facciones con las que ya lograste al menos una victoria. */
  firstWinFactions: readonly string[]
  setVolume: (channel: 'masterVolume' | 'musicVolume' | 'effectsVolume', value: number) => void
  setMuted: (muted: boolean) => void
  setNightSound: (choice: NightSound) => void
  setFactionCursor: (on: boolean) => void
  setPadRumble: (on: boolean) => void
  setReducedMotion: (reduced: boolean) => void
  setReduceFlashes: (reduce: boolean) => void
  setNarrator: (on: boolean) => void
  setCinemaRivalTurn: (cinema: boolean) => void
  setNexusWarning: (value: 'off' | 'subtle' | 'pulse') => void
  setAiDelay: (delay: number) => void
  setAiDifficulty: (difficulty: AiDifficulty) => void
  setRivalPersonality: (personality: RivalPersonality) => void
  setAiLearns: (enabled: boolean) => void
  setDynamicDifficulty: (enabled: boolean) => void
  setOptionalRule: (rule: OptionalRuleId, enabled: boolean) => void
  clearOptionalRules: () => void
  /** Asigna una letra a una acción; devuelve false si la letra está reservada o ya en uso. */
  setKeyBinding: (action: BindableAction, key: string) => boolean
  resetKeyBindings: () => void
  setSelectedDeck: (deckId: string) => void
  setOpponentDeck: (deckId: string) => void
  setCommander: (deckId: string, commanderId: string) => void
  setGraphicsQuality: (quality: GraphicsQuality) => void
  setShowPerfTelemetry: (enabled: boolean) => void
  setScenario: (scenario: ScenarioId) => void
  setAnimationSpeed: (speed: 1 | 1.5 | 2) => void
  setPresentationPace: (pace: PresentationPace) => void
  setColorblindMode: (enabled: boolean) => void
  setBoardTextScale: (scale: 1 | 1.2 | 1.4) => void
  setHighContrastPieces: (enabled: boolean) => void
  setLargeHand: (largeHand: boolean) => void
  setEffectsIntensity: (intensity: EffectsIntensity) => void
  setConfirmEndTurn: (enabled: boolean) => void
  setOpeningCinematic: (enabled: boolean) => void
  setFestivals: (enabled: boolean) => void
  setUiTextScale: (scale: UiTextScale) => void
  setUiHighContrast: (enabled: boolean) => void
  setLeftHanded: (enabled: boolean) => void
  setLargeBoardCursor: (enabled: boolean) => void
  setCameraSensitivity: (value: number) => void
  setHintDelay: (value: HintDelay) => void
  setInvertCameraOrbit: (enabled: boolean) => void
  setSoundCaptions: (enabled: boolean) => void
  setBatterySaver: (enabled: boolean) => void
  setAutoSingleTarget: (enabled: boolean) => void
  markSeenKeywords: (keywords: readonly string[]) => void
  toggleFavoriteCard: (cardId: string) => void
  toggleFavoriteDeck: (deckId: string) => void
  setDeckNote: (deckId: string, note: string) => void
  markFactionFirstWin: (factionId: string) => void
  reset: () => void
}

const defaults = {
  masterVolume: 0.75,
  musicVolume: 0.35,
  effectsVolume: 0.7,
  muted: false,
  nightSound: 'off' as NightSound,
  factionCursor: true,
  padRumble: true,
  reducedMotion: false,
  reduceFlashes: false,
  narrator: true,
  cinemaRivalTurn: false,
  nexusWarning: 'subtle' as const,
  aiDelayMs: 520,
  aiDifficulty: 'normal' as AiDifficulty,
  rivalPersonality: 'auto' as RivalPersonality,
  aiLearns: true,
  dynamicDifficulty: false,
  optionalRules: [] as readonly OptionalRuleId[],
  keyBindings: DEFAULT_KEY_BINDINGS,
  selectedDeckId: 'furia-caldera',
  opponentDeckId: 'random',
  commanderByDeck: {} as Readonly<Record<string, string>>,
  graphicsQuality: 'medium' as GraphicsQuality,
  showPerfTelemetry: false,
  scenario: 'auto' as ScenarioId,
  animationSpeed: 1 as const,
  presentationPace: 'cinematic' as PresentationPace,
  colorblindMode: false,
  boardTextScale: 1 as const,
  highContrastPieces: false,
  largeHand: false,
  effectsIntensity: 1 as EffectsIntensity,
  confirmEndTurn: true,
  openingCinematic: true,
  festivals: true,
  uiTextScale: 'normal' as UiTextScale,
  uiHighContrast: false,
  leftHanded: false,
  largeBoardCursor: false,
  cameraSensitivity: 1,
  hintDelay: 'normal' as HintDelay,
  invertCameraOrbit: false,
  soundCaptions: false,
  batterySaver: false,
  autoSingleTarget: false,
  seenKeywords: [] as readonly string[],
  favoriteCards: [] as readonly string[],
  favoriteDecks: [] as readonly string[],
  deckNotes: {} as Readonly<Record<string, string>>,
  firstWinFactions: [] as readonly string[],
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaults,
      setVolume: (channel, value) => set({ [channel]: Math.max(0, Math.min(1, value)) }),
      setMuted: (muted) => set({ muted }),
      setNightSound: (nightSound) => set({ nightSound }),
      setFactionCursor: (factionCursor) => set({ factionCursor }),
      setPadRumble: (padRumble) => set({ padRumble }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setReduceFlashes: (reduceFlashes) => set({ reduceFlashes }),
      setNarrator: (narrator) => set({ narrator }),
      setCinemaRivalTurn: (cinemaRivalTurn) => set({ cinemaRivalTurn }),
      setNexusWarning: (nexusWarning) => set({ nexusWarning }),
      setAiDelay: (aiDelayMs) => set({ aiDelayMs }),
      setAiDifficulty: (aiDifficulty) => set({ aiDifficulty }),
      setRivalPersonality: (rivalPersonality) => set({ rivalPersonality }),
      setAiLearns: (aiLearns) => set({ aiLearns }),
      setDynamicDifficulty: (dynamicDifficulty) => set({ dynamicDifficulty }),
      // Siempre en el orden del catálogo, para poder comparar dos listas sin más.
      setOptionalRule: (rule, enabled) => set((state) => ({ optionalRules: OPTIONAL_RULE_IDS.filter((id) => id === rule ? enabled : state.optionalRules.includes(id)) })),
      clearOptionalRules: () => set({ optionalRules: [] }),
      setKeyBinding: (action, key) => {
        const letter = key.toLowerCase()
        const current = usePreferences.getState().keyBindings
        const taken = Object.entries(current).some(([other, bound]) => other !== action && bound === letter)
        if (!/^[a-z]$/.test(letter) || RESERVED_KEYS.has(letter) || taken) return false
        set({ keyBindings: { ...current, [action]: letter } })
        return true
      },
      resetKeyBindings: () => set({ keyBindings: DEFAULT_KEY_BINDINGS }),
      setSelectedDeck: (selectedDeckId) => set({ selectedDeckId }),
      setOpponentDeck: (opponentDeckId) => set({ opponentDeckId }),
      setCommander: (deckId, commanderId) =>
        set((state) => ({ commanderByDeck: { ...state.commanderByDeck, [deckId]: commanderId } })),
      setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
      setShowPerfTelemetry: (showPerfTelemetry) => set({ showPerfTelemetry }),
      setScenario: (scenario) => set({ scenario }),
      setAnimationSpeed: (animationSpeed) => set({ animationSpeed }),
      setPresentationPace: (presentationPace) => set({ presentationPace }),
      setColorblindMode: (colorblindMode) => set({ colorblindMode }),
      setBoardTextScale: (boardTextScale) => set({ boardTextScale }),
      setHighContrastPieces: (highContrastPieces) => set({ highContrastPieces }),
      setLargeHand: (largeHand) => set({ largeHand }),
      setEffectsIntensity: (effectsIntensity) => set({ effectsIntensity }),
      setConfirmEndTurn: (confirmEndTurn) => set({ confirmEndTurn }),
      setOpeningCinematic: (openingCinematic) => set({ openingCinematic }),
      setFestivals: (festivals) => set({ festivals }),
      setUiTextScale: (uiTextScale) => set({ uiTextScale }),
      setUiHighContrast: (uiHighContrast) => set({ uiHighContrast }),
      setLeftHanded: (leftHanded) => set({ leftHanded }),
      setLargeBoardCursor: (largeBoardCursor) => set({ largeBoardCursor }),
      setHintDelay: (hintDelay) => set({ hintDelay }),
      setCameraSensitivity: (cameraSensitivity) => set({ cameraSensitivity: Math.max(0.5, Math.min(2, cameraSensitivity)) }),
      setInvertCameraOrbit: (invertCameraOrbit) => set({ invertCameraOrbit }),
      setSoundCaptions: (soundCaptions) => set({ soundCaptions }),
      setBatterySaver: (batterySaver) => set({ batterySaver }),
      setAutoSingleTarget: (autoSingleTarget) => set({ autoSingleTarget }),
      markSeenKeywords: (keywords) =>
        set((state) => {
          const next = new Set(state.seenKeywords)
          let changed = false
          for (const kw of keywords) {
            if (!next.has(kw)) {
              next.add(kw)
              changed = true
            }
          }
          return changed ? { seenKeywords: [...next] } : state
        }),
      toggleFavoriteCard: (cardId) =>
        set((state) => ({
          favoriteCards: state.favoriteCards.includes(cardId)
            ? state.favoriteCards.filter((id) => id !== cardId)
            : [...state.favoriteCards, cardId],
        })),
      toggleFavoriteDeck: (deckId) =>
        set((state) => ({
          favoriteDecks: state.favoriteDecks.includes(deckId)
            ? state.favoriteDecks.filter((id) => id !== deckId)
            : [...state.favoriteDecks, deckId],
        })),
      setDeckNote: (deckId, note) =>
        set((state) => ({ deckNotes: { ...state.deckNotes, [deckId]: note } })),
      markFactionFirstWin: (factionId) =>
        set((state) => (
          state.firstWinFactions.includes(factionId)
            ? state
            : { firstWinFactions: [...state.firstWinFactions, factionId] }
        )),
      // «Restaurar valores» devuelve los ajustes, no borra lo que el jugador ha
      // ido guardando: favoritas, notas, palabras aprendidas y conquistas.
      reset: () => set(({ seenKeywords, favoriteCards, favoriteDecks, deckNotes, firstWinFactions }) =>
        ({ ...defaults, seenKeywords, favoriteCards, favoriteDecks, deckNotes, firstWinFactions })),
    }),
    {
      name: 'cronicas-nexo-preferences',
      version: 9,
      migrate: (persisted) => {
        const saved = { ...defaults, ...(persisted as Partial<PreferencesState>) }
        return { ...saved, optionalRules: (saved.optionalRules ?? []).filter(isOptionalRule) }
      },
    },
  ),
)
