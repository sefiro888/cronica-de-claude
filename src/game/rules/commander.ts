/** El comandante: su poder, salir y volver al Nexo. */
import { BATTLE_CARD_BY_ID as CARD_BY_ID, commanderCardId } from '../battleCards';
import { deploymentRow } from '../board';
import { CREATURE_LIMIT, fieldCommander, isCommander, syncCommanderHealth } from '../commanderTrial';
import { COMMANDER_BY_ID } from '../decks';
import { payMana } from '../mana';
import { myceliumNetwork } from '../mycelium';
import { pieceDefinition } from '../pieceRules';
import type { ActionResult, BoardPiece, CardDefinition, GameAction, MatchState, PlayerId, Position, SpellTarget } from '../types';
import { enqueue, fail, validateTurn, withPlayer } from './base';
import { isFrozen } from './status';
import { homeCells } from './reach';
import { success } from './damage';
import { summonBlockReason } from './oaths';
import { resolveSpell } from './spells';
import { battleSignature } from './combat';

/**
 * Poder del comandante: una jugada grande, pagada con Esencia, que solo se
 * puede usar UNA vez por partida.
 *
 * Reutiliza la resolución de hechizos con una carta virtual en vez de duplicar
 * toda la maquinaria de efectos: así cualquier efecto que ya sepa resolver un
 * hechizo vale también para un poder, sin mantener dos caminos distintos.
 */
export const activateCommanderPower = (
  state: MatchState,
  playerId: PlayerId,
  target?: SpellTarget,
): ActionResult => {
  const turnError = validateTurn(state, playerId);
  if (turnError) return turnError;
  const player = state.players[playerId];
  const commander = COMMANDER_BY_ID[player.commanderId];
  if (!commander) return fail(state, 'card-not-found', 'No se encuentra tu comandante.');
  const power = commander.power;
  const trophyCost = power.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-spend-refresh-attacks');
  if (trophyCost?.kind === 'passive' && (player.trophies ?? 0) < (trophyCost.value ?? 5)) return fail(state, 'target-required', 'No tienes suficientes Trofeos.');
  if (player.commanderPowerUsed) {
    return fail(state, 'cannot-attack', `${commander.name} ya ha usado su poder en esta partida.`);
  }
  if (power.effects.some((effect) => effect.kind === 'passive' && effect.id === 'mycelium-power-buff')
    && !state.board.some((piece) => piece.owner === playerId && pieceDefinition(piece)?.type === 'unit'
      && pieceDefinition(piece)?.faction === 'hongos' && myceliumNetwork(state, piece).length > 0)) {
    return fail(state, 'target-required', 'Necesitas una unidad de Hongos en el tablero.');
  }
  const blockedSummon = summonBlockReason(state, playerId, power.effects);
  if (blockedSummon) return fail(state, 'target-required', blockedSummon);
  if (power.effects.some((effect) => effect.kind === 'commander-corvan-reckoning') && !player.infamia) return fail(state, 'target-required', 'No tienes Infamia que gastar.');
  if (power.needsEnemyTarget) {
    const piece = target?.kind === 'piece'
      ? state.board.find((candidate) => candidate.instanceId === target.pieceId)
      : undefined;
    if (!piece) return fail(state, 'target-required', 'Señala una unidad enemiga.');
    if (piece.owner === playerId) return fail(state, 'target-required', 'El poder solo apunta a unidades enemigas.');
  }
  const payment = payMana(player.resources, power.cost);
  if (!payment.plan.payable) return fail(state, 'insufficient-mana', 'No hay Esencia disponible suficiente.');

  let next = withPlayer(state, playerId, {
    ...player,
    resources: payment.resources,
    commanderPowerUsed: true,
  });
  // `to` faltaba aquí: EventEffects.tsx exige una posición de casilla para
  // dibujar el destello de un 'spell' (`event.to ? <ImpactBurst/> : null`),
  // así que TODO poder de comandante con un objetivo concreto se lanzaba sin
  // ningún efecto visual — el daño posterior sí se veía (llega en su propio
  // evento 'damage'), pero el propio lanzamiento del poder, no.
  const powerTargetPiece = target?.kind === 'piece'
    ? state.board.find((candidate) => candidate.instanceId === target.pieceId)
    : undefined;
  next = enqueue(next, {
    type: 'spell',
    actorId: playerId,
    targetId: target?.kind === 'piece' ? target.pieceId : `${playerId}-nexus`,
    to: powerTargetPiece?.position,
    targetCardId: powerTargetPiece?.cardId,
    effectId: power.effectId,
    faction: commander.faction,
    cast: { kind: 'power', sourceId: commander.id },
    durationMs: 460,
  });
  // Carta virtual: solo existe para pasar por `resolveSpell`.
  const virtual = {
    id: `${commander.id}-power`,
    name: power.name,
    faction: commander.faction,
    type: 'instant',
    rarity: 'mythic',
    cost: power.cost,
    rules: power.description,
    flavor: commander.flavor,
    keywords: [],
    collectorNumber: 0,
    aiTags: [],
    unique: true,
    effects: power.effects,
    vfx: commander.vfx,
    color: commander.faction,
    art: commander.art,
    set: 'NEX-01 · Despertar',
    artist: 'Atelier del Nexo',
    unlocked: true,
    sfx: { play: `${commander.faction}-play`, impact: `${commander.faction}-impact` },
  } as unknown as CardDefinition;
  next = resolveSpell(next, playerId, virtual, target);
  // Solo hay uno por partida: con la Hybris a cero, la Cuenta del Sol a cero o
  // nadie a quien herir se perdía entero sin que pasara nada.
  if (battleSignature(next) === battleSignature(state)) return fail(state, 'target-required', `${power.name} no haría nada ahora mismo. Guárdalo para otro momento.`);
  // No hace falta comprobar la victoria aquí: los efectos que tocan un Nexo la
  // declaran ellos mismos al aplicar el daño.
  return success(next);
};

