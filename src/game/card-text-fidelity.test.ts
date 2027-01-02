import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { field, hit, status, unit } from './cardTestKit';
import { CARDS } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidMoves } from './engine';
import type { BoardPiece, Keyword, MatchState, PlayerId, ResourceState } from './types';

/**
 * Mejora 254: cada carta hace lo que dice su texto.
 *
 * Estas pruebas vigilan las dos formas en que el texto y el motor se habían
 * separado: habilidades escritas que la carta no tenía (o al revés, que tenía
 * sin decirlo) y efectos declarados que el motor no consultaba en ningún sitio.
 */

/** Cómo se escribe cada palabra clave en los textos; los sinónimos cuentan. */
const KEYWORD_TEXT: Readonly<Record<Keyword, RegExp>> = {
  impulse: /impulso/i,
  'swift-strike': /golpe veloz/i,
  guard: /guardi(a|án)|vigilancia/i,
  flying: /volador|vuelo/i,
  pierce: /perforar/i,
  lifelink: /vínculo vital/i,
  stun: /aturd/i,
};

describe('Mejora 254 · el texto y las palabras clave coinciden', () => {
  it('ninguna ficha tiene una palabra clave que su texto no mencione', () => {
    const hidden = CARDS.filter((card) => card.type === 'unit' || card.type === 'structure')
      .flatMap((card) => card.keywords.filter((keyword) => !KEYWORD_TEXT[keyword].test(card.rules)).map((keyword) => `${card.id}: ${keyword}`));
    expect(hidden).toEqual([]);
  });

  it('una ficha cuyo texto empieza por una palabra clave la tiene de verdad', () => {
    const names: Readonly<Record<Keyword, string>> = {
      impulse: 'Impulso', 'swift-strike': 'Golpe veloz', guard: 'Guardia', flying: 'Volador',
      pierce: 'Perforar', lifelink: 'Vínculo vital', stun: 'Aturdir',
    };
    const missing = CARDS.filter((card) => card.type === 'unit' || card.type === 'structure')
      .flatMap((card) => (Object.keys(names) as Keyword[])
        .filter((keyword) => new RegExp(`(^|\\.\\s+)${names[keyword]}\\s*[.:]`).test(card.rules) && !card.keywords.includes(keyword))
        .map((keyword) => `${card.id}: ${keyword}`));
    expect(missing).toEqual([]);
  });
});

describe('Mejora 254 · todo efecto declarado tiene quien lo aplique', () => {
  it('cada efecto pasivo se consulta en el motor, por su nombre o por el de la carta', () => {
    const dir = join(__dirname);
    const declarations = new Set(['cards.ts', 'decks.ts', 'expansionCards.ts']);
    const source = [...readdirSync(dir), ...readdirSync(join(dir, 'rules')).map((file) => join('rules', file))]
      .filter((file) => file.endsWith('.ts') && !file.includes('.test.') && !declarations.has(file))
      .map((file) => readFileSync(join(dir, file), 'utf8'))
      .join('\n');
    const orphans = CARDS.flatMap((card) => card.effects
      .filter((effect) => effect.kind === 'passive')
      .filter((effect) => effect.kind === 'passive' && !source.includes(`'${effect.id}'`) && !source.includes(`'${card.id}'`))
      .map((effect) => `${card.id}: ${effect.kind === 'passive' ? effect.id : ''}`));
    expect(orphans).toEqual([]);
  });
});

const piece = (id: string, cardId: string, owner: PlayerId, x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARDS.find((card) => card.id === cardId)?.health ?? 4,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...extra,
});

const arena = (board: BoardPiece[], patch: (state: MatchState) => MatchState = (state) => state): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 11);
  return patch({ ...base, phase: 'main', activePlayer: 'player', turn: 4, board, terrain: [] });
};

it('ninguna carta con habilidad se queda sin una prueba que la nombre', () => {
  const folder = join(process.cwd(), 'src/game');
  const tests = readdirSync(folder).filter((file) => file.endsWith('.test.ts')).map((file) => readFileSync(join(folder, file), 'utf8')).join('\n');
  expect(CARDS.filter((card) => card.effects.length > 0 && !tests.includes(card.id)).map(({ id }) => id)).toEqual([]);
});

