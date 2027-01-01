import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { COMMANDER_BY_ID, FACTION_BY_ID, STARTER_DECKS, type FactionId } from '../game'
import { SCENARIO_ATLAS, type SceneId } from '../battle/scenarioEnvironments'
import { useCollection } from '../store/collection'
import { evaluateDailyChallenge } from '../store/dailyChallenge'
import { FACTION_RANKS, rankFromWins } from '../store/factionRank'
import { usePreferences } from '../store/preferences'
import { useRecords, type MatchRecord } from '../store/records'
import { COMMANDER_LETTERS, type LetterMoment, type ReceivedLetter } from './commanderLetters'
import { featFor } from './feats'
import { MEDAL_LABELS, countsAsHard, medalFor, type Medal, type ScenarioMastery } from './medals'
import { missionsOf } from './missions'
import { PEOPLE_BOOKS, openPages } from './peopleBooks'
import { SEASON_REWARDS, seasonAt, seasonRewardId } from './seasons'

/** F85 · la primera victoria con una facción. Las anteriores al registro no guardaban todos los datos. */
export interface Conquest {
  readonly at?: number
  readonly commander?: string
  readonly turns?: number
  readonly rival?: string
}

export interface ProgressNote {
  readonly kind: 'mision' | 'desafio' | 'medalla' | 'conquista' | 'temporada' | 'rango' | 'libro' | 'carta' | 'sello'
  /** En las notas de rango y de libro: con qué pueblo. */
  readonly faction?: FactionId
  readonly title: string
  readonly detail: string
  /** Lo que se cobra por una misión o un desafío. */
  readonly shards?: number
  readonly medal?: Medal
}

interface ProgressState {
  /** Huellas por temporada («invierno-2026»). */
  footprints: Readonly<Record<string, number>>
  scenarios: Readonly<Partial<Record<SceneId, ScenarioMastery>>>
  conquests: Readonly<Partial<Record<FactionId, Conquest>>>
  /** Victorias de siempre. El historial solo guarda las últimas cincuenta partidas y un rango no debe bajar. */
  factionWins: Readonly<Partial<Record<FactionId, number>>>
  commanderWins: Readonly<Record<string, number>>
  featsDone: number
  /** Misiones y reto ya cobrados; se vacía lo de otros días. */
  paid: readonly string[]
  /** Lo que te han escrito los comandantes, de la más reciente a la más antigua. */
  letters: readonly ReceivedLetter[]
  /** Dorso elegido para el mazo; sin él, el de tu facción. */
  backId?: string
  /** El historial anterior a esta tienda ya se ha contado. */
  seeded: boolean
  /** Lo conseguido en la última partida, para la pantalla final. No se guarda. */
  recent: readonly ProgressNote[]
  setBack: (backId?: string) => void
  readLetter: (letter: Pick<ReceivedLetter, 'faction' | 'moment'>) => void
  clearRecent: () => void
  settle: (now?: Date) => void
}

const LEGEND_WINS = FACTION_RANKS.at(-1)!.wins
/** Derrotas seguidas con un pueblo para que su comandante te escriba. */
const SLUMP = 3

const factionOfDeck = (deckId: string): FactionId | undefined => STARTER_DECKS.find((deck) => deck.id === deckId)?.faction
const commanderIdOf = (name: string): string | undefined => Object.values(COMMANDER_BY_ID).find((commander) => commander.name === name)?.id
const isScene = (id: string | undefined): id is SceneId => SCENARIO_ATLAS.some((scene) => scene.id === id)
const isSkirmish = (record: MatchRecord) => record.mode !== 'pvp'

type Tally = Pick<ProgressState, 'conquests' | 'factionWins' | 'commanderWins' | 'scenarios'>

const addWin = (tally: Tally, record: MatchRecord): Tally => {
  const faction = factionOfDeck(record.deckId)
  const commander = commanderIdOf(record.commanderName)
  const scene = isScene(record.scenario) ? record.scenario : undefined
  const before = scene ? tally.scenarios[scene] : undefined
  return {
    factionWins: faction ? { ...tally.factionWins, [faction]: (tally.factionWins[faction] ?? 0) + 1 } : tally.factionWins,
    commanderWins: commander ? { ...tally.commanderWins, [commander]: (tally.commanderWins[commander] ?? 0) + 1 } : tally.commanderWins,
    conquests: faction && !tally.conquests[faction]
      ? { ...tally.conquests, [faction]: { at: record.finishedAt, commander: record.commanderName, turns: record.turns, rival: record.opponentDeckName } }
      : tally.conquests,
    scenarios: scene
      ? { ...tally.scenarios, [scene]: { wins: (before?.wins ?? 0) + 1, hardWins: (before?.hardWins ?? 0) + (countsAsHard(record.difficulty) ? 1 : 0) } }
      : tally.scenarios,
  }
}

/** Lo que ya contaba el historial, de la partida más antigua a la más reciente. */
export const seedFromHistory = (records: readonly MatchRecord[], firstWins: readonly string[]): Tally => {
  const tally = [...records].reverse().filter((record) => record.won && isSkirmish(record))
    .reduce(addWin, { conquests: {}, factionWins: {}, commanderWins: {}, scenarios: {} })
  const conquests = { ...tally.conquests }
  for (const faction of STARTER_DECKS.map((deck) => deck.faction)) if (firstWins.includes(faction)) conquests[faction] ??= {}
  return { ...tally, conquests }
}

