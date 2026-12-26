import { albaGrilleteAttackBonus } from './albaGrillete';
import { corsairContinuousAttackBonus } from './corsarios';
import { judgementAttackBonus } from './duna';
import { isFurious } from './fimbul';
import { hordeContinuousAttackBonus, warCryBonus } from './horda';
import { runoAttackBonus } from './kalevala';
import { myceliumNetwork } from './mycelium';
import { cardsWithPassive } from './passiveCards';
import { hasGuard, pieceDefinition } from './pieceRules';
import { speaksAs } from './pieceText';
import { formationAttackBonus } from './tercios';
import type { BoardPiece, CardDefinition, MatchState, Position } from './types';

const isBeside = (a: Position, b: Position): boolean => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

const hasClosedGate = (state: MatchState, piece: BoardPiece, beside: boolean): boolean => (state.gates ?? []).some(
  (gate) => gate.owner === piece.owner && !gate.open && (!beside || isBeside(gate.position, piece.position)));

/** Horda (Plaga): cuentan las otras unidades propias que llevan la palabra, sin contarse a sí misma. */
const isPlagueHorde = (piece: BoardPiece): boolean => pieceDefinition(piece)?.effects.some(
  (effect) => effect.kind === 'passive' && (effect.id === 'horda-attack-bonus' || effect.id === 'horda-permanent-buff')) ?? false;

/** Lo que la propia carta da «mientras…», leído en la mesa de ahora. */
const ownBonus = (state: MatchState, piece: BoardPiece, card: CardDefinition): number => {
  let bonus = 0;
  for (const effect of card.effects) {
    if (effect.kind !== 'passive') continue;
    switch (effect.id) {
      case 'furor-attack-bonus': bonus += isFurious(piece, card) ? effect.value ?? 0 : 0; break;
      case 'mandate-attack-bonus': bonus += state.mandate === piece.owner ? effect.value ?? 0 : 0; break;
      case 'horda-attack-bonus': bonus += (effect.value ?? 1) * state.board.filter((ally) => ally.owner === piece.owner
        && ally.instanceId !== piece.instanceId && isPlagueHorde(ally)).length; break;
      case 'mycelium-large-network-attack': bonus += myceliumNetwork(state, piece).length >= 3 ? effect.value ?? 2 : 0; break;
      case 'dwarf-adjacent-gate-attack': bonus += hasClosedGate(state, piece, true) ? effect.value ?? 1 : 0; break;
      case 'dwarf-closed-gate-attack': bonus += hasClosedGate(state, piece, false) ? effect.value ?? 1 : 0; break;
      default:
    }
  }
  return bonus;
};

/** Unidad con Guardia o con Escudo: a esas les tiene ganas Sir Edmar. */
const isCovered = (state: MatchState, piece: BoardPiece): boolean => pieceDefinition(piece)?.type === 'unit'
  && (hasGuard(state, piece) || piece.statuses.some((status) => status.kind === 'shielded'));

/** Lo que otras fichas le dan o le quitan mientras sigan donde están. */
const auraBonus = (state: MatchState, piece: BoardPiece): number => {
  let bonus = 0;
  for (const other of state.board) {
    if (other.owner === piece.owner) {
      // General de los Mil Estandartes: con el Mandato, sus otras unidades ganan +1.
      if (state.mandate === piece.owner && other.instanceId !== piece.instanceId && speaksAs(other, 'general-de-los-mil-estandartes')) bonus += 1;
    } else if (isBeside(other.position, piece.position)) {
      const weaken = pieceDefinition(other)?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'weaken-adjacent-enemies');
      if (weaken?.kind === 'passive') bonus -= weaken.value ?? 1;
    }
  }
  return bonus;
};

