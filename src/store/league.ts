import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STARTER_DECKS } from '../game'
import {
  createSeason, nextCupGame, pendingTies, playerFixture, playerTie, recordCupResult, recordLeagueResult, roundFixtures,
  type LeagueResult, type LeagueSeason,
} from '../league/league'
import { simulateLeagueMatch } from '../league/simulate'
import { useCollection } from './collection'

/**
 * Temporada de la Liga contra la IA guardada en el navegador: se puede dejar
 * a medias y seguir otro día. Una sola temporada en curso; al acabar queda en
 * el historial (campeón y puesto del jugador).
 *
 * Los partidos IA contra IA se simulan de uno en uno y cediendo el hilo entre
 * medias (`simulatePending`), para que la pantalla no se congele: cada uno
 * tarda unas decenas de milisegundos.
 */
export interface LeagueHistoryEntry {
  readonly id: string
  readonly playerTeam: string
  readonly champion?: string
  /** Puesto del jugador en la liga (desde 1). */
  readonly position: number
  readonly finishedAt: number
}

interface LeagueStore {
  season?: LeagueSeason
  history: readonly LeagueHistoryEntry[]
  /** Hay partidos simulándose ahora mismo. */
  simulating: boolean
  start: (playerTeam: string, seed?: number) => void
  abandon: () => void
  /** Simula todo lo que no le toca al jugador hasta que le toque jugar o acabe la temporada. */
  simulatePending: () => Promise<void>
  /** Anota el partido del jugador (liga o copa). */
  recordPlayerResult: (result: LeagueResult) => void
}

/**
 * ¿Sirve todavía una temporada guardada? Si cambian las facciones (una nueva,
 * un mazo renombrado) o el guardado está dañado, la pantalla se rompería al
 * buscar equipos que ya no existen: se descarta y se conserva el historial.
 */
export const isUsableSeason = (season: unknown): season is LeagueSeason => {
  if (!season || typeof season !== 'object') return false
  const candidate = season as Partial<LeagueSeason>
  const decks = new Set(STARTER_DECKS.map((deck) => deck.id))
  if (!Array.isArray(candidate.teams) || !Array.isArray(candidate.fixtures) || !Array.isArray(candidate.cup) || !Array.isArray(candidate.positionsByRound)) return false
  if (candidate.teams.length !== decks.size || candidate.teams.some((team) => !decks.has(team))) return false
  if (typeof candidate.playerTeam !== 'string' || !decks.has(candidate.playerTeam)) return false
  if (!['league', 'cup', 'finished'].includes(candidate.phase as string) || typeof candidate.round !== 'number') return false
  const expected = (decks.size * (decks.size - 1)) / 2
  return candidate.fixtures.length === expected
    && candidate.fixtures.every((fixture) => decks.has(fixture.home) && decks.has(fixture.away))
    && candidate.cup.every((tie) => decks.has(tie.a) && decks.has(tie.b))
}

/** Lo siguiente que hay que simular, o undefined si toca al jugador o se acabó. */
export const nextSimulation = (season: LeagueSeason): { kind: 'league'; home: string; away: string; round: number } | { kind: 'cup'; tieId: string; home: string; away: string; game: number } | undefined => {
  if (season.phase === 'league') {
    const fixture = roundFixtures(season).find((entry) => !entry.result && entry.home !== season.playerTeam && entry.away !== season.playerTeam)
    return fixture && { kind: 'league', home: fixture.home, away: fixture.away, round: fixture.round }
  }
  if (season.phase === 'cup') {
    const tie = pendingTies(season).find((entry) => entry.a !== season.playerTeam && entry.b !== season.playerTeam)
    const game = tie && nextCupGame(tie)
    return tie && game && { kind: 'cup', tieId: tie.id, home: game.home, away: game.away, game: tie.games.indexOf(game) }
  }
  return undefined
}

