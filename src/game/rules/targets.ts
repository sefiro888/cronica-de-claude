/** A qué puede apuntar cada carta. */
import { isAlbaChampion, isLegend, totalCardCost } from '../albaGrillete';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../battleCards';
import { BOARD_SIZE } from '../board';
import { isCommander } from '../commanderTrial';
import { hasGuard, pieceDefinition } from '../pieceRules';
import { textActive } from '../pieceText';
import type { BoardPiece, CardDefinition, MatchState, PlayerId, SpellTarget } from '../types';
import { distance, requireTargetPiece } from './base';
import { alliesBeside, inMist, mostRenowned, spellImmune } from './status';
import { commanderForbiddenTarget } from './reach';

/** Hechizos de Alba y Grillete que señalan a una unidad propia… */
const ALLY_AIMED: ReadonlySet<string> = new Set(['alba-gesta', 'alba-oath', 'alba-swap-guard', 'alba-bounce-draw', 'grillete-no-honor']);

/** …y a una enemiga. */
const ENEMY_AIMED: ReadonlySet<string> = new Set(['alba-gesta-strike', 'grillete-execute', 'grillete-bribe', 'grillete-backstab', 'grillete-mark']);

/**
 * Si un hechizo necesita señalar una ficha del tablero para resolverse.
 *
 * Fuente única de verdad: antes `ai.ts` y `battleHints.ts` mantenían cada uno
 * su propia copia de esta lista a mano, y se desincronizaron — a Maldición
 * Sombra (`curse-drain-health`) se le añadió aquí el requisito de objetivo
 * pero nunca se propagó a esas dos copias. La IA intentaba lanzarla sin
 * objetivo, el motor la rechazaba, y como seguía siendo su mejor jugada cada
 * turno, la repetía indefinidamente turno tras turno sin que la partida
 * avanzara nunca — un jugador humano con esa carta se topaba con el mismo
 * rechazo al intentar «Resolver carta» directamente, porque la interfaz
 * tampoco sabía que hacía falta apuntar.
 */
export const spellNeedsPiece = (card: CardDefinition): boolean =>
  !card.effects.some((effect) => effect.kind === 'spark') && card.effects.some(
    (effect) =>
      effect.kind === 'damage' || effect.kind === 'lycan-form-target' ||
      effect.kind === 'sink' ||
      effect.kind === 'freeze' ||
      effect.kind === 'scorch' ||
      effect.kind === 'refresh-move' ||
      effect.kind === 'refresh-attack' ||
      effect.kind === 'stun' ||
      effect.kind === 'push-target' ||
      effect.kind === 'grant-keyword' ||
      effect.kind === 'grant-formation' || effect.kind === 'heal-unit' || effect.kind === 'silence-unit' || effect.kind === 'mine-structure' ||
      ALLY_AIMED.has(effect.kind) || ENEMY_AIMED.has(effect.kind) ||
      (effect.kind === 'passive' && (effect.id === 'curse-drain-health' || effect.id === 'infect-target')) ||
      (effect.kind === 'passive' && effect.id === 'target-attack-until-end') ||
      (effect.kind === 'passive' && (effect.id === 'mycelium-canto' || effect.id === 'mycelium-link')) ||
      (effect.kind === 'passive' && ['corsair-boarding', 'corsair-signal', 'corsair-escape', 'dwarf-open-gates-move', 'dwarf-safe-path', 'dwarf-oath', 'repair-target-structure', 'target-move-until-end', 'ally-reposition', 'grant-retreat-turn', 'slow-target', 'horde-sacrifice-buff-orcs'].includes(effect.id)) ||
      (effect.kind === 'passive' && effect.id === 'target-permanent-buff') ||
      (effect.kind === 'passive' && (effect.id === 'target-shield' || effect.id === 'target-petardazo')) ||
      (effect.kind === 'passive' && effect.id === 'sacrifice-return-buffed') ||
      (effect.kind === 'passive' && ['colosos-hide', 'colosos-pack-hunt', 'colosos-amber-lock', 'colosos-edge-kill', 'colosos-sacrifice-buff'].includes(effect.id)),
  );