describe('Mejora 254 · cartas corregidas', () => {
  it('«Cuando daña a una unidad, la congela»: con el golpe parado por el escudo no hay hielo', () => {
    for (const cardId of ['arana-de-escarcha-azul', 'tiburon-del-cielo-fractal', 'medusa-de-las-luces-frias']) {
      const frozen = (amount: number) => status(hit(field({ faction: 'arcane', board: [unit('a', cardId, 'player', 3, 4),
        unit('d', 'oso-forestal', 'ai', 3, 3, { currentHealth: 30, statuses: amount ? [{ kind: 'shielded', amount }] : [] })] }), 'a', 'd'), 'd', 'frozen');
      expect([Boolean(frozen(0)), Boolean(frozen(9))], cardId).toEqual([true, false]);
    }
  });

  it('Arquera del Nilo: bajo Juicio sus ataques infligen 1 de daño adicional', () => {
    const board = () => [piece('arquera', 'arquera-del-nilo', 'player', 3, 5), piece('blanco', 'oso-forestal', 'ai', 3, 3, { currentHealth: 9 })];
    const attack = (state: MatchState) => applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'arquera', defenderId: 'blanco' });
    const normal = attack(arena(board()));
    const judged = attack(arena(board(), (state) => ({ ...state, players: { ...state.players, player: { ...state.players.player, nexusHealth: 5 } } })));
    expect(normal.ok && judged.ok).toBe(true);
    const healthAfter = (state: MatchState) => state.board.find((candidate) => candidate.instanceId === 'blanco')?.currentHealth;
    expect(healthAfter(normal.state)).toBe(7);
    expect(healthAfter(judged.state)).toBe(6);
  });

  it('Altar de Combustión: un volador enemigo no puede pasar por encima', () => {
    const state = arena([
      piece('pajaro', 'coheteador', 'player', 3, 6),
      piece('altar', 'altar-combustion', 'ai', 3, 5),
    ]);
    const moves = getValidMoves(state, 'pajaro');
    expect(moves.some((to) => to.x === 3 && to.y === 4)).toBe(false);
    expect(moves.some((to) => to.x === 2 && to.y === 5)).toBe(true);
  });

  it('Coheteador, Jinete de jabalí y Acorazado de latas tienen las habilidades que dicen', () => {
    const byId = (id: string) => CARDS.find((card) => card.id === id)!;
    expect(byId('coheteador').keywords).toContain('flying');
    expect(byId('jinete-de-jabali').keywords).toContain('impulse');
    expect(byId('acorazado-de-latas').keywords).toContain('guard');
  });

  const skeletonFight = (shadowSources: number) => {
    const resources: ResourceState[] = Array.from({ length: shadowSources }, (_, index) => ({
      instanceId: `sombra-${index}`, cardId: 'fuente-sombra', faction: 'shadow', exhausted: false,
    }));
    const state = arena(
      [piece('verdugo', 'oso-forestal', 'player', 3, 4, { attackModifier: 5 }), piece('esqueleto', 'esqueleto-guerrero', 'ai', 3, 3)],
      (current) => ({ ...current, players: { ...current.players, ai: { ...current.players.ai, resources } } }),
    );
    return applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'verdugo', defenderId: 'esqueleto' });
  };

  it('Esqueleto Guerrero: con 2 de Esencia de Sombra sin usar resucita con toda su Vida', () => {
    const result = skeletonFight(2);
    expect(result.ok).toBe(true);
    const risen = result.state.board.find((candidate) => candidate.instanceId === 'esqueleto');
    expect(risen?.currentHealth).toBe(2);
    expect(risen?.position).toEqual({ x: 3, y: 3 });
    expect(result.state.players.ai.resources.filter((resource) => resource.exhausted)).toHaveLength(2);
    expect(result.state.players.ai.discard.some((entry) => entry.instanceId === 'esqueleto')).toBe(false);
  });

  it('Esqueleto Guerrero: sin Esencia suficiente se queda en el cementerio', () => {
    const result = skeletonFight(1);
    expect(result.ok).toBe(true);
    expect(result.state.board.some((candidate) => candidate.instanceId === 'esqueleto')).toBe(false);
    expect(result.state.players.ai.discard.some((entry) => entry.instanceId === 'esqueleto')).toBe(true);
  });
});
