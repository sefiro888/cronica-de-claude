import { CARD_BY_ID, STARTER_DECKS, cardsForFaction, type CardDefinition, type DeckEntry, type FactionId } from '../game'
import { FACTION_RANKS } from '../store/factionRank'
import { isCardDiscovered, useCollection } from '../store/collection'
import { copyLimit, useDecks } from '../store/decks'

/**
 * Mejora 119 · un mazo con argumento por facción, que se gana subiendo de
 * rango con ella. El mazo inicial enseña un poco de todo; este apuesta por una
 * sola idea. Al recogerlo trae consigo las cartas que aún no se conocían.
 */
export interface ThemeDeck {
  readonly name: string
  /** Qué cuenta y a qué juega, en una frase. */
  readonly motto: string
  /** Lo que buscan sus cartas, en el tipo o en el texto de reglas. */
  readonly focus: RegExp
}

export const THEME_DECKS: Readonly<Partial<Record<FactionId, ThemeDeck>>> = {
  genios: { name: 'Contratos de Medianoche', motto: 'Escruta las cláusulas y prepara tus Deseos antes de pagar su precio.', focus: /deseo|escruta|roba|contrato/i },
  licantropos: { name: 'Lobos del Eclipse', motto: 'Una manada de lobos permanentes sostiene a quienes aún necesitan transformarse.', focus: /lobo|transformación|perforar/i },
  fury: { name: 'La Jauría de la Caldera', motto: 'Bestias que salen corriendo de la lava y no esperan a que termine el humo.', focus: /bestia|dragón|impulso/i },
  arcane: { name: 'Invierno de Cristal', motto: 'Congela, aturde y espera. Lo que no se mueve no puede ganarte.', focus: /congela|aturde|escarcha|guardia/i },
  nature: { name: 'La Manada Verde', motto: 'Un bosque entero de colmillos que se cuidan entre ellos.', focus: /bestia|árbol|recupera/i },
  order: { name: 'Muralla de Plumas', motto: 'Escudos delante, alas detrás. Nadie llega entero al altar.', focus: /escudo|volador/i },
  shadow: { name: 'El Último Descarte', motto: 'Cada carta que pierdes se levanta riendo.', focus: /descarta|muerto|vínculo/i },
  void: { name: 'Hambre de la Fractura', motto: 'Horrores que empujan, atraviesan y no recuerdan por qué.', focus: /horror|perforar|empuja|destruye/i },
  duna: { name: 'Sentencia Firme', motto: 'El Juicio ya está escrito; tus unidades solo vienen a leerlo.', focus: /juicio/i },
  fimbul: { name: 'La Marcha del Desafío', motto: 'Soldados del hielo que retan de frente y no aceptan un no.', focus: /soldado|guerrero|desafío|perforar/i },
  samsara: { name: 'Mil Regresos', motto: 'Caer es solo la forma que tiene la Rueda de tomar impulso.', focus: /renacer|vuelve/i },
  jade: { name: 'Decreto del Dragón', motto: 'Reclama el Mandato y no lo sueltes: cada turno pesa más.', focus: /mandato/i },
  olimpo: { name: 'Exceso Divino', motto: 'Hybris a manos llenas. El castigo ya llegará, y será para otro.', focus: /hybris|metamorfosis/i },
  sol: { name: 'El Quinto Banquete', motto: 'El Sol tiene hambre y tú sabes poner la mesa.', focus: /sacrific/i },
  bestiario: { name: 'Los que No Caben en el Libro', motto: 'Criaturas tan grandes que el cronista tuvo que pegar páginas.', focus: /bestia|dragón|volador/i },
  plaga: { name: 'Noche de Fiebre', motto: 'Primero la mordedura. Luego, el silencio de la calle entera.', focus: /infecta|contagio/i },
  marea: { name: 'Luna de Pleamar', motto: 'Empuja con la ola que sube y remata con la que se retira.', focus: /pleamar|bajamar|empuja/i },
  forja: { name: 'Turno de Noche', motto: 'Autómatas, estructuras y ni un solo descanso para el café.', focus: /autómata|ensamblaje/i },
  goblins: { name: '¿Y Este Botón?', motto: 'Todo lo que explota estaba previsto. Casi todo.', focus: /petardazo|chispa/i },
  tercios: { name: 'Pica en Flandes', motto: 'Hombro con hombro, sin prisa y sin un hueco.', focus: /formación|descarga/i },
  kalevala: { name: 'El Canto que Cuenta', motto: 'Cada verso deja un contador. La canción es muy larga.', focus: /contador/i },
  orcos: { name: 'Muro de Trofeos', motto: 'Cada batalla deja un recuerdo colgado, y cada recuerdo pega más fuerte.', focus: /trofeo|despojos/i },
  corsarios: { name: 'Velas en la Niebla', motto: 'Nadie los vio llegar. Las bodegas vacías dicen que estuvieron.', focus: /niebla|saqueo/i },
  hongos: { name: 'Todo Está Conectado', motto: 'Lo que toca a uno lo sienten todos. Lo que toca a todos no lo cuenta nadie.', focus: /comparte|compart/i },
  enanos: { name: 'Puerta Cerrada', motto: 'Se entra cuando ellos digan. Y todavía no lo han dicho.', focus: /puerta|cerrada/i },
  centauros: { name: 'Horizonte al Galope', motto: 'Golpear, girar, perderse en la hierba y volver a empezar.', focus: /marcha|retirada|moverse/i },
  minotauros: { name: 'Línea Recta', motto: 'El laberinto tiene muchas vueltas. La embestida, ninguna.', focus: /avanzar|avance|carga|primer /i },
  colosos: { name: 'La Gran Migración', motto: 'El suelo avisa mucho antes de que se vea la manada.', focus: /rebaño|herbívoro/i },
  alba: { name: 'El Juramento Entero', motto: 'Ningún Campeón cruza la línea sin quien le cubra la espalda.', focus: /juramento|compañero/i },
  grillete: { name: 'Mala Fama', motto: 'Que hablen. Cada rumor abre una puerta que antes estaba cerrada.', focus: /infamia|deserción/i },
}

