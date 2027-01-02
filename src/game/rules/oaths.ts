/** Juramentos, relevos y campeones de Alba; infecciones de la Plaga; formas de los Licántropos. */
import { isAlbaChampion, isOathActive, totalCardCost } from '../albaGrillete';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { nexusRow } from '../board';
import { pieceDefinition } from '../pieceRules';
import { growForever, textActive } from '../pieceText';
import { leaderPowerBlock } from '../secondCommanders';
import type { CardDefinition, MatchState, PlayerId } from '../types';
import { enqueue, opponentOf, updatePiece, withPlayer } from './base';
import { resolveDrawAndDiscard } from './draw';
import { addInfection, grantShield } from './status';
import { ambushCells, homeCells } from './reach';
import { damagePiece, stabilizeFormation } from './damage';

/** Jurar: el protector recibirá los golpes de la jurada mientras sigan pegadas. */
export const swearOath = (state: MatchState, protectorId: string, wardId: string): MatchState => {
  const protector = state.board.find((piece) => piece.instanceId === protectorId);
  const ward = state.board.find((piece) => piece.instanceId === wardId);
  if (!protector || !ward) return state;
  let next = updatePiece(state, protectorId, (piece) => ({ ...piece, oathTo: wardId }));
  next = enqueue(next, { type: 'spell', actorId: protectorId, targetId: wardId, from: protector.position, to: ward.position, faction: 'alba', effectId: 'alba-juramento', durationMs: 320 });
  return stabilizeFormation(next);
};

/** Un Juramento se rompe al separarse, y volver a juntarse no lo arregla. */
export const breakOaths = (state: MatchState): MatchState => {
  const broken = state.board.filter((piece) => piece.oathTo !== undefined && !isOathActive(piece, state.board));
  return broken.length ? stabilizeFormation(broken.reduce((next, { instanceId }) => updatePiece(next, instanceId, (piece) => ({ ...piece, oathTo: undefined })), state)) : state;
};

/** Juramento Solemne: vale para cualquier unidad y las dos ganan Vida. */
export const swearSolemnOath = (state: MatchState, protectorId: string, wardId: string): MatchState => {
  const next = swearOath(state, protectorId, wardId);
  return [protectorId, wardId].reduce((current, id) => updatePiece(current, id, (piece) => growForever(piece, 0, 1)), next);
};

/** Relevo de la Guardia: se cambian el sitio y la que queda delante gana Escudo 1. */
export const swapGuards = (state: MatchState, firstId: string, secondId: string): MatchState => {
  const first = state.board.find((piece) => piece.instanceId === firstId);
  const second = state.board.find((piece) => piece.instanceId === secondId);
  if (!first || !second) return state;
  let next: MatchState = { ...state, board: state.board.map((piece) => piece.instanceId === firstId ? { ...piece, position: second.position }
    : piece.instanceId === secondId ? { ...piece, position: first.position } : piece) };
  for (const [piece, to] of [[first, second.position], [second, first.position]] as const) {
    next = enqueue(next, { type: 'move', actorId: piece.instanceId, from: piece.position, to, effectId: 'card-slide', durationMs: 360 });
  }
  const goal = nexusRow(opponentOf(first.owner));
  // Puestas de lado ninguna va delante: se lo lleva la que señalaste.
  const leader = Math.abs(second.position.y - goal) <= Math.abs(first.position.y - goal) ? firstId : secondId;
  return stabilizeFormation(grantShield(next, leader, 1));
};

/** El Llamamiento de Ysolde: un Campeón de coste 4 o menos del mazo, uno por nombre. */
export const championsToCall = (state: MatchState, owner: PlayerId): readonly string[] => {
  const seen = new Set<string>();
  return state.players[owner].deck.filter((entry) => {
    const card = CARD_BY_ID[entry.cardId];
    if (!card || seen.has(card.id) || !isAlbaChampion(card) || totalCardCost(card) > 4) return false;
    seen.add(card.id);
    return true;
  }).map((entry) => entry.instanceId);
};

