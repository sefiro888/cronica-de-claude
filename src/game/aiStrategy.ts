import { lycanFromRegistry } from './geniosLicantropos';
import { deserterWeight, findDesertionTarget, isProscritoPiece, isUnderOath, totalCardCost } from './albaGrillete'
import { BOARD_SIZE, distanceToEnemyNexusRow, nexusRow } from './board'
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';

const aiCardOf = (entry: { readonly cardId: string; readonly lycanBeast?: boolean }) => lycanFromRegistry(entry, CARD_BY_ID);
import { canPayOffering, offeringOf } from './duna'
import {
  imagineAction, canPlayHandCard, getBreakableObstacles, getValidAttacks, getValidDeploymentPositions, getValidMoves, needsSacrifice,
  spellNeedsPiece, validSpellTargets,
} from './engine'
import { withUnseenRefill } from './unseenDraws'
import { sacrificeOrder, settleHandChoices } from './aiChoices'
import { currentAttack } from './attack'
import { CENTER_GOAL, isCenter, isHighGround } from './optionalRules'
import { givesCover, isBlocked } from './terrain'
import { healthOverPrinted, textActive } from './pieceText'
import { enemyCommander, objectiveDistance } from './aiObjective'
import { genieCardIsUseful } from './aiGenios'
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

/** Cuánto se aparta una casilla de las columnas centrales; sin empates, para que la elección no cambie de una vez a otra. */
const offCentre = ({ x }: Position): number => Math.abs(x - (BOARD_SIZE - 1) / 2) + x * 0.01
/** Pesos ajustados jugando la IA contra sí misma, no a ojo. */
export const STRATEGY = {
  body: 3, attack: 1.6, health: 1.15,
  card: 1.9, instant: 2.6, resource: 2.2,
  advance: 0.34,
  /** Estar a cubierto, con tiradores enfrente. */
  shelter: 0.3,
  /** Parte del valor que se da por perdida si el rival puede destruirla en su turno. */
  hanging: 0.55, hangingByTwo: 0.3,
  /** Parte del valor de lo que yo podré destruir en mi próximo turno. */
  hunting: 0.2,
  /** Un golpe al Nexo que llegará el turno que viene, para mí y para el rival. */
  siege: 0.9, besieged: 0.8,
  nexus: 1.4, nexusLast: 12,
  gesta: 1.6,
  /** Cada pieza de Hongos unida a otra, y a dos o más. */
  linked: 0.8, woven: 1.2,
}

/** Cuánto vale un Nexo con esa Vida: los últimos puntos pesan mucho más que los primeros. */
const nexusWorth = (health: number): number => health * STRATEGY.nexus + STRATEGY.nexusLast * (1 - Math.exp(-health / 6))

