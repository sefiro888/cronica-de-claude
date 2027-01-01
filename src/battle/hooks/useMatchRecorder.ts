import { useEffect, useRef, useState } from 'react'
import { COMMANDER_BY_ID, PLAYABLE_FACTIONS, deckLedBy, type MatchState, type PlayerId } from '../../game'
import { useAiMemory } from '../../store/aiMemory'
import { cardsPlayedBy, useCardStats } from '../../store/cardStats'
import { evaluateAchievements, type Achievement } from '../../store/achievements'
import { useMatchStore } from '../../store/match'
import { HONOR_SHARDS, PACKS_PER_LOSS, PACKS_PER_WIN, useCollection } from '../../store/collection'
import { evaluateDailyChallenge } from '../../store/dailyChallenge'
import { useDecks } from '../../store/decks'
import type { AiDifficulty } from '../../store/preferences'
import type { FallenCount } from '../../progress/fallen'
import { useProgress } from '../../progress/store'
import { useRecords, type MatchRecord } from '../../store/records'
import { useWhatsNew } from '../../store/whatsNew'
import { useKeepsakes, versusTally } from '../../store/keepsakes'
import { nemesisOf } from '../../progress/rivalMemory'
import { currentTape } from '../../store/matchTape'
import { inSlices } from '../../utils/inSlices'
import { findCombos } from '../matchCombos'

interface RecordOutcome {
  readonly won: boolean
  readonly seconds: number
  readonly mode: 'ai' | 'pvp'
  readonly scenario?: string
  readonly difficulty?: AiDifficulty
  /** Unidades perdidas por cada bando. */
  readonly fallen?: FallenCount
  readonly bestPlay?: { readonly cardId?: string; readonly amount: number; readonly turn: number; readonly by: PlayerId }
}

/**
 * Rellena los datos comunes de un registro de partida (mazos, comandante,
 * daño, semilla) a partir del estado del motor.
 *
 * Existe porque una partida se anota desde tres sitios distintos —al terminar,
 * al abandonar y cuando el rival se desconecta— y antes cada uno repetía las
 * mismas seis búsquedas, con el riesgo de que se fueran separando entre sí.
 */
export const buildMatchRecord = (
  match: MatchState,
  me: PlayerId,
  rival: PlayerId,
  fallbackDeckId: string,
  outcome: RecordOutcome,
): Omit<MatchRecord, 'id'> => {
  const playerState = match.players[me]
  // Por facción y no por comandante: cada pueblo tiene dos, y con el segundo la partida se anotaba como «Mazo desconocido».
  const playerDeck = deckLedBy(playerState.commanderId)
  const opponentDeck = deckLedBy(match.players[rival].commanderId)
  return {
    finishedAt: Date.now(),
    deckId: playerDeck?.id ?? fallbackDeckId,
    deckName: playerDeck?.name ?? 'Mazo desconocido',
    commanderName: COMMANDER_BY_ID[playerState.commanderId]?.name ?? '—',
    commanderId: playerState.commanderId,
    rivalCommanderId: match.players[rival].commanderId,
    opponentDeckName: opponentDeck?.name ?? 'Rival desconocido',
    won: outcome.won,
    turns: match.turn,
    seconds: outcome.seconds,
    damageDealt: playerState.stats.damageDealt,
    seed: match.seed,
    mode: outcome.mode,
    nexusLeft: Math.max(0, playerState.nexusHealth),
    cardsPlayed: playerState.stats.cardsPlayed,
    ...(outcome.scenario ? { scenario: outcome.scenario } : {}),
    ...(outcome.difficulty ? { difficulty: outcome.difficulty } : {}),
    ...(outcome.fallen ? { losses: outcome.fallen[me], kills: outcome.fallen[rival] } : {}),
    ...(outcome.bestPlay && outcome.bestPlay.by === me
      ? { highlight: { cardId: outcome.bestPlay.cardId, amount: outcome.bestPlay.amount, turn: outcome.bestPlay.turn } }
      : {}),
  }
}