/** Lo que impide lanzar un efecto que saca una unidad al tablero sin pasar por la fila de despliegue. */
export const summonBlockReason = (state: MatchState, owner: PlayerId, effects: CardDefinition['effects']): string | undefined => {
  if (effects.some((effect) => effect.kind === 'grillete-ambush')) {
    if (!state.players[owner].hand.some((entry) => CARD_BY_ID[entry.cardId]?.subtype === 'Secuaz')) return 'No tienes ningún Secuaz en la mano.';
    if (!ambushCells(state, owner).length) return 'No hay ninguna casilla libre junto a una unidad enemiga.';
  }
  if (effects.some((effect) => effect.kind === 'commander-ysolde-call')) {
    if (!championsToCall(state, owner).length) return 'No te queda en el mazo ningún Campeón de coste 4 o menos.';
    if (!homeCells(state, owner).length) return 'No hay ninguna casilla libre junto a tu Nexo.';
  }
  return leaderPowerBlock(state, owner, effects);
};

/** Transformar conserva heridas y acciones; el Cazador premia solo la entrada real en bestia. */
export const changeLycanForm = (state: MatchState, pieceId: string, beast: boolean): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || !CARD_BY_ID[piece.cardId]?.beastForm || !textActive(piece) || Boolean(piece.lycanBeast) === beast) return state;
  let next = updatePiece(state, pieceId, (current) => ({ ...current, lycanBeast: beast }));
  next = enqueue(next, { type: 'reveal', actorId: piece.owner, targetId: pieceId, cardId: piece.cardId, faction: 'licantropos', effectId: 'lycan-transform', durationMs: 480 });
  const player = next.players[piece.owner];
  if (beast && player.commanderId === 'licantropos-el-cazador-mordido' && player.lycanTransformDrawTurn !== next.turn) {
    next = withPlayer(next, piece.owner, { ...player, lycanTransformDrawTurn: next.turn });
    next = resolveDrawAndDiscard(next, piece.owner, 1, 0);
  }
  return next;
};

/**
 * Hybris (Olimpo): cada vez que una unidad daña de verdad al Nexo enemigo
 * (ataque directo o el exceso de Perforar), gana +1/+1 permanentes y sube en 1
 * el contador de su dueño — el Héroe de los Doce Trabajos dobla su propio
 * bono, pero el contador del jugador sube igual que para cualquier otra.
 */
export const applyHybrisGain = (state: MatchState, playerId: PlayerId, attackerId: string): MatchState => {
  const attacker = state.board.find((piece) => piece.instanceId === attackerId);
  if (!attacker) return state;
  const card = pieceDefinition(attacker);
  const doubleGrowth = card?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'hybris-double-growth');
  const growth = doubleGrowth ? 2 : 1;
  let next = updatePiece(state, attackerId, (piece) => growForever(piece, growth));
  const player = next.players[playerId];
  next = withPlayer(next, playerId, { ...player, hybris: (player.hybris ?? 0) + 1 });
  return next;
};

/** Infecta a todas las unidades enemigas de `casterId` (Alcalde Caído, Niebla Infecciosa, Plaga que no Cesa, poder de Kessra). */
export const infectAllEnemies = (state: MatchState, casterId: PlayerId): MatchState => {
  let next = state;
  for (const enemy of next.board.filter((piece) => piece.owner !== casterId && pieceDefinition(piece)?.type === 'unit')) {
    next = addInfection(next, enemy.instanceId, casterId);
  }
  return next;
};

/**
 * Plaga — Contagio: al final de CADA turno (de cualquiera de los dos
 * jugadores, no solo de quien lo termina), toda pieza Infectada pierde 1 de
 * Vida. Por eso no vive dentro de `resolveStructureUpkeep` (que solo mira las
 * piezas del jugador que termina turno): esto recorre el tablero entero.
 */
export const resolveContagionDrain = (state: MatchState): MatchState => {
  let next = state;
  for (const infected of state.board.filter((piece) => piece.statuses.some((status) => status.kind === 'infected'))) {
    if (!next.board.some((piece) => piece.instanceId === infected.instanceId)) continue;
    next = damagePiece(next, infected.instanceId, 1, undefined, 'plaga-contagion-drain');
  }
  return next;
};
