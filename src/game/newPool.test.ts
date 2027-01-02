import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidDeploymentPositions, spellNeedsPiece, validSpellTargets } from './engine';
import { NEW_POOL_CARDS } from './newPoolCards';
import type { BoardPiece, CardDefinition, GameAction, MatchState, ResourceState } from './types';

/** El motor, tal cual está escrito: sirve para saber qué efectos pasivos resuelve de verdad. */
const ENGINE_SOURCE = [...readdirSync(__dirname), ...readdirSync(join(__dirname, 'rules')).map((file) => join('rules', file))]
  .filter((file) => file.endsWith('.ts') && !file.includes('test') && !/cards\.ts$/i.test(file))
  .map((file) => readFileSync(join(__dirname, file), 'utf8')).join('\n');

const ALLY = 'oso-forestal';
const piece = (instanceId: string, cardId: string, owner: 'player' | 'ai', x: number, y: number, currentHealth: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [],
});

const setup = (card: CardDefinition): MatchState => {
  const deck = STARTER_DECKS.find((candidate) => candidate.faction === card.faction)!;
  const rival = STARTER_DECKS.find((candidate) => candidate.faction !== card.faction)!;
  const base = createMatch(deck, rival, 7);
  const source = Object.values(CARD_BY_ID).find((candidate) => candidate.type === 'mana' && candidate.faction === card.faction)!;
  const resources: ResourceState[] = Array.from({ length: 12 }, (_, index) => ({
    instanceId: `src-${index}`, cardId: source.id, faction: card.faction, exhausted: false,
  }));
  return {
    ...base, phase: 'main', activePlayer: 'player', turn: 3, terrain: [],
    board: [piece('aliada', ALLY, 'player', 3, 5, 2), piece('estructura', 'torre-horizonte', 'player', 1, 5, 1), piece('enemiga', ALLY, 'ai', 3, 2, 3), piece('enemiga-2', ALLY, 'ai', 5, 2, 3)],
    players: { ...base.players, player: { ...base.players.player, resources, trophies: 0,
      hand: [{ instanceId: 'probada', cardId: card.id }, { instanceId: 'r1', cardId: ALLY }, { instanceId: 'r2', cardId: ALLY }] } },
  };
};

const actionsFor = (state: MatchState, card: CardDefinition): GameAction[] => {
  const base = { type: 'play-card', playerId: 'player', cardInstanceId: 'probada' } as const;
  if (card.type !== 'instant') return getValidDeploymentPositions(state, 'player').map((position) => ({ ...base, position }));
  return spellNeedsPiece(card)
    ? validSpellTargets(state, 'player', card).map((target) => ({ ...base, target: { kind: 'piece' as const, pieceId: target.instanceId } }))
    : [{ ...base, target: { kind: 'none' as const } }];
};

