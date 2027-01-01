import { describe, expect, it } from 'vitest';
import { CARDS, CARD_BY_ID } from './cards';
import { STARTER_DECKS } from './decks';
import { applyAction, createMatch, getValidDeploymentPositions } from './engine';
import type { BoardPiece, CardDefinition, CardEffect, GameAction, MatchState, PlayerId, ResourceState, SpellTarget } from './types';

/**
 * Mejora 254, segunda parte: cada carta HACE lo que dice.
 *
 * Toma todas las cartas cuyos efectos están descritos con datos (daño, robar,
 * curar, escudo, Ataque para todos…) y sin condiciones ni pasivas que los
 * alteren. Las juega en un tablero controlado y mide el resultado: el daño
 * exacto sobre el objetivo, cuántas cartas entran en la mano, cuánta Vida
 * recupera la unidad o el Nexo, qué escudo ganan las aliadas… Además, la
 * cifra que el motor aplica tiene que aparecer en el texto de la carta.
 */

const MEASURED = new Set<CardEffect['kind']>([
  'draw', 'damage', 'damage-all-enemies', 'heal-unit', 'heal-nexus', 'shield-all-allies', 'buff-all-allies-attack',
  'freeze', 'stun', 'silence-unit', 'discard', 'refresh-move', 'refresh-attack', 'destroy-strongest-enemy',
  'slow-all-enemies', 'damage-enemy-nexus', 'splash-weakest-enemy', 'buff-all-allies-permanent', 'destroy-all-enemy-structures',
  'grant-keyword',
]);

/** Las unidades y estructuras solo se miden cuando el efecto es al entrar en juego. */
const onEntry = (card: CardDefinition) => card.type === 'instant' || /^(?:[^.]*\.\s*)*(?:[^.:]+: )?(Al entrar|Cuando entra)/i.test(card.rules ?? '');
const destroyThreshold = (card: CardDefinition) => Number(/(\d+) (?:o menos de )?Vida o menos|(\d+) o menos de Vida/.exec(card.rules ?? '')?.slice(1).find(Boolean) ?? NaN);

const sourceFor = (faction: CardDefinition['faction']) =>
  CARDS.find((card) => card.type === 'mana' && card.faction === faction)?.id ?? 'fuente-furia';

const ALLY = 'oso-forestal';
const ENEMY = 'oso-forestal';
const ENEMY_HEALTH = 9;
const ALLY_HEALTH = 1;
const NEXUS_START = 10;

const piece = (id: string, cardId: string, owner: PlayerId, x: number, y: number, currentHealth: number): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth, attackModifier: 0,
  movedThisTurn: true, attackedThisTurn: true, enteredOnTurn: 0, statuses: [],
});

const totalCost = (card: CardDefinition) =>
  card.cost.generic + Object.values(card.cost.colored).reduce((sum, value) => sum + (value ?? 0), 0);

/** Las cartas de «Destruye una unidad con N Vida o menos» necesitan un objetivo así de débil. */
const enemyHealth = (card: CardDefinition) => {
  const threshold = destroyThreshold(card);
  return Number.isNaN(threshold) ? ENEMY_HEALTH : threshold;
};

/** Tableros variados para las instantáneas con lógica propia: cada una debe hacer algo en alguno. */
const BOARDS: readonly (readonly BoardPiece[])[] = [
  [piece('licántropa', 'licantropos-campanera-de-hierro', 'player', 3, 5, 2), piece('enemiga', ENEMY, 'ai', 3, 2, ENEMY_HEALTH)],
  [piece('aliada', ALLY, 'player', 3, 5, ALLY_HEALTH), piece('enemiga', ENEMY, 'ai', 3, 2, ENEMY_HEALTH), piece('vecina', ALLY, 'player', 4, 5, 6)],
  [piece('aliada', ALLY, 'player', 3, 3, 6), { ...piece('enemiga', ENEMY, 'ai', 0, 2, 2), statuses: [{ kind: 'infected', infectorId: 'player' }] }],
  [piece('aliada', 'concavenator-el-jorobado', 'player', 3, 5, 6), piece('otra', ALLY, 'player', 4, 5, 6),
    piece('enemiga', 'torre-horizonte', 'ai', 3, 2, 3), piece('vecina', ENEMY, 'ai', 4, 2, 6)],
];

