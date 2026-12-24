import { BOARD_SIZE, distanceToEnemyNexusRow, nexusRow } from './board'
import { CARD_BY_ID } from './cards'
import { canPayOffering, offeringOf } from './duna'
import {
  applyAction, canPlayHandCard, getBreakableObstacles, getValidAttacks, getValidDeploymentPositions, getValidMoves,
  spellNeedsPiece, validSpellTargets,
  usableCards,
} from './engine'
import { withUnseenRefill } from './unseenDraws'
import { settleHandChoices } from './aiChoices'
import { formationAttackBonus } from './tercios'
import { runoAttackBonus } from './kalevala'
import { CENTER_GOAL, isCenter, isHighGround } from './optionalRules'
import { isBlocked } from './terrain'
import { textActive } from './pieceText'
import type { AiMemory, BoardPiece, GameAction, MatchState, PlayerId, Position } from './types'

/**
 * Planificador de «Difícil» y «Maestro» (fase 2 del plan del 23 de diciembre).
 *
 * El anterior sumaba material y elegía la jugada que más dejaba en la mesa,
 * sin preguntarse qué haría el rival después: medido en simulación, «Maestro»
 * ganaba a «Difícil» el 49 % de las veces. Este valora lo que la posición
 * AMENAZA y lo que la posición ARRIESGA, y con eso salen solas las conductas
 * que pedía el plan: retirar a una herida, proteger a la más valiosa, no
 * gastar un golpe en quien ya va a morir, elegir entre Nexo y limpieza y
 * guardarse una respuesta si jugarla no compensa.
 *
 * No mira la mano ni el mazo del rival: solo cuántas cartas y cuánta Esencia
 * tiene, que es lo mismo que ve el jugador en pantalla.
 */

const opponent = (seat: PlayerId): PlayerId => seat === 'player' ? 'ai' : 'player'
const reach = (a: Position, b: Position): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

/** Pesos ajustados jugando la IA contra sí misma, no a ojo. */
export const STRATEGY = {
  body: 3, attack: 1.6, health: 1.15,
  card: 1.9, instant: 2.6, resource: 2.2,
  advance: 0.34,
  /** Parte del valor que se da por perdida si el rival puede destruirla en su turno. */
  hanging: 0.55, hangingByTwo: 0.3,
  /** Parte del valor de lo que yo podré destruir en mi próximo turno. */
  hunting: 0.2,
  /** Un golpe al Nexo que llegará el turno que viene, para mí y para el rival. */
  siege: 0.9, besieged: 0.8,
  nexus: 1.4, nexusLast: 12,
}

/** Cuánto vale un Nexo con esa Vida: los últimos puntos pesan mucho más que los primeros. */
const nexusWorth = (health: number): number => health * STRATEGY.nexus + STRATEGY.nexusLast * (1 - Math.exp(-health / 6))

const strikePower = (state: MatchState, piece: BoardPiece): number => {
  const card = CARD_BY_ID[piece.cardId]
  if (card?.attack === undefined) return 0
  return Math.max(0, card.attack + piece.attackModifier + formationAttackBonus(state, piece)
    + (card.type === 'unit' ? runoAttackBonus(state.players[piece.owner].runo ?? 0) : 0))
}

/** Vida que pierde sola antes de volver a servirle a su dueño. */
const drainOf = (piece: BoardPiece): number => piece.statuses.reduce((sum, status) =>
  sum + (status.kind === 'infected' ? 1 : status.kind === 'cursed' ? status.amount : 0), 0)

interface Read {
  readonly piece: BoardPiece
  readonly worth: number
  readonly power: number
  /** Vida que hay que quitarle de verdad: la suya más el escudo. */
  readonly toughness: number
  readonly stride: number
  readonly range: number
  readonly mobile: boolean
  readonly guard: boolean
}

