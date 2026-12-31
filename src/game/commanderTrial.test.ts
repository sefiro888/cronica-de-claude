import { describe, expect, it } from 'vitest';
import { act, cast, field, fullRound, unit } from './cardTestKit';
import { applyAction, canReturnCommander, getCommanderDeploymentPositions, getValidAttacks, getValidMoves, previewAttackPiece, sacrificeCandidates } from './engine';
import { bannerAttackBonus, creatureCount, fieldCommander } from './commanderTrial';
import { BATTLE_CARD_BY_ID, commanderCardId } from './battleCards';
import { CARD_BY_ID } from './cards';
import { chooseNextAiAction } from './ai';
import { guestIntentSchema } from '../multiplayer/guestIntent';
import { returnSunkenUnits, sinkUnit } from './kalevala';
import { replyNexusDamage } from './aiTactics';
import type { BoardPiece, MatchState, PlayerId } from './types';

const trial = (extra: Partial<MatchState> = {}): MatchState => ({ ...field({ faction: 'fury', hand: ['sabueso-brasa', 'altar-combustion'], player: { nexusHealth: 20 } }), commanderTrial: true as const, ...extra });
const leader = (state: MatchState, owner: PlayerId, x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: `commander-${owner}`, cardId: commanderCardId(state.players[owner].commanderId), commander: true,
  owner, position: { x, y }, currentHealth: state.players[owner].nexusHealth, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
});

