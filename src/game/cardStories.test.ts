import { describe, expect, it } from 'vitest'
import { CARD_BY_ID } from './index'
import { CARD_STORIES } from './cardStories'

describe('historias por carta', () => {
  it('cada historia es de una carta que existe y no repite su frase de ambientación', () => {
    for (const [id, story] of Object.entries(CARD_STORIES)) {
      const card = CARD_BY_ID[id]
      expect(card, id).toBeDefined()
      expect(story.length, id).toBeGreaterThan(60)
      expect(story, id).not.toBe((card as { flavor?: string }).flavor)
    }
  })

  it('todas las míticas tienen historia', () => {
    const mythics = Object.values(CARD_BY_ID).filter((card) => (card as { rarity?: string }).rarity === 'mythic').map((card) => card.id)
    expect(mythics.filter((id) => !CARD_STORIES[id])).toEqual([])
  })
})

describe('desbloqueo de la historia', () => {
  it('se abre al jugar la carta tres partidas', async () => {
    const { cardStoryState } = await import('./cardStories')
    expect(cardStoryState('dragon-caldera', 0)).toEqual({ status: 'locked', remaining: 3 })
    expect(cardStoryState('dragon-caldera', 2)).toEqual({ status: 'locked', remaining: 1 })
    expect(cardStoryState('dragon-caldera', 3)?.status).toBe('unlocked')
    expect(cardStoryState('carta-que-no-existe', 9)).toBeUndefined()
  })
})

describe('historias de comandante', () => {
  it('cada comandante tiene la suya', async () => {
    const { COMMANDER_STORIES } = await import('./cardStories')
    const { COMMANDERS } = await import('./index')
    expect(COMMANDERS.filter((commander) => !COMMANDER_STORIES[commander.id]).map((commander) => commander.id)).toEqual([])
    expect(Object.keys(COMMANDER_STORIES).filter((id) => !COMMANDERS.some((commander) => commander.id === id))).toEqual([])
  })
})
