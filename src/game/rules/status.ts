/** Cómo está una ficha: su Vida, si está helada o aturdida, y qué la protege. */
import { isAlbaChampion } from '../albaGrillete';
import { currentAttack } from '../attack';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { hordeThresholdCount } from '../horda';
import { tidePhase } from '../marea';
import { cardsWithPassive } from '../passiveCards';
import { besideLegend, hasKeyword, pieceDefinition } from '../pieceRules';
import { healthOverPrinted, speaksAs, textActive } from '../pieceText';
import { HEALTH_AURAS } from '../tercios';
import type { BoardPiece, MatchState, PieceStatus, PlayerId, Position } from '../types';
import { distance, enqueue, hasPassive, updatePiece, withPlayer } from './base';
import { applySialuDraw, resolveDrawAndDiscard } from './draw';

/** Es una Cría de Colosos: lo dice su carta, y un silencio no la hace mayor. */
export const isHatchling = (piece: BoardPiece): boolean =>
  Boolean(CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-hatchling'));

/** El daño permanente de Tuonela y las mejoras de Vida cambian el máximo,
 * no solo la cifra actual: curar contra la carta impresa los borraba. */
export const maximumPieceHealth = (piece: BoardPiece): number => {
  const card = pieceDefinition(piece);
  return Math.max(0, (card?.health ?? card?.resistance ?? piece.currentHealth) + healthOverPrinted(piece));
};

/** Espino, el que Envenena Raíces: lo que tiene al lado no se puede curar. */
export const canBeHealed = (state: MatchState, piece: BoardPiece): boolean => pieceDefinition(piece)?.type !== 'unit'
  || !state.board.some((foe) => foe.owner !== piece.owner && speaksAs(foe, 'espino-el-que-envenena-raices') && distance(foe.position, piece.position) === 1);
export const isFrozen = (state: MatchState, piece: BoardPiece): boolean =>
  piece.statuses.some((status) => (status.kind === 'frozen' || status.kind === 'ambered') && status.expiresOnTurn > state.turn);

/** Aturdida: no puede atacar este turno, pero sí moverse (Congelado bloquea ambas). */
export const isStunned = (state: MatchState, piece: BoardPiece): boolean =>
  piece.statuses.some((status) => status.kind === 'stunned' && status.expiresOnTurn > state.turn);

/** Impulso propio, prestado o contagiado por Garran hecho Leyenda. */
export const hasImpulse = (state: MatchState, piece: BoardPiece): boolean =>
  hasKeyword(piece, 'impulse') || besideLegend(state, piece, 'garran-domador-sin-latigo');

/** Perforar, contando los que dependen de la partida: la Horda con 6 Trofeos y Sir Edmar con 3 de Infamia. */
export const hasPierce = (state: MatchState, piece: BoardPiece): boolean => hasKeyword(piece, 'pierce') || hasHordePierce(state, piece)
  || (speaksAs(piece, 'sir-edmar-el-perjuro') && (state.players[piece.owner].infamia ?? 0) >= 3);

/** Hjördis: junto a ella no hay hielo ni aturdimiento que valga. */
const besideHjordis = (state: MatchState, piece: BoardPiece): boolean => state.board.some((ally) => ally.owner === piece.owner
  && ally.instanceId !== piece.instanceId && speaksAs(ally, 'hjordis-portadora-del-fuego-de-invierno') && distance(ally.position, piece.position) === 1);

/** ¿Está a salvo de los hechizos enemigos que señalan? Vesna lo está si no atacó en su último turno. */
export const spellImmune = (piece: BoardPiece): boolean => hasPassive(piece, 'enemy-spell-immune')
  || (speaksAs(piece, 'vesna-la-que-apaga-velas') && !piece.attackedThisTurn);

/**
 * Vínculo vital, contando la pasiva de Veyra: bajo su mando TODAS las
 * unidades voladoras lo tienen, aunque su carta no lo diga. Va aparte de
 * `hasKeyword` porque depende del comandante, no de la pieza.
 */
/** Guardiana de la Tumba: lleva mil años ahí y no hay forma de aturdirla. */
const isStunImmune = (state: MatchState, pieceId: string): boolean => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  return Boolean(
    piece && (hasPassive(piece, 'stun-immune') || besideHjordis(state, piece)),
  );
};

/**
 * Aturde a una unidad: no atacará en el próximo turno de su dueño (turno + 2
 * lo cubre justo), aunque sí se moverá. Un solo sitio para que las inmunidades
 * valgan contra cualquier fuente.
 */
