import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALLY_ACTION_LIMIT, ALLY_MANA_LIMIT } from './deck-validation'
import { COMMANDERS, STARTER_DECKS } from './decks'
import { HEAD_START_TURNS, OPENING_HAND_SIZE } from './engine'
import { FACTION_BY_ID } from './factions'
import { OPTIONAL_RULES } from './optionalRules'
import { COVER_REDUCTION } from './terrain'

/**
 * La guía escrita se quedó dos veces atrás (decía cinco cartas de mano cuando
 * ya eran diez). Estas comparaciones hacen que un cambio de regla obligue a
 * tocar también GAME_RULES.md.
 */
const guide = readFileSync(join(process.cwd(), 'GAME_RULES.md'), 'utf8').replace(/\s+/g, ' ')
const WORDS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis']

describe('GAME_RULES.md dice lo mismo que el motor', () => {
  it('manos, ventaja de quien juega segundo y cobertura', () => {
    expect(guide).toContain(`Cada bando roba **${OPENING_HAND_SIZE} cartas**`)
    expect(guide).toContain('**5 cartas al finalizar el turno**')
    expect(guide).toContain('**como máximo 2 veces por bando**')
    expect(guide).toContain(`en cada uno de sus ${WORDS[HEAD_START_TURNS]} primeros turnos`)
    expect(guide).toContain(`recibe **${COVER_REDUCTION} de daño menos** de los ataques a distancia`)
  })

  it('el mazo: 50 cartas, 20 fuentes y los topes del pueblo aliado', () => {
    expect(guide).toContain('**50 cartas: 20 fuentes y 30 cartas de acción**')
    expect(guide).toContain(`como mucho ${ALLY_ACTION_LIMIT} cartas de acción y ${ALLY_MANA_LIMIT} fuentes suyas`)
  })

  it('están los 28 pueblos y sus comandantes, con la Vida que tienen', () => {
    const lines = readFileSync(join(process.cwd(), 'GAME_RULES.md'), 'utf8').split(/\r?\n/)
    for (const { faction } of STARTER_DECKS) {
      const line = lines.find((text) => text.startsWith(`| **${FACTION_BY_ID[faction]!.name}** |`)) ?? ''
      const leaders = COMMANDERS.filter((commander) => commander.faction === faction)
      expect(leaders.filter((leader) => !line.includes(`**${leader.name}, ${leader.title}** (${leader.nexusHealth})`)).map(({ id }) => id), faction).toEqual([])
    }
  })

  it('cada regla opcional aparece con su texto', () => {
    expect(OPTIONAL_RULES.filter(({ name, text }) => !guide.includes(`**${name}.** ${text}`)).map(({ id }) => id)).toEqual([])
  })
})
