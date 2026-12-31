import {
  BATTLE_CARD_BY_ID as CARD_BY_ID, STARTER_DECKS, applyAction, createMatch, decisionOptions, getValidAttacks, getValidDeploymentPositions,
  spellNeedsPiece, validSpellTargets, isAlbaChampion,
  type BoardPiece, type CardDefinition, type GameAction, type MatchState, type PlayerId, type Position,
} from '../game'
import { castImpact, type CastImpact } from '../battle/castImpact'
import { miniNexus, miniPieces, type MiniFrame } from './miniFrame'
import { wishesRemaining } from '../game/geniosLicantropos'

/**
 * «Explícame esta carta» (F28): la carta jugada de verdad en una mesa de
 * ejemplo. No hay nada escrito a mano por carta: se monta una situación, se
 * ensaya la jugada en el motor con todas las casillas y objetivos posibles y
 * se enseña la que mejor deja ver lo que hace. Así las 1.400 cartas tienen su
 * demostración y ninguna puede contar algo distinto de lo que pasa jugando.
 */
const CARDS = Object.values(CARD_BY_ID)
const HAND_ID = 'demo'

const plain = (faction: string, health: number, avoid?: string): CardDefinition | undefined =>
  CARDS.filter((card) => card.type === 'unit' && card.faction === faction && card.id !== avoid && !card.unique && (card.attack ?? 0) > 0)
    .sort((a, b) => (Math.abs((a.health ?? 0) - health) + a.effects.length * 2 + a.keywords.length * 2)
      - (Math.abs((b.health ?? 0) - health) + b.effects.length * 2 + b.keywords.length * 2) || a.id.localeCompare(b.id))[0]

/** La unidad más grande de la facción, con sus habilidades: algunas cartas la necesitan. */
const biggest = (card: CardDefinition): CardDefinition | undefined => CARDS
  .filter((entry) => entry.type === 'unit' && entry.faction === card.faction && entry.id !== card.id)
  .sort((a, b) => Number(isPredator(b)) - Number(isPredator(a)) || Number(isAlbaChampion(b)) - Number(isAlbaChampion(a)) || (b.health ?? 0) - (a.health ?? 0) || a.id.localeCompare(b.id))[0]
const isPredator = (card: CardDefinition) => card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-predation')

const put = (id: string, card: CardDefinition | undefined, owner: PlayerId, x: number, y: number, extra: Partial<BoardPiece> = {}): readonly BoardPiece[] => card ? [{
  instanceId: id, cardId: card.id, owner, position: { x, y }, currentHealth: card.health ?? card.resistance ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [], ...extra,
}] : []

interface Setup { readonly turn: number; readonly near: boolean; readonly structure: boolean; readonly favoured: boolean; readonly rare?: boolean }
// Bastan cinco mesas para que se vean las condiciones del juego: marea alta y
// baja, rival cerca y lejos, con y sin estructura, con y sin favor. La última
// reúne las situaciones poco comunes: niebla, contagio, borde y una aliada grande.
const SETUPS: readonly Setup[] = [
  { turn: 7, near: true, structure: false, favoured: false },
  { turn: 8, near: true, structure: true, favoured: true },
  { turn: 7, near: false, structure: true, favoured: true },
  { turn: 8, near: false, structure: false, favoured: false },
  { turn: 7, near: true, structure: true, favoured: true, rare: true },
]

