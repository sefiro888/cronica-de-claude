import { currentAttack } from './attack';
import { settleHandChoices } from './aiChoices';
import { CARD_BY_ID, CARDS } from './cards';
import { field, unit } from './cardTestKit';
import { applyAction, decisionOptions, effectiveCost, getValidAttacks, getValidMoves, handCardCost, spellNeedsPiece, validSpellTargets } from './engine';
import type { BoardPiece, CardDefinition, FactionId, GameAction, MatchState, PlayerId } from './types';

/**
 * Lectura de cartas: juega cada carta en unas cuarenta situaciones, otra vez con
 * su copia muda (`withFigures`), y apunta en qué se diferencian las dos mesas.
 * Eso es, ni más ni menos, lo que hace su texto. Solo la usan las pruebas.
 *
 * `met` son las condiciones cumplidas (Ofrenda pagada, Juicio, Hybris, Trofeos,
 * Niebla, red…) y `tide`, la marea que toca.
 */
type Look = Record<string, number>;
interface Flags { readonly met: boolean; readonly tide: 'high' | 'low' }
interface Run { readonly state: MatchState; readonly log: Look }

const man = (id: string, owner: PlayerId, x: number, y: number, attack: number, health: number, extra: Partial<BoardPiece> = {}, cardId = 'figurante'): BoardPiece =>
  unit(id, cardId, owner, x, y, { currentHealth: health, attackModifier: attack, permanentAttackBonus: attack, ...extra });

const PREFERENCE = ['cerca', 'aliada', 'muro', 'lado', 'lejos', 'torre', 'otra', 'yo'];
const rank = (id: string | undefined): number => { const at = PREFERENCE.indexOf(id ?? ''); return at < 0 ? 99 : at; };
const at = (pieceId: string) => ({ kind: 'piece' as const, pieceId });

/** Responde a todo lo que la carta pregunte, siempre con el mismo criterio. */
const settle = (start: MatchState, face: 'cara' | 'cruz'): Run => {
  let state = start;
  const log: Look = {};
  for (let guard = 0; guard < 30; guard += 1) {
    if (state.pendingSpark) {
      const rolled = { ...state, pendingSpark: { ...state.pendingSpark, faces: [face] } };
      const chosen = [at('cerca'), at('aliada'), { kind: 'none' as const }]
        .map((target) => applyAction(rolled, { type: 'choose-spark', playerId: 'player', face, target })).find((result) => result.ok);
      if (!chosen) { log['chispa sin resolver'] = 1; break; }
      log[`chispa ${face}`] = 1;
      state = chosen.state;
      continue;
    }
    const decision = state.pendingDecisions?.[0];
    if (!decision) break;
    if (decision.kind === 'scry' || decision.kind === 'discard') {
      const key = `${decision.owner === 'player' ? 'tu' : 'rival'}.escruta`;
      if (decision.kind === 'scry') log[key] = (log[key] ?? 0) + (decision.candidateIds?.length ?? decision.amount ?? 0);
      const next = settleHandChoices(state);
      if (next === state) break;
      state = next;
      continue;
    }
    // En fila o columna, la de la enemiga de enfrente.
    const option = [...decisionOptions(state, decision)].sort((a, b) => rank(a.pieceId) - rank(b.pieceId)
      || Number(b.axis === 'row' && b.index === 4) - Number(a.axis === 'row' && a.index === 4))[0];
    log[`elige ${decision.reason ?? decision.kind}`] = 1;
    const answer = applyAction(state, { type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, ...(option ?? { skip: true }) });
    if (!answer.ok) { log[`atascada: ${answer.error?.message}`] = 1; break; }
    state = answer.state;
  }
  return { state, log };
};
const run = (state: MatchState, action: GameAction, { met }: Flags): Run | undefined => {
  const result = applyAction(state, action);
  return result.ok ? settle(result.state, met ? 'cara' : 'cruz') : undefined;
};

