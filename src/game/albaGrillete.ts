import { growForever, healthOverPrinted, speaksAs } from './pieceText';
import type { BoardPiece, CardDefinition, MatchState, PlayerId, Position } from './types';

export const MAX_GESTA = 3;
export const MAX_INFAMIA = 9;
export const BOUNTY_INFAMIA_THRESHOLD = 6;

const adjacent = (a: Position, b: Position): boolean =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

export const isAlbaChampion = (card: CardDefinition | undefined): boolean =>
  Boolean(card && card.faction === 'alba' && card.type === 'unit' && card.subtype === 'Campeón');

export const isLegend = (piece: BoardPiece): boolean => (piece.gestaCount ?? 0) >= MAX_GESTA;

export const isOathActive = (
  protector: BoardPiece,
  board: readonly BoardPiece[],
): BoardPiece | undefined => {
  if (!protector.oathTo) return undefined;
  const ward = board.find((entry) => entry.instanceId === protector.oathTo && entry.owner === protector.owner);
  if (!ward || !adjacent(protector.position, ward.position)) return undefined;
  return ward;
};

/** Devuelve el Campeón aliado adyacente que juró proteger a `target` (si sigue adyacente). */
export const oathProtectorFor = (
  target: BoardPiece,
  board: readonly BoardPiece[],
): BoardPiece | undefined =>
  board.find((piece) =>
    piece.owner === target.owner
    && piece.instanceId !== target.instanceId
    && piece.oathTo === target.instanceId
    && adjacent(piece.position, target.position),
  );

/** True si `piece` está protegida por un Juramento activo o sostiene uno. */
export const isUnderOath = (piece: BoardPiece, board: readonly BoardPiece[]): boolean =>
  Boolean(oathProtectorFor(piece, board) || isOathActive(piece, board));

/** True si la pieza cuenta como unidad Proscrita del bando `owner`. */
export const isProscritoPiece = (
  piece: BoardPiece,
  owner: PlayerId,
  cardById: Readonly<Record<string, CardDefinition>>,
): boolean => {
  if (piece.owner !== owner) return false;
  const card = cardById[piece.cardId];
  if (!card || card.type !== 'unit') return false;
  return card.faction === 'grillete' || piece.desertedFrom !== undefined;
};

export const totalCardCost = (card: CardDefinition): number =>
  card.cost.generic + Object.values(card.cost.colored).reduce((sum, n) => sum + (n ?? 0), 0);

/**
 * Concede +1 Gesta a un Campeón (máximo 1 por turno salvo `ignoreTurnLimit`,
 * techo 3). Al llegar a 3 se vuelve Leyenda y recibe +1/+1 permanente.
 */
export const awardGesta = (
  piece: BoardPiece,
  turn: number,
  cardById: Readonly<Record<string, CardDefinition>>,
  ignoreTurnLimit = false,
): { readonly piece: BoardPiece; readonly becameLegend: boolean; readonly gained: boolean } => {
  const card = cardById[piece.cardId];
  if (!isAlbaChampion(card)) return { piece, becameLegend: false, gained: false };
  const current = piece.gestaCount ?? 0;
  if (current >= MAX_GESTA) return { piece, becameLegend: false, gained: false };
  if (!ignoreTurnLimit && piece.gestaTurn === turn) return { piece, becameLegend: false, gained: false };
  const nextCount = Math.min(MAX_GESTA, current + 1);
  const becameLegend = current < MAX_GESTA && nextCount >= MAX_GESTA;
  const nextPiece: BoardPiece = { ...(becameLegend ? growForever(piece, 1) : piece), gestaCount: nextCount, gestaTurn: turn };
  return { piece: nextPiece, becameLegend, gained: true };
};

/** Suma Infamia al jugador (techo 9). */
export const addInfamia = (state: MatchState, owner: PlayerId, delta: number): MatchState => {
  if (delta <= 0) return state;
  const player = state.players[owner];
  const current = player.infamia ?? 0;
  const next = Math.min(MAX_INFAMIA, current + delta);
  if (next === current) return state;
  return {
    ...state,
    players: {
      ...state.players,
      [owner]: { ...player, infamia: next },
    },
  };
};