describe('prueba de comandante móvil', () => {
  it.each(['player', 'ai'] as const)('sale sin pagar y gasta el movimiento de %s', owner => {
    const state = trial({ activePlayer: owner });
    const y = owner === 'player' ? 7 : 0;
    expect(getCommanderDeploymentPositions(state, owner)).toHaveLength(8);
    const next = act(state, { type: 'deploy-commander', playerId: owner, position: { x: 3, y } });
    const piece = fieldCommander(next, owner)!;
    expect(piece.currentHealth).toBe(state.players[owner].nexusHealth);
    expect(BATTLE_CARD_BY_ID[piece.cardId]).toMatchObject({ attack: 2, movement: 1, range: 1 });
    expect(next.players[owner].resources).toEqual(state.players[owner].resources);
    expect(next.players[owner].hand).toEqual(state.players[owner].hand);
    expect(getValidMoves(next, piece.instanceId)).toHaveLength(0);
    expect(canReturnCommander(next, owner)).toBe(false);
    expect(applyAction(next, { type: 'deploy-commander', playerId: owner, position: { x: 4, y } }).ok).toBe(false);
  });

  it('solo sale en su fila, durante su turno y sin elecciones pendientes', () => {
    const state = trial();
    for (const action of [
      { type: 'deploy-commander' as const, playerId: 'player' as const, position: { x: 3, y: 6 } },
      { type: 'deploy-commander' as const, playerId: 'ai' as const, position: { x: 3, y: 0 } },
    ]) expect(applyAction(state, action)).toMatchObject({ ok: false, state });
  });

  it('regresa conservando heridas y no puede salir otra vez ese turno', () => {
    let state = trial();
    state = { ...state, board: [leader(state, 'player', 3, 7, { statuses: [{ kind: 'shielded', amount: 2 }] })] };
    const next = act(state, { type: 'return-commander', playerId: 'player' });
    expect(next.players.player.nexusHealth).toBe(20);
    expect(next.players.player.shelteredCommander?.statuses).toEqual(state.board[0]!.statuses);
    expect(fieldCommander(next, 'player')).toBeUndefined();
    expect(getCommanderDeploymentPositions(next, 'player')).toHaveLength(0);
    const round = fullRound(next);
    const outside = act(round, { type: 'deploy-commander', playerId: 'player', position: { x: 4, y: 7 } });
    expect(fieldCommander(outside, 'player')?.currentHealth).toBe(outside.players.player.nexusHealth);
    expect(fieldCommander(outside, 'player')?.statuses).toEqual([{ kind: 'shielded', amount: 2 }]);
  });

  it('el movimiento sigue siendo 1 aunque reciba un bono o se refresque', () => {
    let state = trial();
    state = { ...state, board: [leader(state, 'player', 3, 4, { movementModifier: 5 })] };
    expect(getValidMoves(state, 'commander-player')).toHaveLength(4);
    const next = act(state, { type: 'move', playerId: 'player', pieceId: 'commander-player', to: { x: 3, y: 3 } });
    const refreshed = { ...next, board: next.board.map(piece => ({ ...piece, movedThisTurn: false })) };
    expect(getValidMoves(refreshed, 'commander-player')).toHaveLength(0);
  });

  it.each(['player', 'ai'] as const)('comparte exactamente el daño del comandante de %s y la previsión coincide', owner => {
    const enemy = owner === 'player' ? 'ai' : 'player';
    let state = trial({ activePlayer: enemy });
    state = { ...state, board: [leader(state, owner, 3, 3), unit('a', 'sabueso-brasa', enemy, 4, 3)] };
    const preview = previewAttackPiece(state, 'a', `commander-${owner}`)!;
    const next = act(state, { type: 'attack-piece', playerId: enemy, attackerId: 'a', defenderId: `commander-${owner}` });
    expect(next.players[owner].nexusHealth).toBe(preview.defenderHealthAfter);
    expect(fieldCommander(next, owner)?.currentHealth).toBe(next.players[owner].nexusHealth);
    expect(preview.retaliationToAttacker).toBe(0);
  });

  it('el golpe frontal recibe el contraataque normal del comandante', () => {
    let state = trial({ activePlayer: 'ai' });
    state = { ...state, board: [leader(state, 'player', 3, 3), unit('a', 'sabueso-brasa', 'ai', 3, 2)] };
    expect(previewAttackPiece(state, 'a', 'commander-player')?.retaliationToAttacker).toBe(2);
  });

  it('morir con la vida compartida acaba la partida, sin descarte del comandante', () => {
    let state = trial({ activePlayer: 'ai' });
    state = { ...state, players: { ...state.players, player: { ...state.players.player, nexusHealth: 1 } },
      board: [leader(state, 'player', 3, 3, { currentHealth: 1 }), unit('a', 'sabueso-brasa', 'ai', 4, 3)] };
    const next = act(state, { type: 'attack-piece', playerId: 'ai', attackerId: 'a', defenderId: 'commander-player' });
    expect(next).toMatchObject({ phase: 'finished', winner: 'ai' });
    expect(next.players.player.nexusHealth).toBe(0);
    expect(next.players.player.discard).toHaveLength(0);
  });

  it('bloquea atacar el Nexo vacío y vuelve a permitirlo al regresar', () => {
    let state = trial({ activePlayer: 'ai' });
    state = { ...state, board: [leader(state, 'player', 3, 7), unit('a', 'sabueso-brasa', 'ai', 1, 7)] };
    expect(getValidAttacks(state, 'a').canAttackNexus).toBe(false);
    expect(applyAction(state, { type: 'attack-nexus', playerId: 'ai', attackerId: 'a' }).ok).toBe(false);
    const returned = act({ ...state, activePlayer: 'player' }, { type: 'return-commander', playerId: 'player' });
    expect(getValidAttacks({ ...returned, activePlayer: 'ai' }, 'a').canAttackNexus).toBe(true);
  });

  it('cura del Nexo también cura la figura sin crear otra reserva de vida', () => {
    const base = field({ faction: 'nature', hand: ['savia-restauradora'], player: { nexusHealth: 12 }, state: { commanderTrial: true } });
    const state = { ...base, board: [leader(base, 'player', 3, 5)] };
    const next = cast(state, 'savia-restauradora');
    expect(next.players.player.nexusHealth).toBeGreaterThan(12);
    expect(fieldCommander(next, 'player')?.currentHealth).toBe(next.players.player.nexusHealth);
  });

  it('permite seis criaturas más comandante y estructuras, pero rechaza la séptima sin pagar', () => {
    let state = trial();
    state = { ...state, board: Array.from({ length: 6 }, (_, i) => unit(`t${i}`, 'sabueso-brasa', 'player', i, 6)) };
    state = act(state, { type: 'deploy-commander', playerId: 'player', position: { x: 0, y: 7 } });
    expect(creatureCount(state, 'player')).toBe(6);
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', position: { x: 1, y: 7 } });
    expect(result).toMatchObject({ ok: false, state });
    const next = act(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-1', position: { x: 1, y: 7 } });
    expect(creatureCount(next, 'player')).toBe(6);
    expect(next.board).toHaveLength(8);
    expect(sacrificeCandidates(next, 'player')).toHaveLength(6);
  });

  it('Estandarte se gasta solo en el primer ataque propio adyacente y la previsión no lo gasta', () => {
    let state = trial();
    state = { ...state, board: [leader(state, 'player', 3, 4), unit('a', 'sabueso-brasa', 'player', 3, 3),
      unit('b', 'sabueso-brasa', 'player', 4, 4), unit('e', 'rodelero', 'ai', 4, 3, { currentHealth: 15 })] };
    expect(bannerAttackBonus(state, state.board[1]!)).toBe(1);
    const preview = previewAttackPiece(state, 'a', 'e')!;
    expect(state.players.player.bannerUsedOnTurn).toBeUndefined();
    let next = act(state, { type: 'attack-piece', playerId: 'player', attackerId: 'a', defenderId: 'e' });
    expect(next.board.find(piece => piece.instanceId === 'e')?.currentHealth).toBe(preview.defenderHealthAfter);
    expect(next.players.player.bannerUsedOnTurn).toBe(state.turn);
    expect(bannerAttackBonus(next, next.board.find(piece => piece.instanceId === 'b')!)).toBe(0);
    next = fullRound(next);
    expect(bannerAttackBonus(next, next.board.find(piece => piece.instanceId === 'b')!)).toBe(1);
  });

  it('no da Estandarte al comandante ni en el turno contrario', () => {
    let state = trial();
    state = { ...state, board: [leader(state, 'player', 3, 4), unit('a', 'sabueso-brasa', 'player', 3, 3)] };
    expect(bannerAttackBonus(state, state.board[0]!)).toBe(0);
    expect(bannerAttackBonus({ ...state, activePlayer: 'ai' }, state.board[1]!)).toBe(0);
  });

  it('la IA sale acompañada de tropas y la red admite ambas acciones del invitado', () => {
    const state = trial({ board: [unit('a', 'sabueso-brasa', 'player', 2, 6), unit('b', 'sabueso-brasa', 'player', 4, 6)] });
    const action = chooseNextAiAction(state, new Set(), 'normal', 'player');
    expect(action.type).toBe('deploy-commander');
    expect(applyAction(state, action).ok).toBe(true);
    for (const action of [{ type: 'deploy-commander', playerId: 'ai', position: { x: 2, y: 0 } }, { type: 'return-commander', playerId: 'ai' }])
      expect(guestIntentSchema.safeParse({ kind: 'action', action }).success).toBe(true);
  });

  it('las cartas de comandante no se añaden al catálogo coleccionable', () => {
    const state = trial();
    expect(CARD_BY_ID[commanderCardId(state.players.player.commanderId)]).toBeUndefined();
    expect(applyAction({ ...state, commanderTrial: undefined }, { type: 'deploy-commander', playerId: 'player', position: { x: 3, y: 7 } }).ok).toBe(false);
  });

  it('un hechizo contra el Nexo vacío no reduce la Vida compartida', () => {
    const spell = Object.values(CARD_BY_ID).find(card => card.type === 'instant' && card.effects.some(effect => effect.kind === 'damage-enemy-nexus'))!;
    const base = field({ faction: spell.faction, hand: [spell.id], state: { commanderTrial: true } });
    const state = { ...base, board: [leader(base, 'ai', 3, 2)] };
    const next = cast(state, spell.id);
    expect(next.players.ai.nexusHealth).toBe(state.players.ai.nexusHealth);
    expect(fieldCommander(next, 'ai')?.currentHealth).toBe(next.players.ai.nexusHealth);
  });

  it('el daño dirigido a la figura sí llega a la Vida compartida', () => {
    const spell = CARD_BY_ID['lanza-de-obsidiana']!;
    const base = field({ faction: spell.faction, hand: [spell.id], state: { commanderTrial: true } });
    const state = { ...base, board: [leader(base, 'ai', 3, 2)] };
    const next = cast(state, spell.id, 'commander-ai');
    expect(next.players.ai.nexusHealth).toBeLessThan(state.players.ai.nexusHealth);
    expect(fieldCommander(next, 'ai')?.currentHealth).toBe(next.players.ai.nexusHealth);
  });

  it('el comandante no se hunde ni se puede sobornar', () => {
    const spell = Object.values(CARD_BY_ID).find(card => card.type === 'instant' && card.effects.some(effect => effect.kind === 'grillete-bribe'))!;
    const base = field({ faction: spell.faction, hand: [spell.id], state: { commanderTrial: true } });
    const state = { ...base, board: [leader(base, 'ai', 3, 2)] };
    expect(sinkUnit(state, state.board[0]!)).toBe(state);
    const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', target: { kind: 'piece', pieceId: 'commander-ai' } });
    expect(result).toMatchObject({ ok: false, state });
  });

  it('Juicio Divino no convierte su destrucción en un golpe de 99 contra el comandante', () => {
    const base = field({ faction: 'order', hand: ['juicio-divino'], ai: { nexusHealth: 1 }, state: { commanderTrial: true } });
    const state = { ...base, board: [leader(base, 'ai', 3, 2)] };
    expect(applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0', target: { kind: 'piece', pieceId: 'commander-ai' } }))
      .toMatchObject({ ok: false, state });
  });

  it('un Nido espera a que se libere una de las seis plazas', () => {
    const troops = Array.from({ length: 6 }, (_, i) => unit(`t${i}`, 'sabueso-brasa', 'player', i, 5));
    const base = field({ faction: 'colosos', board: [...troops, unit('n', 'nido-de-raptores', 'player', 3, 7, { nestEggs: 1 })], state: { commanderTrial: true } });
    const next = fullRound(base);
    expect(creatureCount(next, 'player')).toBe(6);
    expect(next.board.find(piece => piece.instanceId === 'n')?.nestEggs).toBe(0);
    const freed = { ...next, board: next.board.filter(piece => piece.instanceId !== 't0') };
    expect(fullRound(freed).board.some(piece => piece.cardId === 'cria-de-cazador')).toBe(true);
  });

  it('Canto deja pendiente el regreso si las seis plazas están ocupadas', () => {
    const state = trial({ board: Array.from({ length: 6 }, (_, i) => unit(`t${i}`, 'sabueso-brasa', 'player', i, 5)),
      sunkenUnits: [{ instanceId: 's', cardId: 'sabueso-brasa', owner: 'player', origin: { x: 2, y: 7 }, returnTurn: 1 }] });
    const next = returnSunkenUnits(state, 'player');
    expect(creatureCount(next, 'player')).toBe(6);
    expect(next.sunkenUnits).toHaveLength(1);
    const freed = returnSunkenUnits({ ...next, board: next.board.slice(1) }, 'player');
    expect(freed.sunkenUnits).toHaveLength(0);
    expect(creatureCount(freed, 'player')).toBe(6);
  });

  it('la IA calcula amenazas contra la Vida del comandante en campo', () => {
    let state = trial();
    state = { ...state, board: [leader(state, 'player', 3, 4), unit('a', 'sabueso-brasa', 'ai', 4, 4)] };
    expect(replyNexusDamage(state, 'player')?.total).toBeGreaterThan(0);
  });
});
