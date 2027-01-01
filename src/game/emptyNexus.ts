import { emptyNexus } from './commanderTrial';
import type { CardDefinition, MatchState, PlayerId } from './types';

/** Efectos que dañan el Nexo rival más tarde (al acabar el turno, al morir, al atacar…), no al jugar la carta. */
const LATER: ReadonlySet<string> = new Set([
  'upkeep-drain-nexus', 'upkeep-burn-nexus', 'upkeep-burn-nexus-if-sacrificed', 'horde-upkeep-damage-at-ten',
  'death-damage-enemy-nexus', 'drain-life-on-attack', 'corsair-mist-nexus-damage', 'corsair-loot-nexus',
]);
/** Marcas que reparten los demás efectos entre sus ramas: no hacen nada por sí solas. */
const BRANCHES: ReadonlySet<string> = new Set(['spark', 'otherwise', 'always', 'judgement']);

export interface LostNexusDamage {
  /** Daño al Nexo rival que se gastaría para nada si se juega ahora. */
  readonly now: number;
  /** La carta también, o solo, daña el Nexo más adelante. */
  readonly later: boolean;
  /** Además del daño al Nexo hace otra cosa, y esa sí funciona. */
  readonly rest: boolean;
}

/**
 * Daño al Nexo rival que lleva una carta y que ahora no haría nada, porque su
 * comandante está en la mesa y el Nexo vacío es inmune. Sin esto, «Inflige 2 de
 * daño al Nexo enemigo» se gastaba entera sin que nadie dijera por qué el
 * número no bajaba.
 */
export const lostNexusDamage = (state: MatchState, playerId: PlayerId, card: CardDefinition | undefined): LostNexusDamage | undefined => {
  if (!card || !emptyNexus(state, playerId === 'player' ? 'ai' : 'player')) return undefined;
  const now = card.effects.reduce((sum, effect) => sum + (effect.kind === 'damage-enemy-nexus' ? effect.amount : 0), 0);
  const later = card.effects.some((effect) => effect.kind === 'passive' && LATER.has(effect.id));
  if (now <= 0 && !later) return undefined;
  const rest = card.type !== 'instant' || card.effects.some((effect) => effect.kind !== 'damage-enemy-nexus' && !BRANCHES.has(effect.kind));
  return { now, later, rest };
};