const stage = (card: CardDefinition, setup: Setup): MatchState | undefined => {
  const mine = STARTER_DECKS.find((deck) => deck.faction === card.faction)
  const theirs = STARTER_DECKS.find((deck) => deck.faction === (card.faction === 'order' ? 'nature' : 'order'))
  const source = CARDS.find((entry) => entry.type === 'mana' && entry.faction === card.faction)
  if (!mine || !theirs || !source) return undefined
  const base = createMatch(mine, theirs, 20261223)
  const foe = theirs.faction
  const front = setup.near ? 4 : 2
  const formEffect = card.effects.find(effect => effect.kind === 'lycan-form-target' || effect.kind === 'lycan-form-all')
  const ally = formEffect ? CARDS.find(entry => entry.beastForm && entry.id !== card.id) : plain(card.faction, 4, card.id)
  const formSetup = formEffect && !formEffect.beast ? { lycanBeast: true } : {}
  // Emboscada saca un Secuaz de la mano: sin uno, no hay nada que enseñar.
  const helper = setup.rare && card.faction === 'grillete' ? CARDS.find((entry) => entry.type === 'unit' && entry.faction === 'grillete' && /Secuaz/.test(entry.subtype ?? '')) : undefined
  const building = CARDS.find((entry) => entry.type === 'structure' && entry.faction === card.faction && entry.id !== card.id && !entry.unique)
  return {
    ...base, phase: 'main', activePlayer: 'player', turn: setup.turn, terrain: [], animations: [],
    ...(setup.rare && card.faction === 'corsarios' ? { mist: [{ position: { x: 3, y: 5 }, creator: 'player' as const }] } : {}),
    ...(setup.favoured ? { mandate: 'player' as const } : {}),
    board: [
      ...put('aliada-1', ally, 'player', 3, 5, formSetup), ...put('aliada-2', plain(card.faction, 3, card.id), 'player', 5, 6, setup.favoured ? { currentHealth: 1 } : {}),
      ...put('rival-1', plain(foe, 2), 'ai', setup.rare ? 0 : 3, front, setup.rare ? { statuses: [{ kind: 'infected', infectorId: 'player' }] } : {}), ...put('rival-2', plain(foe, 4), 'ai', 4, front), ...put('rival-3', plain(foe, 6), 'ai', 6, front - 1),
      ...(setup.rare ? put('aliada-grande', biggest(card), 'player', 2, 5) : []),
      ...(setup.structure ? put('estructura', building, 'player', 1, 6) : []),
      ...(setup.near && !setup.structure ? put('estructura-rival', CARDS.find((entry) => entry.type === 'structure' && entry.faction === foe && !entry.unique), 'ai', 1, 3) : []),
    ],
    players: {
      ai: { ...base.players.ai, mulliganTaken: true, nexusHealth: 26 },
      player: {
        ...base.players.player, mulliganTaken: true, nexusHealth: 20,
        ...(card.faction === 'genios' && setup.favoured ? { wishesUsed: 2 } : {}),
        hand: [{ instanceId: HAND_ID, cardId: card.id }, ...(helper ? [{ instanceId: 'secuaz', cardId: helper.id }] : []), ...base.players.player.hand.slice(0, 3)],
        discard: ally ? [{ instanceId: 'caida-1', cardId: ally.id }, { instanceId: 'caida-2', cardId: ally.id }] : [],
        resources: Array.from({ length: 12 }, (_, index) => ({ instanceId: `fuente-${index}`, cardId: source.id, faction: source.faction, exhausted: false })),
        ...(setup.favoured ? { runo: 6, trophies: 5, sunCount: 3, hybris: 3 } : {}),
      },
    },
  }
}

const weight = (before: MatchState, after: MatchState): number => {
  const impact = castImpact(before, after)
  const drawn = after.players.player.hand.length - before.players.player.hand.length + 1
  return impact.pieces.reduce((sum, piece) => sum + piece.changes.filter(({ label }) => label !== 'Entra en juego').length, 0)
    + Math.abs(impact.nexus.player ?? 0) * .5 + Math.abs(impact.nexus.ai ?? 0) * .6 + Math.max(0, drawn)
    + Math.max(0, after.board.length - before.board.length - 1)
}

const play = (state: MatchState, action: GameAction): MatchState | undefined => {
  const result = applyAction({ ...state, animations: [] }, action)
  return result.ok ? result.state : undefined
}

interface Attempt { readonly before: MatchState; readonly after: MatchState; readonly score: number; readonly position?: Position; readonly targetId?: string }

const attempts = (card: CardDefinition, state: MatchState): readonly Attempt[] => {
  const board = card.type === 'unit' || card.type === 'structure'
  const options: readonly { position?: Position; targetId?: string }[] = board
    ? getValidDeploymentPositions(state, 'player').map((position) => ({ position }))
    : spellNeedsPiece(card) ? validSpellTargets(state, 'player', card).map(({ instanceId }) => ({ targetId: instanceId })) : [{}]
  return options.flatMap(({ position, targetId }) => [false, true].flatMap((offering) => {
    if (offering && !card.effects.some(({ kind }) => kind === 'offering')) return []
    const after = play(state, { type: 'play-card', playerId: 'player', cardInstanceId: HAND_ID, position, offering,
      target: targetId ? { kind: 'piece', pieceId: targetId } : { kind: 'none' } })
    return after ? [{ before: state, after, score: weight(state, after), position, targetId }] : []
  }))
}

const nameOf = (state: MatchState, id: string) => CARD_BY_ID[state.board.find(({ instanceId }) => instanceId === id)?.cardId ?? '']?.name