const readPiece = (state: MatchState, piece: BoardPiece, me: PlayerId, memory: AiMemory | undefined): Read | undefined => {
  const card = CARD_BY_ID[piece.cardId]
  if (!card) return undefined
  const silenced = !textActive(piece)
  const shield = piece.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0
  const power = strikePower(state, piece)
  const drain = drainOf(piece)
  let worth = STRATEGY.body + power * STRATEGY.attack + piece.currentHealth * STRATEGY.health + shield * 0.6
  if (!silenced) {
    if (card.keywords.includes('guard')) worth += 1.5
    if (card.keywords.includes('flying')) worth += 1
    if (card.keywords.includes('lifelink')) worth += 1
    if (card.keywords.includes('pierce')) worth += 0.8
    if ((card.range ?? 1) > 1) worth += 1.2
    // Una pasiva que sigue en la mesa vale algo aunque no salga en los números.
    worth += Math.min(3, card.effects.filter((effect) => effect.kind === 'passive').length * 0.8)
  }
  // Quien ya se está muriendo sola no merece un golpe más, ni protegerla.
  if (drain >= piece.currentHealth) worth *= 0.15
  else if (drain) worth *= 1 - 0.35 * drain / piece.currentHealth
  // Las cartas con las que el jugador ya le ha ganado se temen un poco más.
  if (piece.owner !== me && memory?.feared) worth *= 1 + Math.min(0.3, (memory.feared[piece.cardId] ?? 0) * 0.1)
  // ¿Podrá actuar en el próximo turno de su dueño?
  const nextOwn = piece.owner === state.activePlayer ? state.turn + 2 : state.turn + 1
  const held = piece.statuses.some((status) => (status.kind === 'frozen' || status.kind === 'stunned') && status.expiresOnTurn > nextOwn)
  const rooted = card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'cannot-move')
  return {
    piece, worth, power: held || card.type !== 'unit' ? 0 : power, toughness: piece.currentHealth + shield,
    stride: rooted ? 0 : Math.max(0, (card.movement ?? 1) - (piece.movementModifier ?? 0)), range: card.range ?? 1,
    mobile: card.type === 'unit', guard: !silenced && card.keywords.includes('guard'),
  }
}

/** Valor que un bando puede destruir en un turno, sin usar dos veces a nadie. */
const exposure = (targets: readonly Read[], hunters: readonly Read[]): number => {
  const used = new Set<Read>()
  let lost = 0
  for (const target of [...targets].sort((a, b) => b.worth - a.worth)) {
    const near = hunters.filter((hunter) => !used.has(hunter) && hunter.power > 0
      && reach(hunter.piece.position, target.piece.position) <= hunter.stride + hunter.range)
    if (!near.length) continue
    // Mejor verdugo: el más barato que la mata, descontando lo que le cuesta.
    const payback = (hunter: Read) => hunter.range === 1 && target.power >= hunter.toughness ? hunter.worth * 0.6 : 0
    const single = near.filter((hunter) => hunter.power >= target.toughness).sort((a, b) => payback(a) - payback(b) || a.power - b.power)[0]
    if (single) {
      used.add(single)
      lost += Math.max(0, target.worth - payback(single)) * STRATEGY.hanging
      continue
    }
    const pair = [...near].sort((a, b) => b.power - a.power).slice(0, 2)
    if (pair.length === 2 && pair[0]!.power + pair[1]!.power >= target.toughness) {
      pair.forEach((hunter) => used.add(hunter))
      lost += Math.max(0, target.worth - payback(pair[0]!)) * STRATEGY.hangingByTwo
    }
  }
  return lost
}

/** Daño que un bando puede llevar al Nexo contrario en un turno, por columnas libres. */
const siegePower = (state: MatchState, side: readonly Read[], seat: PlayerId): number => {
  const goal = nexusRow(opponent(seat))
  const step = Math.sign(goal - nexusRow(seat))
  let total = 0
  for (const read of side) {
    if (!read.power || !read.mobile) continue
    const { x, y } = read.piece.position
    if (Math.abs(goal - y) > read.stride + read.range) continue
    const flying = CARD_BY_ID[read.piece.cardId]?.keywords.includes('flying')
    let open = true
    if (!flying) for (let row = y + step; row !== goal && row >= 0 && row < BOARD_SIZE; row += step) {
      if (isBlocked(state, { x, y: row }) || state.board.some((piece) => piece.position.x === x && piece.position.y === row)) { open = false; break }
    }
    total += open ? read.power : read.stride > 1 ? read.power * 0.5 : 0
  }
  return total
}