/** Rango con la facción que abre su mazo temático. */
export const THEME_RANK = FACTION_RANKS.find((rank) => rank.name === 'Campeón')!

const costOf = (card: CardDefinition): number =>
  card.cost.generic + Object.values(card.cost.colored).reduce((sum, amount) => sum + (amount ?? 0), 0)

export const fitsTheme = (card: CardDefinition, theme: ThemeDeck): boolean =>
  theme.focus.test(`${card.subtype ?? ''} ${card.rules}`)

/** Treinta cartas de acción con curva jugable y el tema por delante. Siempre sale la misma lista. */
export const buildThemeDeck = (deckId: string): readonly DeckEntry[] => {
  const deck = STARTER_DECKS.find((candidate) => candidate.id === deckId)
  const theme = deck && THEME_DECKS[deck.faction]
  if (!deck || !theme) return []
  const played = new Set(deck.cards.map((entry) => entry.cardId))
  const pool = cardsForFaction(deck.faction)
    .filter((card) => card.type !== 'mana')
    .map((card) => ({
      card,
      cost: costOf(card),
      // Primero el tema; a igualdad, las unidades (un mazo sin quien ocupe el campo no juega) y lo ya probado.
      score: (fitsTheme(card, theme) ? 4 : 0) + (card.type === 'unit' ? 1 : 0) + (played.has(card.id) ? 0.5 : 0) - costOf(card) * 0.05,
    }))
    .sort((a, b) => b.score - a.score || a.card.id.localeCompare(b.card.id))
  const counts = new Map<string, number>()
  const fill = (min: number, max: number, quota: number, copies: number) => {
    let left = quota
    for (const { card, cost } of pool) {
      if (left === 0) break
      if (cost < min || cost > max) continue
      const count = Math.min(left, copies, copyLimit(card) - (counts.get(card.id) ?? 0))
      if (count <= 0) continue
      counts.set(card.id, (counts.get(card.id) ?? 0) + count)
      left -= count
    }
    return left
  }
  // Lo que un tramo no llena lo recogen los demás: hay facciones con pocas cartas baratas.
  const spare = fill(0, 2, 13, 3) + fill(3, 4, 11, 3) + fill(5, 99, 6, 2)
  if (spare > 0) fill(0, 99, spare, 4)
  return [
    ...deck.cards.filter((entry) => CARD_BY_ID[entry.cardId]?.type === 'mana').map((entry) => ({ ...entry })),
    ...[...counts].map(([cardId, count]) => ({ cardId, count })),
  ]
}

/** Entrega el mazo: descubre lo que falte de él y lo deja como lista activa. */
export const claimThemeDeck = (deckId: string): string | undefined => {
  const deck = STARTER_DECKS.find((candidate) => candidate.id === deckId)
  const theme = deck && THEME_DECKS[deck.faction]
  const cards = buildThemeDeck(deckId)
  if (!theme || cards.length === 0) return undefined
  useCollection.setState((state) => {
    const owned = { ...state.owned }
    for (const { cardId } of cards) if (!isCardDiscovered(cardId, owned)) owned[cardId] = { count: 1, foils: 0 }
    return { owned }
  })
  return useDecks.getState().createList(deckId, theme.name, cards)
}
