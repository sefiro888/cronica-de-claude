import type { FactionId } from '../game'

/** Medallón de Esencia de cada facción (sin `withBase`: lo pone quien lo pinta). */
export const essenceArt = (faction: FactionId): string => `/assets/essences/${faction}.webp`

/** El mismo medallón a 560 px, para cuando es el protagonista de la pantalla. */
export const essenceArtLarge = (faction: FactionId): string => `/assets/essences/grande/${faction}.webp`
