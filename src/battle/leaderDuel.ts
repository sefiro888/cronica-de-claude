import type { CombatExchange } from './presentation'

const isLeader = (cardId?: string): boolean => Boolean(cardId?.startsWith('figura-comandante-'))

/** I3 · ¿Se están batiendo los dos comandantes en persona? */
export const isLeaderDuel = ({ attacker, defender }: Pick<CombatExchange, 'attacker' | 'defender'>): boolean =>
  !attacker.nexus && !defender.nexus && isLeader(attacker.cardId) && isLeader(defender.cardId)