const summary = (before: MatchState, after: MatchState, impact: CastImpact, quiet: string): string => {
  const lines = impact.pieces.flatMap((piece) => {
    const changes = piece.changes.filter(({ label }) => label !== 'Entra en juego').map(({ label }) => label.replace(/^[A-ZÁÉÍÓÚ]/, (letter) => letter.toLocaleLowerCase('es-ES')))
    const name = CARD_BY_ID[piece.cardId]?.name ?? 'Una unidad'
    if (!changes.length) return piece.changes.length && !before.board.some(({ instanceId }) => instanceId === piece.instanceId) ? [`${name} entra en juego`] : []
    return [`${name}${piece.owner === 'ai' ? ' (rival)' : ''}: ${changes.join(', ')}`]
  })
  for (const owner of ['player', 'ai'] as const) {
    const delta = impact.nexus[owner]
    if (delta) lines.push(`${owner === 'player' ? 'tu Nexo' : 'el Nexo rival'}: ${delta > 0 ? `+${delta}` : `−${-delta}`} de Vida`)
  }
  const drawn = after.players.player.hand.length - before.players.player.hand.length
  if (drawn > 0) lines.push(`robas ${drawn === 1 ? 'una carta' : `${drawn} cartas`}`)
  const wishes = wishesRemaining(after.players.player) - wishesRemaining(before.players.player)
  if (wishes) lines.push(`${wishes > 0 ? 'recuperas' : 'gastas'} ${Math.abs(wishes)} ${Math.abs(wishes) === 1 ? 'Deseo' : 'Deseos'}`)
  if (!lines.length) return quiet
  const text = lines.length > 4 ? `${lines.slice(0, 4).join(' · ')} y ${lines.length - 4} cambios más` : lines.join(' · ')
  return `${text.charAt(0).toLocaleUpperCase('es-ES')}${text.slice(1)}.`
}

const frame = (title: string, before: MatchState, after: MatchState, focus: string | undefined, quiet: string): MiniFrame => {
  const impact = castImpact(before, after)
  const changes = new Map(impact.pieces.map((piece) => [piece.instanceId, piece.changes]))
  const pieces = miniPieces(after).map((piece) => ({ ...piece, changes: changes.get(piece.id) }))
  // Las que caen se dejan en su sitio esta viñeta, con su marca: si no, solo
  // se vería un hueco.
  const fallen = miniPieces(before).filter(({ id }) => !pieces.some((piece) => piece.id === id)).map((piece) => ({ ...piece, health: 0, changes: changes.get(piece.id) }))
  // Una jugada en la mano no cuenta como carta de menos al contar robos.
  return { title, caption: summary(before, after, impact, quiet), pieces: [...pieces, ...fallen], nexus: miniNexus(after), focus }
}

const settle = (state: MatchState): MatchState => {
  let next = state
  for (let step = 0; step < 6 && (next.pendingSpark || next.pendingDecisions?.length); step += 1) {
    const decision = next.pendingDecisions?.[0]
    const resolved = next.pendingSpark ? play(next, { type: 'choose-spark', playerId: 'player', face: 'cara' })
      : decision && (play(next, { type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, skip: true })
        ?? play(next, { type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, ...decisionOptions(next, decision)[0] }))
    if (!resolved) break
    next = resolved
  }
  return next
}