/** Salir y regresar gastan el mismo movimiento: no sirven para curarse ni repetir ataques. */
export const getCommanderDeploymentPositions = (state: MatchState, owner: PlayerId): readonly Position[] =>
  state.commanderTrial && state.activePlayer === owner && state.phase !== 'finished'
    && !fieldCommander(state, owner) && state.players[owner].commanderMovedOnTurn !== state.turn
    ? homeCells(state, owner) : [];

export const canReturnCommander = (state: MatchState, owner: PlayerId): boolean => {
  const leader = fieldCommander(state, owner);
  return Boolean(leader && state.activePlayer === owner && state.phase !== 'finished'
    && leader.position.y === deploymentRow(owner) && !leader.movedThisTurn && !isFrozen(state, leader)
    && state.players[owner].commanderMovedOnTurn !== state.turn);
};

export const deployCommander = (state: MatchState, owner: PlayerId, position: Position): ActionResult => {
  const turnError = validateTurn(state, owner);
  if (turnError) return turnError;
  if (!getCommanderDeploymentPositions(state, owner).some(cell => cell.x === position.x && cell.y === position.y))
    return fail(state, 'cannot-move', 'El comandante debe salir en una casilla libre de tu fila inicial y necesita su movimiento.');
  const player = state.players[owner];
  const piece: BoardPiece = { ...player.shelteredCommander,
    instanceId: `commander-${owner}`, cardId: commanderCardId(player.commanderId), commander: true,
    owner, position, currentHealth: player.nexusHealth, attackModifier: player.shelteredCommander?.attackModifier ?? 0,
    enteredOnTurn: state.turn - 1, movedThisTurn: true,
    attackedThisTurn: player.commanderAttackedOnTurn === state.turn,
    statuses: (player.shelteredCommander?.statuses ?? []).filter(status => !('expiresOnTurn' in status) || status.expiresOnTurn > state.turn) };
  const next = withPlayer({ ...state, board: [...state.board, piece] }, owner,
    { ...player, shelteredCommander: undefined, commanderMovedOnTurn: state.turn });
  return success(enqueue(next, { type: 'summon', actorId: owner, targetId: piece.instanceId,
    cardId: piece.cardId, to: position, durationMs: 400 }));
};

export const returnCommander = (state: MatchState, owner: PlayerId): ActionResult => {
  const turnError = validateTurn(state, owner);
  if (turnError) return turnError;
  const leader = fieldCommander(state, owner);
  if (!leader || !canReturnCommander(state, owner)) return fail(state, 'cannot-move', 'Para regresar, el comandante debe estar en tu fila inicial y conservar su movimiento.');
  return success(withPlayer({ ...state, board: state.board.filter(piece => piece.instanceId !== leader.instanceId) }, owner,
    { ...state.players[owner], shelteredCommander: leader, commanderMovedOnTurn: state.turn }));
};

/** Las reservas y cambios de bando también deben respetar el tope de seis.
 * El comandante no entra en pilas ni se transforma por efectos generales. */
export const finishCommanderTrial = (before: MatchState, after: MatchState, action: GameAction): MatchState => {
  if (!after.commanderTrial) return after;
  let next: MatchState = { ...after, board: after.board.filter(piece => !piece.cardId.startsWith('figura-comandante-') || isCommander(piece)) };
  for (const owner of ['player', 'ai'] as const) {
    const leader = fieldCommander(before, owner);
    if (leader && action.type !== 'return-commander') {
      const changed = next.board.find(piece => piece.instanceId === leader.instanceId);
      if (!changed || changed.owner !== owner || changed.cardId !== leader.cardId) {
        next = { ...next, board: [...next.board.filter(piece => piece.instanceId !== leader.instanceId), leader] };
      }
    }
    const player = next.players[owner];
    next = withPlayer(next, owner, { ...player,
      hand: player.hand.filter(entry => !entry.cardId.startsWith('figura-comandante-')),
      discard: player.discard.filter(entry => !entry.cardId.startsWith('figura-comandante-')) });
    // Reclutar o robar una criatura con la mesa llena la devuelve a su dueño anterior.
    for (const piece of next.board.filter(piece => piece.owner === owner && !isCommander(piece) && CARD_BY_ID[piece.cardId]?.type === 'unit')
      .sort((a, b) => Number(before.board.some(unit => unit.instanceId === b.instanceId && unit.owner === owner))
        - Number(before.board.some(unit => unit.instanceId === a.instanceId && unit.owner === owner))).slice(CREATURE_LIMIT)) {
      const original = before.board.find(unit => unit.instanceId === piece.instanceId);
      next = { ...next, board: next.board.filter(unit => unit.instanceId !== piece.instanceId) };
      if (original && original.owner !== owner) next = { ...next, board: [...next.board, original] };
    }
  }
  return syncCommanderHealth(next);
};
