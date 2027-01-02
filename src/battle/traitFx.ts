import { useEffect, useRef, useState } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, type BoardPiece, type Keyword } from '../game'
import { attackKindFor } from './attackStyle'
import { ARRIVAL_END } from './arrivalMotion'
import type { CombatExchange, CombatSide } from './presentation'
import { duelStrike } from './strikeMatters'
import { GUARD_HIT, TRAIT_MS, type TraitKind } from './traitScenes'

/** Una palabra clave que acaba de actuar en el duelo y sobre qué carta se cuenta. */
export interface TraitFx {
  readonly id: string
  readonly kind: TraitKind
  readonly on: 'attacker' | 'defender'
  readonly durationMs: number
  readonly exchange: CombatExchange
}

const has = ({ cardId, piece }: CombatSide, keyword: Keyword) =>
  Boolean((cardId && CARD_BY_ID[cardId]?.keywords.includes(keyword)) || piece?.grantedKeywords?.includes(keyword) || (keyword === 'guard' && piece?.grantedGuard))

/** Entró este mismo turno: solo entonces Golpe veloz e Impulso sirven para algo. */
export const justArrived = (piece: Pick<BoardPiece, 'enteredOnTurn'> | undefined, turn: number | undefined) => piece !== undefined && piece.enteredOnTurn === turn

/** Lo que ha actuado hasta este momento del duelo. No decide nada: lee lo que el motor ya resolvió. */
export const traitsIn = (exchange: CombatExchange | undefined, turn?: number): readonly TraitFx[] => {
  if (!exchange || exchange.phase !== 'clash') return []
  const { attacker, defender, key, timing, finisher } = exchange
  const call = (kind: TraitKind, on: TraitFx['on'], durationMs = TRAIT_MS[kind]): TraitFx => ({ id: `${key}-${kind}-${on}`, kind, on, durationMs, exchange })
  const found: TraitFx[] = []
  if (has(attacker, 'swift-strike') && justArrived(attacker.piece, turn)) found.push(call('swift', 'attacker'))
  if (!defender.nexus && has(defender, 'guard')) {
    // El muro tiene que recibir el golpe justo cuando llega.
    const card = attacker.cardId ? CARD_BY_ID[attacker.cardId] : undefined, melee = (card?.range ?? 1) <= 1
    const hit = card && timing ? duelStrike(attackKindFor(card, melee), timing.strikeMs, { melee, finisher }).hitMs : 0
    found.push(call('guard', 'defender', hit ? Math.max(420, Math.min(1300, hit / GUARD_HIT)) : undefined))
  }
  if (defender.triggered.includes('shield')) found.push(call('shield', 'defender'))
  if (attacker.triggered.includes('shield')) found.push(call('shield', 'attacker'))
  if (attacker.triggered.includes('pierce')) found.push(call('pierce', 'defender'))
  if (attacker.triggered.includes('lifelink')) found.push(call('lifelink', 'defender'))
  if (attacker.triggered.includes('stun')) found.push(call('stun', 'defender'))
  return found
}

/** Cada una se cuenta una sola vez por duelo y se queda hasta que termina, aunque el duelo ya haya pasado a otra cosa. */
export function useTraitFx(exchange: CombatExchange | undefined, turn: number | undefined): readonly TraitFx[] {
  const [alive, setAlive] = useState<readonly TraitFx[]>([])
  const seen = useRef(new Set<string>())
  const timers = useRef(new Set<number>())
  useEffect(() => {
    const fresh = traitsIn(exchange, turn).filter(({ id }) => !seen.current.has(id))
    if (!fresh.length) return
    const show = window.setTimeout(() => {
      for (const { id } of fresh) seen.current.add(id)
      setAlive((list) => [...list, ...fresh])
      for (const fx of fresh) {
        const gone = window.setTimeout(() => { timers.current.delete(gone); setAlive((list) => list.filter(({ id }) => id !== fx.id)) }, fx.durationMs * ARRIVAL_END + 120)
        timers.current.add(gone)
      }
    }, 0)
    return () => window.clearTimeout(show)
  }, [exchange, turn])
  useEffect(() => { const pending = timers.current; return () => pending.forEach((timer) => window.clearTimeout(timer)) }, [])
  return alive
}