const splashes = (card: CardDefinition) => card.effects.some((effect) => effect.kind === 'splash-weakest-enemy');

const setup = (card: CardDefinition): MatchState => {
  const deck = STARTER_DECKS.find((candidate) => candidate.faction === card.faction) ?? STARTER_DECKS[0]!;
  const rival = STARTER_DECKS.find((candidate) => candidate.faction !== card.faction)!;
  const base = createMatch(deck, rival, 7);
  const resources: ResourceState[] = Array.from({ length: totalCost(card) }, (_, index) => ({
    instanceId: `src-${index}`, cardId: sourceFor(card.faction), faction: card.faction, exhausted: false,
  }));
  return {
    ...base,
    phase: 'main', activePlayer: 'player', turn: 3, terrain: [],
    board: [
      piece('aliada', ALLY, 'player', 3, 5, ALLY_HEALTH),
      { ...piece('enemiga', ENEMY, 'ai', 3, 2, enemyHealth(card)), statuses: /Infectada/.test(card.rules ?? '') ? [{ kind: 'infected', infectorId: 'player' }] : [] },
      ...(card.effects.some((effect) => effect.kind === 'destroy-all-enemy-structures') ? [piece('estructura', 'torre-horizonte', 'ai', 5, 1, 3)] : []),
      // Los golpes de rebote («a la más débil restante») necesitan una segunda enemiga.
      ...(splashes(card) ? [piece('otra', ENEMY, 'ai', 5, 2, ENEMY_HEALTH - 1)] : []),
    ],
    players: {
      ...base.players,
      // Dos cartas de relleno: «descartas una carta» necesita algo que descartar.
      player: { ...base.players.player, hand: [{ instanceId: 'probada', cardId: card.id }, { instanceId: 'relleno-1', cardId: ALLY }, { instanceId: 'relleno-2', cardId: ALLY }], resources,
        unitDiscountPending: false, firstCardDiscountUsedThisTurn: true, trophies: 0, nexusHealth: NEXUS_START },
    },
  };
};

const ENEMY_TARGET = new Set<CardEffect['kind']>(['damage', 'freeze', 'stun', 'silence-unit']);
const ALLY_TARGET = new Set<CardEffect['kind']>(['heal-unit', 'refresh-move', 'refresh-attack', 'grant-keyword']);
const targetFor = (card: CardDefinition): SpellTarget | undefined => {
  if (card.effects.some((effect) => ENEMY_TARGET.has(effect.kind))) return { kind: 'piece', pieceId: 'enemiga' };
  if (card.effects.some((effect) => ALLY_TARGET.has(effect.kind))) return { kind: 'piece', pieceId: 'aliada' };
  return undefined;
};

const play = (card: CardDefinition) => {
  const state = setup(card);
  const base = { type: 'play-card', playerId: 'player', cardInstanceId: 'probada' } as const;
  const target = targetFor(card);
  const actions: GameAction[] = card.type === 'unit' || card.type === 'structure'
    ? getValidDeploymentPositions(state, 'player').map((position): GameAction => ({ ...base, position, ...(target ? { target } : {}) }))
    : [{ ...base, target: target ?? { kind: 'none' } }, { ...base }];
  let last: ReturnType<typeof applyAction> | undefined;
  for (const action of actions) {
    last = applyAction(state, action);
    if (last.ok) return { before: state, after: last.state };
  }
  return { before: state, error: last?.error?.message ?? 'sin acción válida' };
};

const healthOf = (state: MatchState, id: string) => state.board.find((unit) => unit.instanceId === id)?.currentHealth ?? 0;
const shieldOf = (state: MatchState, id: string) => {
  const status = state.board.find((unit) => unit.instanceId === id)?.statuses.find((entry) => entry.kind === 'shielded');
  return status?.kind === 'shielded' ? status.amount : 0;
};

