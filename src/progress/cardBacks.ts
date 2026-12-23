import { SEASONS, seasonRewardId, type SeasonKind } from './seasons'

/** Mejora 112 · dorsos: el de tu facción, el del Nexo y uno por estación del año. */
export interface CardBack {
  readonly id: string
  readonly name: string
  readonly image: string
  /** Marca de la colección que lo desbloquea; sin ella, siempre disponible. */
  readonly mark?: string
  readonly season?: SeasonKind
}

export const CARD_BACKS: readonly CardBack[] = [
  { id: 'nexo', name: 'Nexo', image: '/assets/interface/dorso-nexo-v1.webp' },
  ...(Object.keys(SEASONS) as SeasonKind[]).map((season): CardBack => ({
    id: season, name: SEASONS[season].name, image: `/assets/interface/dorso-${season}-v1.webp`, mark: seasonRewardId(season, 'dorso'), season,
  })),
]

/** El dorso elegido, si sigue desbloqueado. Sin elección, cada mazo lleva el de su facción. */
export const activeBack = (backId: string | undefined, claimed: readonly string[]): CardBack | undefined =>
  CARD_BACKS.find((back) => back.id === backId && (!back.mark || claimed.includes(back.mark)))