const COSTS = { hechizo: 'cometa-arcano', unidad: 'oso-forestal', automata: 'titan-de-cuerda', estructura: 'bastion-marmoreo' };
const look = ({ state, log }: Run, self: string): Look => {
  const out: Look = { ...log };
  const put = (key: string, value: number): void => { if (value) out[key] = value; };
  for (const piece of state.board) {
    const id = PREFERENCE.includes(piece.instanceId) || piece.instanceId === 'muro2' ? piece.instanceId
      : piece.cardId.replace('muda-', '') === self ? 'yo' : /^(figurante|muro)-/.test(piece.cardId) ? 'nueva' : `ficha ${piece.cardId}`;
    put(`${id}.está`, 1);
    put(`${id}.vida`, piece.currentHealth);
    put(`${id}.tope`, piece.permanentHealthBonus ?? 0);
    put(`${id}.ataque`, currentAttack(state, piece));
    put(`${id}.firme`, piece.permanentAttackBonus ?? 0);
    if (CARD_BY_ID[piece.cardId]?.type === 'unit') put(`${id}.freno`, piece.movementModifier ?? 0);
    if (id === 'yo' && piece.owner === state.activePlayer) {
      put('yo.puede andar', getValidMoves(state, piece.instanceId).length ? 1 : 0);
      put('yo.puede atacar', getValidAttacks(state, piece.instanceId).pieceIds.length ? 1 : 0);
    }
    put(`${id}.x`, piece.position.x);
    put(`${id}.y`, piece.position.y);
    put(`${id}.movida`, piece.movedThisTurn ? 1 : 0);
    put(`${id}.atacó`, piece.attackedThisTurn ? 1 : 0);
    put(`${id}.gestas`, piece.gestaCount ?? 0);
    put(`${id}.huevos`, piece.nestEggs ?? 0);
    put(`${id}.cambia de bando`, piece.desertedFrom ? 1 : 0);
    for (const keyword of piece.grantedKeywords ?? []) put(`${id}.${keyword}`, 1);
    if (piece.grantedGuard) put(`${id}.guardia`, 1);
    if (piece.grantedFormation) put(`${id}.formación`, 1);
    if (piece.grantedPetardazo) put(`${id}.petardazo`, 1);
    if (piece.metamorphosed) put(`${id}.metamorfosis`, 1);
    for (const entry of piece.statuses) put(`${id}.${entry.kind}`, 'amount' in entry ? entry.amount : 'expiresOnTurn' in entry ? entry.expiresOnTurn - state.turn : 1);
  }
  for (const [who, name] of [['player', 'tu'], ['ai', 'rival']] as const) {
    const player = state.players[who];
    put(`${name}.nexo`, player.nexusHealth);
    put(`${name}.mano`, player.hand.length);
    put(`${name}.mazo`, player.deck.length);
    put(`${name}.descarte`, player.discard.length);
    put(`${name}.hybris`, player.hybris ?? 0);
    put(`${name}.sol`, player.sunCount ?? 0);
    put(`${name}.runo`, player.runo ?? 0);
    put(`${name}.trofeos`, player.trophies ?? 0);
    put(`${name}.infamia`, player.infamia ?? 0);
    put(`${name}.mandato`, state.mandate === who ? 1 : 0);
    put(`${name}.esencia`, player.resources.filter((entry) => !entry.exhausted).length);
    put(`${name}.estructuras en mano`, player.hand.filter((entry) => CARD_BY_ID[entry.cardId]?.type === 'structure').length);
    put(`${name}.coste de lo que vuelve`, player.hand.reduce((sum, entry) => sum + (entry.bonusHealth ? handCardCost(state, who, CARD_BY_ID[entry.cardId]!, entry).generic : 0), 0));
    put(`${name}.mejora en mano`, player.hand.reduce((sum, entry) => sum + (entry.bonusAttack ?? 0) * 100 + (entry.bonusHealth ?? 0), 0));
  }
  for (const [name, id] of Object.entries(COSTS)) put(`coste.${name}`, effectiveCost(state, 'player', CARD_BY_ID[id]!).generic);
  put('casillas abrasadas', state.tileEffects.length);
  put('casillas con Niebla', state.mist?.length ?? 0);
  put('Despojos', state.spoils?.length ?? 0);
  put('puertas abiertas', state.gates?.filter((gate) => gate.open).length ?? 0);
  put('puertas cerradas', state.gates?.filter((gate) => !gate.open).length ?? 0);
  put('bajo el agua', state.sunkenUnits?.length ?? 0);
  return out;
};

