import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PresentationPace } from '../battle/presentation'

export type GraphicsQuality = 'low' | 'medium' | 'high'
/**
 * 'auto' no es un escenario: es «el que le pegue a mi facción», y lo resuelve
 * `resolveScenario`. Vive aquí y no como un ajuste aparte para que el selector
 * siga siendo una sola lista.
 */
export type ScenarioId = 'auto' | 'aether-citadel' | 'sanctuary' | 'caldera' | 'duna' | 'fimbul' | 'grove' | 'shore' | 'puerto-corsarios' | 'puerta-profunda' | 'caverna-micelio' | 'foundry' | 'jade-court' | 'wheel-ghat' | 'solar-court' | 'bestiary-ravine'
  | 'bastion-alba' | 'acropolis-olimpo' | 'baluarte-tercios' | 'umbral-vacio' | 'cripta-plaga' | 'desguace-goblin' | 'lago-kalevala' | 'valle-colosos'
  | 'llanura-centauros' | 'laberinto-minotauros' | 'bastion-orcos'
export type AiDifficulty = 'easy' | 'normal' | 'hard'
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
  reducedMotion: boolean
  /** Quita los destellos de pantalla de los golpes sin apagar el resto de efectos (V97). */
  reduceFlashes: boolean
  /** Modo cine (V99): la interfaz se atenúa sola mientras juega el rival. */
  cinemaRivalTurn: boolean
  nexusWarning: 'off' | 'subtle' | 'pulse'
  aiDelayMs: number
  aiDifficulty: AiDifficulty
  /** Mejora 24: carácter del rival; `auto` usa el de su facción. */
  rivalPersonality: RivalPersonality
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
  setVolume: (channel: 'masterVolume' | 'musicVolume' | 'effectsVolume', value: number) => void
  setMuted: (muted: boolean) => void
  setReducedMotion: (reduced: boolean) => void
  setReduceFlashes: (reduce: boolean) => void
  setCinemaRivalTurn: (cinema: boolean) => void
  setNexusWarning: (value: 'off' | 'subtle' | 'pulse') => void
  setAiDelay: (delay: number) => void
  setAiDifficulty: (difficulty: AiDifficulty) => void
  setRivalPersonality: (personality: RivalPersonality) => void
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
  reset: () => void
}

const defaults = {
  masterVolume: 0.75,
  musicVolume: 0.35,
  effectsVolume: 0.7,
  muted: false,
  reducedMotion: false,
  reduceFlashes: false,
  cinemaRivalTurn: false,
  nexusWarning: 'subtle' as const,
  aiDelayMs: 520,
  aiDifficulty: 'normal' as AiDifficulty,
  rivalPersonality: 'auto' as RivalPersonality,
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
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaults,
      setVolume: (channel, value) => set({ [channel]: Math.max(0, Math.min(1, value)) }),
      setMuted: (muted) => set({ muted }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setReduceFlashes: (reduceFlashes) => set({ reduceFlashes }),
      setCinemaRivalTurn: (cinemaRivalTurn) => set({ cinemaRivalTurn }),
      setNexusWarning: (nexusWarning) => set({ nexusWarning }),
      setAiDelay: (aiDelayMs) => set({ aiDelayMs }),
      setAiDifficulty: (aiDifficulty) => set({ aiDifficulty }),
      setRivalPersonality: (rivalPersonality) => set({ rivalPersonality }),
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
      reset: () => set(defaults),
    }),
    {
      name: 'cronicas-nexo-preferences',
      version: 7,
      migrate: (persisted) => ({ ...defaults, ...(persisted as Partial<PreferencesState>) }),
    },
  ),
)
