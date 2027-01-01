import { nextRandom } from '../game/random'

/**
 * H12 · Serie de tres mazos. Cada uno lleva tres, prohíbe uno del otro y
 * juega con los dos que le quedan. Con el que ya ha ganado no repite: gana la
 * serie quien vence con los dos. Lógica pura; los mazos son ids de baraja.
 * La usan igual la serie contra la IA (`store/trio.ts`) y la de la sala (`store/duel.ts`).
 */
export const TRIO_SIZE = 3
export const TRIO_GOAL = 2

export type TrioSide = 'mine' | 'theirs'
export interface TrioGame { readonly mine: string; readonly theirs: string; readonly won: boolean }
export interface TrioSeries {
  readonly id: string
  readonly seed: number
  readonly mine: readonly string[]
  readonly theirs: readonly string[]
  /** El mazo que ha perdido cada lado, elegido por el otro. */
  readonly banned?: Readonly<Record<TrioSide, string>>
  readonly games: readonly TrioGame[]
  /** Mazos de la partida en curso, ya elegidos por los dos. */
  readonly next?: { readonly mine: string; readonly theirs: string }
}

/** Lo justo para saber qué puede sacar cada uno: es lo que se guarda de una serie contra otra persona. */
export type TrioDecks = Pick<TrioSeries, 'mine' | 'theirs' | 'banned' | 'games'>

const draw = <T,>(items: readonly T[], seed: number): T => items[Math.floor(nextRandom(seed >>> 0 || 1).value * items.length)]!

export const trioWins = (series: Pick<TrioSeries, 'games'>): readonly [mine: number, theirs: number] => {
  const mine = series.games.filter((game) => game.won).length
  return [mine, series.games.length - mine]
}

/** Quién ha ganado la serie, o undefined si sigue. */
export const trioWinner = (series: Pick<TrioSeries, 'games'>): TrioSide | undefined => {
  const [mine, theirs] = trioWins(series)
  return mine >= TRIO_GOAL ? 'mine' : theirs >= TRIO_GOAL ? 'theirs' : undefined
}

/** Mazos que un lado puede sacar en la próxima partida. */
export const trioAvailable = (series: TrioDecks, side: TrioSide): readonly string[] =>
  series[side].filter((deck) => deck !== series.banned?.[side]
    && !series.games.some((game) => game[side] === deck && game.won === (side === 'mine')))

/** Empieza contra la IA: ella trae otros tres mazos, distintos de los tuyos. */
export const createTrio = (mine: readonly string[], all: readonly string[], seed: number): TrioSeries => {
  if (new Set(mine).size !== TRIO_SIZE || mine.some((deck) => !all.includes(deck))) throw new Error('Hacen falta tres mazos distintos.')
  const theirs: string[] = []
  for (let step = 0; theirs.length < TRIO_SIZE; step += 1) theirs.push(draw(all.filter((deck) => !mine.includes(deck) && !theirs.includes(deck)), seed + step * 7919))
  return { id: `trio-${seed}`, seed, mine: [...mine], theirs, games: [] }
}

/** La IA prohíbe el mazo con el que más ganas; si no hay diferencia, lo sortea. */
export const rivalBan = (series: TrioSeries, winsWith: (deck: string) => number): string => {
  const most = Math.max(...series.mine.map(winsWith))
  return draw(series.mine.filter((deck) => winsWith(deck) === most), series.seed ^ 0x6a09)
}

export const banDecks = (series: TrioSeries, theirDeck: string, myDeck: string): TrioSeries =>
  series.banned || !series.theirs.includes(theirDeck) || !series.mine.includes(myDeck) ? series : { ...series, banned: { mine: myDeck, theirs: theirDeck } }

/** Eliges mazo y el rival saca el suyo a la vez: no espera a ver el tuyo. */
export const chooseTrioDeck = (series: TrioSeries, deck: string): TrioSeries => {
  if (!series.banned || series.next || trioWinner(series) || !trioAvailable(series, 'mine').includes(deck)) return series
  return { ...series, next: { mine: deck, theirs: draw(trioAvailable(series, 'theirs'), series.seed + 104729 * (series.games.length + 1)) } }
}

/** Apunta la partida en curso; llamarlo dos veces no cuenta dos. */
export const recordTrio = (series: TrioSeries, won: boolean): TrioSeries =>
  series.next ? { ...series, games: [...series.games, { ...series.next, won }], next: undefined } : series

/** Con la serie ya ganada, jugar otra vez empieza una nueva con los mismos mazos y las mismas prohibiciones. */
export const reopenTrio = (series: TrioDecks): TrioDecks => (trioWinner(series) ? { ...series, games: [] } : series)

/** Apunta una partida de la sala, con los mazos que se vieron en la mesa. */
export const addTrioGame = (series: TrioDecks, game: TrioGame): TrioDecks => {
  const open = reopenTrio(series)
  return { ...open, games: [...open.games, game] }
}

/** Marca de cada partida, para reconocer la guardada al recargar. */
export const trioKey = (series: TrioSeries): string => `serie|${series.id}|${series.games.length}`
export const trioGameSeed = (series: TrioSeries): number => (Math.imul(series.seed ^ (series.games.length + 1), 0x9e3779b1) >>> 0) || 1
