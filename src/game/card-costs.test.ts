import { describe, expect, it } from 'vitest';
import { CARDS } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidDeploymentPositions } from './engine';
import type { BoardPiece, CardDefinition, GameAction, MatchState, PlayerId, ResourceState, SpellTarget } from './types';

/**
 * Mejora 254: cada carta cuesta exactamente la Esencia que marca.
 *
 * Para cada carta jugable se monta una partida limpia, sin descuentos de
 * ningún tipo, con EXACTAMENTE su coste en fuentes de su facción. Debe poder
 * jugarse, gastando todas esas fuentes y ni una más; y con una fuente menos
 * debe rechazarse por falta de Esencia.
 */

const sourceFor = (faction: CardDefinition['faction']) =>
  CARDS.find((card) => card.type === 'mana' && card.faction === faction)?.id ?? 'fuente-furia';

const piece = (id: string, cardId: string, owner: PlayerId, x: number, y: number, extra: Partial<BoardPiece> = {}): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: 6, attackModifier: 0,
  movedThisTurn: true, attackedThisTurn: true, enteredOnTurn: 0, statuses: [], ...extra,
});

/**
 * Tableros de prueba. Algunas cartas piden un objetivo concreto (una unidad
 * enemiga débil, en el borde, Infectada, una estructura, un Superdepredador
 * aliado junto a otra unidad propia…): se prueba cada tablero hasta que uno
 * permita jugarla.
 */
const BOARDS: readonly (readonly BoardPiece[])[] = [
  [piece('licántropa', 'licantropos-campanera-de-hierro', 'player', 3, 5, { currentHealth: 2 }), piece('enemiga', 'oso-forestal', 'ai', 3, 2)],
  [piece('aliada', 'oso-forestal', 'player', 3, 5), piece('enemiga', 'oso-forestal', 'ai', 3, 2)],
  [piece('aliada', 'oso-forestal', 'player', 3, 5),
    piece('enemiga', 'oso-forestal', 'ai', 0, 2, { currentHealth: 2, statuses: [{ kind: 'infected', infectorId: 'player' }] })],
  [piece('aliada', 'concavenator-el-jorobado', 'player', 3, 5), piece('otra', 'oso-forestal', 'player', 4, 5),
    piece('enemiga', 'torre-horizonte', 'ai', 3, 2), piece('vecina', 'oso-forestal', 'ai', 4, 2)],
  // Estructura propia dañada: La Puerta Resiste solo apunta a una estructura aliada.
  [piece('muro', 'torre-horizonte', 'player', 3, 6, { currentHealth: 1 }), piece('enemiga', 'oso-forestal', 'ai', 3, 2)],
  // Un Campeón aliado y una enemiga barata y sin Guardia, que es lo que piden los hechizos de Alba y Grillete.
  [piece('campeona', 'nefru-la-escriba-justa', 'player', 3, 5), piece('enemiga', 'escudero-del-alba', 'ai', 3, 2)],
];

const totalCost = (card: CardDefinition) =>
  card.cost.generic + Object.values(card.cost.colored).reduce((sum, value) => sum + (value ?? 0), 0);

/** Partida mínima: solo la carta en la mano, `essence` fuentes y una unidad por bando para tener objetivos. */
const setup = (card: CardDefinition, essence: number, board: readonly BoardPiece[]): MatchState => {
  const deck = STARTER_DECKS.find((candidate) => candidate.faction === card.faction) ?? STARTER_DECKS[0]!;
  const rival = STARTER_DECKS.find((candidate) => candidate.faction !== card.faction)!;
  const base = createMatch(deck, rival, 7);
  const resources: ResourceState[] = Array.from({ length: essence }, (_, index) => ({
    instanceId: `src-${index}`, cardId: sourceFor(card.faction), faction: card.faction, exhausted: false,
  }));
  const player = base.players.player;
  return {
    ...base,
    phase: 'main',
    activePlayer: 'player',
    turn: 3,
    board: [...board],
    terrain: [],
    // Niebla bajo las piezas propias: Abordaje entre Brumas exige una aliada en Niebla.
    mist: board.filter((entry) => entry.owner === 'player').map((entry) => ({ position: entry.position, creator: 'player' as const })),
    players: {
      ...base.players,
      player: {
        ...player,
        // Torvald rebaja las estructuras de Forja: aquí las levanta la otra comandante.
        ...(card.faction === 'forja' ? { commanderId: 'yrsa-sopladora-de-vidrio' } : {}),
        // Emboscada saca un Secuaz de la mano: sin él no hay nada que jugar.
        hand: [{ instanceId: 'probada', cardId: card.id }, ...(card.id === 'emboscada' ? [{ instanceId: 'secuaz', cardId: 'ratero-del-muelle' }] : [])],
        resources,
        unitDiscountPending: false,
        firstCardDiscountUsedThisTurn: true,
        // Sin Trofeos: los umbrales abaratan algunas cartas de la Horda.
        trophies: card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-spend-refresh-attacks') ? 20 : 0,
      },
    },
  };
};