export const useProgress = create<ProgressState>()(persist((set, get) => ({
  footprints: {},
  scenarios: {},
  conquests: {},
  factionWins: {},
  commanderWins: {},
  featsDone: 0,
  paid: [],
  letters: [],
  backId: undefined,
  seeded: false,
  recent: [],
  setBack: (backId) => set({ backId }),
  readLetter: ({ faction, moment }) => set(({ letters }) => ({
    letters: letters.map((letter) => (letter.faction === faction && letter.moment === moment ? { ...letter, read: true } : letter)),
  })),
  clearRecent: () => set((current) => (current.recent.length > 0 ? { recent: [] } : current)),
  /** Se llama con la partida ya anotada: es la primera del historial. */
  settle: (now = new Date()) => {
    const records = useRecords.getState().records
    const last = records[0]
    if (!last) return
    const collection = useCollection.getState()
    const state = get()
    const notes: ProgressNote[] = []
    let steps = 0
    let shards = 0

    const missions = missionsOf(records, now)
    const daily = evaluateDailyChallenge(records, now)
    const alive = new Set([...missions.map((mission) => mission.id), `reto:${daily.id}`])
    const paid = state.paid.filter((id) => alive.has(id))
    for (const mission of missions) {
      if (!mission.done || paid.includes(mission.id)) continue
      paid.push(mission.id)
      steps += 1
      shards += mission.shards
      notes.push({ kind: 'mision', title: mission.title, detail: 'Misión cumplida', shards: mission.shards })
    }
    if (daily.done && !paid.includes(`reto:${daily.id}`)) {
      paid.push(`reto:${daily.id}`)
      steps += 1
    }

    let tally: Tally = state
    let letters = state.letters
    /** Cada comandante escribe una sola vez por motivo. */
    const write = (faction: FactionId, moment: LetterMoment) => {
      if (letters.some((letter) => letter.faction === faction && letter.moment === moment)) return
      letters = [{ faction, moment, at: now.getTime(), read: false }, ...letters]
      notes.push({ kind: 'carta', title: 'Tienes carta', detail: COMMANDER_LETTERS[faction].from, faction })
    }
    let featsDone = state.featsDone
    if (isSkirmish(last)) {
      const feat = featFor(last.seed)
      if (feat.check(last)) {
        featsDone += 1
        steps += 1
        shards += feat.shards
        notes.push({ kind: 'desafio', title: feat.title, detail: 'Desafío superado', shards: feat.shards })
      }
      if (last.won) {
        tally = addWin(state, last)
        const scene = isScene(last.scenario) ? last.scenario : undefined
        const medal = scene && medalFor(tally.scenarios[scene])
        if (scene && medal && medal !== medalFor(state.scenarios[scene])) {
          notes.push({ kind: 'medalla', title: MEDAL_LABELS[medal], detail: SCENARIO_ATLAS.find((entry) => entry.id === scene)!.name, medal })
        }
        const stamps = [
          ...(scene && !state.scenarios[scene] ? [SCENARIO_ATLAS.find((entry) => entry.id === scene)!.name] : []),
          ...(commanderIdOf(last.commanderName) && !state.commanderWins[commanderIdOf(last.commanderName)!] ? [last.commanderName] : []),
        ]
        if (stamps.length) notes.push({ kind: 'sello', title: stamps.length === 1 ? 'Sello nuevo' : 'Dos sellos nuevos', detail: stamps.join(' y ') })
        const faction = factionOfDeck(last.deckId)
        if (faction && !state.conquests[faction]) notes.push({ kind: 'conquista', title: 'Primera victoria', detail: `Con ${FACTION_BY_ID[faction].name}` })
        if (faction) {
          const rank = rankFromWins(tally.factionWins[faction] ?? 0).name
          if (rank !== rankFromWins(state.factionWins[faction] ?? 0).name) notes.unshift({ kind: 'rango', title: rank, detail: `Tu nuevo rango con ${FACTION_BY_ID[faction].name}`, faction })
          const page = openPages(tally.factionWins[faction] ?? 0)
          if (page > openPages(state.factionWins[faction] ?? 0)) notes.push({ kind: 'libro', title: 'Página nueva', detail: `«${PEOPLE_BOOKS[faction][page - 1]!.title}»`, faction })
          if (!state.conquests[faction]) write(faction, 'first')
          if ((tally.factionWins[faction] ?? 0) >= LEGEND_WINS) write(faction, 'legend')
        }
      } else {
        const faction = factionOfDeck(last.deckId)
        const streak = records.filter((record) => isSkirmish(record) && record.deckId === last.deckId).slice(0, SLUMP)
        if (faction && streak.length === SLUMP && streak.every(({ won }) => !won)) write(faction, 'slump')
      }
    }

    const season = seasonAt(now)
    const total = (state.footprints[season.id] ?? 0) + steps
    for (const reward of SEASON_REWARDS) {
      if (total < reward.at || !collection.claimMark(seasonRewardId(season.kind, reward.kind))) continue
      notes.push({ kind: 'temporada', title: `${reward.label} de temporada`, detail: `${season.name} · mira tu perfil en el Álbum` })
    }
    if (shards > 0) collection.grantShards(shards)
    set({
      conquests: tally.conquests, factionWins: tally.factionWins, commanderWins: tally.commanderWins, scenarios: tally.scenarios,
      footprints: { ...state.footprints, [season.id]: total }, featsDone, paid, letters, recent: notes,
    })
  },
}), {
  name: 'cronicas-nexo-progreso',
  version: 1,
  partialize: ({ footprints, scenarios, conquests, factionWins, commanderWins, featsDone, paid, letters, backId, seeded }) =>
    ({ footprints, scenarios, conquests, factionWins, commanderWins, featsDone, paid, letters, backId, seeded }) as ProgressState,
}))

if (!useProgress.getState().seeded) {
  useProgress.setState({ ...seedFromHistory(useRecords.getState().records, usePreferences.getState().firstWinFactions), seeded: true })
}