export interface MatchRecorderOptions {
  me: PlayerId
  rival: PlayerId
  /** Mazo elegido en preferencias: sirve de respaldo si el comandante no casa con ningún mazo inicial. */
  fallbackDeckId: string
  /** True en partidas PvP: cambia el modo del registro y desactiva los logros. */
  isPvp: boolean
  scenario?: string
  /** Dificultad con la que juega la IA en esta partida. */
  difficulty?: AiDifficulty
  /** El rival cerró la pestaña sin abandonar: cuenta como victoria propia. */
  peerLeft: boolean
  /** Hay animaciones pendientes: se espera a que acaben antes de anotar nada. */
  queueBusy: boolean
}

export interface MatchRecorder {
  /** Logros que este resultado concreto acaba de desbloquear, para celebrarlos en la pantalla final. */
  achievements: readonly Achievement[]
  /** Anota una derrota por abandono voluntario. */
  recordAbandon: (match: MatchState) => void
  /** Olvida lo anotado para que una revancha con la misma semilla se registre igual. */
  reset: () => void
}

/**
 * Anota la partida en el historial local una sola vez y calcula qué logros
 * desbloqueó. También se registran las escaramuzas PvP (mode:'pvp'), pero
 * aparte: los logros y el coach de campaña siguen pensados solo para la IA.
 */
