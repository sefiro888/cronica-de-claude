import type { AiDifficulty } from '../store/preferences'

/** F82 · medallas por escenario: ganar en él, dominarlo y dominarlo contra un rival serio. */
export type Medal = 'bronce' | 'plata' | 'oro'

export interface ScenarioMastery {
  readonly wins: number
  /** Victorias en Difícil o Maestro. */
  readonly hardWins: number
}

export const MEDAL_LABELS: Readonly<Record<Medal, string>> = { bronce: 'Medalla de bronce', plata: 'Medalla de plata', oro: 'Medalla de oro' }

export const medalFor = (mastery: ScenarioMastery | undefined): Medal | undefined => {
  if (!mastery || mastery.wins < 1) return undefined
  if (mastery.wins >= 3 && mastery.hardWins >= 1) return 'oro'
  return mastery.wins >= 3 ? 'plata' : 'bronce'
}

/** Qué falta para la siguiente medalla, en una frase. */
export const nextMedalHint = (mastery: ScenarioMastery | undefined): string | undefined => {
  const wins = mastery?.wins ?? 0
  if (wins < 1) return 'Gana aquí una partida para la medalla de bronce.'
  if (wins < 3) return `${3 - wins === 1 ? 'Te falta 1 victoria' : 'Te faltan 2 victorias'} aquí para la medalla de plata.`
  return mastery!.hardWins < 1 ? 'Gana aquí en Difícil o Maestro para la medalla de oro.' : undefined
}

export const countsAsHard = (difficulty: AiDifficulty | undefined): boolean => difficulty === 'hard' || difficulty === 'master'
