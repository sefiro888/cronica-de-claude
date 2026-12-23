import { STARTER_DECKS } from '../game'
import { currentStreak, pvpRecords, type MatchRecord } from './records'

export interface Achievement {
  readonly id: string
  readonly name: string
  readonly description: string
  /** Icono decorativo (emoji o símbolo). */
  readonly icon: string
  readonly unlocked: boolean
  /** Progreso 0..1 hacia el desbloqueo, para mostrar una barra. */
  readonly progress: number
  /** Mejora 117: logro oculto; mientras no se consigue no se dice cuál es. */
  readonly hidden?: boolean
}

const factionOfDeck = (deckId: string): string | undefined =>
  STARTER_DECKS.find((deck) => deck.id === deckId)?.faction

const ratio = (value: number, goal: number): number => Math.max(0, Math.min(1, value / goal))

/** Marca que deja en la colección aprobar el cuestionario de «Aprender». */
export const QUIZ_PASSED = 'cuestionario-aprobado'

/** Evalúa el estado de los logros a partir del historial de partidas y de lo ya conseguido fuera de ellas. */
export const evaluateAchievements = (records: readonly MatchRecord[], claimed: readonly string[] = []): readonly Achievement[] => {
  const wins = records.filter((record) => record.won)
  const factionsWon = new Set(wins.map((record) => factionOfDeck(record.deckId)).filter(Boolean))
  const factionsPlayed = new Set(records.map((record) => factionOfDeck(record.deckId)).filter(Boolean))
  const bestStreak = Math.max(0, currentStreak(records))
  const fastestWin = wins.reduce<number | undefined>(
    (best, record) => (best === undefined ? record.turns : Math.min(best, record.turns)),
    undefined,
  )
  const totalFactions = STARTER_DECKS.length
  const longestWin = wins.reduce((best, record) => Math.max(best, record.turns), 0)
  const hardestHit = records.reduce((best, record) => Math.max(best, record.damageDealt), 0)
  const pvpWins = pvpRecords(records).filter((record) => record.won).length

  const define = (id: string, name: string, description: string, icon: string, value: number, goal: number): Achievement => ({
    id, name, description, icon, unlocked: value >= goal, progress: ratio(value, goal),
  })

  const secret = (id: string, name: string, description: string, icon: string, done: boolean): Achievement => done
    ? { id, name, description, icon, unlocked: true, progress: 1, hidden: true }
    : { id, name: 'Logro oculto', description: 'Sigue jugando para descubrirlo.', icon: '❔', unlocked: false, progress: 0, hidden: true }

  return [
    define('primera-sangre', 'Primera sangre', 'Gana tu primera escaramuza.', '⚔️', wins.length, 1),
    define('veterano', 'Veterano del Nexo', 'Juega 10 escaramuzas.', '🛡️', records.length, 10),
    define('racha', 'Racha imparable', 'Encadena 3 victorias seguidas.', '🔥', bestStreak, 3),
    define('relampago', 'Victoria relámpago', 'Gana una partida en 8 turnos o menos.', '⚡', fastestWin !== undefined && fastestWin <= 8 ? 1 : 0, 1),
    define('explorador', 'Explorador de facciones', 'Juega con todas las facciones.', '🧭', factionsPlayed.size, totalFactions),
    define('maestro', 'Maestro del Nexo', 'Gana con todas las facciones.', '👑', factionsWon.size, totalFactions),
    define('devastacion', 'Devastación total', 'Inflige 35 o más de daño en total durante una sola partida.', '💥', hardestHit, 35),
    define('guerra-desgaste', 'Guerra de desgaste', 'Gana una partida de 20 turnos o más.', '⏳', longestWin, 20),
    define('curtido', 'Veterano curtido', 'Juega 30 escaramuzas.', '🎖️', records.length, 30),
    define('racha-legendaria', 'Racha legendaria', 'Encadena 5 victorias seguidas.', '🌟', bestStreak, 5),
    define('duelista', 'Duelista', 'Gana tu primera partida contra otra persona.', '🤝', pvpWins, 1),
    define('cronista', 'Cronista del Nexo', 'Acumula 25 victorias.', '📜', wins.length, 25),
    define('erudito', 'Erudito del Nexo', 'Acierta 8 de 10 en el cuestionario de «Aprender».', '📖', claimed.includes(QUIZ_PASSED) ? 1 : 0, 1),
    // Mejora 117: logros ocultos (el historial va de la más reciente a la más antigua).
    secret('revancha', 'Revancha', 'Gana una partida con la misma semilla con la que antes perdiste.', '🔁',
      records.some((record, index) => record.won && records.slice(index + 1).some((older) => !older.won && older.seed === record.seed))),
    secret('noctambulo', 'Noctámbulo', 'Termina una partida entre la medianoche y las cinco de la mañana.', '🌙',
      records.some((record) => new Date(record.finishedAt).getHours() < 5)),
    secret('reloj-de-arena', 'Reloj de arena', 'Gana una partida en tres minutos o menos.', '⌛',
      wins.some((record) => record.seconds > 0 && record.seconds <= 180)),
    secret('remontada', 'Remontada', 'Gana justo después de perder tres partidas seguidas.', '🪶',
      records.some((record, index) => record.won && records.length > index + 3 && records.slice(index + 1, index + 4).every((older) => !older.won))),
    secret('asedio-paciente', 'Asedio paciente', 'Gana una partida que dure media hora o más.', '🏰',
      wins.some((record) => record.seconds >= 1800)),
  ]
}