const albaGrilleteRejection = (state: MatchState, playerId: PlayerId, card: CardDefinition, piece: BoardPiece): string | undefined => {
  const definition = pieceDefinition(piece);
  const isAlly = piece.owner === playerId && definition?.type === 'unit';
  const isEnemy = piece.owner !== playerId && definition?.type === 'unit';
  for (const effect of card.effects) {
    if (ALLY_AIMED.has(effect.kind) && !isAlly) return effect.kind === 'alba-gesta' ? 'Selecciona un Campeón aliado.' : 'Selecciona una unidad aliada.';
    if (ENEMY_AIMED.has(effect.kind) && !isEnemy) return 'Selecciona una unidad enemiga.';
    if (effect.kind === 'alba-gesta') {
      if (!isAlbaChampion(definition)) return 'Solo un Campeón del Alba puede ganar Gestas.';
      if (isLegend(piece)) return 'Ese Campeón ya es una Leyenda.';
      if (piece.gestaTurn === state.turn) return 'Ese Campeón ya ha ganado su Gesta de este turno.';
    }
    if ((effect.kind === 'alba-oath' || effect.kind === 'alba-swap-guard') && !alliesBeside(state, piece).length) return 'Necesita otra unidad aliada adyacente.';
    if (effect.kind === 'alba-gesta-strike' && !mostRenowned(state, playerId)?.attack) return 'Necesitas un Campeón con Ataque.';
    if (effect.kind === 'grillete-execute' && piece.currentHealth > effect.maxHealth) return `Solo destruye unidades con ${effect.maxHealth} de Vida o menos.`;
    if (effect.kind === 'grillete-bribe' && totalCardCost(CARD_BY_ID[piece.cardId]!) > effect.maxCost) return `Solo tienta a unidades de coste ${effect.maxCost} o menos.`;
    if (effect.kind === 'grillete-backstab' && hasGuard(state, piece)) return 'No vale contra unidades con Guardia.';
  }
  return undefined;
};

/**
 * Por qué un objetivo concreto no sirve para esta carta, en el mismo texto
 * que se muestra si se intenta jugar de todos modos — antes el rechazo era
 * siempre "El hechizo necesita un objetivo válido", sin decir cuál era la
 * regla incumplida (¿enemigo? ¿poca Vida? ¿solo unidades?). `undefined` si el
 * objetivo SÍ es válido.
 */
