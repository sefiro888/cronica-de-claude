import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, applyAction, decisionOptions, type GameAction, type MatchState, type PlayerId, type Position } from '../game'
import { castImpact } from './castImpact'

/**
 * Las elecciones de una carta («elige a quién proteges», «dónde salta») se
 * hacen señalando en el propio tablero. Antes salía un cuadro que tapaba la
 * mesa entera y había que buscar «casilla 5, 3» en un desplegable, justo
 * cuando más falta hacía ver dónde estaba cada pieza.
 *
 * Aquí solo se traduce la decisión pendiente del motor a piezas y casillas que
 * se pueden señalar; quien valida es siempre el motor.
 */
export type DecisionAxis = 'row' | 'column'
type Decision = NonNullable<MatchState['pendingDecisions']>[number]
type Choice = Omit<Extract<GameAction, { type: 'resolve-choice' }>, 'type' | 'playerId' | 'decisionId' | 'skip'>

export interface DecisionCandidate {
  readonly id: string
  readonly cardId: string
  /** Sin casilla, la carta aún está en la mano o en el mazo. */
  readonly position?: Position
  readonly health?: number
  readonly owner: PlayerId
}

export interface DecisionView {
  readonly decision: Decision
  readonly title: string
  readonly note?: string
  readonly sourceName: string
  readonly sourceArt?: string
  /** Qué se señala ahora: una pieza o carta, una casilla, una fila o columna entera, o el reparto de lo escrutado. */
  readonly step: 'piece' | 'cell' | 'line' | 'scry'
  readonly candidates: readonly DecisionCandidate[]
  /** La pieza o carta ya elegida, a falta de su casilla. */
  readonly picked?: string
  readonly cells: readonly Position[]
  readonly axes: readonly DecisionAxis[]
  readonly axis: DecisionAxis
  /** Fichas del tablero que se pueden pulsar. */
  readonly targets: readonly string[]
  /** Ficha que se señala como origen: quien jura, quien se mueve. */
  readonly source?: string
}

const REASON_TITLES: Readonly<Record<string, string>> = {
  'centaur-retreat': 'Elige dónde retirarte',
  'mycelium-heal': 'Elige a quién curar en tu red',
  'mycelium-buff': 'Elige quién gana +1/+1 permanente',
  'mycelium-attack': 'Elige quién gana +1 de Ataque este turno',
  'mycelium-move': 'Elige quién gana +1 de Movimiento este turno',
  'mycelium-repair': 'Elige qué estructura de tu red reparar',
  'mycelium-link': 'Elige a qué casilla se mueve',
  'ally-attack': 'Elige quién gana Ataque este turno',
  'ally-heal': 'Elige a qué unidad aliada curar',
  'ally-mist': 'Elige qué casilla propia cubre la Niebla',
  'ally-shift': 'Elige qué aliada adyacente se desplaza',
  'ally-shield': 'Elige quién gana escudo',
  'ally-move': 'Elige quién gana Movimiento este turno',
  'ally-buff': 'Elige quién gana +1/+1 permanente',
  'orc-buff': 'Elige qué Orco gana +2/+2 permanente',
  'ally-cleanse': 'Elige a quién alivias',
  'ally-petardazo': 'Elige quién gana Petardazo',
  'tower-strike': 'Empate: elige a qué enemiga dispara',
  oath: '¿A quién jura proteger?',
  'solemn-oath': 'Elige a quién protege',
  'guard-swap': 'Elige con quién cambia de sitio',
  'enemy-destroy': 'Elige qué estructura desactivar',
  'enemy-silence': 'Elige qué estructura silenciar',
  'enemy-pick-lock': 'Elige qué estructura forzar',
  'enemy-stun': 'Elige a qué unidad aturdir',
  'enemy-freeze': 'Elige a qué unidad congelar',
  'enemy-damage': 'Elige quién recibe el daño',
  ambush: 'Elige quién salta',
  'hatchling-health': 'Elige qué Cría gana +0/+2',
  'law-prey': 'Elige a quién devora',
  'pile-return': 'Elige sobre qué Despojos vuelve',
  'gate-exit': 'Elige quién cruza la galería',
  'frost-anchor': 'Elige dónde cae el ancla',
  'swap-first': 'Elige a la primera que cruza',
  'swap-second': 'Elige con quién cambia de sitio',
  'clay-bull': 'Elige quién será el toro',
  shoreless: 'Elige quién vuelve a la carga',
  'deep-root': 'Elige a quién sostiene la raíz',
  eclipse: 'Elige a quién oculta el eclipse',
  evacuate: 'Elige a quién evacúas',
  names: 'Elige a qué Campeón nombras',
  'beast-call': 'Elige qué criatura acude',
  'open-cell': 'Elige a quién abres la celda',
  'champion-call': 'Elige a qué Campeón llamas',
  'dwarf-safe-path': 'Elige la casilla del camino seguro',
  'corsair-boarding': 'Puedes mover una casilla a la unidad',
  'corsair-escape': 'Elige el destino de la huida',
  'corsair-leave-mist': '¿Dejar Niebla en la casilla abandonada?',
}