/** Semilla de cada partido: fija para la temporada, así se puede reproducir. */
export const fixtureSeed = (season: LeagueSeason, home: string, away: string, extra = 0): number => {
  let hash = season.seed ^ (extra * 0x9e3779b1)
  for (const char of `${home}|${away}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return hash >>> 0
}

/** Aplica una simulación al estado de la temporada (puro: también para tests). */
export const applySimulation = (season: LeagueSeason): LeagueSeason => {
  const next = nextSimulation(season)
  if (!next) return season
  if (next.kind === 'league') {
    const result = simulateLeagueMatch(next.home, next.away, fixtureSeed(season, next.home, next.away))
    return recordLeagueResult(season, next, result)
  }
  const result = simulateLeagueMatch(next.home, next.away, fixtureSeed(season, next.home, next.away, next.game + 1))
  return recordCupResult(season, next.tieId, result)
}

const yieldToBrowser = (ms = 0) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

/**
 * La copa se juega a la vista (decisión del propietario: «ves la copa
 * simulada»): una partida cada poco, para que el cuadro se vaya rellenando
 * delante del jugador en vez de aparecer resuelto de golpe.
 */
export const CUP_STEP_MS = 900

const historyEntry = (season: LeagueSeason): LeagueHistoryEntry => {
  const last = season.positionsByRound[season.positionsByRound.length - 1] ?? []
  return { id: season.id, playerTeam: season.playerTeam, champion: season.champion, position: last.indexOf(season.playerTeam) + 1, finishedAt: Date.now() }
}

export const PACKS_PER_LEAGUE_WIN = 1
export const PACKS_PER_CHAMPION = 5

/**
 * Sobres de la Liga, aparte de los de la partida: uno por jornada ganada y
 * cinco por levantar la copa. La clave lleva la temporada y la jornada, así
 * que recargar la pantalla final no los da dos veces.
 */
const rewardLeagueResult = (before: LeagueSeason, after: LeagueSeason, result: LeagueResult): void => {
  const faction = STARTER_DECKS.find((deck) => deck.id === before.playerTeam)?.faction
  if (!faction) return
  const collection = useCollection.getState()
  if (before.phase === 'league' && result.winner === before.playerTeam) {
    collection.claimFactionPack(`liga:${before.id}:jornada-${before.round + 1}`, faction, PACKS_PER_LEAGUE_WIN, `Jornada ${before.round + 1} de la Liga`)
  }
  if (after.phase === 'finished' && after.champion === before.playerTeam) {
    collection.claimFactionPack(`liga:${before.id}:campeon`, faction, PACKS_PER_CHAMPION, '¡Campeón de la Copa del Nexo!')
  }
}

export const useLeague = create<LeagueStore>()(
  persist(
    (set, get) => ({
      season: undefined,
      history: [],
      simulating: false,
      start: (playerTeam, seed = Date.now() >>> 0) => {
        set({ season: createSeason(STARTER_DECKS.map((deck) => deck.id), playerTeam, seed), simulating: false })
      },
      abandon: () => set({ season: undefined, simulating: false }),
      simulatePending: async () => {
        if (get().simulating) return
        set({ simulating: true })
        try {
          for (;;) {
            const season = get().season
            if (!season || !nextSimulation(season)) break
            const next = applySimulation(season)
            set({ season: next })
            if (next.phase === 'finished') set((current) => ({ history: [historyEntry(next), ...current.history].slice(0, 20) }))
            await yieldToBrowser(next.phase === 'cup' ? CUP_STEP_MS : 0)
          }
        } finally {
          set({ simulating: false })
        }
      },
      recordPlayerResult: (result) => {
        const season = get().season
        if (!season) return
        const fixture = playerFixture(season)
        const tie = playerTie(season)
        const next = fixture ? recordLeagueResult(season, fixture, result) : tie ? recordCupResult(season, tie.id, result) : season
        set({ season: next })
        if (next !== season) rewardLeagueResult(season, next, result)
        if (next.phase === 'finished' && season.phase !== 'finished') set((current) => ({ history: [historyEntry(next), ...current.history].slice(0, 20) }))
      },
    }),
    {
      name: 'cronicas-nexo-liga',
      version: 1,
      partialize: ({ season, history }) => ({ season, history }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Pick<LeagueStore, 'season' | 'history'>>
        return {
          ...current,
          season: isUsableSeason(saved.season) ? saved.season : undefined,
          history: Array.isArray(saved.history) ? saved.history : [],
        }
      },
    },
  ),
)

/** El partido que le toca jugar al jugador ahora mismo: liga o cruce de copa. */
export const playerMatchUp = (season: LeagueSeason): { home: string; away: string; label: string } | undefined => {
  const fixture = playerFixture(season)
  if (fixture) return { home: fixture.home, away: fixture.away, label: `Jornada ${fixture.round + 1}` }
  const tie = playerTie(season)
  const game = tie && nextCupGame(tie)
  if (!tie || !game) return undefined
  const stage = tie.stage === 'quarter' ? 'Cuartos de final' : tie.stage === 'semi' ? 'Semifinal' : 'Final'
  return { home: game.home, away: game.away, label: `${stage} · partida ${tie.games.indexOf(game) + 1}` }
}