/** Carácter y costumbres: inclinan la balanza, sin llegar a decidir por sí solos. */
export interface StrategyMood { readonly siege: number; readonly besieged: number; readonly hunting: number }
export const strategyMood = (personality: 'aggressive' | 'guarded' | 'opportunist' | undefined, memory?: AiMemory): StrategyMood => {
  // Contra quien va siempre al Nexo hay que cubrirse; contra quien no lo
  // toca, se puede apretar más.
  const wary = memory?.rush === undefined ? 1 : 0.85 + Math.min(1, Math.max(0, memory.rush)) * 0.45
  return {
    siege: personality === 'aggressive' ? 1.2 : personality === 'guarded' ? 0.9 : 1,
    besieged: (personality === 'guarded' ? 1.2 : 1) * wary,
    hunting: personality === 'opportunist' ? 1.4 : 1,
  }
}
const CALM: StrategyMood = { siege: 1, besieged: 1, hunting: 1 }

/** Lo que cuentan el centro y las alturas cuando esas reglas están en juego. */
const optionalValue = (state: MatchState, me: PlayerId): number => {
  let value = 0
  const foe = opponent(me)
  if (state.centerPoints) {
    // Cada punto pesa más cuanto más cerca está de ganar la partida.
    const pull = (points: number) => points * 3 + (points >= CENTER_GOAL - 1 ? 14 : 0)
    value += pull(state.centerPoints[me]) - pull(state.centerPoints[foe])
  }
  for (const piece of state.board) {
    if (CARD_BY_ID[piece.cardId]?.type !== 'unit') continue
    const side = piece.owner === me ? 1 : -1
    if (state.centerPoints && isCenter(piece.position)) value += side * 2.5
    if (isHighGround(state, piece.position)) value += side * 1.2
  }
  return value
}

/** Cuánto vale la posición para `me`, que está jugando su turno. */
export const strategicValue = (state: MatchState, me: PlayerId, memory?: AiMemory, mood: StrategyMood = CALM): number => {
  if (state.winner) return state.winner === me ? 100_000 : -100_000
  const foe = opponent(me)
  const own = state.players[me]
  const enemy = state.players[foe]
  const mine: Read[] = []
  const theirs: Read[] = []
  let value = nexusWorth(own.nexusHealth) - nexusWorth(enemy.nexusHealth)
    + (own.resources.length - enemy.resources.length) * STRATEGY.resource - enemy.hand.length * STRATEGY.card
  for (const { cardId } of own.hand) value += CARD_BY_ID[cardId]?.type === 'instant' ? STRATEGY.instant : STRATEGY.card
  for (const piece of state.board) {
    const read = readPiece(state, piece, me, memory)
    if (!read) continue
    const side = piece.owner === me ? 1 : -1
    ;(side === 1 ? mine : theirs).push(read)
    value += side * (read.worth + (read.mobile ? (7 - distanceToEnemyNexusRow(piece.owner, piece.position.y)) * STRATEGY.advance : 0))
  }
  value -= exposure(mine, theirs)
  value += exposure(theirs, mine) * STRATEGY.hunting * mood.hunting / STRATEGY.hanging
  const assault = siegePower(state, mine, me)
  value += Math.min(assault, enemy.nexusHealth) * STRATEGY.siege * mood.siege
  // Lo que puede sacar de la mano con la Esencia de su próximo turno: no se
  // sabe qué lleva, pero apurar la Vida contra una mano llena es temerario.
  const reserve = enemy.hand.length ? Math.min(3, (enemy.resources.length + 1) / 3) : 0
  const siege = siegePower(state, theirs, foe)
  value -= Math.min(siege, own.nexusHealth) * STRATEGY.besieged * mood.besieged
  if (siege >= own.nexusHealth) value -= 60
  else if (siege && siege + reserve >= own.nexusHealth) value -= 12
  if (state.rules?.length) value += optionalValue(state, me)
  return value
}

