import { actionGain } from './aiStrategy';
import { currentAttack } from './attack';
import { distanceToEnemyNexusRow } from './board';
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { getValidAttacks, getValidDeploymentPositions } from './engine';
import type { BoardPiece, FactionId, GameAction, MatchState, PlayerId, Position } from './types';

/**
 * Manías de los comandantes (idea G27): una costumbre por pueblo que se puede
 * descubrir jugando y aprovechar. Entre dos jugadas parecidas, la IA elige la
 * suya; si la diferencia es grande, manda la buena. Por eso se nota sin
 * regalar la partida, y en Maestro no se aplica: allí la disimulan.
 */
export type HabitId = 'left' | 'right' | 'center' | 'edges' | 'cluster' | 'vanguard' | 'home' | 'proud' | 'cruel' | 'greedy';

/** Cómo se aprovecha cada manía. */
export const HABIT_ANSWERS: Readonly<Record<HabitId, string>> = {
  left: 'Pon a tus defensores en ese lado y avanza por el otro.',
  right: 'Pon a tus defensores en ese lado y avanza por el otro.',
  center: 'Déjale el centro lleno de Guardias y cuélate por los bordes.',
  edges: 'El centro se le queda vacío: es tu camino al Nexo.',
  cluster: 'Un daño en área o un empujón le estropea medio ejército de una vez.',
  vanguard: 'Su Nexo se queda sin nadie cerca: rodea la primera línea.',
  home: 'Tarda en salir: aprovecha para colocar y crecer sin prisa.',
  proud: 'Pon delante a tu unidad de más Ataque, bien protegida, y las demás respiran.',
  cruel: 'Retira a la unidad malherida y tendrá que cambiar de plan.',
  greedy: 'Ofrécele el Nexo cuando te sobre Vida: tus unidades quedarán intactas.',
};

/** La costumbre de cada pueblo, contada con su voz. */
export const FACTION_HABITS: Readonly<Record<FactionId, { readonly habit: HabitId; readonly tell: string }>> = {
  fury: { habit: 'greedy', tell: 'Kaela golpea el Nexo en cuanto lo tiene a tiro, aunque haya una presa mejor al lado.' },
  arcane: { habit: 'center', tell: 'Oriel no soporta la asimetría: despliega siempre por el centro.' },
  nature: { habit: 'cluster', tell: 'Verdania planta a los suyos juntos, para que se toquen las raíces.' },
  order: { habit: 'home', tell: 'Asterin coloca a cada recién llegado cerca de su Nexo, como quien hace guardia.' },
  shadow: { habit: 'cruel', tell: 'Malachar va a por el herido. Si puede elegir, ataca al que menos Vida tiene.' },
  void: { habit: 'edges', tell: 'Nyxaris entra por los bordes del tablero, donde el mundo se acaba.' },
  duna: { habit: 'proud', tell: 'Khaeris pesa primero lo que más pesa: ataca a tu unidad con más Ataque.' },
  fimbul: { habit: 'proud', tell: 'Hildr solo quiere duelos dignos: ataca a tu unidad con más Ataque.' },
  samsara: { habit: 'right', tell: 'Indrayani sigue el giro de la rueda: despliega por tu derecha.' },
  jade: { habit: 'center', tell: 'Xiwangmu recibe en audiencia: todo lo suyo aparece por el centro.' },
  olimpo: { habit: 'proud', tell: 'Némesis mide lo que sobresale: ataca a tu unidad con más Ataque.' },
  sol: { habit: 'greedy', tell: 'Itzpapálotl tiene prisa por el amanecer: si alcanza tu Nexo, no mira nada más.' },
  bestiario: { habit: 'vanguard', tell: 'Vaelith suelta a las bestias lo más adelante que puede.' },
  plaga: { habit: 'cruel', tell: 'Kessra huele la fiebre: ataca al que menos Vida tiene.' },
  marea: { habit: 'edges', tell: 'Nerith llega por las orillas: despliega por los dos bordes.' },
  forja: { habit: 'home', tell: 'Torvald monta el taller en casa: despliega pegado a su Nexo.' },
  goblins: { habit: 'right', tell: 'Bromuro perdió la vista del ojo izquierdo en un ensayo: siempre despliega por tu derecha.' },
  tercios: { habit: 'cluster', tell: 'Farnesio forma el cuadro: cada recluta, hombro con hombro con otro.' },
  kalevala: { habit: 'left', tell: 'Väinämöinen canta desde la orilla del lago: despliega por tu izquierda.' },
  orcos: { habit: 'vanguard', tell: 'Ghorak quiere ver los cascos de cerca: despliega lo más adelante que puede.' },
  corsarios: { habit: 'left', tell: 'Marek siempre atraca a babor: despliega por tu izquierda.' },
  hongos: { habit: 'cluster', tell: 'Lumino tiende la red: cada habitante nace al lado de otro.' },
  enanos: { habit: 'home', tell: 'Brottor no deja la puerta sola: despliega pegado a su Nexo.' },
  centauros: { habit: 'right', tell: 'Sairon galopa con el sol a la espalda: despliega por tu derecha.' },
  minotauros: { habit: 'vanguard', tell: 'Dhorak quiere carrera: despliega lo más adelante que puede.' },
  colosos: { habit: 'cluster', tell: 'Turia no separa a la manada: cada coloso aparece junto a otro.' },
  alba: { habit: 'center', tell: 'Ysolde se pone donde todos puedan verla: despliega por el centro.' },
  grillete: { habit: 'cruel', tell: 'Corvan sabe quién está a punto de rendirse: ataca al que menos Vida tiene.' },

  genios: {"habit":"center","tell":"La Corte prepara el centro para lanzar sus Deseos y proteger a sus genios de alcance."},
  licantropos: {"habit":"center","tell":"La Manada reúne a sus heridos y prepara sus cambios de forma para presionar el campo rival."},
};

