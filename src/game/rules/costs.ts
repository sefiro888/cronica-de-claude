/** Cuánto cuesta cada carta de la mano y si se puede jugar. */
import { isLegend } from '../albaGrillete';
import { hasCreatureSpace, isCommander } from '../commanderTrial';
import { hasGateSpace } from '../gates';
import { spendsWish, wishesRemaining } from '../geniosLicantropos';
import { hordeThresholdCount } from '../horda';
import { planManaPayment } from '../mana';
import { pieceDefinition } from '../pieceRules';
import type { BoardPiece, CardDefinition, CardInstance, ManaCost, MatchState, PlayerId } from '../types';
import { hasPassive, hasSacrificeAvailable, validateTurn } from './base';
import { getValidDeploymentPositions } from './reach';
import { summonBlockReason } from './oaths';
import { spellNeedsPiece, validSpellTargets } from './targets';

/**
 * Coste efectivo de una carta tras aplicar descuentos activos:
 * Archivo Viviente (hechizos) y la pasiva de Kaela (unidades).
 */
const effectiveCostWithReasons = (state: MatchState, playerId: PlayerId, card: CardDefinition) => {
  let generic = card.cost.generic;
  const reasons: string[] = [];
  const discountBy = (amount: number, reason: string) => {
    const next = Math.max(0, generic - amount);
    if (next !== generic) reasons.push(reason);
    generic = next;
  };
  for (const piece of state.board) {
    if (piece.owner !== playerId || generic === 0) continue;
    const source = pieceDefinition(piece);
    const discount = source?.effects.find((effect) => effect.kind === 'passive' && (
      card.type === 'instant' && (effect.id === 'spell-generic-discount' || effect.id === 'instant-cost-discount') ||
      card.type === 'unit' && card.subtype === 'Autómata' && effect.id === 'automata-cost-discount'
    ));
    if (discount?.kind === 'passive' && source) discountBy(discount.value ?? 1, source.name);
    // Lysandre hecha Leyenda: tus hechizos cuestan 1 genérico menos.
    if (card.type === 'instant' && source && isLegend(piece) && hasPassive(piece, 'alba-lysandre-discount')) discountBy(1, `${source.name} · Leyenda`);
  }
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-threshold-discount')) {
    discountBy(hordeThresholdCount(state, playerId), 'Umbrales de Trofeos');
  }
  if (card.type === 'unit' && state.players[playerId].unitDiscountPending) discountBy(1, 'Descuento de unidad preparado');
  if (card.type === 'structure' && state.players[playerId].commanderId === 'torvald-maestro-del-yunque') discountBy(1, 'Torvald · Maestro del Yunque');
  if (spendsWish(card) && state.players[playerId].commanderId === 'genios-el-visir-del-trato') discountBy(1, 'El Visir · Deseo');
  return { cost: { generic, colored: card.cost.colored }, reasons };
};

export const effectiveCost = (state: MatchState, playerId: PlayerId, card: CardDefinition): ManaCost =>
  effectiveCostWithReasons(state, playerId, card).cost;

/** Xiwangmu: con el Mandato en su mano, la primera carta de cada turno sale más barata y, si es una unidad, a cubierto. */
export const xiwangmuFavours = (state: MatchState, playerId: PlayerId): boolean => state.players[playerId].commanderId === 'xiwangmu-la-reina-madre'
  && state.mandate === playerId && !state.players[playerId].firstCardDiscountUsedThisTurn;

