import { describe, expect, it } from 'vitest'
import { inviteLink, invitedTo } from './invite'

describe('enlace de invitación', () => {
  it('lleva a la sala y se lee de vuelta', () => {
    const link = inviteLink('AB2CD', 'https://ejemplo.test')
    expect(link).toBe('https://ejemplo.test/multiplayer?sala=AB2CD')
    expect(invitedTo(new URL(link).search)).toBe('AB2CD')
  })

  it('acepta minúsculas y descarta lo que no es un código', () => {
    expect(invitedTo('?sala=ab2cd')).toBe('AB2CD')
    for (const search of ['', '?sala=', '?sala=AB', '?sala=AB<CD', '?sala=AAAAAAAAAAAA', '?otra=AB2CD']) expect(invitedTo(search)).toBeUndefined()
  })
})
