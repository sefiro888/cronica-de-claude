import { FACTION_BY_ID, STARTER_DECKS, type FactionId } from '../game'
import type { MatchRecord } from '../store/records'

/**
 * Mejora 115 · misiones diarias. Se eligen con la fecha, se comprueban con el
 * historial de hoy y viven en este equipo: ni cuenta, ni servidor, ni castigo
 * por saltarse un día. El «Reto de hoy» (dailyChallenge.ts) sigue aparte y es
 * el que da el sobre; las misiones dan Esquirlas y huellas de la temporada.
 */
export interface Mission {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly progress: number
  readonly goal: number
  readonly shards: number
  readonly done: boolean
}

export const MISSIONS_PER_DAY = 3

const localDay = (date: Date): number => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)
const sum = (records: readonly MatchRecord[], pick: (record: MatchRecord) => number | undefined) => records.reduce((total, record) => total + (pick(record) ?? 0), 0)
const factionOf = (record: MatchRecord): FactionId | undefined => STARTER_DECKS.find((deck) => deck.id === record.deckId)?.faction
const count = (records: readonly MatchRecord[], test: (record: MatchRecord) => boolean) => records.filter(test).length

interface MissionRule {
  readonly id: string
  /** Las de esfuerzo parecido van en el mismo grupo: cada día toca una de cada. */
  readonly tier: 0 | 1 | 2
  readonly shards: number
  readonly build: (day: number) => { readonly title: string; readonly description: string; readonly goal: number; readonly value: (today: readonly MatchRecord[]) => number }
}

const RULES: readonly MissionRule[] = [
  { id: 'calentamiento', tier: 0, shards: 10, build: () => ({ title: 'Al campo', description: 'Termina una partida.', goal: 1, value: (today) => today.length }) },
  { id: 'cartas', tier: 0, shards: 10, build: () => ({ title: 'Manos ocupadas', description: 'Juega 15 cartas entre todas tus partidas.', goal: 15, value: (today) => sum(today, (record) => record.cardsPlayed) }) },
  { id: 'dano', tier: 0, shards: 10, build: () => ({ title: 'Dejar huella', description: 'Inflige 25 de daño entre todas tus partidas.', goal: 25, value: (today) => sum(today, (record) => record.damageDealt) }) },
  { id: 'bajas', tier: 0, shards: 10, build: () => ({ title: 'Terreno despejado', description: 'Derrota 8 unidades enemigas.', goal: 8, value: (today) => sum(today, (record) => record.kills) }) },
  { id: 'victoria', tier: 1, shards: 20, build: () => ({ title: 'Un Nexo menos', description: 'Gana una partida.', goal: 1, value: (today) => count(today, (record) => record.won) }) },
  { id: 'region', tier: 1, shards: 20, build: (day) => {
    const faction = STARTER_DECKS[(day * 11 + 5) % STARTER_DECKS.length]!.faction
    return { title: 'Otra bandera', description: `Termina una partida con ${FACTION_BY_ID[faction].name}.`, goal: 1, value: (today) => count(today, (record) => factionOf(record) === faction) }
  } },
  { id: 'viajero', tier: 1, shards: 20, build: () => ({ title: 'Dos caminos', description: 'Juega con dos facciones distintas.', goal: 2, value: (today) => new Set(today.map(factionOf).filter(Boolean)).size }) },
  { id: 'gran-golpe', tier: 1, shards: 20, build: () => ({ title: 'Que se oiga', description: 'Haz 8 de daño o más de un solo golpe.', goal: 8, value: (today) => today.reduce((best, record) => Math.max(best, record.highlight?.amount ?? 0), 0) }) },
  { id: 'muralla', tier: 2, shards: 30, build: () => ({ title: 'Muralla en pie', description: 'Gana con 20 de Vida o más en tu Nexo.', goal: 1, value: (today) => count(today, (record) => record.won && (record.nexusLeft ?? 0) >= 20) }) },
  { id: 'dura', tier: 2, shards: 30, build: () => ({ title: 'Rival a la altura', description: 'Gana en dificultad Difícil o Maestro.', goal: 1, value: (today) => count(today, (record) => record.won && (record.difficulty === 'hard' || record.difficulty === 'master')) }) },
  { id: 'doble', tier: 2, shards: 30, build: () => ({ title: 'Doble corona', description: 'Gana dos partidas.', goal: 2, value: (today) => count(today, (record) => record.won) }) },
  { id: 'pocas-bajas', tier: 2, shards: 30, build: () => ({ title: 'Todos vuelven', description: 'Gana perdiendo tres unidades o menos.', goal: 1, value: (today) => count(today, (record) => record.won && record.losses !== undefined && record.losses <= 3) }) },
]

export const missionsOf = (records: readonly MatchRecord[], date: Date = new Date()): readonly Mission[] => {
  const day = localDay(date)
  const today = records.filter((record) => localDay(new Date(record.finishedAt)) === day)
  return ([0, 1, 2] as const).map((tier) => {
    const pool = RULES.filter((rule) => rule.tier === tier)
    // Cada grupo gira a un paso distinto para que no vuelvan siempre las mismas tres juntas.
    const rule = pool[(day + Math.floor(day / pool.length) * tier) % pool.length]!
    const { title, description, goal, value } = rule.build(day)
    const progress = Math.min(goal, value(today))
    return { id: `${rule.id}-${day}`, title, description, goal, progress, shards: rule.shards, done: progress >= goal }
  })
}
