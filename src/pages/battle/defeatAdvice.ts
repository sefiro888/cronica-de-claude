import { CARD_BY_ID } from '../../game/cards'
import { matchMvp } from '../../game/contributions'
import type { MatchState, PlayerId } from '../../game/types'
import type { HealthSnapshot } from '../../store/match'

/**
 * Mejora 75 · consejo concreto al perder: en vez de un «la próxima irá
 * mejor», una sola frase sacada de lo que pasó en ESTA partida. Se elige la
 * causa más clara, en este orden: un golpe final enorme, una carta rival que
 * decidió la partida, una derrota muy rápida o un Nexo rival casi caído.
 */
export const defeatAdvice = (match: MatchState, me: PlayerId, history: readonly HealthSnapshot[]): string | undefined => {
  if (!match.winner || match.winner === me) return undefined
  const rival: PlayerId = me === 'player' ? 'ai' : 'player'
  // Pérdida de Vida en el último tramo registrado.
  const last = history.at(-1)
  const previous = history.at(-2)
  const lastSwing = last && previous ? previous[me] - last[me] : 0
  if (lastSwing >= 10) {
    return `Perdiste ${lastSwing} de Vida de golpe al final. Cuando el Nexo propio muestre el aviso de peligro, deja Guardias o unidades delante antes de ceder el turno.`
  }
  const mvp = matchMvp(match)
  if (mvp && mvp.owner === rival && mvp.damage + mvp.kills * 3 >= 8) {
    const name = CARD_BY_ID[mvp.cardId]?.name ?? 'una carta rival'
    return `${name} decidió la partida (${mvp.damage} de daño, ${mvp.kills} ${mvp.kills === 1 ? 'baja' : 'bajas'}). Guarda un hechizo o un golpe para ella en cuanto aparezca.`
  }
  if (match.turn <= 10) {
    return 'La partida acabó muy pronto: en los primeros turnos, despliega unidades que protejan tu Nexo antes de lanzarte a atacar.'
  }
  const rivalNexus = match.players[rival].nexusHealth
  if (rivalNexus <= 8) {
    return `Al Nexo rival solo le quedaban ${rivalNexus} de Vida. Con la tecla J (o la que elegiste en Ajustes) ves todos tus ataques posibles: busca los que llegan al Nexo.`
  }
  return undefined
}