/** Lo que cambia de una mesa a la otra, dicho en corto: «cerca.vida -2, tu.nexo 3». */
const describe = (after: Look, base: Look): string => {
  const changes = new Map<string, number>();
  for (const key of new Set([...Object.keys(after), ...Object.keys(base)])) {
    const change = (after[key] ?? 0) - (base[key] ?? 0);
    if (change) changes.set(key, change);
  }
  const words: string[] = [];
  for (const [key, change] of changes) {
    if (!key.endsWith('.está')) continue;
    const id = key.slice(0, -5);
    const own = [...changes.keys()].filter((other) => other.startsWith(`${id}.`));
    words.push(change < 0 ? `${id} cae` : `${id} aparece con ${after[`${id}.ataque`] ?? 0}/${after[`${id}.vida`] ?? 0} en ${after[`${id}.x`] ?? 0},${after[`${id}.y`] ?? 0}`);
    for (const other of own) changes.delete(other);
  }
  return [...words, ...[...changes].map(([key, change]) => `${key} ${change > 0 ? '+' : ''}${change}`)].join(', ');
};

const DECK = ['oso-forestal', 'oso-forestal', 'bastion-marmoreo', ...Array.from({ length: 17 }, () => 'oso-forestal')];
const HAND = ['oso-forestal', 'oso-forestal'];

interface Setup {
  readonly self?: Partial<BoardPiece> | false; readonly row?: number; readonly turn?: PlayerId; readonly hand?: readonly string[]; readonly rivalHand?: readonly string[];
  readonly near?: number; readonly nearHealth?: number; readonly foe?: Partial<BoardPiece>; readonly foeCard?: string;
  readonly ally?: Partial<BoardPiece>; readonly allyCard?: string; readonly alone?: boolean; readonly far?: Partial<BoardPiece>;
}
/** El mismo cuadro para todas: tú, una aliada herida al lado, otra lejos y, enfrente, tres enemigas y su torre. */
const scene = (card: CardDefinition, id: string, { met, tide }: Flags, setup: Setup = {}): MatchState => {
  const { self = {}, row = 5, turn = 'player', hand = HAND, rivalHand = Array.from({ length: 6 }, () => 'oso-forestal'), near = 6, nearHealth = met ? 24 : 30,
    foe = {}, foeCard = 'figurante', ally = {}, alone = false, far = {} } = setup;
  const { faction } = card;
  const kin = met ? `figurante-${faction}` : 'figurante', full = (card.health ?? card.resistance ?? 1) + 30;
  const spent = met ? { movedThisTurn: true, attackedThisTurn: true } : {};
  const sick = met && faction === 'plaga' ? { statuses: [{ kind: 'infected' as const, infectorId: 'player' as const }] } : {};
  const number = (tide === 'low' ? 5 : 7) + (turn === 'ai' ? 1 : 0);
  // Donde cuentan las unidades juntas, el muro de al lado es una compañera más; donde hay puertas, una puerta cerrada.
  const flank = !met || faction === 'enanos' ? [] : faction === 'tercios' || faction === 'centauros'
    ? [man('muro', 'player', 4, 5, 0, 8, {}, kin)] : [man('muro', 'player', 4, 5, 0, 8, {}, `muro-${faction}`)];
  const legend = met && faction === 'alba' ? { gestaCount: 3, oathTo: 'aliada' } : {};
  // En mesa, una Chispa ya cayó de un lado o del otro: nunca de los dos.
  const spark = faction === 'goblins' ? { sparkFace: met ? 'cara' as const : 'cruz' as const } : {};
  return field({ faction, rival: faction === 'order' ? 'fury' : 'order', hand, deck: DECK,
    board: [
      ...(self ? [unit('yo', id, 'player', 3, row, { currentHealth: met ? Math.floor(full / 2) : full, permanentHealthBonus: 30, ...(met ? { nestEggs: 1 } : {}), ...legend, ...spark, ...self })] : []),
      man('aliada', 'player', 2, 5, 1, 9, { ...spent, ...(met && faction === 'alba' ? { gestaCount: 1 } : {}), ...ally }, setup.allyCard ?? kin), man('otra', 'player', 6, 6, 3, 30, {}, kin),
      man('cerca', 'ai', 3, 4, near, nearHealth, foe, foeCard),
      ...(alone ? [] : [man('lado', 'ai', 4, 4, 2, 20, sick), man('lejos', 'ai', 6, 2, 1, 12, { ...sick, ...far }), man('torre', 'ai', 1, 2, 0, 15, {}, 'figurante-muro')]),
      ...flank, ...(met ? [man('muro2', 'player', 7, 7, 0, 20, {}, `muro-${faction}`)] : []),
    ],
    player: { commanderId: 'nadie', nexusHealth: met ? 12 : 20, hybris: met ? 10 : 0, sunCount: met ? 6 : 0,
      ...(met ? { unitDiedThisTurn: true, unitsDiedThisTurn: 1, unitsDiedThisTurnLog: ['caida'], discard: [{ instanceId: 'caida', cardId: 'momia-funcionaria' }], sacrificesThisTurn: 1,
        challengedThisTurn: true, infectedEnemyDiedThisTurn: true, ...(faction === 'orcos' ? { trophies: 10 } : {}), ...(faction === 'kalevala' ? { runo: 10 } : {}), ...(faction === 'grillete' ? { infamia: 9 } : {}) } : {}) },
    ai: { commanderId: 'nadie', nexusHealth: 20, hand: rivalHand.map((cardId, index) => ({ instanceId: `rival-${index}`, cardId })),
      ...(turn === 'ai' ? { resources: (['marea', 'bestiario', 'olimpo'] as const).flatMap((essence) => Array.from({ length: 4 }, (_, index) => ({ instanceId: `suya-${essence}-${index}`, cardId: 'fuente-ignea', faction: essence, exhausted: false }))) } : {}) },
    state: { activePlayer: turn, turn: number, ...(met ? { mandate: 'player' as const } : {}),
      ...(met && faction === 'corsarios' ? { mist: [{ x: 3, y: 5 }, { x: 2, y: 5 }, { x: 3, y: 4 }].map((position) => ({ position, creator: 'player' as const })) } : {}),
      ...(met && faction === 'orcos' ? { spoils: [{ x: 3, y: 6 }, { x: 1, y: 6 }] } : {}),
      ...(met && faction === 'enanos' ? { gates: [{ id: 'puerta', owner: 'player' as const, position: { x: 4, y: 5 }, open: false }] } : {}) } });
};

