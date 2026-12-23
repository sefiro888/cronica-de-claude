import { create } from 'zustand'

/**
 * F31 · la puerta entre el menú y la batalla. `holding` avisa a la batalla de
 * que todavía está tapada: el cara a cara espera a que se abra para no gastar
 * su entrada a oscuras. `ready` lo pone la batalla cuando ya puede enseñarse.
 */
interface ThresholdState {
  readonly holding: boolean
  readonly ready: boolean
}

export const useThreshold = create<ThresholdState>()(() => ({ holding: false, ready: false }))
