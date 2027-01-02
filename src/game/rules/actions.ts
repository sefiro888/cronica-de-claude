/** La puerta de entrada: toda jugada, de quien sea, pasa por aquí. */
import { recordContributions } from '../contributions';
import type { ActionResult, AnimationEvent, GameAction, MatchState } from '../types';
import { fail } from './base';
import { endAtVictory } from './draw';
import { breakOaths } from './oaths';
import { breakObstacle, devourAlly, movePiece, toggleGate } from './moves';
import { playCard, playResource } from './playCard';
import { attackNexus, attackPiece } from './combat';
import { activateCommanderPower, deployCommander, finishCommanderTrial, returnCommander } from './commander';
import { drawCard, endTurn } from './turn';
import { dropSpentDecisions, passTurnIfEnding, resolveBoardChoice } from './choices';
import { ascend, buildTerrain, prepareReaction, withReaction } from './optional';

const applyActionBase = (state: MatchState, action: GameAction): ActionResult => {
  if (state.pendingSpark && action.type !== 'choose-spark') return fail(state, 'wrong-phase', 'Resuelve la Chispa antes de continuar.');
  if (state.pendingDecisions?.length && action.type !== 'resolve-choice') return fail(state, 'wrong-phase', 'Resuelve la elección pendiente antes de continuar.');
  switch (action.type) {
    case 'deploy-commander': return deployCommander(state, action.playerId, action.position);
    case 'return-commander': return returnCommander(state, action.playerId);
    case 'resolve-choice': return passTurnIfEnding(resolveBoardChoice(state, action));
    case 'choose-spark': {
      const pending = state.pendingSpark;
      if (!pending || pending.owner !== action.playerId || !pending.faces.includes(action.face)) return fail(state, 'wrong-phase', 'La elección no corresponde a esta Chispa.');
      const chosen = playCard({ ...state, pendingSpark: undefined }, action.playerId, pending.cardInstanceId, pending.position, action.target, pending.offering, action.face);
      return chosen.ok ? chosen : { ...chosen, state };
    }
    case 'draw':
      return drawCard(state, action.playerId ?? state.activePlayer);
    case 'play-resource':
      return playResource(state, action.playerId, action.cardInstanceId);
    case 'play-card':
      return playCard(state, action.playerId, action.cardInstanceId, action.position, action.target, action.offering, undefined, action.sacrificeId);
    case 'move':
      return movePiece(state, action.playerId, action.pieceId, action.to);
    case 'break-obstacle':
      return breakObstacle(state, action);
    case 'toggle-gate':
      return toggleGate(state, action.playerId, action.gateId);
    case 'devour-ally':
      return devourAlly(state, action);
    case 'attack-piece':
      return withReaction(state, action.attackerId, (current) => attackPiece(current, action.playerId, action.attackerId, action.defenderId));
    case 'attack-nexus':
      return withReaction(state, action.attackerId, (current) => attackNexus(current, action.playerId, action.attackerId));
    case 'commander-power':
      return activateCommanderPower(state, action.playerId, action.target);
    case 'prepare-reaction':
      return prepareReaction(state, action.playerId, action.cardInstanceId);
    case 'build-terrain':
      return buildTerrain(state, action);
    case 'ascend':
      return ascend(state, action.playerId, action.ascension);
    case 'end-turn':
      return endTurn(state, action.playerId);
  }
};

export const applyAction = (state: MatchState, action: GameAction): ActionResult => {
  const result = dropSpentDecisions(applyActionBase(state, action));
  return result.ok ? { ...result, state: endAtVictory(recordContributions(state, action, finishCommanderTrial(state, breakOaths(result.state), action))) } : result;
};

/**
 * Las mismas reglas para una jugada que solo se imagina: la IA prueba cientos
 * por turno y no hay que apuntar a quién le tocarían los méritos de cada una.
 */
export const imagineAction = (state: MatchState, action: GameAction): ActionResult => {
  const result = dropSpentDecisions(applyActionBase(state, action));
  return result.ok ? { ...result, state: finishCommanderTrial(state, breakOaths(result.state), action) } : result;
};

export const clearAnimationQueue = (state: MatchState): MatchState => ({ ...state, animations: [] });

export const shiftAnimationQueue = (
  state: MatchState,
): { readonly event?: AnimationEvent; readonly state: MatchState } => ({
  event: state.animations[0],
  state: { ...state, animations: state.animations.slice(1) },
});
