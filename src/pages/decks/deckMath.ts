import { CARD_BY_ID, cardsForFaction, type CardDefinition, type DeckEntry, type FactionId } from '../../game'
import { balancedShuffle } from '../../game/deckOrder'
import { ACTION_CARDS, MANA_CARDS, copyLimit } from '../../store/decks'
import { totalCost } from '../../utils/cardLabels'

const HAND = 10
const SHUFFLES = 300
/** Tu quinto turno: diez de la mano inicial más un robo por turno. */
const BY_TURN = 5

export const costOf = (card: CardDefinition): number => totalCost(card.cost.generic, card.cost.colored)

export interface DeckOdds {
  /** Fuentes que vienen de media en la mano inicial. */
  readonly sources: number
  /** De cada cien manos, las que traen entre tres y seis fuentes. */
  readonly steady: number
  /** Con dos pueblos: de cada cien partidas, las que tienen fuentes de los dos en tu tercer turno. */
  readonly both?: number
  /** De cada cien partidas, en cuántas has visto ya cada carta antes de tu quinto turno. */
  readonly seen: ReadonlyMap<string, number>
}

/**
 * Las cuentas del mazo (G11). Se baraja de verdad, con el mismo reparto sin
 * rachas de la partida, en vez de usar la fórmula de un mazo barajado al azar:
 * daría otros números y engañaría justo en lo que se quiere saber.
 */
export const deckOdds = (entries: readonly DeckEntry[]): DeckOdds | undefined => {
  const cards = entries.flatMap(({ cardId, count }) => CARD_BY_ID[cardId]
    ? Array.from({ length: count }, (_, copy) => ({ instanceId: `${cardId}-${copy}`, cardId })) : [])
  if (cards.length < HAND + BY_TURN) return undefined
  const seen = new Map<string, number>()
  let sources = 0
  let steady = 0
  let both = 0
  const peoples = new Set(cards.flatMap(({ cardId }) => CARD_BY_ID[cardId]!.type === 'mana' ? [CARD_BY_ID[cardId]!.faction] : []))
  for (let seed = 1; seed <= SHUFFLES; seed += 1) {
    const order = balancedShuffle(cards, seed * 7919)
    const hand = order.slice(0, HAND)
    const inHand = hand.filter(({ cardId }) => CARD_BY_ID[cardId]!.type === 'mana').length
    sources += inHand
    if (inHand >= 3 && inHand <= 6) steady += 1
    const soon = new Set(order.slice(0, HAND + 2).flatMap(({ cardId }) => CARD_BY_ID[cardId]!.type === 'mana' ? [CARD_BY_ID[cardId]!.faction] : []))
    if (soon.size === peoples.size) both += 1
    for (const cardId of new Set(order.slice(0, HAND + BY_TURN - 1).map((card) => card.cardId))) seen.set(cardId, (seen.get(cardId) ?? 0) + 1)
  }
  const percent = (value: number) => Math.round((value * 100) / SHUFFLES)
  return {
    sources: Math.round((sources * 10) / SHUFFLES) / 10, steady: percent(steady), ...(peoples.size > 1 ? { both: percent(both) } : {}),
    seen: new Map([...seen].map(([cardId, times]) => [cardId, percent(times)])),
  }
}

interface Need {
  readonly id: string
  readonly fits: (card: CardDefinition) => boolean
  readonly enough: number
  readonly say: (have: number) => string
}

/** Sirve para quitar de en medio a alguien sin pelear cuerpo a cuerpo. Se mira el texto: es lo que lee quien monta el mazo. */
const isRemoval = (card: CardDefinition): boolean => (card.type !== 'unit' || /al (entrar|alzarse)/i.test(card.rules))
  && /(daño a|destruye|congela|aturde|devuelve|empuja)[^.]{0,45}(una unidad(?! aliada)|unidades|enemig|rival|pieza)/i.test(card.rules)

/** Lo que le falta a un mazo para no quedarse vendido, de más a menos grave. */
const NEEDS: readonly Need[] = [
  { id: 'tropas', enough: 14, fits: (card) => card.type === 'unit', say: (have) => `Llevas pocas unidades (${have}). Sin nadie delante, tu Nexo se queda solo.` },
  { id: 'principio', enough: 7, fits: (card) => costOf(card) <= 2, say: (have) => `Te falta juego en los primeros turnos: solo ${have} ${have === 1 ? 'carta cuesta' : 'cartas cuestan'} 2 o menos.` },
  { id: 'respuestas', enough: 2, fits: isRemoval, say: (have) => have ? 'Solo una carta tuya quita de en medio a una unidad sin tener que pelear.' : 'No tienes con qué quitar de en medio a una unidad sin pelear con ella.' },
  { id: 'lejos', enough: 2, fits: (card) => card.type === 'unit' && (card.range ?? 1) >= 2, say: () => 'Casi nadie golpea de lejos: te costará castigar a quien se queda atrás.' },
  { id: 'pegada', enough: 3, fits: (card) => card.type === 'unit' && (card.attack ?? 0) >= 4, say: () => 'Te falta pegada para rematar: casi ninguna unidad llega a 4 de Ataque.' },
]

export interface DeckAdvice {
  readonly id: string
  readonly text: string
  /** Cartas que ya tienes y lo arreglarían. */
  readonly fixes: readonly CardDefinition[]
}

const HEAVY = 8

