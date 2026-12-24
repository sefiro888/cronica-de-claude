import type { CommanderDefinition } from '../game'
import { playSample } from './audio'

/**
 * G40 · la llamada de cada comandante: de tres a siete notas suyas, con un
 * instrumento de su pueblo (`tools/audio/llamadas.py`). Suena al presentarse,
 * al elegirlo y al usar su poder.
 */
export const commanderCallFile = (commander: Pick<CommanderDefinition, 'id'>): string => `llamadas/${commander.id}.ogg`

/** En la presentación habla primero el tuyo; el rival contesta sin esperar a que acabe el eco. */
export const RIVAL_CALL_AT = 1.75
/** La del rival llega de su lado de la mesa: un poco más lejos y más baja. */
export const CALL_GAIN = { own: 0.62, rival: 0.46, power: 0.7, choose: 0.5 } as const

let hush: () => void = () => undefined
/** Al elegirlo en un mazo. Si se cambia deprisa de uno a otro, solo queda sonando el último. */
export const callCommander = (commander: Pick<CommanderDefinition, 'id'>): void => {
  hush()
  hush = playSample(commanderCallFile(commander), CALL_GAIN.choose)
}
