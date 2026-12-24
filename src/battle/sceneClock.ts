import type { ScenarioId } from '../store/preferences'

/** Las cuatro luces que sabe dar el tablero. */
export type SceneLight = 'native' | 'dawn' | 'dusk' | 'moonlight'

/**
 * Bajo techo, bajo tierra o fuera del mundo: allí el reloj no entra y mandan
 * la lava, los hongos o las grietas.
 */
const SHELTERED: ReadonlySet<ScenarioId> = new Set(['caldera', 'puerta-profunda', 'caverna-micelio', 'cripta-plaga', 'umbral-vacio', 'foundry', 'laberinto-minotauros'])
/** De noche se oscurecen, pero sin luna: el dosel la tapa o el cielo pintado ya lleva su sol poniente. */
const MOONLESS: ReadonlySet<ScenarioId> = new Set(['grove', 'llanura-centauros', 'valle-colosos'])
export const showsMoon = (scenario: ScenarioId): boolean => !SHELTERED.has(scenario) && !MOONLESS.has(scenario)

const DAY_MS = 86_400_000
const dayOfYear = (now: Date): number => Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / DAY_MS)

/**
 * A qué hora sale y se pone el sol, con la latitud de la península (40° N) y
 * el reloj del ordenador. No pide la ubicación: para la luz de un tablero
 * sobra con acertar la media hora.
 */
export const daylight = (now: Date): { readonly rise: number; readonly set: number } => {
  const length = 12 + 2.95 * Math.sin((2 * Math.PI * (dayOfYear(now) - 81)) / 365)
  const winter = new Date(now.getFullYear(), 0, 1).getTimezoneOffset()
  const summerTime = winter - now.getTimezoneOffset() > 0 ? 1 : 0
  const noon = 13.25 + summerTime
  return { rise: noon - length / 2, set: noon + length / 2 }
}

/** G37 · la luz que toca a esta hora: amanecer, día, ocaso o noche de luna. */
export const lightAt = (now: Date, scenario?: ScenarioId): SceneLight => {
  if (scenario && SHELTERED.has(scenario)) return 'native'
  const hour = now.getHours() + now.getMinutes() / 60
  const { rise, set } = daylight(now)
  if (hour < rise - 0.6 || hour >= set + 0.7) return 'moonlight'
  if (hour < rise + 1.4) return 'dawn'
  return hour >= set - 1.3 ? 'dusk' : 'native'
}

const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)
const LUNATION = 29.530588853

/** Fase de la luna de esta noche: 0 nueva, 0,25 creciente, 0,5 llena, 0,75 menguante. */
export const moonPhase = (now: Date): number => {
  const age = ((now.getTime() - NEW_MOON) / DAY_MS / LUNATION) % 1
  return age < 0 ? age + 1 : age
}

/** En desarrollo, `?hora=7` enseña la mesa a otra hora sin tocar el reloj. */
export const sceneNow = (): Date => {
  const now = new Date()
  if (!import.meta.env.DEV) return now
  const asked = Number(new URLSearchParams(window.location.search).get('hora') ?? Number.NaN)
  if (Number.isFinite(asked)) now.setHours(Math.floor(asked), Math.round((asked % 1) * 60))
  return now
}