/** Lo que está dispuesto a perder por darse el gusto, en la escala de `strategicValue`. */
const INDULGENCE = 1.6;

const span = (a: Position, b: Position) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
/** Columnas vistas desde la silla del jugador: la 0 queda a su izquierda. */
const MIDDLE = 3.5;

const cellTaste = (habit: HabitId, state: MatchState, me: PlayerId): ((cell: Position) => number) | undefined => {
  const mine = state.board.filter((piece) => piece.owner === me);
  switch (habit) {
    case 'left': return (cell) => -cell.x;
    case 'right': return (cell) => cell.x;
    case 'center': return (cell) => -Math.abs(cell.x - MIDDLE);
    case 'edges': return (cell) => Math.abs(cell.x - MIDDLE);
    case 'cluster': return mine.length ? (cell) => mine.filter((piece) => span(piece.position, cell) === 1).length : undefined;
    case 'vanguard': return (cell) => -distanceToEnemyNexusRow(me, cell.y);
    case 'home': return (cell) => distanceToEnemyNexusRow(me, cell.y);
    default: return undefined;
  }
};

const isUnit = (piece: BoardPiece | undefined): piece is BoardPiece => Boolean(piece && CARD_BY_ID[piece.cardId]?.type === 'unit');

/** Las jugadas que harían lo mismo que `action`, pero a su manera; la preferida primero. */
const alternatives = (state: MatchState, action: GameAction, me: PlayerId, habit: HabitId): readonly GameAction[] => {
  if (action.type === 'play-card' && action.position) {
    const chosen = action.position;
    const taste = cellTaste(habit, state, me);
    // Con un enemigo encima, el sitio lo decide el combate y no la costumbre.
    if (!taste || state.board.some((piece) => piece.owner !== me && span(piece.position, chosen) <= 2)) return [];
    const card = CARD_BY_ID[state.players[me].hand.find(({ instanceId }) => instanceId === action.cardInstanceId)?.cardId ?? ''];
    if (!card || card.type === 'instant') return [];
    return getValidDeploymentPositions(state, me)
      .filter((cell) => taste(cell) > taste(chosen))
      // A igual gusto, la más parecida a la que había pensado.
      .sort((a, b) => taste(b) - taste(a) || span(a, chosen) - span(b, chosen) || a.x - b.x || a.y - b.y)
      .slice(0, 3).map((position) => ({ ...action, position }));
  }
  if (action.type !== 'attack-piece') return [];
  const { canAttackNexus, pieceIds } = getValidAttacks(state, action.attackerId);
  if (habit === 'greedy') return canAttackNexus ? [{ type: 'attack-nexus', playerId: me, attackerId: action.attackerId }] : [];
  if (habit !== 'proud' && habit !== 'cruel') return [];
  const find = (id: string) => state.board.find((piece) => piece.instanceId === id);
  const pull = (piece: BoardPiece) => (habit === 'proud' ? currentAttack(state, piece) : -piece.currentHealth);
  const current = find(action.defenderId);
  if (!isUnit(current)) return [];
  return pieceIds.map(find).filter(isUnit).filter((piece) => pull(piece) > pull(current))
    .sort((a, b) => pull(b) - pull(a) || a.instanceId.localeCompare(b.instanceId))
    .slice(0, 2).map((piece) => ({ ...action, defenderId: piece.instanceId }));
};

/** La jugada de la IA pasada por la manía de su comandante. */
export const withHabit = (state: MatchState, action: GameAction, faction: FactionId | undefined, me: PlayerId = 'ai'): GameAction => {
  if (!faction || state.pendingDecisions?.length || state.pendingSpark) return action;
  const options = alternatives(state, action, me, FACTION_HABITS[faction].habit);
  if (!options.length) return action;
  const plain = actionGain(state, action, me);
  return options.find((option) => actionGain(state, option, me) >= plain - INDULGENCE) ?? action;
};