/** Peso de una unidad Proscrita para el requisito de Deserción. */
export const deserterWeight = (piece: BoardPiece): number =>
  speaksAs(piece, 'el-sargento-que-huyo') ? 2 : 1;

/** Busca la mejor candidata enemiga para Deserción al final del turno de `owner`. */
export const findDesertionTarget = (
  state: MatchState,
  owner: PlayerId,
  cardById: Readonly<Record<string, CardDefinition>>,
  ignoreAdjacency = false,
): BoardPiece | undefined => {
  const rival: PlayerId = owner === 'player' ? 'ai' : 'player';
  const player = state.players[owner];
  const required = player.rumorMotinTurn === state.turn ? 1 : 2;
  const proscritos = state.board.filter((p) => isProscritoPiece(p, owner, cardById));

  const candidates = state.board.filter((target) => {
    if (target.owner !== rival) return false;
    const card = cardById[target.cardId];
    if (!card || card.type !== 'unit') return false;
    if (totalCardCost(card) > 4) return false;
    // Con las auras de Vida incluidas: sin ellas, una unidad en Formación
    // herida pasaba por sana y no desertaba nunca.
    if (target.currentHealth >= (card.health ?? 0) + healthOverPrinted(target)) return false;
    // Las unidades juradas de Campeones del Alba no pueden desertar.
    if (isUnderOath(target, state.board)) return false;
    if (ignoreAdjacency) return true;
    const weight = proscritos
      .filter((ally) => adjacent(ally.position, target.position))
      .reduce((sum, ally) => sum + deserterWeight(ally), 0);
    return weight >= required;
  });

  if (candidates.length === 0) return undefined;
  return [...candidates].sort((a, b) => {
    const ca = cardById[a.cardId]!;
    const cb = cardById[b.cardId]!;
    return totalCardCost(cb) - totalCardCost(ca) || (cb.attack ?? 0) - (ca.attack ?? 0);
  })[0];
};

/** ¿Lleva Juramento? Los Campeones lo traen de serie; a los demás se lo da «Juramento Solemne». */
export const carriesOath = (piece: BoardPiece, card: CardDefinition | undefined): boolean =>
  isAlbaChampion(card) || piece.oathTo !== undefined;

/**
 * Bonos continuos de ataque de Campeones del Alba y Proscritos del Grillete.
 * `guards` dice si una ficha tiene Guardia ahora mismo (propia o prestada); lo
 * sabe el motor, no la carta impresa.
 */
export const albaGrilleteAttackBonus = (
  state: MatchState,
  attacker: BoardPiece,
  card: CardDefinition,
  defender: BoardPiece | undefined,
  cardById: Readonly<Record<string, CardDefinition>>,
  guards: (piece: BoardPiece) => boolean,
): number => {
  const nearby = state.board.filter((piece) => adjacent(piece.position, attacker.position));
  const mine = nearby.filter((piece) => piece.owner === attacker.owner);
  const foes = nearby.filter((piece) => piece.owner !== attacker.owner);
  let bonus = 0;
  if (isAlbaChampion(card)) bonus += mine.filter((ally) => speaksAs(ally, 'escudero-del-alba')).length;
  if (speaksAs(attacker, 'kyros-el-que-salio-del-laberinto') && isLegend(attacker)) bonus += 1;
  if (speaksAs(attacker, 'torvi-la-que-abrio-la-montana') && defender && cardById[defender.cardId]?.type === 'structure') bonus += 2;
  if (speaksAs(attacker, 'ghul-mak-el-desertor-de-la-horda') && (state.players[attacker.owner].infamia ?? 0) >= 6) bonus += 1;
  if (speaksAs(attacker, 'sir-edmar-el-perjuro')
    && foes.some((foe) => cardById[foe.cardId]?.type === 'unit' && (guards(foe) || foe.statuses.some((status) => status.kind === 'shielded')))) bonus += 2;
  bonus += mine.filter((ally) => speaksAs(ally, 'hjordis-portadora-del-fuego-de-invierno') && isLegend(ally)).length;
  bonus -= foes.filter((foe) => speaksAs(foe, 'el-sin-cuernos') || speaksAs(foe, 'horca-del-cruce')).length;
  return bonus;
};