/** Cartas medibles: solo efectos con datos, sin pasivas ni condiciones que los cambien. */
const measurable = CARDS.filter((card) => card.type !== 'mana' && card.effects.length > 0 && onEntry(card)
  && card.effects.every((effect) => MEASURED.has(effect.kind))
  && card.effects.every((effect) => effect.kind !== 'damage-all-enemies' || (!effect.scorch && !effect.includeAllies))
  && card.effects.every((effect) => effect.kind !== 'heal-unit' || effect.nexusRunoThreshold === undefined));

const amountOf = (effect: CardEffect) => ('amount' in effect ? effect.amount : undefined) as number | undefined;

describe('Mejora 254 · cada carta hace lo que dice', () => {
  it('hay un buen número de cartas medibles', () => {
    // Baja al sustituir adaptaciones genéricas por reglas del dosier (mejora 41): esas cartas tienen su prueba en *-dossier.test.ts.
    expect(measurable.length).toBeGreaterThan(70);
  });

  it('la cifra que aplica el motor aparece en el texto de la carta', () => {
    const problems: string[] = [];
    for (const card of measurable) for (const effect of card.effects) {
      const amount = amountOf(effect);
      // 99 es «destruye»: el texto lo dice con palabras, no con la cifra.
      if (amount === undefined || amount >= 99) continue;
      const words = ['', 'una?', 'dos', 'tres', 'cuatro', 'cinco', 'seis'];
      const pattern = new RegExp(`(^|[^\\d])(${amount}|${words[amount] ?? amount})([^\\d]|$)`, 'i');
      if (!pattern.test(card.rules ?? '')) problems.push(`${card.id} (${effect.kind} ${amount}): «${card.rules}»`);
    }
    expect(problems).toEqual([]);
  });

  it('al jugarla ocurre exactamente lo que dice', () => {
    const problems: string[] = [];
    const allyMax = CARD_BY_ID[ALLY]!.health ?? 1;
    for (const card of measurable) {
      const result = play(card);
      if (!result.after) { problems.push(`${card.id}: no se puede jugar (${result.error})`); continue; }
      const { before, after } = result;
      const report = (what: string, expected: number, got: number) => {
        if (expected !== got) problems.push(`${card.id}: ${what} debía ser ${expected} y es ${got} · «${card.rules}»`);
      };
      const sum = (kind: CardEffect['kind']) => card.effects.filter((effect) => effect.kind === kind).reduce((total, effect) => total + (amountOf(effect) ?? 0), 0);
      const draw = sum('draw');
      const ownDiscard = card.effects.filter((effect) => effect.kind === 'discard' && effect.target !== 'enemy-hand').reduce((total, effect) => total + (amountOf(effect) ?? 0), 0);
      // El descarte propio puede quedar como elección pendiente: entonces la carta aún no ha salido.
      const pendingDiscard = ownDiscard && after.pendingDecisions?.length ? ownDiscard : 0;
      if (draw || ownDiscard) report('cartas en mano', before.players.player.hand.length - 1 + draw - ownDiscard + pendingDiscard, after.players.player.hand.length);
      const enemyBefore = healthOf(before, 'enemiga');
      const gone = (id: string) => !after.board.some((unit) => unit.instanceId === id);
      const has = (id: string, kind: string) => after.board.find((unit) => unit.instanceId === id)?.statuses.some((status) => status.kind === kind) ?? false;
      const kinds = new Set(card.effects.map((effect) => effect.kind));
      const damage = sum('damage') + sum('damage-all-enemies') + sum('splash-weakest-enemy');
      if (damage >= 99 || kinds.has('destroy-strongest-enemy')) { if (!gone('enemiga')) problems.push(`${card.id}: la enemiga debía morir · «${card.rules}»`); }
      else if (damage && splashes(card)) report('Vida perdida por las enemigas', damage,
        enemyBefore - healthOf(after, 'enemiga') + healthOf(before, 'otra') - healthOf(after, 'otra'));
      else if (damage) report('Vida de la enemiga', Math.max(0, enemyBefore - damage), healthOf(after, 'enemiga'));
      if (kinds.has('freeze') && !has('enemiga', 'frozen')) problems.push(`${card.id}: la enemiga debía quedar congelada · «${card.rules}»`);
      if (kinds.has('stun') && !has('enemiga', 'stunned')) problems.push(`${card.id}: la enemiga debía quedar aturdida · «${card.rules}»`);
      if (kinds.has('silence-unit') && !has('enemiga', 'silenced')) problems.push(`${card.id}: la enemiga debía quedar silenciada · «${card.rules}»`);
      if (kinds.has('destroy-all-enemy-structures') && !gone('estructura')) problems.push(`${card.id}: la estructura enemiga debía caer · «${card.rules}»`);
      const ally = after.board.find((unit) => unit.instanceId === 'aliada');
      if (kinds.has('refresh-move') && ally?.movedThisTurn !== false) problems.push(`${card.id}: la aliada debía poder moverse de nuevo · «${card.rules}»`);
      if (kinds.has('refresh-attack') && ally?.attackedThisTurn !== false) problems.push(`${card.id}: la aliada debía poder atacar de nuevo · «${card.rules}»`);
      for (const effect of card.effects) if (effect.kind === 'grant-keyword' && !(effect.keyword === 'guard' ? ally?.grantedGuard : ally?.grantedKeywords?.includes(effect.keyword))) problems.push(`${card.id}: la aliada debía ganar ${effect.keyword} · «${card.rules}»`);
      const slow = sum('slow-all-enemies');
      if (slow) report('Movimiento perdido por la enemiga', slow, after.board.find((unit) => unit.instanceId === 'enemiga')?.movementModifier ?? 0);
      const toNexus = sum('damage-enemy-nexus');
      if (toNexus) report('Vida del Nexo rival', before.players.ai.nexusHealth - toNexus, after.players.ai.nexusHealth);
      const permanent = sum('buff-all-allies-permanent');
      if (permanent) report('Ataque permanente de la aliada', permanent, ally?.permanentAttackBonus ?? 0);
      for (const effect of card.effects) if (effect.kind === 'discard') {
        if (effect.target === 'enemy-hand') report('cartas en la mano rival', before.players.ai.hand.length - effect.amount, after.players.ai.hand.length);
      }
      const heal = sum('heal-unit');
      if (heal) report('Vida de la aliada', Math.min(allyMax, ALLY_HEALTH + heal), healthOf(after, 'aliada'));
      const nexus = sum('heal-nexus');
      if (nexus) report('Vida del Nexo', NEXUS_START + nexus, after.players.player.nexusHealth);
      const shield = sum('shield-all-allies');
      if (shield) report('escudo de la aliada', shield, shieldOf(after, 'aliada'));
      const buff = sum('buff-all-allies-attack');
      if (buff || permanent) report('Ataque extra de la aliada', buff + permanent, ally?.attackModifier ?? 0);
    }
    expect(problems).toEqual([]);
  });

  it('el Leviatán de las Simas empuja a las enemigas al entrar', () => {
    const card = CARD_BY_ID['leviatan-de-las-simas']!;
    const result = play(card);
    expect(result.error).toBeUndefined();
    const enemy = result.after!.board.find((unit) => unit.instanceId === 'enemiga');
    expect(enemy?.position.y).toBe(0);
  });

  it('ninguna instantánea se juega sin hacer nada', () => {
    // Huella de todo lo que una carta puede cambiar, sin contar el pago ni la propia carta.
    const fingerprint = (state: MatchState) => JSON.stringify({
      board: state.board, terrain: state.terrain, mist: state.mist, tiles: state.tileEffects, decisions: state.pendingDecisions,
      spark: state.pendingSpark, mandate: state.mandate,
      players: Object.fromEntries((['player', 'ai'] as const).map((id) => {
        // Contadores que cambian con cualquier carta jugada: no cuentan como efecto.
        const { hand, discard, deck } = state.players[id];
        const rest: Record<string, unknown> = { ...state.players[id] };
        for (const key of ['resources', 'hand', 'discard', 'deck', 'spellsCastThisTurn', 'stats', 'offeringsPaidThisTurn', 'firstCardDiscountUsedThisTurn']) delete rest[key];
        return [id, { ...rest, hand: hand.filter((entry) => entry.instanceId !== 'probada').map((entry) => entry.instanceId),
          discard: discard.filter((entry) => entry.instanceId !== 'probada').length, deck: deck.map((entry) => entry.instanceId) }];
      })),
    });
    const silent: string[] = [];
    // Estas solo actúan en una situación concreta: cada una tiene su escenario abajo.
    const SITUATIONAL = new Set(['estampida-del-rebano', 'la-caza-en-manada', 'puesta-de-primavera', 'banquete-tras-la-batalla', 'eclipse',
      'karma', 'cuenta-de-los-dias', 'plano-maestro', 'santiago-y-cierra-espana',
      // Mejora 41: necesitan una red de Hongos; su escenario está en hongos-dossier.test.ts.
      'hongos-la-gran-conexion',
      // Exige una aliada en Niebla: tiene su propia prueba en corsarios-dossier.test.ts.
      'corsarios-abordaje-entre-brumas',
      // Exige una estructura aliada: tiene su propia prueba en enanos-dossier.test.ts.
      'enanos-la-puerta-resiste',
      // Exigen Campeón aliado, enemigo de coste ≤ 2 o sin Guardia, o Secuaz en mano: van en alba-grillete-cartas.test.ts.
      'primera-gesta', 'estocada-justa', 'soborno', 'emboscada', 'cuchillo-en-la-espalda',
      // Cartas nuevas con su propio escenario en newPool.test.ts.
      'reparacion-del-baluarte', 'renacer-entre-humo-ambar', 'orden-del-cuadro-cerrado', 'cazadores-tras-la-niebla', 'memoria-de-los-caidos']);
    for (const card of CARDS.filter((candidate) => candidate.type === 'instant' && !SITUATIONAL.has(candidate.id))) {
      let acted = false;
      for (const board of BOARDS) {
        const state = { ...setup(card), board: [...board] };
        const targets: (SpellTarget | undefined)[] = [undefined, { kind: 'none' }, ...board.map((unit) => ({ kind: 'piece', pieceId: unit.instanceId }) as const),
          { kind: 'nexus', playerId: 'ai' }, { kind: 'nexus', playerId: 'player' }];
        for (const target of targets) {
          const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'probada', ...(target ? { target } : {}) });
          if (!result.ok) continue;
          const resolved = result.state.pendingSpark
            ? result.state.pendingSpark.faces.map((face) => applyAction(result.state, { type: 'choose-spark', playerId: 'player', face })).find((entry) => entry.ok)?.state ?? result.state
            : result.state;
          if (fingerprint(resolved) !== fingerprint(state)) { acted = true; break; }
        }
        if (acted) break;
      }
      if (!acted) silent.push(`${card.id}: «${card.rules}»`);
    }
    expect(silent).toEqual([]);
  });

  /**
   * Las instantáneas situacionales no hacen nada en un tablero cualquiera:
   * aquí cada una recibe justo la situación que su texto pide.
   */
  describe('instantáneas situacionales, en su situación', () => {
    const withPassive = (id: string) => CARDS.find((card) => card.type === 'unit' && card.effects.some((effect) => effect.kind === 'passive' && effect.id === id))!.id;
    const cast = (cardId: string, board: readonly BoardPiece[], patch: (state: MatchState) => MatchState = (state) => state, target?: SpellTarget, extraEssence = 0, offering = false) => {
      const card = CARD_BY_ID[cardId]!;
      const base = setup(card);
      const extra = Array.from({ length: extraEssence }, (_, index) => ({ ...base.players.player.resources[0] ?? { cardId: sourceFor(card.faction), faction: card.faction, exhausted: false }, instanceId: `extra-${index}` }));
      const state = patch({ ...base, board: [...board], players: { ...base.players, player: { ...base.players.player, resources: [...base.players.player.resources, ...extra] } } });
      const result = applyAction(state, { type: 'play-card', playerId: 'player', cardInstanceId: 'probada', ...(target ? { target } : {}), ...(offering ? { offering } : {}) });
      expect(result.ok, result.error?.message).toBe(true);
      return { before: state, after: result.state };
    };

    it('Estampida del rebaño deja mover a cada Herbívoro aliado', () => {
      const herbivore = withPassive('colosos-herbivore');
      const { after } = cast('estampida-del-rebano', [piece('h1', herbivore, 'player', 2, 5, 6), piece('h2', herbivore, 'player', 4, 5, 6), piece('enemiga', ENEMY, 'ai', 3, 2, 6)]);
      expect(after.pendingDecisions?.[0]).toMatchObject({ kind: 'move', remaining: 2, reason: 'colosos-stampede' });
    });

    it('La caza en manada: cada Cazador adyacente inflige su Ataque', () => {
      const hunter = withPassive('colosos-hunter');
      const attack = CARD_BY_ID[hunter]!.attack ?? 0;
      const { after } = cast('la-caza-en-manada', [piece('c1', hunter, 'player', 2, 3, 6), piece('c2', hunter, 'player', 4, 3, 6), piece('enemiga', ENEMY, 'ai', 3, 3, 20)],
        undefined, { kind: 'piece', pieceId: 'enemiga' });
      expect(healthOf(after, 'enemiga')).toBe(20 - 2 * attack);
    });

    it('Puesta de primavera quita un huevo de cada Nido propio', () => {
      const { after } = cast('puesta-de-primavera', [{ ...piece('nido', 'nido-de-raptores', 'player', 3, 6, 3), nestEggs: 2 }, piece('enemiga', ENEMY, 'ai', 3, 2, 6)]);
      expect(after.board.find((unit) => unit.instanceId === 'nido')?.nestEggs).toBe(1);
    });

    it('Banquete tras la batalla quema los Despojos y cura 2 por cada uno', () => {
      const { after } = cast('banquete-tras-la-batalla', [piece('enemiga', ENEMY, 'ai', 3, 2, 6)], (state) => ({ ...state, spoils: [{ x: 1, y: 1 }, { x: 5, y: 4 }] }));
      expect(after.spoils ?? []).toEqual([]);
      expect(after.players.player.nexusHealth).toBe(NEXUS_START + 4);
    });

    it('Eclipse con su Ofrenda pagada daña 4 a las enemigas y cura 4 al Nexo', () => {
      const { before, after } = cast('eclipse', [piece('enemiga', ENEMY, 'ai', 3, 2, 9)], undefined, undefined, 0, true);
      expect(healthOf(after, 'enemiga')).toBe(5);
      // La Ofrenda se paga con Vida del Nexo: 4 que se pagan y 4 que se curan.
      const toll = before.players.player.nexusHealth - after.players.player.nexusHealth + 4;
      expect(toll).toBe(4);
    });

    it('Karma devuelve a la mano las unidades caídas este turno con +1/+1', () => {
      const { after } = cast('karma', [piece('enemiga', ENEMY, 'ai', 3, 2, 6)], (state) => ({ ...state, players: { ...state.players,
        player: { ...state.players.player, unitsDiedThisTurnLog: ['caida-1', 'caida-2', 'ya-renacida'],
          discard: ['caida-1', 'caida-2', 'de-otro-turno'].map((instanceId) => ({ instanceId, cardId: ALLY })) } } }));
      const revived = after.players.player.hand.filter((entry) => entry.instanceId.startsWith('karma-'));
      expect(revived).toHaveLength(2);
      expect(revived[0]).toMatchObject({ cardId: ALLY, bonusAttack: 1, bonusHealth: 1 });
      // Salen del descarte: si no, cada Karma metía copias de más en la baraja.
      expect(after.players.player.discard.map((entry) => entry.instanceId)).toEqual(['de-otro-turno', expect.any(String)]);
    });

    it('Cuenta de los días daña según la Cuenta del Sol, con tope de 4', () => {
      const { after } = cast('cuenta-de-los-dias', [piece('enemiga', ENEMY, 'ai', 3, 2, 20)], (state) => ({ ...state, players: { ...state.players,
        player: { ...state.players.player, sunCount: 9 } } }));
      expect(healthOf(after, 'enemiga')).toBe(16);
    });

    it('Plano maestro restaura las estructuras y da +1 de Ataque a los autómatas', () => {
      const automaton = CARDS.find((card) => card.type === 'unit' && card.subtype === 'Autómata')!.id;
      const structure = CARDS.find((card) => card.type === 'structure' && (card.resistance ?? 0) >= 3)!;
      const { after } = cast('plano-maestro', [piece('obra', structure.id, 'player', 1, 6, 1), piece('auto', automaton, 'player', 3, 5, 3), piece('enemiga', ENEMY, 'ai', 3, 2, 6)]);
      expect(healthOf(after, 'obra')).toBe(structure.resistance);
      expect(after.board.find((unit) => unit.instanceId === 'auto')?.attackModifier).toBe(1);
    });

    it('Santiago y cierra España deja mover y atacar a las unidades en Formación', () => {
      const soldier = withPassive('formation');
      const { after } = cast('santiago-y-cierra-espana', [piece('t1', soldier, 'player', 2, 5, 6), piece('t2', soldier, 'player', 3, 5, 6), piece('t3', soldier, 'player', 4, 5, 6),
        piece('enemiga', ENEMY, 'ai', 3, 2, 6)]);
      for (const id of ['t1', 't2', 't3']) expect(after.board.find((unit) => unit.instanceId === id)).toMatchObject({ formationMarch: true, movedThisTurn: false, attackedThisTurn: false });
    });
  });

  /** Unidades cuyo efecto salta al atacar: se las pone a combatir y se mide el golpe. */
  describe('efectos al atacar', () => {
    const strike = (cardId: string, defenderHealth = 20) => {
      const card = CARD_BY_ID[cardId]!;
      const range = card.range ?? 1;
      const base = setup(card);
      const attacker = { ...piece('atacante', cardId, 'player', 3, 3 + range, card.health ?? 5), movedThisTurn: false, attackedThisTurn: false };
      const state: MatchState = { ...base, board: [attacker, piece('enemiga', ENEMY, 'ai', 3, 3, defenderHealth), piece('vecina', ENEMY, 'ai', 4, 3, 20)] };
      const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'atacante', defenderId: 'enemiga' });
      expect(result.ok, result.error?.message).toBe(true);
      return { card, after: result.state, damage: defenderHealth - healthOf(result.state, 'enemiga') };
    };

    it('Elemental de Tormenta inflige 1 de daño adicional', () => {
      const { card, damage } = strike('elemental-tormenta');
      expect(damage).toBe((card.attack ?? 0) + 1);
    });

    it('Dragón de Escarcha y Basilisco del Caos sujetan al objetivo', () => {
      for (const id of ['dragon-escarcha', 'basilisco-caos']) {
        const { after } = strike(id, 40);
        expect(after.board.find((unit) => unit.instanceId === 'enemiga')?.statuses.some((status) => status.kind === 'frozen'), id).toBe(true);
      }
    });

    it('Berserker Ignívoro y Heraldo de la Ruina ganan +1 de Ataque al atacar', () => {
      for (const id of ['berserker-ignivoro', 'heraldo-de-la-ruina']) {
        const { card, damage } = strike(id);
        expect(damage, id).toBe((card.attack ?? 0) + 1);
      }
    });

    it('Draco de Magma quema las casillas adyacentes al objetivo', () => {
      const { after } = strike('draco-magma');
      expect(healthOf(after, 'vecina')).toBeLessThan(20);
    });
  });
});