describe('cartas nuevas de los sobres', () => {
  it('son 584 y todas tienen una habilidad escrita', () => {
    expect(NEW_POOL_CARDS).toHaveLength(584);
    expect(NEW_POOL_CARDS.filter((card) => !card.rules?.trim() || (card.effects.length === 0 && card.keywords.length === 0)).map((card) => card.id)).toEqual([]);
  });

  it('cada efecto pasivo lo resuelve el motor', () => {
    const unknown = NEW_POOL_CARDS.flatMap((card) => card.effects
      .filter((effect) => effect.kind === 'passive' && !ENGINE_SOURCE.includes(`'${effect.id}'`))
      .map((effect) => `${card.id}: ${effect.kind === 'passive' ? effect.id : ''}`));
    expect(unknown).toEqual([]);
  });

  it('todas se pueden jugar y no dejan un estado inválido', () => {
    const problems: string[] = [];
    for (const card of NEW_POOL_CARDS) {
      const state = setup(card);
      const actions = actionsFor(state, card);
      const ok = actions.map((action) => applyAction(state, action)).find((result) => result.ok);
      if (!ok) { problems.push(`${card.id}: no se puede jugar · «${card.rules}»`); continue; }
      if (ok.state.board.some((unit) => unit.currentHealth <= 0)) problems.push(`${card.id}: deja una pieza sin Vida en el tablero`);
      if (card.type !== 'instant' && !ok.state.board.some((unit) => unit.cardId === card.id)) problems.push(`${card.id}: no llega al tablero`);
    }
    expect(problems).toEqual([]);
  });

  describe('hechizos que piden una situación concreta', () => {
    const cast = (cardId: string, board: readonly BoardPiece[], pieceId?: string, patch: Partial<MatchState['players']['player']> = {}) => {
      const card = CARD_BY_ID[cardId]!;
      const base = setup(card);
      const state: MatchState = { ...base, board: [...board], players: { ...base.players, player: { ...base.players.player, ...patch } } };
      const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'probada', target: pieceId ? { kind: 'piece', pieceId } : { kind: 'none' } });
      expect(result.ok, result.error?.message).toBe(true);
      return result.state;
    };
    const withPassive = (id: string) => Object.values(CARD_BY_ID).find((card) => card.type === 'unit' && card.effects.some((effect) => effect.kind === 'passive' && effect.id === id))!;

    it('Reparación del Baluarte repara 3 a la estructura elegida', () => {
      const after = cast('reparacion-del-baluarte', [piece('muro', 'piedra-que-recuerda-el-muro', 'player', 2, 5, 1)], 'muro');
      expect(after.board[0]?.currentHealth).toBe(4);
    });

    it('Renacer entre Humo Ámbar trae de vuelta a las caídas de este turno, con +1/+1', () => {
      for (const spell of ['renacer-entre-humo-ambar', 'memoria-de-los-caidos']) {
        const after = cast(spell, [], undefined, { unitsDiedThisTurnLog: ['caida'], discard: [{ instanceId: 'caida', cardId: ALLY }] });
        expect(after.players.player.hand.at(-1), spell).toMatchObject({ cardId: ALLY, bonusAttack: 1, bonusHealth: 1 });
      }
    });

    it('los Proscritos ganan la Infamia que promete su carta', () => {
      expect(cast('corona-de-la-falsa-salida', [piece('presa', ALLY, 'ai', 3, 2, 3)]).players.player.infamia).toBeGreaterThanOrEqual(2);
      const toad = CARD_BY_ID['sapo-de-las-campanas-robadas']!;
      const state = setup(toad);
      const result = applyAction(state, actionsFor(state, toad)[0]!);
      expect(result.state.players.player.infamia).toBe((state.players.player.infamia ?? 0) + 1);
    });

    it('Orden del Cuadro Cerrado escuda a las unidades en Formación', () => {
      const soldier = withPassive('formation');
      const after = cast('orden-del-cuadro-cerrado', [2, 3, 4].map((x) => piece(`t${x}`, soldier.id, 'player', x, 5, soldier.health ?? 1)));
      expect(after.board.find((unit) => unit.instanceId === 't3')?.statuses).toContainEqual({ kind: 'shielded', amount: 2 });
    });

    it('Cazadores tras la Niebla: cada Cazador adyacente inflige su Ataque', () => {
      const hunter = CARD_BY_ID['cazador-emplumado-del-vado']!;
      const after = cast('cazadores-tras-la-niebla', [piece('c', hunter.id, 'player', 2, 3, 2), piece('presa', ALLY, 'ai', 3, 3, 9)], 'presa');
      expect(after.board.find((unit) => unit.instanceId === 'presa')?.currentHealth).toBe(9 - hunter.attack!);
    });

    it('la Torre del Ángulo Imposible comparte la pasiva de la Torre del Horizonte', () => {
      const after = cast('teorema-de-los-espejos-frios', [piece('torre', 'torre-del-angulo-imposible', 'player', 2, 5, 4)]);
      expect(after.players.player.towerLootUsedThisTurn).toBe(true);
    });
  });

  it('las palabras clave y las cifras del texto coinciden con los datos', () => {
    const names = { flying: 'Volador', guard: 'Guardia', impulse: 'Impulso', 'swift-strike': 'Golpe veloz', pierce: 'Perforar', lifelink: 'Vínculo vital', stun: 'Aturdir' };
    const problems: string[] = [];
    for (const card of NEW_POOL_CARDS) {
      for (const keyword of card.keywords) if (!card.rules?.toLowerCase().includes(names[keyword].toLowerCase())) problems.push(`${card.id}: falta ${names[keyword]}`);
      for (const effect of card.effects) {
        const amount = 'amount' in effect ? effect.amount : effect.kind === 'passive' ? effect.value : undefined;
        if (typeof amount === 'number' && amount > 1 && !card.rules?.includes(String(amount)) && !/^Dos/.test(card.rules ?? '')) problems.push(`${card.id}: ${effect.kind} ${amount} · «${card.rules}»`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('ningún mazo inicial las lleva: se descubren en los sobres', () => {
    const ids = new Set(NEW_POOL_CARDS.map((card) => card.id));
    expect(STARTER_DECKS.flatMap((deck) => deck.cards.filter((entry) => ids.has(entry.cardId)))).toEqual([]);
  });
});