const candidateActions = (state: MatchState, card: CardDefinition): GameAction[] => {
  const base = { type: 'play-card', playerId: 'player', cardInstanceId: 'probada' } as const;
  if (card.type === 'unit' || card.type === 'structure') {
    return getValidDeploymentPositions(state, 'player').map((position) => ({ ...base, position }));
  }
  const targets: SpellTarget[] = [
    { kind: 'none' },
    ...state.board.map((candidate) => ({ kind: 'piece', pieceId: candidate.instanceId }) as const),
    { kind: 'nexus', playerId: 'ai' },
    { kind: 'nexus', playerId: 'player' },
  ];
  return [{ ...base }, ...targets.map((target) => ({ ...base, target }))];
};

/**
 * Las cartas de Chispa (Goblins) primero lanzan la moneda y cobran al elegir
 * cara o cruz: se resuelve con la primera cara disponible.
 */
const resolveSpark = (result: ReturnType<typeof applyAction>, card: CardDefinition) => {
  const pending = result.state.pendingSpark;
  if (!result.ok || !pending) return result;
  const targets: (SpellTarget | undefined)[] = [undefined, ...result.state.board.map((candidate) => ({ kind: 'piece', pieceId: candidate.instanceId }) as const)];
  let last = result;
  for (const face of pending.faces) for (const target of targets) {
    last = applyAction(result.state, { type: 'choose-spark', playerId: 'player', face, target });
    if (last.ok) return last;
  }
  return { ...last, ok: false, error: last.error ?? { code: 'target-required', message: `Chispa sin resolver en ${card.id}` } };
};

/** Intenta jugar la carta con la primera acción que el motor acepte, en cualquiera de los tableros. */
const tryPlay = (card: CardDefinition, essence: number) => {
  let last: ReturnType<typeof applyAction> | undefined;
  for (const board of BOARDS) {
    const state = setup(card, essence, board);
    for (const action of candidateActions(state, card)) {
      const result = resolveSpark(applyAction(state, action), card);
      if (result.ok) return result;
      last = result;
      if (result.error?.code === 'insufficient-mana') return result;
    }
  }
  return last;
};

const playable = CARDS.filter((card) => card.type !== 'mana');

describe('Mejora 254 · cada carta cuesta exactamente lo que marca', () => {
  it('con su coste exacto se juega gastando exactamente esa Esencia', () => {
    const problems: string[] = [];
    for (const card of playable) {
      const cost = totalCost(card);
      const result = tryPlay(card, cost);
      if (!result?.ok) {
        problems.push(`${card.id}: no se puede jugar con ${cost} de Esencia (${result?.error?.message ?? 'sin acción válida'})`);
        continue;
      }
      // La Esencia se cobra al jugar la carta; los efectos posteriores
      // (fuentes que se agotan o se crean) no cuentan aquí.
      const spent = result.state.animations.filter((event) => event.type === 'mana-flow' && event.actorId === 'player')
        .reduce((sum, event) => sum + (event.amount ?? 0), 0);
      if (spent !== cost) problems.push(`${card.id}: marca ${cost} pero cobra ${spent}`);
    }
    expect(problems).toEqual([]);
  });

  it('con una Esencia menos de lo que marca no se puede jugar', () => {
    const problems: string[] = [];
    for (const card of playable) {
      const cost = totalCost(card);
      if (cost === 0) continue;
      const result = tryPlay(card, cost - 1);
      if (result?.ok) problems.push(`${card.id}: marca ${cost} pero se juega con ${cost - 1}`);
    }
    expect(problems).toEqual([]);
  });
});
