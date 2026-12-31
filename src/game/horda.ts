import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { textActive } from './pieceText';
import type { BoardPiece, CardDefinition, MatchState, PlayerId, Position } from './types';

const samePosition = (a: Position, b: Position): boolean => a.x === b.x && a.y === b.y;

/** La IA solo debe perseguir restos si esta unidad realmente puede devorarlos. */
export const spoilsMoveValue = (
  state: MatchState,
  card: Pick<CardDefinition, 'id' | 'type' | 'subtype'> | undefined,
  destination: Position,
): number => {
  if (card?.type !== 'unit' || card.subtype !== 'Orco') return 0;
  if (!(state.spoils ?? []).some((position) => samePosition(position, destination))) return 0;
  return card.id === 'cachorro-de-la-horda' ? 2 : 1;
};

/** Los bonos virtuales modifican la lectura de umbrales, nunca la reserva gastable. */
export const trophyThresholds = (trophies: number, virtualBonus = 0): number => {
  const total = Math.max(0, trophies + virtualBonus);
  return [3, 6, 10].filter((threshold) => total >= threshold).length;
};

export const hordeThresholdCount = (state: MatchState, owner: PlayerId): number => {
  const virtual = state.board.filter((piece) => piece.owner === owner && textActive(piece)).reduce((sum, piece) => {
    const standard = CARD_BY_ID[piece.cardId]?.effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-virtual-trophies');
    return sum + (standard?.kind === 'passive' ? standard.value ?? 2 : 0);
  }, 0);
  return trophyThresholds(state.players[owner].trophies ?? 0, virtual);
};