const KIND_TITLES: Readonly<Record<Decision['kind'], string>> = {
  formation: 'Elige quién gana Formación', move: 'Elige qué unidad mueves', sink: 'Elige a quién hunde el Canto', line: 'Elige la fila o la columna',
  gate: 'Elige dónde construir la puerta', mist: 'Elige dónde extender la Niebla', mycelium: 'Elige una unidad de tu red',
  'mycelium-power': 'Elige la red que florecerá', ally: 'Elige una unidad aliada', enemy: 'Elige una unidad enemiga',
  spoils: 'Elige qué Despojos quemar', deploy: 'Elige quién entra', scry: '¿Qué dejas arriba y qué mandas al fondo?', discard: 'Elige qué carta descartas',
}

const REASON_NOTES: Readonly<Record<string, string>> = {
  oath: 'Mientras sigan juntas, los golpes contra ella los recibe tu Campeón, y aguantarlos le da una Gesta. Si se separan, el Juramento se rompe.',
  'enemy-silence': 'Perderá su texto hasta el final del próximo turno del rival.',
  'enemy-pick-lock': 'Si tiene 3 de Resistencia o menos, la destruyes; si no, queda silenciada.',
  'ally-cleanse': 'Se le quita lo que más le estorbe: Congelada, Aturdida, Silenciada, Infectada o Maldita, por ese orden.',
  'ally-petardazo': 'Cuando sea destruida, hará 2 de daño a todas las unidades de al lado, también a las tuyas.',
  ambush: 'Podrá moverse este mismo turno.',
  'pile-return': 'Los devora al llegar: +1 de Ataque y +1 de Vida para siempre.',
  'gate-exit': 'Aparece junto a una de tus puertas y gana escudo.',
  'frost-anchor': 'Gana escudo 3, y las enemigas que tenga al lado se congelan 1 turno.',
  'swap-first': 'Después eliges con quién intercambia la casilla.',
  'clay-bull': 'Tendrá Guardia para siempre: las enemigas que la tengan al alcance deben atacarla a ella primero.',
  shoreless: 'Puede volver a moverse y a atacar, y gana Perforar hasta el final del turno.',
  'deep-root': 'Gana +2 de Ataque hasta el final del turno.',
  evacuate: 'Vuelve a tu mano y su casilla estalla: 4 de daño a cada unidad enemiga de al lado.',
  names: 'Gana 2 Gestas y escudo 3. Con 3 Gestas se convierte en Leyenda.',
  'beast-call': 'Entra por una columna lateral de tu mitad, con sus efectos de entrada.',
  'open-cell': 'Aparece junto a una enemiga y puede moverse y atacar este turno.',
  'law-prey': 'La unidad elegida se destruye y el Superdepredador gana su coste en Ataque y Vida, hasta +3.',
}

/** «Escruta 2 y roba 1» se entiende mejor diciendo qué viene después. */
const deckNote = ({ kind, remaining, thenDraw = 0 }: Decision): string | undefined =>
  kind === 'scry' ? thenDraw ? `Al terminar robas ${thenDraw === 1 ? 'la primera' : `las ${thenDraw} primeras`}.` : 'La primera es la próxima que robarás.'
    : kind === 'discard' ? remaining > 1 ? `Tienes que descartar ${remaining}.` : 'Irá a tu descarte sin jugarse.' : undefined

const PLURALS: Readonly<Partial<Record<Decision['kind'], string>>> = { mist: 'casillas', gate: 'puertas' }