const strikePower = (state: MatchState, piece: BoardPiece): number => {
  return aiCardOf(piece)?.attack === undefined ? 0 : currentAttack(state, piece)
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
  const card = aiCardOf(piece)
  if (!card) return undefined
  const silenced = !textActive(piece)
  const shield = piece.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0
  const power = strikePower(state, piece)
  const drain = drainOf(piece)
  // La Vida del comandante ya vale como Vida del Nexo; contarla como otra criatura duplicaba el premio por dañarlo.
  let worth = STRATEGY.body + power * STRATEGY.attack + (piece.commander ? 0 : piece.currentHealth) * STRATEGY.health + shield * 0.6
  if (!silenced) {
    if (card.keywords.includes('guard')) worth += 1.5
    if (card.keywords.includes('flying')) worth += 1
    if (card.keywords.includes('lifelink')) worth += 1
    if (card.keywords.includes('pierce')) worth += 0.8
    if ((card.range ?? 1) > 1) worth += 1.2
    // Una pasiva que sigue en la mesa vale algo aunque no salga en los números.
    worth += Math.min(3, card.effects.filter((effect) => effect.kind === 'passive').length * 0.8)
    // Cada Gesta es un tercio de Leyenda: sin contarla, Alba daba el golpe de gracia con cualquiera.
    worth += (piece.gestaCount ?? 0) * STRATEGY.gesta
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
  const commander = enemyCommander(state, seat)
  if (commander) return side.reduce((total, read) => total + (read.power && read.mobile
    && reach(read.piece.position, commander.position) <= read.stride + read.range ? read.power : 0), 0)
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

/**
 * Deserción: al cerrar el turno, la enemiga herida y rodeada se cambia de bando.
 * Como pasa después de la última jugada, la búsqueda no lo veía, y la IA llevaba
 * a Grillete sin su arma: no rodeaba a nadie. Vale por dos, porque una pierde el
 * rival y otra gana ella; quedarse a un paso de conseguirlo también vale algo.
 */
const DESERTION = { flips: 1.6, almost: 0.2 }
const desertionValue = (state: MatchState, me: PlayerId, mine: readonly Read[], theirs: readonly Read[]): number => {
  const outlaws = mine.filter((read) => isProscritoPiece(read.piece, me, CARD_BY_ID))
  if (!outlaws.length) return 0
  const caught = findDesertionTarget(state, me, CARD_BY_ID)
  if (caught) return (theirs.find((read) => read.piece.instanceId === caught.instanceId)?.worth ?? 0) * DESERTION.flips
  let best = 0
  for (const { piece, worth } of theirs) {
    const card = aiCardOf(piece)
    if (worth <= best || card?.type !== 'unit' || totalCardCost(card) > 4 || isUnderOath(piece, state.board)) continue
    const around = outlaws.reduce((sum, read) => sum + (reach(read.piece.position, piece.position) === 1 ? deserterWeight(read.piece) : 0), 0)
    if (around >= 2 || (around === 1 && piece.currentHealth < (card.health ?? 0) + healthOverPrinted(piece))) best = worth
  }
  return best * DESERTION.almost
}

/** Micelio: casi todo lo que dan los Hongos lo dan estando unidos, y eso no sale en los números de cada pieza. */
const networkValue = (side: readonly Read[]): number => {
  const nodes = side.filter((read) => CARD_BY_ID[read.piece.cardId]?.faction === 'hongos')
  let value = 0
  const seen = new Set<Read>()
  for (const root of nodes) {
    if (seen.has(root)) continue
    const web = [root]
    seen.add(root)
    for (const from of web) for (const to of nodes) if (!seen.has(to) && reach(from.piece.position, to.piece.position) === 1) { seen.add(to); web.push(to) }
    value += web.length > 2 ? web.length * STRATEGY.woven : web.length === 2 ? 2 * STRATEGY.linked : 0
  }
  return value
}

/** Carácter y costumbres: inclinan la balanza, sin llegar a decidir por sí solos. */
export interface StrategyMood {
  readonly siege: number; readonly besieged: number; readonly hunting: number
  /** Prisa: cuánto más pesan avanzar y golpear al Nexo rival. Ver `growingHaste`. */
  readonly push?: number
  /** Arrojo: con ventaja clara duele menos que caiga una de las propias. Ver `pressAdvantage`. */
  readonly daring?: number
}

/**
 * A partir de aquí la IA normal tiene cada vez más prisa. Mira poco por
 * delante, así que sin esto se conformaba con rehacer su ejército: una de cada
 * seis partidas no acababa nunca. Con ello se acortan una cuarta parte y no
 * juega peor (24 de diciembre de 2026).
 */
const PATIENCE_TURN = 14
export const growingHaste = (turn: number): number => Math.min(4, 1 + Math.max(0, turn - PATIENCE_TURN) * 0.08)

/**
 * Pasada la mitad de una partida normal, quien espera aburre. Dos ejércitos de
 * veinte criaturas se quedaban mirándose hasta el turno cien porque el primero
 * en cruzar siempre perdía alguna: cada turno importa un poco menos perderla.
 */
const STANDOFF = { from: 28, step: 0.06, most: 3 }
export const standoffNerve = (turn: number): number => Math.min(STANDOFF.most, 1 + Math.max(0, turn - STANDOFF.from) * STANDOFF.step)

/**
 * Con mucha más tropa en la mesa hay que ir a por el Nexo, no seguir juntando
 * más. Sin esto, Difícil y Maestro llegaban a tener veinte criaturas contra
 * cuatro sin salir de su mitad, y acababan perdiendo (24 de diciembre de 2026).
 */
const LEAD = { from: 0.4, gain: 1.2, most: 2.5 }
export const pressAdvantage = (state: MatchState, me: PlayerId): number => {
  let mine = 0
  let theirs = 0
  for (const piece of state.board) {
    const card = aiCardOf(piece)
    if (card?.type !== 'unit') continue
    const body = Math.max(0, (card.attack ?? 0) + piece.attackModifier) + piece.currentHealth
    if (piece.owner === me) mine += body
    else theirs += body
  }
  // Los veinte puntos de más: al empezar, dos criaturas contra una no son una ventaja.
  return 1 + Math.min(LEAD.most, Math.max(0, (mine - theirs) / (theirs + 20) - LEAD.from) * LEAD.gain)
}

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
    if (aiCardOf(piece)?.type !== 'unit') continue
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
  const push = mood.push ?? 1
  let value = nexusWorth(own.nexusHealth) - nexusWorth(enemy.nexusHealth) * push
    + (own.resources.length - enemy.resources.length) * STRATEGY.resource - enemy.hand.length * STRATEGY.card
  for (const { cardId } of own.hand) value += CARD_BY_ID[cardId]?.type === 'instant' ? STRATEGY.instant : STRATEGY.card
  for (const piece of state.board) {
    const read = readPiece(state, piece, me, memory)
    if (!read) continue
    const side = piece.owner === me ? 1 : -1
    ;(side === 1 ? mine : theirs).push(read)
    value += side * (read.worth + (read.mobile ? (7 - objectiveDistance(state, piece.owner, piece.position)) * STRATEGY.advance * (side === 1 ? push : 1) : 0))
  }
  // Un parapeto solo vale algo si enfrente hay quien dispare.
  const sheltered = (side: readonly Read[], shooters: readonly Read[]) => shooters.some((read) => read.range > 1)
    ? side.filter((read) => read.mobile && givesCover(state, read.piece.position)).length : 0
  value += (sheltered(mine, theirs) - sheltered(theirs, mine)) * STRATEGY.shelter
  value -= exposure(mine, theirs) / (mood.daring ?? 1)
  value += exposure(theirs, mine) * STRATEGY.hunting * mood.hunting / STRATEGY.hanging
  const assault = siegePower(state, mine, me)
  value += Math.min(assault, enemy.nexusHealth) * STRATEGY.siege * mood.siege * push
  // Lo que puede sacar de la mano con la Esencia de su próximo turno: no se
  // sabe qué lleva, pero apurar la Vida contra una mano llena es temerario.
  const reserve = enemy.hand.length ? Math.min(3, (enemy.resources.length + 1) / 3) : 0
  const siege = siegePower(state, theirs, foe)
  value -= Math.min(siege, own.nexusHealth) * STRATEGY.besieged * mood.besieged
  if (siege >= own.nexusHealth) value -= 60
  else if (siege && siege + reserve >= own.nexusHealth) value -= 12
  if (state.rules?.length) value += optionalValue(state, me)
  return value + desertionValue(state, me, mine, theirs) + networkValue(mine) - networkValue(theirs)
}

export interface StrategyBudget {
  readonly maxSimulations: number
  readonly maxMs?: number
  readonly width: number
  readonly depth: number
  /** Turnos completos que se rematan simulando la respuesta del rival. */
  readonly replies: number
}

const strategicCandidates = (state: MatchState, me: PlayerId, skipped: ReadonlySet<string>, known: ReadonlySet<string>): GameAction[] => {
  const attacks: GameAction[] = []
  const spells: GameAction[] = []
  const deploys: GameAction[] = []
  const moves: GameAction[] = []
  const breaks: GameAction[] = []
  const foes = state.board.filter((piece) => piece.owner !== me)
  const seen = new Set<string>()
  for (const instance of state.players[me].hand) {
    const card = aiCardOf(instance)
    if (!card || card.type === 'mana' || skipped.has(instance.instanceId) || !known.has(instance.instanceId) || seen.has(instance.cardId)) continue
    if (card.effects.some((effect) => effect.kind === 'spark') || !canPlayHandCard(state, me, card, instance) || !genieCardIsUseful(state, me, card)) continue
    seen.add(instance.cardId)
    const offering = offeringOf(card)
    for (const paid of offering !== undefined && canPayOffering(state, me, offering) ? [false, true] : [false]) {
      // Quinto Sol: a quién se entrega también se piensa, pero sin probar cada casilla con cada una.
      const [victim, ...others] = needsSacrifice(card) ? sacrificeOrder(state, me).slice(0, 3).map((piece) => piece.instanceId) : []
      const action: Extract<GameAction, { type: 'play-card' }> = { type: 'play-card', playerId: me, cardInstanceId: instance.instanceId,
        ...(paid ? { offering: true } : {}), ...(victim ? { sacrificeId: victim } : {}) }
      if (card.type === 'instant') {
        if (!spellNeedsPiece(card)) for (const sacrificeId of [victim, ...others]) spells.push({ ...action, ...(sacrificeId ? { sacrificeId } : {}), target: { kind: 'none' as const } })
        else for (const target of validSpellTargets(state, me, card)) spells.push({ ...action, target: { kind: 'piece' as const, pieceId: target.instanceId } })
        continue
      }
      const lure = (cell: Position) => foes.length ? Math.min(...foes.map((piece) => reach(piece.position, cell))) : 0
      const cells = [...getValidDeploymentPositions(state, me)]
      // A igualdad, el centro: por orden de casilla se amontonaba todo en la columna izquierda.
      const ahead = [...cells].sort((a, b) => objectiveDistance(state, me, a) - objectiveDistance(state, me, b) || lure(a) - lure(b) || offCentre(a) - offCentre(b)).slice(0, 3)
      const close = [...cells].sort((a, b) => lure(a) - lure(b) || offCentre(a) - offCentre(b)).slice(0, 3)
      const far = [...cells].sort((a, b) => lure(b) - lure(a) || offCentre(a) - offCentre(b)).slice(0, 2)
      for (const position of new Set([...ahead, ...close, ...far])) deploys.push({ ...action, position })
      if (ahead[0]) for (const sacrificeId of others) deploys.push({ ...action, sacrificeId, position: ahead[0] })
    }
  }
  for (const piece of state.board) {
    if (piece.owner !== me) continue
    const valid = getValidAttacks(state, piece.instanceId)
    if (valid.canAttackNexus) attacks.unshift({ type: 'attack-nexus', playerId: me, attackerId: piece.instanceId })
    for (const defenderId of valid.pieceIds) attacks.push({ type: 'attack-piece', playerId: me, attackerId: piece.instanceId, defenderId })
    const walks = [...getValidMoves(state, piece.instanceId)]
    if (enemyCommander(state, me)) walks.sort((a, b) => objectiveDistance(state, me, a) - objectiveDistance(state, me, b) || offCentre(a) - offCentre(b))
    for (const to of walks) moves.push({ type: 'move', playerId: me, pieceId: piece.instanceId, to })
    const wall = getBreakableObstacles(state, piece.instanceId)
      .find((cell) => objectiveDistance(state, me, cell) < objectiveDistance(state, me, piece.position)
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
        const range = aiCardOf(piece)?.range ?? 1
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

/** Jugadas que se miran siempre, tarde lo que tarde el ordenador: en uno normal son unos pocos milisegundos. */
const LEAST_STUDIED = 16

interface Node {
  readonly state: MatchState
  readonly first?: GameAction
  readonly score: number
}

export interface StrategicPlan {
  /** `undefined`: nada mejora la posición; conviene cerrar el turno. */
  readonly action?: GameAction
  readonly gain: number
  /** Lo que vale la mesa a la que lleva, sin el Ataque prestado que se va al cerrar el turno. */
  readonly outcome: number
}

/** Ataque prestado hasta el final del turno: la mesa lo enseña, pero no se queda. */
const borrowedPower = (state: MatchState, me: PlayerId): number => state.board.reduce((sum, piece) => piece.owner === me
  ? sum + Math.max(0, piece.attackModifier - (piece.permanentAttackBonus ?? 0)) * STRATEGY.attack : sum, 0)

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
  // El reloj solo cuenta después de unas cuantas: con el ordenador ocupado, la IA jugaba a ciegas.
  let studied = 0
  const exhausted = () => remaining <= 0 || (budget.maxMs !== undefined && studied >= LEAST_STUDIED && performance.now() - start >= deadline)
  const simulate = (from: MatchState, action: GameAction) => {
    remaining -= 1
    studied += 1
    const result = imagineAction(from, action)
    return result.ok ? { ...withUnseenRefill(from, settleHandChoices(result.state), me), animations: [] } : undefined
  }
  // Tras robar se sigue pensando, pero solo con las cartas que ya estaban en la mano.
  const known = new Set(state.players[me].hand.map((instance) => instance.instanceId))
  const root: Node = { state: { ...state, animations: [] }, score: strategicValue(state, me, memory, mood) }
  const leaves: Node[] = [root]
  let frontier: Node[] = [root]
  for (let depth = 0; depth < budget.depth && frontier.length && !exhausted(); depth += 1) {
    const next: Node[] = []
    const share = Math.ceil(remaining / (budget.depth - depth) / frontier.length)
    for (const node of frontier) {
      let left = depth ? share : remaining
      for (const action of strategicCandidates(node.state, me, skipped, known)) {
        if (left-- <= 0 || exhausted()) break
        const after = simulate(node.state, action)
        if (!after || after.combatRandomState !== node.state.combatRandomState || after.pendingSpark) continue
        const first = node.first ?? action
        if (after.winner === me) return { action: first, gain: 100_000, outcome: 100_000 }
        const score = strategicValue(after, me, memory, mood) - (depth + 1) * 0.05
        const child: Node = { state: after, first, score }
        leaves.push(child)
        // Lo que venga después de una elección abierta no se sabe.
        if (!after.pendingDecisions?.length) next.push(child)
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
  return { action: best.first, gain: best.score - root.score, outcome: best.score - borrowedPower(best.state, me) }
}

/** ¿Cambia algo más que la Esencia gastada? Evita repetir jugadas que no hacen nada. */
export const changesTheBattle = (state: MatchState, action: GameAction): boolean => {
  const result = imagineAction(state, action)
  if (!result.ok) return false
  const sign = (position: MatchState) => JSON.stringify([position.board, position.gates, position.mist, position.tileEffects,
    position.pendingDecisions, position.pendingSpark, position.mandate, position.sunkenUnits, position.extinction,
    Object.values(position.players).map((player) => Object.entries(player).filter(([key]) =>
      !['resources', 'commanderPowerUsed', 'stats', 'hand', 'graveyard', 'spellsCastThisTurn'].includes(key))),
    position.players.player.deck.length, position.players.ai.deck.length])
  return sign(result.state) !== sign(state)
}

/**
 * El remate que ya está en la mesa: golpes directos y los que piden dar antes
 * unos pasos. La búsqueda general reparte sus pruebas entre toda la mano y,
 * recién robadas diez cartas, podía no llegar a probar el paso que ganaba.
 */
export const lethalAction = (state: MatchState, me: PlayerId): GameAction | undefined => {
  const commander = enemyCommander(state, me)
  const strikers = state.board.filter((piece) => {
    const card = aiCardOf(piece)
    return piece.owner === me && !piece.attackedThisTurn && objectiveDistance(state, me, piece.position) <= (card?.movement ?? 1) + (card?.range ?? 1) + 1
      && strikePower(state, piece) > 0
  })
  // Dos de margen: hay unidades que suben de Ataque al moverse o al golpear.
  if (strikers.reduce((sum, piece) => sum + strikePower(state, piece), 0) + 2 < state.players[opponent(me)].nexusHealth) return undefined
  const readyToHit = (from: MatchState, id: string) => {
    const valid = getValidAttacks(from, id)
    return commander ? valid.pieceIds.includes(commander.instanceId) : valid.canAttackNexus
  }
  const ready = new Set(strikers.filter((piece) => readyToHit(state, piece.instanceId)).map((piece) => piece.instanceId))
  let now = state
  let first: GameAction | undefined
  for (const { instanceId } of [...strikers].sort((a, b) => Number(ready.has(b.instanceId)) - Number(ready.has(a.instanceId)))) {
    const strike: GameAction = commander
      ? { type: 'attack-piece', playerId: me, attackerId: instanceId, defenderId: commander.instanceId }
      : { type: 'attack-nexus', playerId: me, attackerId: instanceId }
    const walks: readonly (Position | undefined)[] = readyToHit(now, instanceId) ? [undefined]
      : [...getValidMoves(now, instanceId)].sort((a, b) => objectiveDistance(now, me, a) - objectiveDistance(now, me, b)).slice(0, 4)
    for (const to of walks) {
      const step: GameAction | undefined = to && { type: 'move', playerId: me, pieceId: instanceId, to }
      const walked = step ? imagineAction(now, step) : undefined
      if (step && !walked?.ok) continue
      const hit = imagineAction(walked?.ok ? walked.state : now, strike)
      if (!hit.ok) continue
      first ??= step ?? strike
      now = { ...hit.state, animations: [] }
      break
    }
    if (now.winner) return now.winner === me ? first : undefined
  }
  return undefined
}

/** Ganancia inmediata de una jugada según la valoración estratégica. */
export const actionGain = (state: MatchState, action: GameAction, me: PlayerId, memory?: AiMemory, mood: StrategyMood = CALM): number => {
  const result = imagineAction(state, action)
  return result.ok ? strategicValue(withUnseenRefill({ ...state, animations: [] }, result.state, me), me, memory, mood) - strategicValue(state, me, memory, mood) : Number.NEGATIVE_INFINITY
}

export const STRATEGY_BUDGET: Readonly<Record<'normal' | 'hard' | 'master', StrategyBudget>> = {
  // Ve la jugada buena y, a veces, la que la prepara: mira pocas, dos seguidas como mucho y sin
  // imaginar la respuesta. Con 40 se acercaba demasiado a Difícil.
  normal: { maxSimulations: 24, maxMs: 14, width: 2, depth: 2, replies: 0 },
  hard: { maxSimulations: 160, maxMs: 26, width: 3, depth: 3, replies: 0 },
  master: { maxSimulations: 900, maxMs: 90, width: 8, depth: 5, replies: 8 },
}