/** El tambor acompaña solo a unidades aliadas ortogonales y cesa al silenciarlo. */
const adjacentDrummers = (state: MatchState, piece: BoardPiece): BoardPiece[] => {
  if (CARD_BY_ID[piece.cardId]?.type !== 'unit') return [];
  return state.board.filter((ally) => ally.owner === piece.owner && ally.instanceId !== piece.instanceId
    && textActive(ally)
    && Math.abs(ally.position.x - piece.position.x) + Math.abs(ally.position.y - piece.position.y) === 1
    && CARD_BY_ID[ally.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-drummer-aura'));
};

/** Los tambores de campamento refuerzan exclusivamente a los Orcos de su bando. */
const hordeCampDrums = (state: MatchState, piece: BoardPiece): number => {
  const card = CARD_BY_ID[piece.cardId];
  if (card?.type !== 'unit' || card.subtype !== 'Orco') return 0;
  return state.board.filter((source) => source.owner === piece.owner
    && textActive(source)
    && CARD_BY_ID[source.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-camp-drum')).length;
};

export const hordeDrummerImpulse = (state: MatchState, piece: BoardPiece): boolean =>
  (adjacentDrummers(state, piece).length > 0 || hordeCampDrums(state, piece) > 0)
  && hordeThresholdCount(state, piece.owner) >= 2;

/** El Grito de guerra vale para toda unidad suya este turno, sea del pueblo que sea. */
export const warCryBonus = (state: MatchState, piece: BoardPiece): number => {
  const player = state.players[piece.owner];
  return player.hordeWarCryTurn === state.turn && CARD_BY_ID[piece.cardId]?.type === 'unit' ? player.hordeWarCryBonus ?? 0 : 0;
};

/** Bonos continuos visibles; no incluye modificadores que solo existen al atacar. */
export const hordeContinuousAttackBonus = (state: MatchState, piece: BoardPiece): number => {
  const aura = adjacentDrummers(state, piece).length + warCryBonus(state, piece);
  const effects = !textActive(piece) ? [] : CARD_BY_ID[piece.cardId]?.effects ?? [];
  const attack = effects.find((effect) => effect.kind === 'passive' && effect.id === 'horde-threshold-attack');
  const scaling = effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-threshold-scaling');
  const campDrums = hordeCampDrums(state, piece);
  if (!attack && !scaling && campDrums === 0) return aura;
  const thresholds = hordeThresholdCount(state, piece.owner);
  return aura + (thresholds >= 1 ? campDrums : 0)
    + (attack?.kind === 'passive' && thresholds >= 1 ? attack.value ?? 1 : 0) + (scaling ? thresholds : 0);
};

/** Los trofeos virtuales nunca pueden pagarse; fallar no modifica el estado. */
export const spendTrophies = (state: MatchState, owner: PlayerId, amount: number): MatchState | undefined => {
  if (!Number.isSafeInteger(amount) || amount < 0) return undefined;
  const player = state.players[owner];
  const available = player.trophies ?? 0;
  if (available < amount) return undefined;
  return {
    ...state,
    players: { ...state.players, [owner]: { ...player, trophies: available - amount } },
  };
};

/** Quienes llevan la cuenta: sin uno de ellos al frente, la Horda no gana Trofeos. */
const HORDE_COMMANDERS: ReadonlySet<string> = new Set(['ghorak-el-que-cuenta-cascos', 'ghorza-memoria-de-la-pila']);
export const isHordeCommander = (commanderId: string): boolean => HORDE_COMMANDERS.has(commanderId);

/** Registra una muerte exactamente una vez; quien llama debe haber retirado ya la unidad. */
export const registerHordeUnitDeath = (
  state: MatchState,
  victim: Pick<BoardPiece, 'owner' | 'position'>,
  hordePlayers: readonly PlayerId[],
): MatchState => {
  if (hordePlayers.length === 0) return state;
  const players = { ...state.players };
  for (const id of new Set(hordePlayers)) {
    const player = players[id];
    const ghorakBonus = player.commanderId === 'ghorak-el-que-cuenta-cascos'
      && victim.owner !== id && player.ghorakEnemyDeathTurn !== state.turn;
    players[id] = {
      ...player,
      trophies: (player.trophies ?? 0) + (player.hordeDoubleTrophiesTurn === state.turn ? 2 : 1) + (ghorakBonus ? 1 : 0),
      ...(ghorakBonus ? { ghorakEnemyDeathTurn: state.turn } : {}),
    };
  }
  const spoils = state.spoils ?? [];
  return {
    ...state, players,
    spoils: spoils.some((position) => samePosition(position, victim.position))
      ? spoils : [...spoils, victim.position],
  };
};

const consumeSpoilsAt = (state: MatchState, pieceId: string, target: Position, bonus: number): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece || !(state.spoils ?? []).some((position) => samePosition(position, target))) return state;
  return {
    ...state,
    spoils: (state.spoils ?? []).filter((position) => !samePosition(position, target)),
    board: state.board.map((candidate) => candidate.instanceId !== pieceId ? candidate : {
      ...candidate,
      attackModifier: candidate.attackModifier + bonus,
      currentHealth: candidate.currentHealth + bonus,
      permanentAttackBonus: (candidate.permanentAttackBonus ?? 0) + bonus,
      permanentHealthBonus: (candidate.permanentHealthBonus ?? 0) + bonus,
    }),
  };
};

/** Devora una marca al entrar; solo debe llamarse para una unidad Orco. */
export const consumeSpoils = (state: MatchState, pieceId: string, bonus = 1): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  return piece ? consumeSpoilsAt(state, pieceId, piece.position, bonus) : state;
};

/** El Comedor también recoge los restos ortogonales que se crean cerca de él. */
export const consumeAdjacentSpoils = (state: MatchState, pieceId: string): MatchState => {
  const piece = state.board.find((candidate) => candidate.instanceId === pieceId);
  if (!piece) return state;
  const adjacent = (state.spoils ?? []).filter((position) => Math.abs(position.x - piece.position.x) + Math.abs(position.y - piece.position.y) === 1);
  return adjacent.reduce((next, position) => consumeSpoilsAt(next, pieceId, position, 1), state);
};

/** Solo la llegada de una unidad Orco activa Despojos, también si la desplazan. */
export const consumeSpoilsOnArrival = (
  state: MatchState,
  pieceId: string,
  card: CardDefinition | undefined,
): MatchState => {
  if (card?.type !== 'unit' || card.subtype !== 'Orco') return state;
  const next = consumeSpoils(state, pieceId, card.id === 'cachorro-de-la-horda' ? 2 : 1);
  const arrived = next.board.find((piece) => piece.instanceId === pieceId);
  return (!arrived || textActive(arrived)) && card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'horde-devour-adjacent')
    ? consumeAdjacentSpoils(next, pieceId) : next;
};
