/**
 * Las reglas del juego. Este archivo solo es la puerta: el resto del juego pide aquí lo que necesita y las reglas
 * están repartidas por temas en `rules/`. Van de abajo arriba y cada pieza se apoya solo en las anteriores, nunca al
 * revés: así se puede leer y cambiar una sin tener las demás en la cabeza.
 *
 * - `base.ts`: Lo que usan todas las demás piezas: apuntar sucesos, cambiar una ficha o un jugador y contestar a una jugada.
 * - `draw.ts`: Robar, descartar y reponer la mano.
 * - `status.ts`: Cómo está una ficha: su Vida, si está helada o aturdida, y qué la protege.
 * - `movement.ts`: Por dónde puede ir una ficha.
 * - `reach.ts`: A quién puede atacar cada ficha y dónde se puede desplegar.
 * - `decisions.ts`: Las preguntas que el juego le hace a quien juega y qué puede contestar.
 * - `damage.ts`: Hacer daño y curar, a una ficha o al Nexo, y todo lo que eso despierta.
 * - `oaths.ts`: Juramentos, relevos y campeones de Alba; infecciones de la Plaga; formas de los Licántropos.
 * - `targets.ts`: A qué puede apuntar cada carta.
 * - `costs.ts`: Cuánto cuesta cada carta de la mano y si se puede jugar.
 * - `spells.ts`: Lo que hace cada hechizo.
 * - `entry.ts`: Lo que pasa cuando una carta entra en la mesa.
 * - `moves.ts`: Mover una ficha y lo que despierta al llegar.
 * - `playCard.ts`: Jugar una carta de la mano.
 * - `combat.ts`: El combate: cuánto pega cada una, quién golpea antes, el contragolpe y el premio.
 * - `commander.ts`: El comandante: su poder, salir y volver al Nexo.
 * - `upkeep.ts`: Lo que pasa solo al empezar cada turno.
 * - `turn.ts`: Acabar un turno y empezar el siguiente.
 * - `choices.ts`: Resolver lo que se ha contestado a una pregunta.
 * - `optional.ts`: Las reglas opcionales de la escaramuza: reacciones, obras de campo y ascensos.
 * - `setup.ts`: Preparar una partida: mazos, comandantes y mano inicial.
 * - `actions.ts`: La puerta de entrada: toda jugada, de quien sea, pasa por aquí.
 */
export { REFILL_EFFECT } from './rules/base';
export { MAX_HAND_REFILLS, OPENING_HAND_SIZE, REFILL_HAND_SIZE } from './rules/draw';
export { getValidMoves } from './rules/movement';
export { canStrikeNexus, getValidAttacks, getValidDeploymentPositions, nexusOutOfReach, PROTECTED_DEPLOYMENT_ROWS, type ValidAttacks } from './rules/reach';
export { type DecisionOption, decisionOptions } from './rules/decisions';
export { stabilizeFormation } from './rules/damage';
export { spellNeedsPiece, validSpellTargets } from './rules/targets';
export { canPlayHandCard, effectiveCost, handCardBlockReason, handCardCost, handCardCostDetails, needsSacrifice, sacrificeCandidates } from './rules/costs';
export { getBreakableObstacles, getValidDevourTargets, movePiece } from './rules/moves';
export { playCard, playResource } from './rules/playCard';
export {
  attackNexus, type AttackNexusPreview, attackPiece, type AttackPiecePreview, battleSignature, previewAttackNexus, previewAttackPiece,
} from './rules/combat';
export { activateCommanderPower, canReturnCommander, getCommanderDeploymentPositions } from './rules/commander';
export { drawCard, endTurn, HEAD_START_TURNS } from './rules/turn';
export { getWorksPositions, isReactionCard, reactionBlockReason } from './rules/optional';
export { canTakeMulligan, commanderForDeck, createMatch, type MatchSetup, mulliganOpeningHand } from './rules/setup';
export { applyAction, clearAnimationQueue, imagineAction, shiftAnimationQueue } from './rules/actions';