export const useMatchRecorder = (options: MatchRecorderOptions): MatchRecorder => {
  const { me, rival, fallbackDeckId, isPvp, peerLeft, queueBusy, scenario, difficulty } = options
  const match = useMatchStore((state) => state.match)
  const elapsedSeconds = useMatchStore((state) => state.elapsedSeconds)
  const startedAtMs = useMatchStore((state) => state.startedAtMs)
  const [achievements, setAchievements] = useState<readonly Achievement[]>([])
  /** Semilla de la última partida ya anotada, para no duplicar el registro entre renders. */
  const recordedSeed = useRef<number | undefined>(undefined)
  /** Semilla de la última desconexión del rival ya anotada como victoria propia. */
  const peerLeftRecordedSeed = useRef<number | undefined>(undefined)

  // Los premios que se cuentan al final son solo los de esta partida.
  const inPlay = Boolean(match && !match.winner)
  useEffect(() => {
    if (!inPlay) return
    useCollection.getState().clearRecentRewards()
    useProgress.getState().clearRecent()
    useKeepsakes.getState().clearFresh()
  }, [inPlay])

  // ── Historial: anota la partida una sola vez, al terminar de reproducirse ──
  useEffect(() => {
    // Un turno repetido (G20) es para probar: ni historial, ni sobres, ni lo que la IA aprende.
    if (!match?.winner || queueBusy || match.practiceTurn !== undefined) return
    if (recordedSeed.current === match.seed) return
    recordedSeed.current = match.seed
    const unlockedBefore = new Set(
      evaluateAchievements(useRecords.getState().records).filter((a) => a.unlocked).map((a) => a.id),
    )
    useRecords.getState().addRecord(
      buildMatchRecord(match, me, rival, fallbackDeckId, {
        won: match.winner === me,
        seconds: elapsedSeconds,
        mode: isPvp ? 'pvp' : 'ai',
        bestPlay: useMatchStore.getState().bestPlay,
        fallen: useMatchStore.getState().fallen,
        scenario,
        ...(isPvp ? {} : { difficulty }),
      }),
    )
    const startedDeck = deckLedBy(match.players[me].commanderId)
    // Mejora 121: cada carta jugada desde la mano suma una partida (y una victoria si se ganó).
    const played = cardsPlayedBy(useMatchStore.getState().matchLog, me)
    const statsBefore = useCardStats.getState().stats
    useCardStats.getState().record(played, match.winner === me)
    const opponent = deckLedBy(match.players[rival].commanderId)
    const against = opponent?.name ?? 'un rival desconocido'
    // Antes de anotar: con esta victoria puede dejar de serlo.
    const versus = versusTally(useKeepsakes.getState(), useRecords.getState().records.slice(1))
    const beaten = !isPvp && match.winner === me && opponent && nemesisOf(versus) === opponent.faction ? opponent.faction : undefined
    if (beaten) useKeepsakes.setState({ fallenNemesis: { faction: beaten, losses: versus[beaten]!.played - versus[beaten]!.won } })
    useKeepsakes.getState().noteMatch(played, played.filter((id) => !statsBefore[id]?.played), { against, won: match.winner === me, ...(opponent && !isPvp ? { rival: opponent.faction } : {}) })
    const tape = currentTape()
    if (tape) inSlices(findCombos(tape, me), (combos) => useKeepsakes.getState().noteCombos(combos, against))
    if (!isPvp) useAiMemory.getState().learn(match, useMatchStore.getState().matchLog, me)
    useWhatsNew.getState().settle()
    if (startedDeck) useDecks.getState().recordResult(startedDeck.id, match.winner === me)
    // Los sobres son siempre de la facción con la que se ha jugado (decisión del 23 dic.).
    const collection = useCollection.getState()
    const faction = COMMANDER_BY_ID[match.players[me].commanderId]?.faction ?? PLAYABLE_FACTIONS[0]!.id
    const won = match.winner === me
    if (match.concededBy === me) collection.grantShards(HONOR_SHARDS)
    else collection.grantFactionPack(faction, won ? PACKS_PER_WIN : PACKS_PER_LOSS, won ? 'Victoria' : 'Por luchar hasta el final')
    if (beaten) collection.grantFactionPack(faction, 1, 'Has vencido a tu némesis')
    const daily = evaluateDailyChallenge(useRecords.getState().records)
    if (daily.done) collection.claimFactionPack(`reto:${daily.id}`, faction, 1, `Reto de hoy: ${daily.title}`)
    useProgress.getState().settle()
    if (!isPvp) {
      // Diferido: evita anidar el setState dentro de un bloque condicional
      // del cuerpo síncrono del efecto (mismo patrón que otros canales
      // laterales de esta pantalla).
      window.setTimeout(() => {
        const unlockedNow = evaluateAchievements(useRecords.getState().records).filter((a) => a.unlocked && !unlockedBefore.has(a.id))
        for (const achievement of unlockedNow) collection.claimFactionPack(`logro:${achievement.id}`, faction, 1, `Logro: ${achievement.name}`)
        setAchievements(unlockedNow)
      }, 0)
    }
  }, [match, queueBusy, elapsedSeconds, fallbackDeckId, isPvp, me, rival, scenario, difficulty])

  // Si el rival se desconecta a mitad de partida (cierra la pestaña sin
  // pulsar «Abandonar»), el motor nunca llega a poner un ganador: sin este
  // efecto, quien se queda no veía ninguna victoria anotada en su historial,
  // aunque la desconexión ajena es en la práctica un abandono del rival.
  useEffect(() => {
    if (!peerLeft || !match || match.winner) return
    if (peerLeftRecordedSeed.current === match.seed) return
    peerLeftRecordedSeed.current = match.seed
    useRecords.getState().addRecord(
      buildMatchRecord(match, me, rival, fallbackDeckId, {
        won: true,
        seconds: Math.max(1, Math.round((Date.now() - startedAtMs) / 1000)),
        mode: 'pvp',
      }),
    )
  }, [peerLeft, match, startedAtMs, fallbackDeckId, me, rival])

  const recordAbandon = (current: MatchState) => {
    // Abandonar cuenta como derrota: sin esto se podía esquivar una derrota
    // segura saliendo a mitad de partida, y el historial quedaba mintiendo.
    // Se anota también en PvP, cada jugador en su propio historial local.
    if (current.winner || current.practiceTurn !== undefined) return
    useRecords.getState().addRecord(
      buildMatchRecord(current, me, rival, fallbackDeckId, {
        won: false,
        seconds: Math.max(1, Math.round((Date.now() - startedAtMs) / 1000)),
        mode: isPvp ? 'pvp' : 'ai',
      }),
    )
  }

  const reset = () => {
    // Con «?seed=N» la revancha repite semilla: sin esto la nueva partida no se anotaría.
    recordedSeed.current = undefined
    setAchievements([])
  }

  return { achievements, recordAbandon, reset }
}
