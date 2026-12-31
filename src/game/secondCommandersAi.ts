import { isAlbaChampion, isLegend, totalCardCost } from './albaGrillete';
import { nexusRow } from './board';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { COMMANDER_BY_ID } from './decks';
import { myceliumNetwork } from './mycelium';
import { pieceDefinition } from './pieceRules';
import { LEADER } from './secondCommanders';
import type { BoardDecision, BoardPiece, MatchState, PlayerId } from './types';

/**
 * Cuándo gasta la IA el poder de un segundo comandante y a quién señala.
 * Son una sola vez por partida: se espera a que la mesa los haga valer y, si
 * no llega ese momento, los usa el último recurso de `choosePowerAction`.
 */
const steps = (a: BoardPiece, b: BoardPiece): number => Math.abs(a.position.x - b.position.x) + Math.abs(a.position.y - b.position.y);
const isUnit = (piece: BoardPiece): boolean => pieceDefinition(piece)?.type === 'unit';
const attackOf = (piece: BoardPiece): number => Math.max(0, (CARD_BY_ID[piece.cardId]?.attack ?? 0) + piece.attackModifier);
const missing = (piece: BoardPiece): number => Math.max(0, (CARD_BY_ID[piece.cardId]?.health ?? 0) + (piece.permanentHealthBonus ?? 0) - piece.currentHealth);
/** ¿Llega al Nexo rival desde donde está? */
const reachesNexus = (piece: BoardPiece): boolean =>
  Math.abs(piece.position.y - nexusRow(piece.owner === 'player' ? 'ai' : 'player')) <= (pieceDefinition(piece)?.range ?? 1);
const passive = (piece: BoardPiece, id: string): boolean => Boolean(pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === id));

/** ¿Ha llegado el momento? `undefined` si ese comandante no es de los nuevos. */
export const leaderPowerIsRipe = (state: MatchState, me: PlayerId): boolean | undefined => {
  const player = state.players[me];
  const mine = state.board.filter((piece) => piece.owner === me && isUnit(piece));
  const foes = state.board.filter((piece) => piece.owner !== me && isUnit(piece));
  const crowd = (piece: BoardPiece): number => foes.filter((foe) => steps(foe, piece) === 1).length;
  const engaged = mine.filter((piece) => crowd(piece) > 0);
  const strikes = (piece: BoardPiece): boolean => crowd(piece) > 0 || reachesNexus(piece);
  switch (player.commanderId) {
    // Zeph: otra vez la que acaba de pegar fuerte, si aún le queda a quién.
    case 'zeph-sin-orilla': return mine.some((piece) => piece.attackedThisTurn && attackOf(piece) >= 3 && strikes(piece));
    case 'marnak-raiz-profunda': return player.nexusHealth <= (COMMANDER_BY_ID[player.commanderId]?.nexusHealth ?? 35) - 5
      && mine.some((piece) => !piece.attackedThisTurn && piece.enteredOnTurn < state.turn && strikes(piece));
    // Una criatura gratis vale más cuanto antes llega.
    case LEADER.odran: return true;
    case LEADER.beltran: return mine.some((piece) => isAlbaChampion(pieceDefinition(piece)) && !isLegend(piece) && (piece.gestaCount ?? 0) >= 1);
    case LEADER.eldrik: return mine.some((piece) => crowd(piece) >= 2);
    case LEADER.pizca: return mine.some((piece) => crowd(piece) >= 2 || missing(piece) >= 2 && foes.some((foe) => steps(foe, piece) === 1 && foe.currentHealth <= 4));
    case LEADER.viren: return engaged.some((piece) => missing(piece) >= 3) && mine.some((piece) => !crowd(piece) && !missing(piece));
    case LEADER.ailikki: return engaged.some((piece) => missing(piece) >= 2) && mine.some((piece) => !crowd(piece) && !missing(piece));
    case LEADER.shenLuo: return mine.length >= 3;
    case LEADER.ines: return mine.length >= 3 && foes.length > 0;
    case LEADER.tecuan: return mine.length >= 3 && foes.length >= 2;
    case LEADER.morbel: {
      const sick = foes.filter((foe) => foe.statuses.some(({ kind }) => kind === 'infected'));
      return sick.length >= 2 || sick.some((foe) => foe.currentHealth <= 3 && attackOf(foe) >= 3);
    }
    // Después de mover: así todas vuelven a tener un paso.
    case LEADER.brum: return mine.filter((piece) => piece.movedThisTurn).length >= 2;
    case LEADER.kirr: {
      const nests = state.board.filter((piece) => piece.owner === me && pieceDefinition(piece)?.subtype === 'Nido').length;
      return nests >= 2 || nests + mine.filter((piece) => passive(piece, 'colosos-hatchling')).length >= 3;
    }
    case LEADER.velo: {
      const nodes = state.board.filter((piece) => piece.owner === me && myceliumNetwork(state, piece).length > 0);
      return nodes.length >= 4 && nodes.some((piece) => myceliumNetwork(state, piece).length < nodes.length);
    }
    case LEADER.nara: return player.hand.some(({ cardId }) => {
      const card = CARD_BY_ID[cardId];
      return card?.type === 'unit' && card.faction === 'grillete' && totalCardCost(card) >= 3 && foes.some((foe) => foe.currentHealth <= (card.attack ?? 0));
    });
    case LEADER.yrsa: return engaged.length >= 2 && mine.length >= 3;
    case LEADER.melanto: return engaged.some((piece) => attackOf(piece) >= 2) && (player.hybris ?? 0) >= 2;
    case LEADER.ardea: return mine.filter((piece) => !piece.movedThisTurn && piece.enteredOnTurn < state.turn).length >= 3 && foes.length > 0;
    case LEADER.nebet: case LEADER.sigrun: return false;
    default: return undefined;
  }
};

/**
 * Lo que vale señalar a esa aliada, en los mismos puntos con que la IA mide la
 * mesa (Ataque por dos más Vida). `undefined` si la elección no es de estas.
 */
export const leaderFavour = (state: MatchState, decision: BoardDecision, piece: BoardPiece): number | undefined => {
  const foes = state.board.filter((foe) => foe.owner !== piece.owner && isUnit(foe) && steps(foe, piece) === 1).length;
  switch (decision.reason) {
    case 'frost-anchor': return attackOf(piece) * 0.2 + foes;
    // Sale la herida que está en apuros y entra la sana que nadie toca.
    case 'swap-first': return missing(piece) + foes * 2;
    case 'swap-second': return piece.currentHealth * 0.5 - missing(piece) - foes * 2;
    case 'clay-bull': return piece.currentHealth * 0.5 + foes * 2;
    case 'shoreless': return (piece.attackedThisTurn ? 2 : piece.movedThisTurn ? 0.5 : 0) * attackOf(piece) + (foes || reachesNexus(piece) ? 4 : 0);
    case 'deep-root': return piece.attackedThisTurn || piece.enteredOnTurn === state.turn ? 0 : (foes || reachesNexus(piece) ? 6 : 1) + attackOf(piece) * 0.3;
    case 'eclipse': return attackOf(piece) + foes * 2;
    case 'names': return attackOf(piece) + piece.currentHealth * 0.5 + (piece.gestaCount === 1 ? 6 : 0);
    // Vuelve a la mano: no se pierde, pero hay que pagarla otra vez.
    case 'evacuate': return (attackOf(piece) * 2 + piece.currentHealth) * 0.6;
    default: return undefined;
  }
};
