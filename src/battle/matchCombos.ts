import { BATTLE_CARD_BY_ID as CARD_BY_ID, type BoardPiece, type MatchState, type PlayerId } from '../game'
import { playTape, type MatchTape } from '../game/tape'

/** Dos o tres cartas que juntas hicieron algo grande en un solo turno. */
export interface Combo {
  /** De la que más daño repartió a la que ayudó. */
  readonly cards: readonly string[]
  readonly damage: number
  readonly kills: number
  readonly turn: number
}

const BIG_DAMAGE = 9
const BIG_KILLS = 3

/** Lo que esta pieza puede hacer de más después de una jugada: pegar más fuerte, moverse o atacar otra vez. */
const improved = (before: BoardPiece, after: BoardPiece): boolean =>
  after.attackModifier > before.attackModifier
  || (after.permanentAttackBonus ?? 0) > (before.permanentAttackBonus ?? 0)
  || (after.grantedKeywords?.length ?? 0) > (before.grantedKeywords?.length ?? 0)
  || Boolean(after.grantedGuard && !before.grantedGuard)
  || Boolean(after.grantedPetardazo && !before.grantedPetardazo)
  || (before.attackedThisTurn && !after.attackedThisTurn)
  || (before.movedThisTurn && !after.movedThisTurn)

const weakened = (before: BoardPiece, after: BoardPiece): boolean =>
  after.currentHealth < before.currentHealth || after.statuses.length > before.statuses.length

interface TurnLedger {
  readonly turn: number
  readonly dealt: Map<string, { damage: number; kills: number }>
  /** Pieza (o víctima) → cartas que la dejaron a punto. */
  readonly prepared: Map<string, Set<string>>
  /** Parejas que se ayudaron de verdad. */
  readonly links: Map<string, Set<string>>
}

const link = (ledger: TurnLedger, a: string, b: string) => {
  if (a === b) return
  for (const [from, to] of [[a, b], [b, a]] as const) {
    const known = ledger.links.get(from) ?? new Set()
    known.add(to)
    ledger.links.set(from, known)
  }
}

const comboOf = ({ turn, dealt, links }: TurnLedger): Combo | undefined => {
  const score = (id: string) => (dealt.get(id)?.damage ?? 0) + (dealt.get(id)?.kills ?? 0) * 2
  const star = [...dealt.keys()].filter((id) => links.has(id)).sort((a, b) => score(b) - score(a) || a.localeCompare(b))[0]
  if (!star) return undefined
  const helpers = [...links.get(star)!].sort((a, b) => score(b) - score(a) || a.localeCompare(b)).slice(0, 2)
  const cards = [star, ...helpers]
  const damage = cards.reduce((sum, id) => sum + (dealt.get(id)?.damage ?? 0), 0)
  const kills = cards.reduce((sum, id) => sum + (dealt.get(id)?.kills ?? 0), 0)
  return damage >= BIG_DAMAGE || kills >= BIG_KILLS ? { cards, damage, kills, turn } : undefined
}

const owned = (state: MatchState, id: string | undefined): BoardPiece | undefined => state.board.find((piece) => piece.instanceId === id)

/**
 * Busca las combinaciones de una partida (idea G9) volviendo a jugar su cinta.
 * Dos cartas combinan si una dejó a la otra más fuerte o lista para actuar, o
 * si una ablandó a la víctima que la otra remató. Jugar dos cartas seguidas que
 * no se tocan no cuenta: eso es pegar mucho, no combinar.
 */
export function* findCombos(tape: MatchTape, me: PlayerId): Generator<void, readonly Combo[]> {
  const found: Combo[] = []
  let ledger: TurnLedger | undefined
  let casting: string | undefined
  const close = () => {
    const combo = ledger && comboOf(ledger)
    if (combo) found.push(combo)
    ledger = undefined
    casting = undefined
  }
  for (const { before, move, after } of playTape(tape)) {
    yield
    if (before.activePlayer !== me || move.type === 'mulligan') continue
    if (!ledger || ledger.turn !== before.turn) {
      close()
      ledger = { turn: before.turn, dealt: new Map(), prepared: new Map(), links: new Map() }
    }
    if (move.type === 'end-turn') { close(); continue }
    const actor = move.type === 'play-card' ? before.players[me].hand.find((card) => card.instanceId === move.cardInstanceId)?.cardId
      : move.type === 'attack-piece' || move.type === 'attack-nexus' ? owned(before, move.attackerId)?.cardId
        // Lo que se elige después de lanzar una carta sigue siendo de esa carta.
        : move.type === 'resolve-choice' ? casting : undefined
    casting = actor && move.type !== 'attack-piece' && move.type !== 'attack-nexus' ? actor : undefined
    if (!actor || CARD_BY_ID[actor]?.type === 'mana') continue
    const attackerId = move.type === 'attack-piece' || move.type === 'attack-nexus' ? move.attackerId : undefined
    let damage = 0
    for (const event of after.animations) {
      if (!event.amount || (event.type !== 'damage' && event.type !== 'nexus-damage')) continue
      const hitsRival = event.type === 'nexus-damage' ? event.targetId === (me === 'player' ? 'ai-nexus' : 'player-nexus') : (owned(before, event.targetId)?.owner ?? me) !== me
      if (hitsRival) damage += event.pieceHealth ? Math.min(event.amount, event.pieceHealth.before) : event.amount
    }
    const victims = before.board.filter((piece) => piece.owner !== me)
    let kills = 0
    let touched = false
    for (const victim of victims) {
      const now = owned(after, victim.instanceId)
      const fell = !now
      if (!fell && !weakened(victim, now)) continue
      touched = true
      if (fell) kills += 1
      for (const helper of ledger.prepared.get(victim.instanceId) ?? []) link(ledger, actor, helper)
      if (now) ledger.prepared.set(victim.instanceId, new Set([...(ledger.prepared.get(victim.instanceId) ?? []), actor]))
    }
    if (damage > 0 || kills > 0 || touched) {
      const total = ledger.dealt.get(actor) ?? { damage: 0, kills: 0 }
      ledger.dealt.set(actor, { damage: total.damage + damage, kills: total.kills + kills })
      if (attackerId) for (const helper of ledger.prepared.get(attackerId) ?? []) link(ledger, actor, helper)
    }
    if (!attackerId) {
      for (const piece of before.board) {
        const now = piece.owner === me ? owned(after, piece.instanceId) : undefined
        if (now && improved(piece, now)) ledger.prepared.set(piece.instanceId, new Set([...(ledger.prepared.get(piece.instanceId) ?? []), actor]))
      }
    }
  }
  close()
  return found
}