const BASIC = { type: 'play-card', playerId: 'player', cardInstanceId: 'mano-0' } as const;
const THEIRS = { type: 'play-card', playerId: 'ai', cardInstanceId: 'rival-0' } as const;
const strike = (attackerId: string, defenderId: string, playerId: PlayerId = 'player'): GameAction => ({ type: 'attack-piece', playerId, attackerId, defenderId });
/** Se echa la carta a la mesa: las fichas junto a la aliada herida; los hechizos, sobre la primera ficha válida. */
const enter = (card: CardDefinition, id: string, flags: Flags, setup: Setup = {}, tweak: (state: MatchState) => MatchState = (state) => state): Run | undefined => {
  const state = tweak(scene(card, id, flags, { self: false, hand: [id, ...HAND], ...setup }));
  const base = { ...BASIC, ...(flags.met ? { offering: true } : {}) } as const;
  if (card.type !== 'instant') return run(state, { ...base, position: { x: 3, y: 5 } }, flags);
  const real = CARD_BY_ID[card.id]!, none = { ...base, target: { kind: 'none' as const } };
  if (!spellNeedsPiece(real)) return run(state, none, flags);
  const target = [...validSpellTargets(state, 'player', real)].sort((a, b) => rank(a.instanceId) - rank(b.instanceId))[0];
  return target && run(state, id === card.id ? { ...base, target: at(target.instanceId) } : none, flags);
};

type Play = (card: CardDefinition, id: string, flags: Flags) => Run | undefined;
/** Una situación: cómo está la mesa y qué se hace en ella. */
const when = (setup: Setup | ((card: CardDefinition, flags: Flags) => Setup), action: GameAction): Play => (card, id, flags) => card.type === 'instant' ? undefined
  : run(scene(card, id, flags, typeof setup === 'function' ? setup(card, flags) : setup), action, flags);
const asUnit = (play: Play): Play => (card, id, flags) => card.type === 'unit' ? play(card, id, flags) : undefined;
const PLUS = [...HAND];