export const cardTargetRejectionReason = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
  target: SpellTarget | undefined,
): string | undefined => {
  if (!spellNeedsPiece(card)) return undefined;
  const piece = requireTargetPiece(state, target);
  if (!piece) return 'Selecciona una ficha del tablero como objetivo.';
  if (card.effects.some((effect) => effect.kind === 'lycan-form-target')
    && (piece.owner !== playerId || !pieceDefinition(piece)?.beastForm || !textActive(piece))) return 'Selecciona una unidad aliada con Transformación activa.';
  if (card.effects.some((effect) => effect.kind === 'damage' && effect.unitsOnly) && pieceDefinition(piece)?.type !== 'unit') return 'Selecciona una unidad enemiga, no una estructura.';
  if (isCommander(piece) && commanderForbiddenTarget(card)) return 'El comandante no se puede destruir, sacrificar, copiar, hundir ni cambiar de dueño o de carta.';
  if (card.faction === 'colosos') {
    if (card.id === 'bajo-los-helechos' && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Selecciona una unidad aliada.';
    // Por lo que hace y no por su nombre: «Cazadores tras la Niebla» caza igual que «La Caza en Manada» y se había quedado fuera.
    if (card.effects.some((effect) => effect.kind === 'passive' && ['colosos-pack-hunt', 'colosos-amber-lock', 'colosos-edge-kill'].includes(effect.id))
      && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Selecciona una unidad enemiga.';
    if (card.id === 'el-mosasaurio-emerge' && ![0, BOARD_SIZE - 1].includes(piece.position.x)
      && ![0, BOARD_SIZE - 1].includes(piece.position.y)) return 'El objetivo debe estar en una casilla del borde.';
    if (card.id === 'la-ley-del-mas-grande' && (piece.owner !== playerId
      || !pieceDefinition(piece)?.effects.some((effect) => effect.kind === 'passive' && effect.id === 'colosos-predation')
      || !state.board.some((ally) => ally.owner === playerId && ally.instanceId !== piece.instanceId
        && pieceDefinition(ally)?.type === 'unit' && distance(ally.position, piece.position) === 1))) return 'Selecciona un Superdepredador junto a otra unidad aliada.';
  }
  if (card.effects.some((effect) => effect.kind === 'grant-formation' || effect.kind === 'heal-unit') && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Selecciona una unidad aliada.';
  if (card.effects.some((effect) => effect.kind === 'silence-unit') && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Selecciona una unidad enemiga.';
  if (card.effects.some((effect) => effect.kind === 'mine-structure') && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'structure')) return 'Selecciona una estructura enemiga.';
  if (piece.owner !== playerId && card.type === 'instant' && spellImmune(piece)) {
    return 'Esta unidad no puede ser objetivo de hechizos enemigos.';
  }
  const oathRejection = albaGrilleteRejection(state, playerId, card, piece);
  if (oathRejection) return oathRejection;
  const pushes = card.effects.some((effect) => effect.kind === 'push-target');
  const sinks = card.effects.some((effect) => effect.kind === 'sink');
  if (sinks && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad enemiga.';
  }
  if (pushes && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad enemiga.';
  }
  // «Una unidad enemiga» ilumina solo enemigas: congelar admitía cualquiera y un clic de más dejaba quieta a una tuya.
  if (piece.owner === playerId && card.effects.some((effect) => (effect.kind === 'damage' || effect.kind === 'freeze') && effect.target === 'enemy-piece')) {
    return 'Solo puede apuntar a una ficha enemiga.';
  }
  if ((card.id === 'lluvia-ceniza' || card.effects.some((effect) => effect.kind === 'freeze')) && pieceDefinition(piece)?.type !== 'unit') {
    return 'Solo puede apuntar a una unidad, no a una estructura.';
  }
  // Juicio Divino: solo puede destruir unidades enemigas con 2 Vida o menos.
  if (card.id === 'juicio-divino' && piece.currentHealth > 2) {
    return 'Solo puede destruir una unidad enemiga con 2 Vida o menos.';
  }
  // Hilo de las Moiras: solo puede destruir unidades enemigas con 5 Vida o menos.
  if (card.id === 'hilo-de-las-moiras' && piece.currentHealth > 5) {
    return 'Solo puede destruir una unidad enemiga con 5 Vida o menos.';
  }
  // Presa Debilitada (Bestiario): mismo patrón, mismo tope.
  if (card.id === 'presa-debilitada' && piece.currentHealth > 5) {
    return 'Solo puede destruir una unidad enemiga con 5 Vida o menos.';
  }
  // Último Aliento (Plaga): solo puede apuntar a una unidad enemiga ya Infectada.
  if (card.id === 'ultimo-aliento' && !piece.statuses.some((status) => status.kind === 'infected')) {
    return 'Solo puede destruir una unidad enemiga ya Infectada.';
  }
  // Infectar sin daño previo (Marca sobre Piedra Húmeda): solo unidades enemigas.
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'infect-target')
    && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Solo puede apuntar a una unidad enemiga.';
  const curseDrain = card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'curse-drain-health');
  if (curseDrain && piece.owner === playerId) return 'Solo puede apuntar a una ficha enemiga.';
  // Aturdir es un castigo, no una bendición: solo vale contra unidades
  // enemigas. Una estructura no ataca, así que aturdirla no significaría nada.
  const stuns = card.effects.some((effect) => effect.kind === 'stun');
  if (stuns && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad enemiga.';
  }
  const grantsKeyword = card.effects.some((effect) => effect.kind === 'grant-keyword');
  if (grantsKeyword && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad aliada.';
  }
  const friendlyBuff = card.effects.some(
    (effect) => effect.kind === 'passive' && (
      effect.id === 'target-attack-until-end' || effect.id === 'target-permanent-buff' || effect.id === 'sacrifice-return-buffed' || effect.id === 'target-shield' || effect.id === 'target-petardazo'
      || effect.id === 'mycelium-canto' || effect.id === 'mycelium-link'
      || effect.id === 'corsair-boarding' || effect.id === 'corsair-signal' || effect.id === 'corsair-escape'
      || effect.id === 'dwarf-open-gates-move' || effect.id === 'dwarf-safe-path' || effect.id === 'dwarf-oath'
      || effect.id === 'target-move-until-end' || effect.id === 'ally-reposition' || effect.id === 'grant-retreat-turn'
      || effect.id === 'horde-sacrifice-buff-orcs'
    ),
  );
  if (friendlyBuff && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Solo puede apuntar a una unidad aliada.';
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'slow-target')
    && (piece.owner === playerId || pieceDefinition(piece)?.type !== 'unit')) return 'Solo puede apuntar a una unidad enemiga.';
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'repair-target-structure')
    && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'structure')) return 'Solo puede apuntar a una estructura aliada.';
  if (card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'corsair-boarding') && !inMist(state, piece.position)) return 'Solo puede apuntar a una unidad aliada en Niebla.';
  if (card.effects.some((effect) => effect.kind === 'passive' && (effect.id === 'corsair-ambush-mist' || effect.id === 'enemy-unit-only' || effect.id === 'unit-only')) && pieceDefinition(piece)?.type !== 'unit') return 'Solo puede apuntar a una unidad enemiga.';
  const sacrificeReturn = card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'sacrifice-return-buffed');
  if (sacrificeReturn && pieceDefinition(piece)?.type !== 'unit') return 'Solo puede apuntar a una unidad, no a una estructura.';
  const refreshMove = card.effects.some((effect) => effect.kind === 'refresh-move' || effect.kind === 'refresh-attack');
  if (refreshMove && (piece.owner !== playerId || pieceDefinition(piece)?.type !== 'unit')) {
    return 'Solo puede apuntar a una unidad aliada.';
  }
  return undefined;
};

