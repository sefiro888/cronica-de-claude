import { COMMANDER_BY_ID } from './decks';
import type { MatchState, PlayerId } from './types';

/** Cada cuántos turnos cae la noche. */
export const MOON_CYCLE = 6;
/** Vida que recupera el Nexo de quien vela la noche sin ser Licántropo. */
export const BONFIRE_HEAL = 2;

export const isLycanSide = (state: MatchState, owner: PlayerId): boolean =>
  COMMANDER_BY_ID[state.players[owner].commanderId]?.faction === 'licantropos';

/**
 * I7 · La Luna llena solo existe si juega algún Licántropo (lo pidió así el
 * propietario). Se calcula con el turno y no se guarda: una partida a medias
 * la tiene sin convertir nada.
 */
export const hasMoon = (state: MatchState): boolean => isLycanSide(state, 'player') || isLycanSide(state, 'ai');

/**
 * La noche dura dos turnos, uno de cada bando: con uno solo, el turno 6, 12 y
 * 18 son siempre del que juega segundo y la luna habría sido solo suya.
 */
export const isFullMoon = (state: MatchState): boolean =>
  hasMoon(state) && state.turn >= MOON_CYCLE && state.turn % MOON_CYCLE < 2;

/** El turno exacto en que cae la noche: entonces cambian las unidades de los dos bandos. */
export const isNightfall = (state: MatchState): boolean => isFullMoon(state) && state.turn % MOON_CYCLE === 0;

/** Turnos que faltan para la próxima noche; 0 si ya ha caído. */
export const turnsToMoon = (state: MatchState): number => (isFullMoon(state) ? 0 : MOON_CYCLE - state.turn % MOON_CYCLE);