/** Cartas que, mientras están en la mesa, dan o quitan Ataque a OTRAS fichas. */
const AURA_CARDS: ReadonlySet<string> = new Set([
  ...cardsWithPassive('weaken-adjacent-enemies', 'horde-drummer-aura', 'horde-camp-drum'),
  'general-de-los-mil-estandartes', 'capitan-de-infanteria', 'cabo-de-escuadra', 'el-pino-que-llega-al-cielo',
  'escudero-del-alba', 'hjordis-portadora-del-fuego-de-invierno', 'el-sin-cuernos',
]);

/** Cartas cuyo propio Ataque cambia según cómo esté la mesa. */
const WATCHFUL_CARDS: ReadonlySet<string> = new Set([
  ...cardsWithPassive('furor-attack-bonus', 'mandate-attack-bonus', 'horda-attack-bonus', 'mycelium-large-network-attack',
    'dwarf-adjacent-gate-attack', 'dwarf-closed-gate-attack', 'judgement-attack-bonus', 'horde-threshold-attack',
    'horde-threshold-scaling', 'formation'),
  'sir-edmar-el-perjuro', 'kyros-el-que-salio-del-laberinto', 'ghul-mak-el-desertor-de-la-horda',
]);

/** Cada mesa se mira una sola vez: nunca se modifica, se sustituye por otra. */
const boardAuras = new WeakMap<MatchState['board'], boolean>();
const hasAura = (board: MatchState['board']): boolean => {
  let found = boardAuras.get(board);
  if (found === undefined) {
    found = board.some((piece) => AURA_CARDS.has(piece.cardId));
    boardAuras.set(board, found);
  }
  return found;
};

/** Como `currentAttack`, pero sin recortar en cero: lo que se sume después parte de la cifra real. */
export const standingAttack = (state: MatchState, piece: BoardPiece): number => {
  const card = pieceDefinition(piece);
  if (card?.attack === undefined) return 0;
  const own = card.attack + piece.attackModifier;
  if (card.type !== 'unit') return own;
  // Lo corriente: ni esta carta mira la mesa ni nadie en ella le da o le quita. La IA
  // pregunta esto por cada ficha y cada jugada que imagina; `attack.test.ts` vigila las listas.
  if (!piece.grantedFormation && !WATCHFUL_CARDS.has(piece.cardId) && !hasAura(state.board)) {
    return own + runoAttackBonus(state.players[piece.owner].runo ?? 0) + warCryBonus(state, piece) + corsairContinuousAttackBonus(state, piece);
  }
  return own + ownBonus(state, piece, card) + auraBonus(state, piece)
    + runoAttackBonus(state.players[piece.owner].runo ?? 0) + formationAttackBonus(state, piece)
    + hordeContinuousAttackBonus(state, piece) + corsairContinuousAttackBonus(state, piece)
    + judgementAttackBonus(state, piece.owner, card) + albaGrilleteAttackBonus(state, piece, card, (foe) => isCovered(state, foe));
};

/**
 * El Ataque que una ficha tiene AHORA: el impreso, lo que lleva puesto y lo
 * que le da la mesa («mientras…», «tus unidades adyacentes tienen…»). Es el
 * que se ve en la ficha, el que usa al atacar, el que devuelve al defenderse y
 * el que comparan el Desafío y «la unidad con más Ataque».
 *
 * Antes cada sitio sumaba lo suyo y una enana junto a su puerta pegaba con +1
 * al atacar, pero se defendía sin él y la ficha tampoco lo enseñaba. Lo que
 * solo vale al atacar (Carga, En marcha, Descarga, Niebla, «cuando ataca…»)
 * no va aquí: se suma en el golpe.
 */
export const currentAttack = (state: MatchState, piece: BoardPiece): number => Math.max(0, standingAttack(state, piece));

/** ¿Se cumple Desafío? El defensor iguala o supera el Ataque del atacante. */
export const isChallenge = (state: MatchState, attacker: BoardPiece, defender: BoardPiece): boolean =>
  currentAttack(state, defender) >= currentAttack(state, attacker);