export interface StrategyBudget {
  readonly maxSimulations: number
  readonly maxMs?: number
  readonly width: number
  readonly depth: number
  /** Turnos completos que se rematan simulando la respuesta del rival. */
  readonly replies: number
}

const strategicCandidates = (state: MatchState, me: PlayerId, skipped: ReadonlySet<string>): GameAction[] => {
  const attacks: GameAction[] = []
  const spells: GameAction[] = []
  const deploys: GameAction[] = []
  const moves: GameAction[] = []
  const breaks: GameAction[] = []
  const foes = state.board.filter((piece) => piece.owner !== me)
  const seen = new Set<string>()
  for (const instance of state.players[me].hand) {
    const card = CARD_BY_ID[instance.cardId]
    if (!card || card.type === 'mana' || skipped.has(instance.instanceId) || seen.has(instance.cardId)) continue
    if (card.effects.some((effect) => effect.kind === 'spark') || !canPlayHandCard(state, me, card, instance)) continue
    seen.add(instance.cardId)
    const offering = offeringOf(card)
    for (const paid of offering !== undefined && canPayOffering(state, me, offering) ? [false, true] : [false]) {
      const action: Extract<GameAction, { type: 'play-card' }> = { type: 'play-card', playerId: me, cardInstanceId: instance.instanceId, ...(paid ? { offering: true } : {}) }
      if (card.type === 'instant') {
        if (!spellNeedsPiece(card)) spells.push({ ...action, target: { kind: 'none' as const } })
        else for (const target of validSpellTargets(state, me, card)) spells.push({ ...action, target: { kind: 'piece' as const, pieceId: target.instanceId } })
        continue
      }
      const lure = (cell: Position) => foes.length ? Math.min(...foes.map((piece) => reach(piece.position, cell))) : 0
      const cells = [...getValidDeploymentPositions(state, me)]
      const ahead = [...cells].sort((a, b) => distanceToEnemyNexusRow(me, a.y) - distanceToEnemyNexusRow(me, b.y) || lure(a) - lure(b) || a.x - b.x).slice(0, 3)
      const close = [...cells].sort((a, b) => lure(a) - lure(b) || a.x - b.x).slice(0, 3)
      const far = [...cells].sort((a, b) => lure(b) - lure(a) || a.x - b.x).slice(0, 2)
      for (const position of new Set([...ahead, ...close, ...far])) deploys.push({ ...action, position })
    }
  }
  for (const piece of state.board) {
    if (piece.owner !== me) continue
    const valid = getValidAttacks(state, piece.instanceId)
    if (valid.canAttackNexus) attacks.unshift({ type: 'attack-nexus', playerId: me, attackerId: piece.instanceId })
    for (const defenderId of valid.pieceIds) attacks.push({ type: 'attack-piece', playerId: me, attackerId: piece.instanceId, defenderId })
    for (const to of getValidMoves(state, piece.instanceId)) moves.push({ type: 'move', playerId: me, pieceId: piece.instanceId, to })
    const wall = getBreakableObstacles(state, piece.instanceId)
      .find((cell) => distanceToEnemyNexusRow(me, cell.y) < distanceToEnemyNexusRow(me, piece.position.y)
        && !(state.gates ?? []).some((gate) => gate.owner === me && gate.position.x === cell.x && gate.position.y === cell.y))
    if (wall && !attacks.length) breaks.push({ type: 'break-obstacle', playerId: me, attackerId: piece.instanceId, position: wall })
  }
  // Se alternan las clases: una mesa llena de movimientos no puede dejar sin
  // probar el hechizo que ganaba la partida.
  const groups = [attacks, spells, deploys, moves, breaks]
  const mixed: GameAction[] = []
  for (let index = 0; groups.some((group) => index < group.length); index += 1) for (const group of groups) {
    const action = group[index]
    if (action) mixed.push(action)
  }
  return mixed
}