/** Puntos flacos del mazo (G12): como mucho tres, y con qué se arreglan. */
export const deckAdvice = (entries: readonly DeckEntry[], pool: readonly CardDefinition[]): readonly DeckAdvice[] => {
  const mine = entries.flatMap(({ cardId, count }) => CARD_BY_ID[cardId] && CARD_BY_ID[cardId]!.type !== 'mana' ? [{ card: CARD_BY_ID[cardId]!, count }] : [])
  const total = mine.reduce((sum, { count }) => sum + count, 0)
  // Un mazo a medio hacer flojea en todo: el consejo sería ruido.
  if (total < ACTION_CARDS * 0.6) return []
  const room = (card: CardDefinition) => (entries.find(({ cardId }) => cardId === card.id)?.count ?? 0) < copyLimit(card)
  const found: DeckAdvice[] = NEEDS.flatMap((need) => {
    const have = mine.reduce((sum, { card, count }) => need.fits(card) ? sum + count : sum, 0)
    if (have >= need.enough) return []
    const fixes = pool.filter((card) => card.type !== 'mana' && need.fits(card) && room(card)).sort((a, b) => costOf(a) - costOf(b) || a.name.localeCompare(b.name, 'es')).slice(0, 3)
    return [{ id: need.id, text: need.say(have), fixes }]
  })
  const heavy = mine.reduce((sum, { card, count }) => costOf(card) >= 5 ? sum + count : sum, 0)
  if (heavy > HEAVY) {
    const cheap = pool.filter((card) => card.type === 'unit' && costOf(card) <= 3 && room(card)).sort((a, b) => costOf(a) - costOf(b)).slice(0, 3)
    found.push({ id: 'pesado', text: `Llevas ${heavy} cartas de 5 o más: habrá turnos con la mano llena y nada que pagar.`, fixes: cheap })
  }
  return found.slice(0, 3)
}

/** Palabras de una carta que dicen «esto va con lo otro»: su estirpe, sus reglas con nombre propio y su elemento. */
const themesOf = (card: CardDefinition): readonly string[] => [
  ...card.keywords.map((keyword) => `clave:${keyword}`),
  ...(card.subtype ?? '').toLocaleLowerCase('es').split(/[^\p{L}]+/u).filter((word) => word.length > 3).map((word) => `estirpe:${word}`),
  // Las mecánicas van con mayúscula en mitad de la frase: Formación, Micelio, Sacrificio…
  ...[...card.rules.matchAll(/(?<=[^.:!?\s]\s)(\p{Lu}\p{Ll}{3,})/gu)].map(([word]) => `regla:${word.toLocaleLowerCase('es')}`),
]

const BANDS = [{ upTo: 2, want: 12 }, { upTo: 4, want: 12 }, { upTo: 99, want: 6 }] as const
const bandOf = (card: CardDefinition): number => BANDS.findIndex(({ upTo }) => costOf(card) <= upTo)

/**
 * «Termínamelo» (G13): respeta lo que ya hay y completa con las cartas del
 * jugador que más tienen que ver con ellas, sin descuidar la curva de coste.
 */
export const finishDeck = (faction: FactionId, entries: readonly DeckEntry[], available: readonly CardDefinition[], allyMana = 0, ally?: FactionId): readonly DeckEntry[] => {
  const counts = new Map(entries.map(({ cardId, count }) => [cardId, count]))
  const kept = entries.flatMap(({ cardId, count }) => CARD_BY_ID[cardId] && CARD_BY_ID[cardId]!.type !== 'mana' ? [{ card: CARD_BY_ID[cardId]!, count }] : [])
  const weights = new Map<string, number>()
  for (const { card, count } of kept) for (const theme of new Set(themesOf(card))) weights.set(theme, (weights.get(theme) ?? 0) + count)
  const bands = BANDS.map(({ want }) => want as number)
  for (const { card, count } of kept) bands[bandOf(card)]! -= count
  let left = ACTION_CARDS - kept.reduce((sum, { count }) => sum + count, 0)
  let troops = kept.reduce((sum, { card, count }) => card.type === 'unit' ? sum + count : sum, 0)
  const pool = available.filter((card) => card.type !== 'mana' && card.faction === faction)
  const affinity = new Map(pool.map((card) => [card.id, themesOf(card).reduce((sum, theme) => sum + (weights.get(theme) ?? 0), 0)]))
  const most = Math.max(1, ...affinity.values())
  while (left > 0) {
    const open = pool.filter((card) => (counts.get(card.id) ?? 0) < copyLimit(card))
    if (!open.length) break
    const worth = (card: CardDefinition) => {
      const copies = counts.get(card.id) ?? 0
      return (affinity.get(card.id)! / most) * 3
        + (bands[bandOf(card)]! > 0 ? 2 : -2)
        + (card.type === 'unit' && troops < 18 ? 1.2 : 0)
        // Dos copias se ven casi siempre; a partir de ahí, mejor variedad.
        + (copies === 1 ? 0.6 : copies >= 2 ? -1.4 * (copies - 1) : 0)
    }
    const pick = open.reduce((best, card) => worth(card) > worth(best) || (worth(card) === worth(best) && card.id < best.id) ? card : best)
    counts.set(pick.id, (counts.get(pick.id) ?? 0) + 1)
    bands[bandOf(pick)]! -= 1
    if (pick.type === 'unit') troops += 1
    left -= 1
  }
  const source = cardsForFaction(faction).find((card) => card.type === 'mana')
  const allySource = ally && cardsForFaction(ally).find((card) => card.type === 'mana')
  const allyCards = kept.reduce((sum, { card, count }) => card.faction === ally ? sum + count : sum, 0)
  if (allySource && allyCards && !allyMana) counts.set(allySource.id, Math.min(10, Math.ceil(allyCards / 2)))
  const sources = [...counts].reduce((sum, [cardId, count]) => CARD_BY_ID[cardId]?.type === 'mana' ? sum + count : sum, 0)
  if (source && sources < MANA_CARDS) counts.set(source.id, (counts.get(source.id) ?? 0) + MANA_CARDS - sources)
  return [...counts].map(([cardId, count]) => ({ cardId, count }))
}
