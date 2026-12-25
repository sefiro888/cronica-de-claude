import { rivalVoice } from '../battle/rivalVoices'
import { CARD_BY_ID, FACTION_HABITS, HABIT_ANSWERS, STARTER_DECKS, type FactionId } from '../game'
import type { LostGame } from '../store/aiMemory'
import type { Tally } from '../store/keepsakes'
import type { MatchRecord } from '../store/records'

type Versus = Readonly<Partial<Record<FactionId, Tally>>>

/** Con menos derrotas que estas nadie es tu némesis: solo te ha ganado. */
const NEMESIS_LOSSES = 3

/**
 * Tu némesis (idea G25): el pueblo que más veces te ha ganado, mientras te
 * lleve ventaja. En cuanto le igualas deja de serlo y puede tocarle a otro.
 */
export const nemesisOf = (versus: Versus): FactionId | undefined =>
  (Object.entries(versus) as [FactionId, Tally][])
    .map(([id, { played, won }]) => ({ id, won, lost: played - won }))
    .filter(({ won, lost }) => lost >= NEMESIS_LOSSES && lost > won)
    .sort((a, b) => b.lost - a.lost || a.won - b.won || a.id.localeCompare(b.id))[0]?.id

/** Partidas contra un pueblo hasta pillarle la costumbre a su comandante (idea G27). */
export const HABIT_GAMES = 2

/** Su manía y cómo aprovecharla, si ya la has visto bastante. */
export const knownHabit = (faction: FactionId, versus: Versus): { readonly tell: string; readonly answer: string } | undefined => {
  if ((versus[faction]?.played ?? 0) < HABIT_GAMES) return undefined
  const { habit, tell } = FACTION_HABITS[faction]
  return { tell, answer: HABIT_ANSWERS[habit] }
}

/** El nombre corto de una carta, sin el sobrenombre que va tras el punto. */
const shortName = (cardId: string | undefined): string | undefined => (cardId ? CARD_BY_ID[cardId]?.name.split(' · ')[0] : undefined)

export interface RivalPast {
  readonly versus: Versus
  readonly records: readonly MatchRecord[]
  /** Las partidas que perdió la IA, con las cartas que la vencieron. */
  readonly lost: readonly LostGame[]
}

/** Cómo te saluda un comandante de la IA según vuestras partidas (idea G24); sin pasado no dice nada especial. */
export const rivalGreeting = (faction: FactionId, { versus, records, lost }: RivalPast, commanderId?: string): string | undefined => {
  const tally = versus[faction]
  if (!tally?.played) return undefined
  const voice = rivalVoice(faction, commanderId)
  const last = records.find(({ mode, opponentDeckName }) => mode !== 'pvp' && STARTER_DECKS.find(({ name }) => name === opponentDeckName)?.faction === faction)
  const losses = tally.played - tally.won
  // Sin la última partida en el historial queda el recuento, que no se recorta.
  if (!last) return `Van ${tally.won} tuyas y ${losses} mías. ${tally.won > losses ? voice.back : voice.proud}`
  if (last.won) {
    const hero = shortName(lost.find((game) => game.faction === faction)?.cards[0])
    return `${hero ? `La última vez me venciste con ${hero}.` : `La última vez me ganaste en ${last.turns} turnos.`} ${voice.back}`
  }
  if (nemesisOf(versus) === faction) return `Te he vencido ${losses} veces. ${voice.proud}`
  return `${losses > 1 ? `Ya te he ganado ${losses} veces.` : `La última vez aguantaste ${last.turns} turnos.`} ${voice.proud}`
}

/** Lo que dice al caer, con cómo queda la cuenta. `versus` ya incluye la partida que acaba de terminar. */
export const rivalFarewell = (faction: FactionId, versus: Versus, commanderId?: string): string => {
  const tally = versus[faction]
  const score = !tally || tally.played < 2 ? ''
    : tally.won * 2 === tally.played ? ` Estamos empatados a ${tally.won}.`
      : ` Vamos ${tally.won} a ${tally.played - tally.won}.`
  return `${rivalVoice(faction, commanderId).yields}${score}`
}
