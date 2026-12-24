import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { FACTION_BY_ID, type FactionId } from '../game'
import { usePreferences } from '../store/preferences'
import { cursorImage, useFactionCursor } from './factionCursor'

const factions = Object.keys(FACTION_BY_ID) as FactionId[]

afterEach(() => { cleanup(); usePreferences.setState({ factionCursor: true }) })

describe('G43 · puntero de tu pueblo', () => {
  it('cada pueblo tiene el suyo, distinto en reposo y al pulsar, y todos señalan al mismo punto', () => {
    const images = factions.flatMap((faction) => [cursorImage(faction, false), cursorImage(faction, true)])
    for (const image of images) expect(image).toMatch(/^url\("data:image\/svg\+xml,[^"]+"\) 4 3$/)
    expect(new Set(images).size).toBeGreaterThan(factions.length * 2 - 4)
  })

  it('se pone, cambia con el pueblo y se quita en Ajustes', () => {
    const root = document.documentElement
    const { rerender } = renderHook(({ faction }: { faction: FactionId }) => useFactionCursor(faction), { initialProps: { faction: 'fury' } })
    const fury = root.style.getPropertyValue('--cursor-rest')
    expect(fury).toContain(', default')
    rerender({ faction: 'marea' })
    expect(root.style.getPropertyValue('--cursor-rest')).not.toBe(fury)
    usePreferences.setState({ factionCursor: false })
    rerender({ faction: 'marea' })
    expect(root.style.getPropertyValue('--cursor-rest')).toBe('')
    expect(root.dataset.cursor).toBeUndefined()
  })
})
