import { create } from 'zustand'
import type { SceneId } from '../battle/scenarioEnvironments'

/** G41 · el lugar que se está escuchando sin jugar. No se guarda: al volver a abrir el juego, silencio. */
interface ListeningState {
  readonly scene?: SceneId
  /** Cuándo se apaga solo (reloj del sistema), o nada para que siga. */
  readonly until?: number
  readonly minutes: number
  listen: (scene: SceneId) => void
  /** Minutos hasta apagarse; 0, sin límite. */
  sleepIn: (minutes: number, now: number) => void
  stop: () => void
}

export const SLEEP_MINUTES = [0, 15, 30, 60] as const

export const useListening = create<ListeningState>()((set) => ({
  minutes: 0,
  listen: (scene) => set({ scene }),
  sleepIn: (minutes, now) => set({ minutes, until: minutes ? now + minutes * 60_000 : undefined }),
  stop: () => set({ scene: undefined, until: undefined, minutes: 0 }),
}))
