import { AMBIENTS, CENTER_CELLS, CENTER_GOAL, hasRule, type MatchState, type PlayerId } from '../../game'
import type { PowerReadout } from './factionPowerHints'

/** Lo que hay que saber de las reglas opcionales a mitad de partida, en la misma barra que los poderes. */
export function ruleReadouts(match: MatchState, me: PlayerId): PowerReadout[] {
  if (!match.rules?.length) return []
  const rival: PlayerId = me === 'player' ? 'ai' : 'player'
  const out: PowerReadout[] = []

  const ambient = AMBIENTS.find(({ id }) => id === match.ambient)
  if (ambient) out.push({
    key: 'regla-clima', faction: 'regla', label: 'Clima', value: ambient.name, tone: 'neutral',
    what: 'La condición de esta partida. Afecta por igual a los dos bandos y no cambia.', now: ambient.text,
  })

  if (match.centerPoints) {
    const mine = match.centerPoints[me]
    const his = match.centerPoints[rival]
    const holding = (owner: PlayerId) => CENTER_CELLS.filter(({ x, y }) => match.board.some((piece) => piece.owner === owner && piece.position.x === x && piece.position.y === y)).length
    const leader = Math.max(mine, his)
    out.push({
      key: 'regla-centro', faction: 'regla', label: 'Centro', value: `${mine} – ${his}`,
      tone: his >= CENTER_GOAL - 1 ? 'warn' : mine > his ? 'good' : 'neutral',
      what: `Al empezar un turno, quien tenga más unidades en las cuatro casillas centrales suma 1. Con ${CENTER_GOAL} se gana la partida.`,
      now: `Ahora mismo tienes ${holding(me)} en el centro y el rival, ${holding(rival)}.`,
      next: `Te ${CENTER_GOAL - mine === 1 ? 'falta 1 punto' : `faltan ${CENTER_GOAL - mine} puntos`}; al rival, ${CENTER_GOAL - his}.`,
      stage: leader >= CENTER_GOAL - 1 ? (his > mine ? 'rival' : 'tuyo') : 'abierto',
      alert: his >= CENTER_GOAL - 1 && his > mine ? '¡El rival está a un punto de ganar por el centro!' : mine >= CENTER_GOAL - 1 ? '¡Un punto más y el centro es tuyo!' : undefined,
    })
  }

  for (const [owner, side] of [[me, 'Tú'], [rival, 'Rival']] as const) {
    const player = match.players[owner]
    if (player.preparedReaction) out.push({
      key: `regla-reaccion-${side}`, faction: 'regla', label: 'Reacción', side, value: 'Lista', tone: owner === me ? 'good' : 'warn',
      what: 'Un hechizo ya pagado que se lanza solo contra la primera unidad enemiga que ataque y pueda recibirlo.',
      now: owner === me ? 'Saltará en cuanto te ataquen.' : 'No sabes cuál es. Ataca primero con quien menos te duela perder.',
      stage: 'lista', alert: undefined,
    })
    if (player.fatigue) out.push({
      key: `regla-fatiga-${side}`, faction: 'regla', label: 'Fatiga', side, value: `−${player.fatigue}`, tone: owner === me ? 'warn' : 'good',
      what: 'Sin cartas en el mazo, cada robo quita Vida al Nexo y cada vez quita 1 más.',
      now: `El próximo robo costará ${player.fatigue + 1} de Vida.`,
      stage: 'activa',
    })
  }
  if (hasRule(match, 'saved-essence') && match.activePlayer === me) {
    const spare = match.players[me].resources.some((resource) => !resource.exhausted && !resource.temporary)
    out.push({
      key: 'regla-guardada', faction: 'regla', label: 'Guardar Esencia', value: spare ? 'Sí' : 'No', tone: spare ? 'good' : 'neutral',
      what: 'Acabar el turno con Esencia sin gastar te da 1 de más en el siguiente. Dura ese turno y no se acumula.',
      now: spare ? 'Si cedes ahora, empezarás el próximo turno con 1 de más.' : 'Lo has gastado todo: el próximo turno será normal.',
    })
  }
  return out
}