/** Viñetas de la carta en juego, o nada si no hay una mesa donde enseñarla (las fuentes). */
export const buildCardDemo = (card: CardDefinition): readonly MiniFrame[] | undefined => {
  if (card.type === 'mana') return undefined
  const all = SETUPS.flatMap((setup) => {
    const state = stage(card, setup)
    return state ? attempts(card, state) : []
  })
  const best = all.reduce<Attempt | undefined>((top, entry) => (!top || entry.score > top.score ? entry : top), undefined)
  if (!best) return undefined
  const { before, targetId } = best
  // La carta jugada deja la mano: se descuenta para que los robos salgan exactos.
  const spent = { ...before, players: { ...before.players, player: { ...before.players.player, hand: before.players.player.hand.slice(1) } } }
  const after = settle(best.after)
  const entered = after.board.find((piece) => piece.cardId === card.id && !before.board.some(({ instanceId }) => instanceId === piece.instanceId))
  const frames: MiniFrame[] = [
    { title: 'Antes', caption: targetId ? `Vas a jugar ${card.name} sobre ${nameOf(before, targetId)}.` : `Vas a jugar ${card.name}.`, pieces: miniPieces(before), nexus: miniNexus(before), focus: targetId },
    frame(entered ? 'Al jugarla' : 'Al resolverse', spent, after, entered?.instanceId ?? targetId,
      card.type === 'instant' ? 'Aquí prepara una ventaja que se nota en las jugadas siguientes.' : 'Ocupa su casilla y queda lista para lo que viene.'),
  ]
  if (!entered) return frames

  if (card.beastForm || card.effects.some(effect => effect.kind === 'passive' && effect.id.startsWith('start-'))) {
    // La transformación comprueba las heridas al comienzo propio; el turno rival no basta.
    const wounded = card.beastForm ? { ...after, board: after.board.map(piece => piece.instanceId === entered.instanceId
      ? { ...piece, currentHealth: Math.max(1, Math.floor((card.health ?? 1) / 2)) } : piece) } : after
    const rivalTurn = play(wounded, { type: 'end-turn', playerId: 'player' })
    const nextOwn = rivalTurn && play(settle(rivalTurn), { type: 'end-turn', playerId: 'ai' })
    if (nextOwn) frames.push(frame(card.beastForm ? 'Al comenzar herida' : 'Al comenzar tu turno', wounded, settle(nextOwn), entered.instanceId, 'Se comprueba su condición al comienzo de tu turno.'))
  }

  if (card.type === 'unit' && (card.attack ?? 0) > 0) {
    // Turno siguiente: la unidad ya puede actuar. Se elige el ataque que más enseña.
    const ready: MatchState = { ...after, turn: after.turn + 2, animations: [], board: after.board.map((piece) => piece.instanceId === entered.instanceId
      ? { ...piece, position: meetFoe(after, piece), movedThisTurn: false, attackedThisTurn: false } : piece) }
    const options = getValidAttacks(ready, entered.instanceId)
    const hits: readonly GameAction[] = [
      ...options.pieceIds.map((defenderId) => ({ type: 'attack-piece' as const, playerId: 'player' as const, attackerId: entered.instanceId, defenderId })),
      ...(options.canAttackNexus ? [{ type: 'attack-nexus' as const, playerId: 'player' as const, attackerId: entered.instanceId }] : []),
    ]
    const strike = hits.flatMap((action) => { const state = play(ready, action); return state ? [{ action, state, score: weight(ready, state) }] : [] })
      .reduce<{ action: GameAction; state: MatchState; score: number } | undefined>((top, entry) => (!top || entry.score > top.score ? entry : top), undefined)
    if (strike) frames.push(frame('Cuando ataca', ready, settle(strike.state), entered.instanceId, 'El golpe no deja marca en esta mesa.'))
  }
  const closed = play(after, { type: 'end-turn', playerId: 'player' })
  // El cierre solo se enseña si es la propia carta la que hace algo en él.
  if (closed && card.effects.some((effect) => effect.kind === 'passive' && /upkeep|end|turn/.test(effect.id))) {
    const closing = frame('Al acabar tu turno', after, closed, entered.instanceId, '')
    if (closing.caption) frames.push(closing)
  }
  if (/destruid|muere|morir|petardazo|renacer/i.test(card.rules)) {
    const doomed: MatchState = { ...after, board: after.board.map((piece) => piece.instanceId === entered.instanceId ? { ...piece, currentHealth: 1, statuses: [{ kind: 'cursed' as const, amount: 1 }] } : piece) }
    const lost = play(doomed, { type: 'end-turn', playerId: 'player' })
    if (lost && !lost.board.some(({ instanceId }) => instanceId === entered.instanceId)) frames.push(frame('Si la destruyen', doomed, lost, entered.instanceId, ''))
  }
  return frames
}

/** La casilla libre más cercana desde la que tiene a una rival delante, para enseñar su ataque. */
const meetFoe = (state: MatchState, piece: BoardPiece): Position => {
  if (getValidAttacks({ ...state, turn: state.turn + 2, board: state.board.map((entry) => entry.instanceId === piece.instanceId ? { ...entry, attackedThisTurn: false } : entry) }, piece.instanceId).pieceIds.length) return piece.position
  const taken = new Set(state.board.map(({ position }) => `${position.x},${position.y}`))
  const spots = state.board.filter(({ owner }) => owner === 'ai').map(({ position }) => ({ x: position.x, y: position.y + 1 }))
    .filter(({ x, y }) => y < 8 && !taken.has(`${x},${y}`))
  return spots.sort((a, b) => Math.abs(a.x - piece.position.x) + Math.abs(a.y - piece.position.y) - Math.abs(b.x - piece.position.x) - Math.abs(b.y - piece.position.y))[0] ?? piece.position
}
