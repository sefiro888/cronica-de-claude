import { beforeEach, describe, expect, it } from 'vitest'
import { COMMANDERS, STARTER_DECKS, createMatch } from '../game'
import { useCollection } from '../store/collection'
import { PROFILE_TITLES, SEASON_TITLES } from '../store/profile'
import { useRecords, type MatchRecord } from '../store/records'
import { CARD_BACKS } from './cardBacks'
import { COMMANDER_VOICES, VOICE_STEPS, unlockedVoices } from './commanderVoices'
import { NO_FALLEN, countFallen } from './fallen'
import { FEATS, featFor } from './feats'
import { medalFor, nextMedalHint } from './medals'
import { missionsOf } from './missions'
import { narrationFor, narrationLine, openingLine } from './narrator'
import { SEASONS, seasonAt } from './seasons'
import { seedFromHistory, useProgress } from './store'
import { TITLE_STORIES } from './titleStories'
import { summarizeWeek } from './week'

const NOW = new Date(2026, 11, 23, 12)
const record = (extra: Partial<MatchRecord> = {}): MatchRecord => ({
  id: 'p1', finishedAt: NOW.getTime() - 60_000, deckId: 'furia-caldera', deckName: 'Furia', commanderName: 'Kaela', opponentDeckName: 'Marea',
  won: true, turns: 9, seconds: 600, damageDealt: 36, seed: 5, mode: 'ai', scenario: 'caldera', difficulty: 'normal', nexusLeft: 26, cardsPlayed: 14, losses: 0, kills: 11, ...extra,
})

describe('temporadas', () => {
  it('siguen las estaciones y el invierno no se parte en Año Nuevo', () => {
    expect(seasonAt(new Date(2026, 11, 1)).id).toBe('invierno-2026')
    expect(seasonAt(new Date(2027, 1, 28)).id).toBe('invierno-2026')
    expect(seasonAt(new Date(2027, 2, 1)).id).toBe('primavera-2027')
    expect(seasonAt(new Date(2027, 5, 1)).id).toBe('verano-2027')
    expect(seasonAt(new Date(2027, 8, 1)).id).toBe('otono-2027')
    expect(seasonAt(NOW).daysLeft).toBe(68)
  })
  it('cada una trae su dorso', () => {
    for (const kind of Object.keys(SEASONS)) expect(CARD_BACKS.some((back) => back.id === kind), kind).toBe(true)
  })
})

describe('misiones del día', () => {
  it('son tres, distintas, fijas durante el día y nunca nacen cumplidas', () => {
    for (let offset = 0; offset < 60; offset += 1) {
      const day = new Date(2026, 11, 1 + offset, 9)
      const missions = missionsOf([], day)
      expect(missions).toHaveLength(3)
      expect(new Set(missions.map((mission) => mission.id)).size).toBe(3)
      expect(missions.map((mission) => mission.shards)).toEqual([10, 20, 30])
      expect(missions.every((mission) => !mission.done)).toBe(true)
      expect(missionsOf([], new Date(2026, 11, 1 + offset, 23, 59))).toEqual(missions)
    }
  })
  it('las partidas de ayer no cuentan hoy', () => {
    expect(missionsOf([record({ finishedAt: NOW.getTime() - 86_400_000 })], NOW).every((mission) => mission.progress === 0)).toBe(true)
  })
})

describe('desafíos y medallas', () => {
  it('la semilla decide el desafío y todos llegan a salir', () => {
    expect(featFor(903)).toBe(featFor(903))
    expect(new Set(Array.from({ length: 400 }, (_, seed) => featFor(seed).id)).size).toBe(FEATS.length)
  })
  it('una partida antigua, sin datos, no cumple desafíos de bajas ni de cartas', () => {
    const old = record({ losses: undefined, cardsPlayed: undefined, nexusLeft: undefined, kills: undefined })
    for (const id of ['intactos', 'pocas-bajas', 'austero', 'al-filo', 'nexo-firme', 'cazador']) expect(FEATS.find((feat) => feat.id === id)!.check(old), id).toBe(false)
  })
  it('la medalla crece con las victorias y el oro pide un rival serio', () => {
    expect(medalFor(undefined)).toBeUndefined()
    expect(medalFor({ wins: 1, hardWins: 0 })).toBe('bronce')
    expect(medalFor({ wins: 9, hardWins: 0 })).toBe('plata')
    expect(medalFor({ wins: 3, hardWins: 1 })).toBe('oro')
    expect(nextMedalHint({ wins: 3, hardWins: 1 })).toBeUndefined()
  })
})