/** El rival contesta con sus mejores golpes a la vista. Solo mesa, nunca su mano. */
const answerTurn = (from: MatchState, me: PlayerId, simulate: (state: MatchState, action: GameAction) => MatchState | undefined): MatchState | undefined => {
  let state = simulate(from, { type: 'end-turn', playerId: me })
  const foe = opponent(me)
  for (let step = 0; state && !state.winner && step < 5; step += 1) {
    if (state.pendingDecisions?.length || state.pendingSpark) return state
    let best: { state: MatchState; value: number } | undefined
    const now = strategicValue(state, foe)
    const here: MatchState = state
    for (const piece of here.board) {
      if (piece.owner !== foe) continue
      const tryFrom = (position: MatchState) => {
        const valid = getValidAttacks(position, piece.instanceId)
        for (const action of [
          ...(valid.canAttackNexus ? [{ type: 'attack-nexus' as const, playerId: foe, attackerId: piece.instanceId }] : []),
          ...valid.pieceIds.map((defenderId) => ({ type: 'attack-piece' as const, playerId: foe, attackerId: piece.instanceId, defenderId })),
        ]) {
          const after = simulate(position, action)
          if (!after) continue
          const value = strategicValue(after, foe)
          if (value > now && (!best || value > best.value)) best = { state: after, value }
        }
        return valid.canAttackNexus || valid.pieceIds.length > 0
      }
      if (tryFrom(here)) continue
      // Sin nadie a tiro: solo los pasos que le dan un blanco.
      const near = getValidMoves(here, piece.instanceId).filter((to) => {
        const range = CARD_BY_ID[piece.cardId]?.range ?? 1
        return distanceToEnemyNexusRow(foe, to.y) <= range || here.board.some((other) => other.owner === me && reach(other.position, to) <= range)
      }).slice(0, 3)
      for (const to of near) {
        const moved = simulate(here, { type: 'move', playerId: foe, pieceId: piece.instanceId, to })
        if (moved) tryFrom(moved)
      }
    }
    if (!best) return state
    state = best.state
  }
  return state
}

interface Node {
  readonly state: MatchState
  readonly first?: GameAction
  readonly score: number
}

export interface StrategicPlan {
  /** `undefined`: nada mejora la posición; conviene cerrar el turno. */
  readonly action?: GameAction
  readonly gain: number
}

/**
 * Busca la mejor continuación del turno y devuelve solo su primera acción: la
 * siguiente consulta vuelve a partir del estado real, así que nunca se apoya
 * en una carta robada o una tirada que aún no ha visto.
 */
