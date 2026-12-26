import { describe, expect, it } from 'vitest';
import { addInfamia, awardGesta, findDesertionTarget, isLegend, isUnderOath } from './albaGrillete';
import { CARD_BY_ID } from './cards';
import { DECK_BY_ID } from './decks';
import { applyAction, createMatch, endTurn } from './engine';
import type { BoardPiece, MatchState } from './types';

describe('Campeones del Alba y Proscritos del Grillete', () => {
  it('Gesta y Leyenda: un Campeón sube hasta 3 (máx 1 por turno) y gana +2/+2 permanente', () => {
    const piece: BoardPiece = {
      instanceId: 'champ-1',
      cardId: 'vesna-la-que-apaga-velas',
      owner: 'player',
      position: { x: 2, y: 6 },
      currentHealth: 2,
      attackModifier: 0,
      movedThisTurn: false,
      attackedThisTurn: false,
      enteredOnTurn: 1,
      statuses: [],
    };
    const r1 = awardGesta(piece, 2, CARD_BY_ID);
    expect(r1.gained).toBe(true);
    expect(r1.becameLegend).toBe(false);
    expect(awardGesta(r1.piece, 2, CARD_BY_ID).gained).toBe(false);
    const r2 = awardGesta(r1.piece, 3, CARD_BY_ID);
    const r3 = awardGesta(r2.piece, 4, CARD_BY_ID);
    expect(r3.becameLegend).toBe(true);
    expect(isLegend(r3.piece)).toBe(true);
    expect(r3.piece.permanentAttackBonus).toBe(2);
    expect(r3.piece.permanentHealthBonus).toBe(2);
  });

  it('Juramento desvía el daño al Campeón adyacente y le otorga 1 Gesta si sobrevive', () => {
    const base = createMatch(DECK_BY_ID['campeones-alba']!, DECK_BY_ID['proscritos-grillete']!, 7);
    const champion: BoardPiece = {
      instanceId: 'champ-oath',
      cardId: 'bran-pastor-de-robles',
      owner: 'player',
      position: { x: 3, y: 6 },
      currentHealth: 6,
      attackModifier: 0,
      movedThisTurn: false,
      attackedThisTurn: false,
      enteredOnTurn: 1,
      oathTo: 'ward-1',
      statuses: [],
    };
    const ward: BoardPiece = {
      instanceId: 'ward-1',
      cardId: 'lancero-voluntario',
      owner: 'player',
      position: { x: 3, y: 7 },
      currentHealth: 2,
      attackModifier: 0,
      movedThisTurn: false,
      attackedThisTurn: false,
      enteredOnTurn: 1,
      statuses: [],
    };
    const enemy: BoardPiece = {
      instanceId: 'enemy-1',
      cardId: 'mercenario-sin-bandera',
      owner: 'ai',
      position: { x: 2, y: 7 },
      currentHealth: 4,
      attackModifier: 0,
      movedThisTurn: false,
      attackedThisTurn: false,
      enteredOnTurn: 1,
      statuses: [],
    };
    const state: MatchState = {
      ...base,
      phase: 'main',
      activePlayer: 'ai',
      turn: 3,
      terrain: [],
      board: [champion, ward, enemy],
    };
    expect(isUnderOath(ward, state.board)).toBe(true);
    const res = applyAction(state, { type: 'attack-piece', playerId: 'ai', attackerId: 'enemy-1', defenderId: 'ward-1' });
    expect(res.ok).toBe(true);
    const nextWard = res.state.board.find((p) => p.instanceId === 'ward-1')!;
    const nextChamp = res.state.board.find((p) => p.instanceId === 'champ-oath')!;
    expect(nextWard.currentHealth).toBe(2);
    // Recibe 3 y la Gesta que gana le cura 1.
    expect(nextChamp.currentHealth).toBe(4);
    expect(nextChamp.gestaCount).toBe(1);
  });

  it('Infamia y Deserción: Corvan empieza con 3 Infamia y una unidad herida rodeada deserta al final del turno', () => {
    const base = createMatch(DECK_BY_ID['proscritos-grillete']!, DECK_BY_ID['furia-caldera']!, 11);
    expect(base.players.player.infamia).toBe(3);
    const boosted = addInfamia(base, 'player', 9);
    expect(boosted.players.player.infamia).toBe(9);

    const p1: BoardPiece = {
      instanceId: 'pros-1', cardId: 'ratero-del-muelle', owner: 'player', position: { x: 3, y: 4 },
      currentHealth: 2, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [],
    };
    const p2: BoardPiece = {
      instanceId: 'pros-2', cardId: 'mercenario-sin-bandera', owner: 'player', position: { x: 5, y: 4 },
      currentHealth: 4, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [],
    };
    const woundedEnemy: BoardPiece = {
      instanceId: 'vic-1', cardId: 'berserker-ignivoro', owner: 'ai', position: { x: 4, y: 4 },
      currentHealth: 2, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [],
    };
    const ready: MatchState = { ...base, phase: 'main', activePlayer: 'player', turn: 4, terrain: [], board: [p1, p2, woundedEnemy] };
    expect(findDesertionTarget(ready, 'player', CARD_BY_ID)?.instanceId).toBe('vic-1');
    const ended = endTurn(ready, 'player');
    expect(ended.ok).toBe(true);
    const converted = ended.state.board.find((p) => p.instanceId === 'vic-1')!;
    expect(converted.owner).toBe('player');
    expect(converted.desertedFrom).toBe('ai');
  });
});
