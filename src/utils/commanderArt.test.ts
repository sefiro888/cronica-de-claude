import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COMMANDERS } from '../game'
import { commanderFace, commanderPortrait } from './commanderArt'

const onDisk = (url: string): boolean => existsSync(`public${url.slice(url.indexOf('/assets/'))}`)

describe('retratos de los comandantes', () => {
  it.each(COMMANDERS.map((commander) => [commander.name, commander] as const))('%s tiene retrato grande y cara', (_, commander) => {
    expect(onDisk(commanderPortrait(commander))).toBe(true)
    expect(onDisk(commanderFace(commander))).toBe(true)
  })
})
