import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COMMANDERS } from '../game'
import { COMMANDERS_WITHOUT_FULL_ART, commanderFace, commanderPortrait } from './commanderArt'

const onDisk = (url: string): boolean => existsSync(`public${url.slice(url.indexOf('/assets/'))}`)

describe('retratos de los comandantes', () => {
  it.each(COMMANDERS.map((commander) => [commander.name, commander] as const))('%s tiene retrato grande y cara', (_, commander) => {
    expect(onDisk(commanderPortrait(commander))).toBe(true)
    expect(onDisk(commanderFace(commander))).toBe(true)
  })

  it('solo se saltan la lámina completa los que de verdad no la tienen', () => {
    for (const id of COMMANDERS_WITHOUT_FULL_ART) expect(existsSync(`public/assets/cards/art-full/${id}.webp`), id).toBe(false)
  })
})