export const planStrategicAction = (
  state: MatchState, me: PlayerId, skipped: ReadonlySet<string>, budget: StrategyBudget, memory?: AiMemory, mood: StrategyMood = CALM,
): StrategicPlan => {
  const start = budget.maxMs === undefined ? 0 : performance.now()
  let remaining = budget.maxSimulations
  // Si va a simular respuestas, la búsqueda deja tiempo para ellas.
  let deadline = (budget.maxMs ?? 0) * (budget.replies > 1 ? 0.65 : 1)
  const exhausted = () => remaining <= 0 || (budget.maxMs !== undefined && performance.now() - start >= deadline)
  const simulate = (from: MatchState, action: GameAction) => {
    remaining -= 1
    const result = applyAction(from, action)
    return result.ok ? { ...withUnseenRefill(from, settleHandChoices(result.state), me), animations: [] } : undefined
  }
  const root: Node = { state: { ...state, animations: [] }, score: strategicValue(state, me, memory, mood) }
  const leaves: Node[] = [root]
  let frontier: Node[] = [root]
  for (let depth = 0; depth < budget.depth && frontier.length && !exhausted(); depth += 1) {
    const next: Node[] = []
    const share = Math.ceil(remaining / (budget.depth - depth) / frontier.length)
    for (const node of frontier) {
      let left = depth ? share : remaining
      for (const action of strategicCandidates(node.state, me, skipped)) {
        if (left-- <= 0 || exhausted()) break
        const after = simulate(node.state, action)
        if (!after || after.combatRandomState !== node.state.combatRandomState || after.pendingSpark) continue
        const first = node.first ?? action
        if (after.winner === me) return { action: first, gain: 100_000 }
        const score = strategicValue(after, me, memory, mood) - (depth + 1) * 0.05
        const child: Node = { state: after, first, score }
        leaves.push(child)
        // Lo que venga después de robar o de una elección abierta no se sabe.
        if (!after.pendingDecisions?.length && after.players[me].deck === node.state.players[me].deck) next.push(child)
      }
    }
    next.sort((a, b) => b.score - a.score)
    // Dos órdenes distintas de las mismas jugadas llegan a la misma mesa.
    const boards = new Set<string>()
    frontier = []
    for (const node of next) {
      const key = node.score.toFixed(3)
      if (boards.has(key)) continue
      boards.add(key)
      frontier.push(node)
      if (frontier.length >= budget.width) break
    }
  }
  leaves.sort((a, b) => b.score - a.score)
  let best = leaves[0]!
  if (budget.replies > 1 && best !== root) {
    remaining = budget.maxSimulations
    deadline = budget.maxMs ?? 0
    const finalists: Node[] = []
    for (const leaf of leaves) {
      if (!finalists.some((other) => JSON.stringify(other.first) === JSON.stringify(leaf.first))) finalists.push(leaf)
      if (finalists.length >= budget.replies) break
    }
    let bestValue = Number.NEGATIVE_INFINITY
    for (const leaf of finalists) {
      if (exhausted()) break
      const answered = answerTurn(leaf.state, me, simulate)
      if (!answered) continue
      // Mitad lo que promete la mesa, mitad lo que queda tras la respuesta.
      const value = (leaf.score + strategicValue(answered, me, memory, mood)) / 2
      if (value > bestValue) { bestValue = value; best = leaf }
    }
  }
  return { action: best.first, gain: best.score - root.score }
}

/** ¿Cambia algo más que la Esencia gastada? Evita repetir jugadas que no hacen nada. */
export const changesTheBattle = (state: MatchState, action: GameAction): boolean => {
  const result = applyAction(state, action)
  if (!result.ok) return false
  const sign = (position: MatchState) => JSON.stringify([position.board, position.gates, position.mist, position.tileEffects,
    position.pendingDecisions, position.pendingSpark, position.mandate, position.sunkenUnits, position.extinction,
    Object.values(position.players).map((player) => Object.entries(player).filter(([key]) =>
      !['resources', 'commanderPowerUsed', 'stats', 'hand', 'graveyard', 'spellsCastThisTurn'].includes(key))),
    position.players.player.deck.length, position.players.ai.deck.length])
  return sign(result.state) !== sign(state)
}

/** Ganancia inmediata de una jugada según la valoración estratégica. */
export const actionGain = (state: MatchState, action: GameAction, me: PlayerId, memory?: AiMemory, mood: StrategyMood = CALM): number => {
  const result = applyAction(state, action)
  return result.ok ? strategicValue(withUnseenRefill({ ...state, animations: [] }, result.state, me), me, memory, mood) - strategicValue(state, me, memory, mood) : Number.NEGATIVE_INFINITY
}

/**
 * Con una sola carta que usar, jugarla trae diez nuevas: guardarla «para un
 * blanco mejor» deja de tener sentido. Devuelve la mejor forma de gastarla.
 */
export const emptyHandPlay = (state: MatchState, me: PlayerId, skipped: ReadonlySet<string>): GameAction | undefined => {
  if (usableCards(state.players[me].hand) !== 1) return undefined
  let best: { action: GameAction; gain: number } | undefined
  for (const action of strategicCandidates(state, me, skipped)) {
    if (action.type !== 'play-card') continue
    const gain = actionGain(state, action, me)
    if (gain > 0 && (!best || gain > best.gain)) best = { action, gain }
  }
  return best?.action
}

export const STRATEGY_BUDGET: Readonly<Record<'hard' | 'master', StrategyBudget>> = {
  hard: { maxSimulations: 160, maxMs: 26, width: 3, depth: 3, replies: 0 },
  master: { maxSimulations: 900, maxMs: 90, width: 8, depth: 5, replies: 8 },
}