export const stunPiece = (state: MatchState, pieceId: string, source?: PlayerId): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || isStunImmune(state, pieceId)) return state;
  const next = enqueue(updatePiece(state, pieceId, (unit) => ({ ...unit,
    statuses: [...unit.statuses.filter((status) => status.kind !== 'stunned'), { kind: 'stunned', expiresOnTurn: state.turn + 2 }] })), {
    type: 'freeze', targetId: pieceId, to: piece.position, effectId: 'stun-daze', statusTurns: 1, durationMs: 300,
  });
  return source ? applySialuDraw(next, source, pieceId) : next;
};

export const hasLifelink = (state: MatchState, piece: BoardPiece, ownerId: PlayerId): boolean =>
  hasKeyword(piece, 'lifelink')
  || (state.players[ownerId].commanderId === 'veyra-espada-consagrada' && hasKeyword(piece, 'flying'))
  // Marea — el Heraldo de la Corriente solo drena con el agua alta.
  || (tidePhase(state) === 'high'
    && (pieceDefinition(piece)?.effects.some(
      (effect) => effect.kind === 'passive' && effect.id === 'lifelink-if-high-tide',
    ) ?? false));

/** Junto a un enemigo herido: ahí llega un paso más quien tiene hambre de heridos. */
export const besideWounded = (state: MatchState, owner: PlayerId, to: Position): boolean =>
  state.board.some((enemy) => enemy.owner !== owner && pieceDefinition(enemy)?.type === 'unit' && enemy.currentHealth < maximumPieceHealth(enemy)
    && distance(enemy.position, to) === 1);

export const inMist = (state: MatchState, position: Position): boolean =>
  (state.mist ?? []).some((marker) => marker.position.x === position.x && marker.position.y === position.y);

/** Escudo que no se apila: se queda con el mayor entre el que tenía y el nuevo. */
export const grantShield = (state: MatchState, pieceId: string, amount: number): MatchState => updatePiece(state, pieceId, (piece) => ({
  ...piece, statuses: [...piece.statuses.filter((status) => status.kind !== 'shielded'),
    { kind: 'shielded', amount: Math.max(amount, piece.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0) }],
}));

/** Efectos negativos que siguen activos, del que más estorba al que menos. */
export const ailmentsOf = (state: MatchState, piece: BoardPiece): readonly PieceStatus[] =>
  (['frozen', 'stunned', 'silenced', 'infected', 'cursed'] as const).flatMap((kind) => piece.statuses.filter((status) => status.kind === kind
    && (!('expiresOnTurn' in status) || status.expiresOnTurn > state.turn)));

/**
 * Un aliado asentado abre sus vecinas salvo las dos filas del fondo enemigo. Debe
 * llevar al menos un turno en el tablero (`enteredOnTurn < state.turn`) o
 * haber actuado ya este turno (mover/atacar, p. ej. con Impulso): a propósito
 * para que no se pueda desplegar una unidad y usarla de ancla en el mismo
 * turno sin que haya hecho nada, lo que equivaldría a "teletransportar" un
 * despliegue entero a primera línea de golpe.
 */
export const isVeteranAlly = (state: MatchState, piece: BoardPiece): boolean =>
  piece.enteredOnTurn < state.turn || piece.movedThisTurn || piece.attackedThisTurn;

export const HERD_CARDS = cardsWithPassive('colosos-herd');
export const HERBIVORE_CARDS = cardsWithPassive('colosos-herbivore');
export const NETWORK_HEALTH_CARDS = cardsWithPassive('mycelium-network-health');
export const HORDE_SCALING_CARDS = cardsWithPassive('horde-threshold-scaling');
export const SHELTER_CARDS = cardsWithPassive('adjacent-allies-health');

/** Las que hacen que la Vida de la mesa dependa de quién tengan al lado. Si no hay ninguna, no hay nada que estabilizar. */
export const LEANING_CARDS: ReadonlySet<string> = new Set([
  ...cardsWithPassive('formation'), ...HERD_CARDS, ...NETWORK_HEALTH_CARDS, ...HORDE_SCALING_CARDS, ...SHELTER_CARDS, ...HEALTH_AURAS,
]);

/** Guardiana del Faro, Arrecife Vivo: la Vida de más que da tener al lado a quien te cobija. */
export const shelterHealth = (state: MatchState, piece: BoardPiece): number => pieceDefinition(piece)?.type !== 'unit' ? 0
  : state.board.reduce((sum, ally) => {
    if (ally.owner !== piece.owner || !SHELTER_CARDS.has(ally.cardId) || ally.instanceId === piece.instanceId
      || distance(ally.position, piece.position) !== 1 || !textActive(ally)) return sum;
    const aura = pieceDefinition(ally)?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'adjacent-allies-health');
    return sum + (aura?.kind === 'passive' ? aura.value ?? 1 : 0);
  }, 0);