const SCENARIOS: Record<string, Play> = {
  entra: (card, id, flags) => enter(card, id, flags),
  /** Lo mismo con casi todas a punto de caer: ahí se ven los «con N o menos de Vida». */
  'entra entre moribundas': (card, id, flags) => enter(card, id, flags, { nearHealth: 2, far: { currentHealth: 5 }, ally: { currentHealth: 3 } }),
  'entra con el favor en el otro lado': (card, id, flags) => card.faction === 'jade' && !flags.met ? enter(card, id, flags, {}, (state) => ({ ...state, mandate: 'ai' })) : undefined,
  'entra con la enemiga helada': (card, id, flags) => card.type === 'instant' ? enter(card, id, flags, { foe: { statuses: [{ kind: 'frozen', expiresOnTurn: 9 }] } }) : undefined,
  fin: when({}, { type: 'end-turn', playerId: 'player' }),
  'fin con la mano llena': when({ hand: Array.from({ length: 9 }, () => 'oso-forestal') }, { type: 'end-turn', playerId: 'player' }),
  comienzo: when({ turn: 'ai' }, { type: 'end-turn', playerId: 'ai' }),
  ataca: asUnit(when((_, { met }) => ({ near: met ? 12 : 0 }), strike('yo', 'cerca'))),
  mata: asUnit(when({ nearHealth: 1 }, strike('yo', 'cerca'))),
  asalta: asUnit(when({ foeCard: 'figurante-muro', near: 0, nearHealth: 20 }, strike('yo', 'cerca'))),
  'acorrala a una sola': asUnit(when({ alone: true, near: 0 }, strike('yo', 'cerca'))),
  'tira de lejos': asUnit(when({ near: 0, foe: { position: { x: 3, y: 3 } } }, strike('yo', 'cerca'))),
  'carga y ataca': asUnit((card, id, flags) => {
    const moved = applyAction(scene(card, id, flags, { row: 6, near: 0, foe: { position: { x: 3, y: 3 } }, ally: { position: { x: 1, y: 5 } } }), { type: 'move', playerId: 'player', pieceId: 'yo', to: { x: 3, y: 4 } });
    return moved.ok ? run(moved.state, strike('yo', 'cerca'), flags) : undefined;
  }),
  sufre: when({ turn: 'ai' }, strike('cerca', 'yo', 'ai')),
  muere: when({ turn: 'ai', self: { currentHealth: 1 } }, strike('cerca', 'yo', 'ai')),
  nexo: asUnit(when({ row: 0 }, { type: 'attack-nexus', playerId: 'player', attackerId: 'yo' })),
  refuerzo: when(({ faction }) => ({ hand: [`figurante-${faction}`, ...PLUS] }), { ...BASIC, position: { x: 3, y: 6 } }),
  'se alza un muro': when({ hand: ['figurante-muro', ...PLUS] }, { ...BASIC, position: { x: 3, y: 6 } }),
  'baja una aliada atacando': when({ ally: { currentHealth: 1, position: { x: 2, y: 4 }, attackedThisTurn: false } }, strike('aliada', 'cerca')),
  'baja una aliada al lado': when({ turn: 'ai', ally: { currentHealth: 1 }, foe: { position: { x: 2, y: 4 } } }, strike('cerca', 'aliada', 'ai')),
  'baja una con Renacer': when({ turn: 'ai', allyCard: 'escarabajo-de-las-tres-mudas', ally: { currentHealth: 1 }, foe: { position: { x: 2, y: 4 } } }, strike('cerca', 'aliada', 'ai')),
  'avanza una aliada': when({ ally: { movedThisTurn: false } }, { type: 'move', playerId: 'player', pieceId: 'aliada', to: { x: 2, y: 4 } }),
  'tira una aliada': when({ near: 0, allyCard: 'figurante-lejano', ally: { attackedThisTurn: false, position: { x: 3, y: 6 } }, foe: { position: { x: 3, y: 3 } }, self: { position: { x: 5, y: 6 } } }, strike('aliada', 'cerca')),
  hechizo: when({ hand: ['figurante-hechizo', ...PLUS] }, { ...BASIC, target: at('cerca') }),
  'pagas una Ofrenda': when({ hand: ['plegaria-al-sol', ...PLUS] }, { ...BASIC, offering: true, target: at('cerca') }),
  'sacrificas a otra': when({ hand: ['corazon-ofrecido', ...PLUS] }, { ...BASIC, target: { kind: 'none' as const } }),
  sacrificada: when({ self: { currentHealth: 1 }, hand: ['corazon-ofrecido', ...PLUS] }, { ...BASIC, target: { kind: 'none' as const } }),
  'se acerca una enemiga': when({ turn: 'ai', foe: { position: { x: 3, y: 3 } } }, { type: 'move', playerId: 'ai', pieceId: 'cerca', to: { x: 3, y: 4 } }),
  'cae la torre': when({ foeCard: 'figurante-muro', near: 0, nearHealth: 1, foe: { position: { x: 2, y: 4 } }, ally: { attackedThisTurn: false } }, strike('aliada', 'cerca')),
  'cae una infectada': when({ near: 0, nearHealth: 1, foe: { position: { x: 2, y: 4 }, statuses: [{ kind: 'infected', infectorId: 'player' }] }, ally: { attackedThisTurn: false } }, strike('aliada', 'cerca')),
  'la empujan': when({ turn: 'ai', rivalHand: ['resaca-subita', ...HAND] }, { ...THEIRS, target: at('yo') }),
  'la aturden': when({ turn: 'ai', rivalHand: ['aullido-que-paraliza', ...HAND] }, { ...THEIRS, target: at('yo') }),
  'hielan a su vecina': when({ turn: 'ai', rivalHand: ['laberinto', ...HAND] }, { ...THEIRS, target: at('aliada') }),
};
const SHADES: readonly (readonly [string, Flags])[] = [['', { met: false, tide: 'low' }], ['+', { met: true, tide: 'low' }], ['~', { met: true, tide: 'high' }]];

