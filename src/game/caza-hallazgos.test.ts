import { expect, it } from 'vitest'
import { endTurn, field, get, unit } from './cardTestKit'
import { healthOverPrinted } from './pieceText'

it.fails('Hidra de Lerna · el +2/+2 de Metamorfosis también eleva la Vida máxima', () => {
  const hydra = unit('h', 'hidra-de-lerna', 'player', 3, 5, { currentHealth: 6 })
  const after = get(endTurn(field({ faction: 'olimpo', board: [hydra] })), 'h')
  expect(after.currentHealth).toBe(8)
  expect(healthOverPrinted(after)).toBe(2)
})

it.fails('Pegaso de Corinto · la constelación tiene cinco de Vida máxima', () => {
  const horse = unit('p', 'pegaso-de-corinto', 'player', 3, 5)
  const after = get(endTurn(field({ faction: 'olimpo', board: [horse], player: { hybris: 8 } })), 'p')
  expect(after.currentHealth).toBe(5)
  expect(healthOverPrinted(after)).toBe(1)
})