/** Paladín Glorioso: sus aliados adyacentes no pueden ser congelados por ninguna vía. */
const isProtectedFromFreeze = (state: MatchState, pieceId: string): boolean => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece) return false;
  return besideHjordis(state, piece) || state.board.some(
    (ally) =>
      ally.owner === piece.owner &&
      ally.instanceId !== piece.instanceId &&
      distance(ally.position, piece.position) === 1 &&
      pieceDefinition(ally)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'protect-adjacent-from-freeze'),
  );
};

export const addStatus = (
  state: MatchState,
  pieceId: string,
  duration: number,
): MatchState => {
  const target = state.board.find((piece) => piece.instanceId === pieceId);
  if (!target || isProtectedFromFreeze(state, pieceId)) return state;
  // Un hielo corto sobre otro más largo no lo acorta.
  const already = target.statuses.find((status) => status.kind === 'frozen');
  const expiresOnTurn = Math.max(state.turn + Math.max(1, duration) * 2, already?.kind === 'frozen' ? already.expiresOnTurn : 0);
  let next = updatePiece(state, pieceId, (piece) => ({
    ...piece,
    statuses: [...piece.statuses.filter((status) => status.kind !== 'frozen'), { kind: 'frozen', expiresOnTurn }],
  }));
  next = enqueue(next, { type: 'freeze', targetId: pieceId, to: target.position, effectId: 'freeze-lock', statusTurns: Math.max(1, duration), durationMs: 360 });
  return next;
};

/** Unidades aliadas pegadas a una ficha: con quién se jura o se cambia de sitio. */
export const alliesBeside = (state: MatchState, piece: BoardPiece): readonly BoardPiece[] => state.board.filter((ally) => ally.owner === piece.owner
  && ally.instanceId !== piece.instanceId && pieceDefinition(ally)?.type === 'unit' && distance(ally.position, piece.position) === 1);

/** Campeón con más Gestas: el que presta su Ataque a «Estocada Justa». En empate, el de más Ataque. */
export const mostRenowned = (state: MatchState, owner: PlayerId): { readonly piece: BoardPiece; readonly attack: number } | undefined => state.board
  .filter((piece) => piece.owner === owner && isAlbaChampion(pieceDefinition(piece)))
  .map((piece) => ({ piece, attack: currentAttack(state, piece) }))
  .sort((a, b) => (b.piece.gestaCount ?? 0) - (a.piece.gestaCount ?? 0) || b.attack - a.attack || a.piece.instanceId.localeCompare(b.piece.instanceId))[0];

const hasHordePierce = (state: MatchState, piece: BoardPiece): boolean =>
  Boolean(pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-pierce-at-six'))
  && hordeThresholdCount(state, piece.owner) >= 2;

/**
 * Plaga — Contagio: marca una pieza como Infectada por `infectorId`. Cubre
 * también la pasiva de Kessra (la segunda infección de cada turno roba 1),
 * así que toda vía de infectar pasa por aquí en vez de repetir el chequeo en
 * cada sitio que la dispara.
 */
export const addInfection = (state: MatchState, pieceId: string, infectorId: PlayerId): MatchState => {
  const target = state.board.find((piece) => piece.instanceId === pieceId);
  if (!target) return state;
  let next = updatePiece(state, pieceId, (piece) => ({
    ...piece,
    statuses: [...piece.statuses.filter((status) => status.kind !== 'infected'), { kind: 'infected' as const, infectorId }],
  }));
  const infector = next.players[infectorId];
  // Volver a infectar a quien ya lo estaba no es una infección nueva, ni cuenta la de una aliada.
  const fresh = target.owner !== infectorId && !target.statuses.some((status) => status.kind === 'infected');
  if (fresh && infector.commanderId === 'kessra-paciente-cero') {
    const infectionsThisTurn = (infector.infectionsThisTurn ?? 0) + 1;
    next = withPlayer(next, infectorId, { ...infector, infectionsThisTurn });
    if (infectionsThisTurn === 2) next = resolveDrawAndDiscard(next, infectorId, 1, 0);
  }
  return next;
};

/** La más herida primero: las curas que no preguntan van a quien más las necesita. */
export const mostWounded = (pieces: readonly BoardPiece[]): BoardPiece | undefined => pieces.filter((piece) => piece.currentHealth < maximumPieceHealth(piece))
  .sort((a, b) => (maximumPieceHealth(b) - b.currentHealth) - (maximumPieceHealth(a) - a.currentHealth) || a.instanceId.localeCompare(b.instanceId))[0];