/** Todo lo que hace una carta, agrupado por lo que pasa: «entra, entra+ → tu.nexo +2». El «+» es con las condiciones cumplidas; «~», además, en Pleamar. */
export const readCard = (card: CardDefinition): readonly string[] => {
  const seen = new Map<string, string[]>();
  const note = (text: string, name: string) => seen.set(text, [...(seen.get(text) ?? []), name]);
  for (const [name, play] of Object.entries(SCENARIOS)) for (const [mark, flags] of SHADES) {
    if (mark === '~' && card.faction !== 'marea') continue;
    const real = play(card, card.id, flags), mute = play(card, `muda-${card.id}`, flags);
    if (real && mute) {
      const text = describe(look(real, card.id), look(mute, card.id));
      if (text) note(text, name + mark);
    } else if (real || mute) note(real ? 'solo se puede gracias a su texto' : 'su texto lo impide', name + mark);
  }
  return [...seen].map(([text, names]) => `${names.join(', ')} → ${text}`);
};

export const readable = (faction: FactionId): readonly CardDefinition[] => CARDS.filter((card) => card.faction === faction && card.type !== 'mana' && card.effects.length > 0);
/** El informe del pueblo y, aparte, las que no enseñan nada en ninguna de estas situaciones. */
export const readFaction = (faction: FactionId): { readonly report: string; readonly silent: readonly string[] } => {
  const read = readable(faction).map((card) => ({ card, lines: readCard(card) }));
  return {
    report: read.map(({ card, lines }) => [`${card.name} · ${card.type === 'unit' ? `${card.attack}/${card.health}` : card.type === 'structure' ? `estructura ${card.resistance}` : 'hechizo'}`,
      `  «${card.rules}»`, ...lines.map((line) => `  ${line}`)].join('\n')).join('\n\n') + '\n',
    silent: read.filter(({ lines }) => lines.length === 0).map(({ card }) => card.id),
  };
};

const TESTS = Object.values(import.meta.glob<string>('./*.test.ts', { query: '?raw', import: 'default', eager: true })).join('\n');
/** Las que callan aquí tienen que hablar en su propia prueba: si nadie las nombra, puede que no hagan nada (les pasó a nueve). */
export const untested = (ids: readonly string[]): readonly string[] => ids.filter((id) => !TESTS.includes(`'${id}'`) && !TESTS.includes(`"${id}"`));