export const cardTargetIsValid = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
  target: SpellTarget | undefined,
): boolean => cardTargetRejectionReason(state, playerId, card, target) === undefined;

/**
 * Todas las fichas del tablero que serían un objetivo válido para esta carta,
 * jugada por `playerId`. Fuente única de verdad para "qué se resalta como
 * objetivo": antes `BattlePage.tsx` mantenía su propio filtro a mano
 * (enemyOnly/friendlyOnly/unitsOnly) que no conocía dos reglas reales del
 * motor — Maldición Sombra solo vale contra enemigos (resaltaba también las
 * propias) y Juicio Divino solo contra enemigos con 2 Vida o menos (resaltaba
 * cualquier enemigo). Clicar una ficha resaltada así fallaba igual que
 * clicar una que no lo estuviera, sin que nada lo explicara.
 *
 * Reutiliza `cardTargetIsValid` ficha por ficha en vez de reimplementar sus
 * reglas: cualquier caso especial que se añada ahí (como el de Juicio Divino)
 * queda cubierto aquí automáticamente, sin necesidad de acordarse de tocar
 * un segundo sitio.
 */
export const validSpellTargets = (
  state: MatchState,
  playerId: PlayerId,
  card: CardDefinition,
): readonly BoardPiece[] => {
  if (!spellNeedsPiece(card)) return [];
  return state.board.filter((piece) =>
    cardTargetIsValid(state, playerId, card, { kind: 'piece', pieceId: piece.instanceId }),
  );
};