describe('registro del progreso', () => {
  beforeEach(() => {
    useProgress.setState({ footprints: {}, scenarios: {}, conquests: {}, factionWins: {}, commanderWins: {}, featsDone: 0, paid: [], recent: [], seeded: true })
    useCollection.setState({ shards: 0, claimed: [] })
  })
  it('anota la victoria una vez y no vuelve a pagar las misiones del día', () => {
    useRecords.setState({ records: [record()] })
    useProgress.getState().settle(NOW)
    const first = useProgress.getState()
    expect(first.factionWins).toEqual({ fury: 1 })
    expect(first.commanderWins).toEqual({ 'kaela-corazon-caldera': 1 })
    expect(first.scenarios.caldera).toEqual({ wins: 1, hardWins: 0 })
    expect(first.recent.map((note) => note.kind)).toEqual(expect.arrayContaining(['medalla', 'conquista', 'sello']))
    const missions = first.recent.filter((note) => note.kind === 'mision').length
    expect(missions).toBeGreaterThan(0)
    const shards = useCollection.getState().shards
    // Una derrota después, el mismo día: ni medallas ni misiones repetidas.
    useRecords.setState({ records: [record({ id: 'p2', won: false, seed: 5, losses: 9, kills: 0, damageDealt: 0, cardsPlayed: 0, nexusLeft: 0 }), record()] })
    useProgress.getState().settle(NOW)
    expect(useProgress.getState().recent.filter((note) => note.kind === 'medalla' || note.kind === 'conquista' || note.kind === 'sello')).toEqual([])
    expect(useProgress.getState().factionWins).toEqual({ fury: 1 })
    expect(useCollection.getState().shards - shards).toBeLessThanOrEqual(30)
  })
  it('F43: la nota de rango sale solo la partida en que se sube, y la primera', () => {
    useProgress.setState({ factionWins: { fury: 5 }, conquests: { fury: {} } })
    useRecords.setState({ records: [record()] })
    useProgress.getState().settle(NOW)
    expect(useProgress.getState().recent[0]).toMatchObject({ kind: 'rango', title: 'Veterano', faction: 'fury' })
    useRecords.setState({ records: [record({ id: 'p2' }), record()] })
    useProgress.getState().settle(NOW)
    expect(useProgress.getState().recent.some((note) => note.kind === 'rango')).toBe(false)
  })
  it('entrega cada premio de temporada una sola vez', () => {
    useProgress.setState({ footprints: { 'invierno-2026': 7 } })
    useRecords.setState({ records: [record()] })
    useProgress.getState().settle(NOW)
    expect(useCollection.getState().claimed).toContain('temporada:invierno:titulo')
    useProgress.getState().settle(NOW)
    expect(useProgress.getState().recent.some((note) => note.kind === 'temporada' && note.title.startsWith('Título'))).toBe(false)
  })
  it('el historial de antes se cuenta de la partida más antigua a la más nueva', () => {
    const tally = seedFromHistory([record({ id: 'b', turns: 7 }), record({ id: 'a', turns: 15, finishedAt: 5 }), record({ id: 'c', mode: 'pvp' })], ['order'])
    expect(tally.factionWins).toEqual({ fury: 2 })
    expect(tally.conquests.fury).toMatchObject({ turns: 15, at: 5 })
    expect(tally.conquests.order).toEqual({})
  })
})

describe('semana', () => {
  it('reparte las partidas en sus días y elige la carta de los mejores golpes', () => {
    const week = summarizeWeek([record({ highlight: { cardId: 'dragon-caldera', amount: 9, turn: 4 } }), record({ id: 'viejo', finishedAt: NOW.getTime() - 9 * 86_400_000 })], NOW.getTime())
    expect(week.played).toBe(1)
    expect(week.days.map((day) => day.label).join('')).toBe('JVSDLMX')
    expect(week.days.at(-1)).toMatchObject({ played: 1, won: 1 })
    expect(week.star?.card.id).toBe('dragon-caldera')
  })
})

describe('voces, títulos y narrador', () => {
  it('cada comandante tiene tres frases propias que se abren con sus victorias', () => {
    for (const commander of COMMANDERS) {
      const voices = COMMANDER_VOICES[commander.id]
      expect(voices, commander.name).toHaveLength(3)
      expect(VOICE_STEPS.flatMap((step) => unlockedVoices(commander.id, 0, step.moment))).toEqual([])
      expect(VOICE_STEPS.flatMap((step) => unlockedVoices(commander.id, 6, step.moment))).toEqual([...voices!])
    }
    const all = COMMANDERS.flatMap((commander) => [...COMMANDER_VOICES[commander.id]!])
    expect(new Set(all).size).toBe(all.length)
  })
  it('todos los títulos cuentan su historia', () => {
    for (const title of [...PROFILE_TITLES, ...SEASON_TITLES]) expect(TITLE_STORIES[title.id], title.id).toBeTruthy()
  })
  it('cuenta cada giro una vez, el más grave primero, y calla al terminar', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7)
    const health = (player: number, ai: number, turn = 5, winner?: 'player') => ({ ...base, turn, ...(winner ? { winner } : {}), players: { player: { ...base.players.player, nexusHealth: player }, ai: { ...base.players.ai, nexusHealth: ai } } })
    const full = { player: 35, ai: 35 }
    const told = new Set<string>()
    expect(narrationFor(health(35, 34), 'player', full, told)).toBeUndefined()
    expect(narrationFor(health(35, 15), 'player', full, told)).toBe('mitad-rival')
    told.add('mitad-rival')
    expect(narrationFor(health(35, 15), 'player', full, told)).toBeUndefined()
    expect(narrationFor(health(12, 4), 'player', full, told)).toBe('final-rival')
    expect(narrationFor(health(12, 4), 'ai', full, new Set())).toBe('final-propia')
    expect(narrationFor(health(12, 0, 9, 'player'), 'player', full, told)).toBeUndefined()
    expect(narrationLine('larga', 99)).toBe(narrationLine('larga', 99))
    expect(openingLine('La Fragua abre. Cada grieta guarda calor.')).toBe('La Fragua abre.')
  })
  it('las bajas no cuentan lo que vuelve a la mano', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7)
    const piece = (instanceId: string, owner: 'player' | 'ai') => ({ instanceId, cardId: 'sabueso-brasa', owner }) as unknown as (typeof base.board)[number]
    const before = { ...base, board: [piece('u1', 'player'), piece('u2', 'ai'), piece('u3', 'ai')] }
    const after = { ...base, board: [], players: { ...base.players, ai: { ...base.players.ai, hand: [{ instanceId: 'u3', cardId: 'sabueso-brasa' }] } } }
    expect(countFallen(NO_FALLEN, before, after)).toEqual({ player: 1, ai: 1 })
  })
})
