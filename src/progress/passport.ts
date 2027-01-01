import { COMMANDERS, FACTION_BY_ID, FACTION_IDS, type CommanderDefinition, type FactionId } from '../game'
import { SCENARIO_ATLAS, type SceneId } from '../battle/scenarioEnvironments'
import type { ScenarioMastery } from './medals'

/**
 * I14 · Pasaporte del Nexo: un sello por ganar en cada escenario y otro por
 * ganar con cada comandante. No guarda nada propio: se lee de las victorias
 * que ya se contaban, así que quien llevaba tiempo jugando lo abre sellado.
 */
export interface PassportStamp {
  readonly id: string
  readonly name: string
  readonly wins: number
}

export interface PassportPage {
  readonly faction: FactionId
  readonly place?: PassportStamp & { readonly id: SceneId }
  readonly leaders: readonly (PassportStamp & { readonly commander: CommanderDefinition })[]
  readonly complete: boolean
}

export interface Passport {
  readonly pages: readonly PassportPage[]
  readonly stamped: number
  readonly total: number
}

export const readPassport = (
  scenarios: Readonly<Partial<Record<SceneId, ScenarioMastery>>>,
  commanderWins: Readonly<Record<string, number>>,
): Passport => {
  const pages = FACTION_IDS.filter((faction) => FACTION_BY_ID[faction]).map((faction): PassportPage => {
    const scene = SCENARIO_ATLAS.find((entry) => entry.faction === faction)
    const place = scene && { id: scene.id, name: scene.name, wins: scenarios[scene.id]?.wins ?? 0 }
    const leaders = COMMANDERS.filter((commander) => commander.faction === faction)
      .map((commander) => ({ id: commander.id, name: commander.name, wins: commanderWins[commander.id] ?? 0, commander }))
    return { faction, place, leaders, complete: [...(place ? [place] : []), ...leaders].every((stamp) => stamp.wins > 0) }
  })
  const stamps = pages.flatMap((page) => [...(page.place ? [page.place] : []), ...page.leaders])
  return { pages, stamped: stamps.filter((stamp) => stamp.wins > 0).length, total: stamps.length }
}