export const handCardPayment = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
  instance: CardInstance,
) => {
  // Samsara — Pira del Ghat: una copia que ha vuelto por Renacer puede traer
  // consigo un descuento de coste genérico para este despliegue.
  const { cost: baseCost, reasons } = effectiveCostWithReasons(state, playerId, card);
  const renacerDiscount = Math.min(baseCost.generic, instance.costDiscount ?? 0);
  // Xiwangmu (Jade): mientras tengas el Mandato, la primera carta de cada turno cuesta 1 menos.
  const xiwangmuFavour = xiwangmuFavours(state, playerId);
  const xiwangmuDiscount = xiwangmuFavour ? Math.min(baseCost.generic - renacerDiscount, 1) : 0;
  const totalDiscount = renacerDiscount + xiwangmuDiscount;
  if (renacerDiscount > 0) reasons.push('Renacer · Pira del Ghat');
  if (xiwangmuDiscount > 0) reasons.push('Xiwangmu · Mandato Celestial');
  return { cost: { ...baseCost, generic: baseCost.generic - totalDiscount }, xiwangmuFavour, reasons };
};

// La mano y el cobro consultan los descuentos de la misma copia.
export const handCardCost = (state: MatchState, playerId: PlayerId, card: CardDefinition, instance: CardInstance): ManaCost =>
  handCardPayment(state, playerId, card, instance).cost;

export const canPlayHandCard = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
  instance: CardInstance,
): boolean => handCardBlockReason(state, playerId, card, instance) === undefined;

/** Comparte el mismo orden de validación que la señal de carta jugable. */
export const handCardBlockReason = (state: MatchState, playerId: PlayerId, card: CardDefinition, instance: CardInstance): string | undefined => {
  if (spendsWish(card) && wishesRemaining(state.players[playerId]) === 0) return 'Has gastado tus tres Deseos. Recupera uno antes de lanzar otro.';
  if (state.pendingSpark) return 'Resuelve la Chispa antes de continuar.';
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError.error?.message ?? 'Esta fase no permite jugar cartas.';
  const player = state.players[playerId];
  if (card.type === 'mana') return player.resourcePlayedThisTurn ? 'Ya has jugado una fuente este turno.' : undefined;
  if (!planManaPayment(player.resources, handCardCost(state, playerId, card, instance)).payable) return 'Falta Esencia disponible del tipo requerido.';
  if (needsSacrifice(card) && !hasSacrificeAvailable(state, playerId)) return 'Necesitas una unidad propia que sacrificar.';
  const trophyCost = card.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-spend-refresh-attacks');
  if (trophyCost?.kind === 'passive' && (player.trophies ?? 0) < (trophyCost.value ?? 5)) return 'No tienes suficientes Trofeos.';
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'dwarf-spell-gate') && !hasGateSpace(state, playerId)) return 'No hay espacio para otra puerta.';
  if (card.type === 'unit' && !hasCreatureSpace(state, playerId) && !needsSacrifice(card)) return 'Ya tienes seis criaturas en el tablero.';
  if ((card.type === 'unit' || card.type === 'structure') && getValidDeploymentPositions(state, playerId).length === 0) return 'No hay casillas de despliegue disponibles.';
  if (card.type === 'instant' && spellNeedsPiece(card) && validSpellTargets(state, playerId, card).length === 0) return 'No hay un objetivo válido para este hechizo.';
  const blocked = summonBlockReason(state, playerId, card.effects);
  if (blocked) return blocked;
  return undefined;
};

/** Las causas solo se enseñan si cambian realmente el precio de esta copia. */
export const handCardCostDetails = (state: MatchState, playerId: PlayerId, card: CardDefinition, instance: CardInstance) => {
  const payment = handCardPayment(state, playerId, card, instance);
  return { cost: payment.cost, baseCost: card.cost, reasons: payment.reasons };
};

/** Cartas que se pagan, además de con Esencia, entregando una unidad propia. */
export const needsSacrifice = (card: CardDefinition): boolean => card.effects.some((effect) => effect.kind === 'sacrifice');

/** A quién se puede sacrificar, de menos a más Vida: la primera es la que cae si nadie elige. */
export const sacrificeCandidates = (state: MatchState, playerId: PlayerId): readonly BoardPiece[] => state.board
  .filter((piece) => piece.owner === playerId && !isCommander(piece) && pieceDefinition(piece)?.type === 'unit')
  .sort((left, right) => left.currentHealth - right.currentHealth || left.instanceId.localeCompare(right.instanceId));