export const decisionView = (match: MatchState | undefined, me: PlayerId, picked?: string, axis?: DecisionAxis): DecisionView | undefined => {
  const decision = match?.pendingDecisions?.[0]
  if (!match || !decision || decision.owner !== me) return undefined
  const options = decisionOptions(match, decision)
  const ids = [...new Set(options.flatMap(({ pieceId }) => pieceId ? [pieceId] : []))]
  const stock = [...match.players[me].hand, ...match.players[me].deck, ...match.players[me].discard]
  const candidates = ids.flatMap((id): DecisionCandidate[] => {
    const piece = match.board.find(({ instanceId }) => instanceId === id)
    if (piece) return [{ id, cardId: piece.cardId, position: piece.position, health: piece.currentHealth, owner: piece.owner }]
    const card = stock.find(({ instanceId }) => instanceId === id)
    return card ? [{ id, cardId: card.cardId, owner: me }] : []
  })
  const needsCell = options.some(({ to }) => to)
  // Con una sola candidata no hay nada que preguntar: se pasa a la casilla.
  const chosen = needsCell ? ids.includes(picked ?? '') ? picked : ids.length === 1 ? ids[0] : undefined : undefined
  const step = decision.kind === 'line' || decision.kind === 'scry' ? decision.kind : needsCell && (chosen || !ids.length) ? 'cell' : 'piece'
  const axes = [...new Set(options.flatMap((option) => option.axis ? [option.axis] : []))]
  const cells = step === 'cell' ? options.filter((option) => option.to && option.pieceId === chosen).map(({ to }) => to!) : []
  // Un poder se resuelve con una carta virtual («<id>-power»): quien pregunta es su comandante.
  const source = CARD_BY_ID[decision.sourceCardId] ?? COMMANDER_BY_ID[decision.sourceCardId.replace(/-power$/, '')]
  const title = (decision.reason && REASON_TITLES[decision.reason]) ?? KIND_TITLES[decision.kind]
  return {
    decision, step, candidates, picked: chosen, cells, axes,
    axis: axis && axes.includes(axis) ? axis : axes[0] ?? 'row',
    // Tras elegir a la que se mueve, la pregunta ya es otra: a dónde.
    title: step === 'cell' && ids.length && decision.reason !== 'pile-return' ? `¿Dónde ${decision.kind === 'deploy' ? 'aparece' : 'se coloca'}?` : title,
    note: deckNote(decision) ?? (decision.remaining > 1 ? `Puedes elegir hasta ${decision.remaining} ${PLURALS[decision.kind] ?? 'unidades distintas'}.` : decision.reason && REASON_NOTES[decision.reason]),
    sourceName: source?.name ?? 'Elección táctica', sourceArt: source?.art.webp,
    targets: candidates.filter(({ position }) => position).map(({ id }) => id),
    source: decision.actorPieceId ?? (chosen && match.board.some(({ instanceId }) => instanceId === chosen) ? chosen : undefined),
  }
}

export const resolveChoice = (view: DecisionView, choice: Choice | 'skip'): GameAction => ({
  type: 'resolve-choice', playerId: view.decision.owner, decisionId: view.decision.id, ...(choice === 'skip' ? { skip: true } : choice),
})

const samePlace = (a: Position, b: Position) => a.x === b.x && a.y === b.y

/** Lo que significa pulsar una casilla: una jugada, una pieza que falta por situar, o nada. */
export const chooseAt = (view: DecisionView, cell: Position): { readonly choice?: Choice; readonly pick?: string } => {
  if (view.step === 'line') return { choice: { axis: view.axis, index: view.axis === 'row' ? cell.y : cell.x } }
  if (view.step === 'cell') {
    const to = view.cells.find((entry) => samePlace(entry, cell))
    if (to) return { choice: { ...(view.picked ? { pieceId: view.picked } : {}), to } }
  }
  const candidate = view.candidates.find(({ position }) => position && samePlace(position, cell))
  return candidate ? choosePiece(view, candidate.id) : {}
}

export const choosePiece = (view: DecisionView, id: string): { readonly choice?: Choice; readonly pick?: string } => {
  if (!view.candidates.some((candidate) => candidate.id === id)) return {}
  return view.decision.kind === 'move' || view.decision.kind === 'deploy' ? { pick: id } : { choice: { pieceId: id } }
}

/**
 * Qué pasaría con esa elección, ensayada en el motor: se lee «Oso Forestal:
 * −2 Vida» antes de confirmar nada.
 */
export const choiceForecast = (match: MatchState, view: DecisionView, choice: Choice): string | undefined => {
  const result = applyAction({ ...match, animations: [] }, resolveChoice(view, choice))
  if (!result.ok) return undefined
  const { pieces, nexus } = castImpact(match, result.state)
  const lines = pieces.flatMap((piece) => {
    const changes = piece.changes.filter(({ label }) => label !== 'Desplazada' && label !== 'Entra en juego').map(({ label }) => label)
    return changes.length ? [`${CARD_BY_ID[piece.cardId]?.name.split(',')[0]}: ${changes.join(', ')}`] : []
  })
  for (const owner of ['player', 'ai'] as const) if (nexus[owner]) lines.push(`${owner === view.decision.owner ? 'Tu Nexo' : 'Nexo rival'}: ${nexus[owner]! > 0 ? '+' : '−'}${Math.abs(nexus[owner]!)} Vida`)
  return lines.length ? `${lines.slice(0, 3).join(' · ')}${lines.length > 3 ? ` y ${lines.length - 3} más` : ''}` : undefined
}
