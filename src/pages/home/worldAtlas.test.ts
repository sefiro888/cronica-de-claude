import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, PLAYABLE_FACTIONS } from '../../game'
import { WORLD_CHAPTERS, WORLD_CREATURES } from './worldAtlas'

// Alba y Grillete entraron en el juego sin aparecer en la portada: el atlas
// se escribe a mano y nada avisaba de que faltaban.
describe('atlas de la portada', () => {
  it('coloca a cada facción jugable una sola vez', () => {
    const placed = WORLD_CHAPTERS.flatMap((chapter) => [...chapter.factions]).sort()
    expect(placed).toEqual(PLAYABLE_FACTIONS.map(({ id }) => id).sort())
  })

  it('la representa con una criatura suya que existe', () => {
    for (const { id } of PLAYABLE_FACTIONS) expect(CARD_BY_ID[WORLD_CREATURES[id]]?.faction, id).toBe(id)
  })

  it('tiene su recorte para la portada', () => {
    for (const { id } of PLAYABLE_FACTIONS) expect(existsSync(`public/assets/territorios/${id}.webp`), id).toBe(true)
  })
})
