import type { AnimationEvent, BoardPiece } from '../game'
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../game'
import { gridToWorldX, gridToWorldZ, nexusWorldZ } from './grid/gridCoordinates'

/**
 * Golpe físico de una ficha: la embestida del atacante hacia su objetivo y el
 * retroceso del que lo recibe. Hasta ahora un ataque solo se veía por los
 * números de daño flotantes — las dos fichas se quedaban quietas, así que no
 * había forma de saber quién estaba pegando a quién sin leer la crónica.
 */
export interface Impulse {
  /** Id del evento que lo provocó: cambiar de id es lo que dispara la animación. */
  readonly key: string
  readonly kind: 'lunge' | 'recoil' | 'release'
  /** Dirección normalizada en el plano del tablero. */
  readonly dx: number
  readonly dz: number
  readonly durationMs: number
  /** Contundencia del golpe entre 0 y 1: un pinchazo y un golpazo no deben empujar igual. */
  readonly weight?: number
  /** El golpe va a matar: la pausa de impacto se alarga para marcar el remate. */
  readonly lethal?: boolean
}

/**
 * Un seno simétrico parecía una oscilación sin peso. El ataque reserva un
 * tramo corto para cargar, acelera al impacto y vuelve más despacio. El
 * retroceso usa SIEMPRE la dirección de alejamiento calculada por el evento:
 * el alcance negativo anterior devolvía la defensora hacia quien la golpeó.
 */
export const combatPose = (kind: Impulse['kind'], progress: number, weight = 0.5, lethal = false): { reach: number; lift: number; lean: number } => {
  const t = Math.max(0, Math.min(1, progress))
  const heft = Math.max(0, Math.min(1, weight))
  if (t === 0 || t === 1) return { reach: 0, lift: 0, lean: 0 }
  const smooth = (value: number) => value * value * (3 - 2 * value)
  if (kind === 'release') {
    // El tirador se afianza en su casilla. La embestida de medio metro lo
    // adelantaba a su propio proyectil y parecía un ataque cuerpo a cuerpo.
    const load = t < 0.3 ? smooth(t / 0.3) : 1 - smooth(Math.min(1, (t - 0.3) / 0.4))
    const kick = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 0.4) / 0.24)))
    return { reach: -0.045 * load + 0.02 * kick, lift: 0.008 * load, lean: -0.08 * load + 0.045 * kick }
  }
  if (kind === 'recoil') {
    // Sale disparada casi de golpe (pico al 22 %) y se asienta con un temblor
    // que decae: el seno lento anterior parecía un empujón, no un impacto.
    // El temblor va solo en la inclinación: el alcance nunca vuelve hacia el
    // atacante, que era el defecto que corrigió la dirección de alejamiento.
    const amplitude = 0.17 + 0.14 * heft
    const kick = t < 0.22 ? 1 - Math.pow(1 - t / 0.22, 3) : 1 - smooth((t - 0.22) / 0.78)
    const shudder = t > 0.1 ? Math.sin((t - 0.1) * 70) * Math.exp(-(t - 0.1) * 9) * 0.05 * (0.5 + heft) : 0
    return { reach: kick * amplitude, lift: kick * (0.02 + 0.02 * heft), lean: kick * (0.09 + 0.06 * heft) + shudder }
  }
  // Embestida con pausa de impacto: entre 0,46 y 0,56 la ficha se queda
  // clavada en el contacto con un temblor mínimo. Esa décima de detención es
  // lo que vende el peso del golpe en los juegos de lucha y no cuesta nada de
  // GPU. El contacto sigue en 0,46 porque los efectos de impacto se sincronizan ahí.
  // El remate se queda clavado casi el doble: es el instante que el jugador
  // tiene que leer como «aquí muere», no un golpe más de la cadena.
  const hold = lethal ? 0.17 : 0.08 + 0.04 * heft
  let reach: number
  let leanExtra = 0
  if (t < 0.2) {
    const prep = smooth(t / 0.2)
    reach = -0.055 * prep
    leanExtra = -0.11 * prep
  } else if (t < 0.46) reach = -0.055 + 0.555 * Math.pow((t - 0.2) / 0.26, 2)
  else if (t < 0.46 + hold) reach = 0.5 + Math.sin((t - 0.46) / hold * Math.PI * 3) * 0.012 * (1 - (t - 0.46) / hold)
  else reach = 0.5 * (1 - smooth((t - 0.46 - hold) / (0.54 - hold)))
  return { reach, lift: Math.max(0, reach) * 0.16, lean: reach * 0.18 + leanExtra }
}

/** Dirección unitaria de un punto a otro; hacia el fondo si coinciden. */
const direction = (fromX: number, fromZ: number, toX: number, toZ: number) => {
  const dx = toX - fromX
  const dz = toZ - fromZ
  const length = Math.hypot(dx, dz)
  return length < 0.0001 ? { dx: 0, dz: -1 } : { dx: dx / length, dz: dz / length }
}

/**
 * Qué fichas se mueven por el evento que se está reproduciendo, y hacia dónde.
 *
 * El atacante embiste en la dirección de su objetivo (contra el Nexo rival no
 * viene casilla de destino: se apunta al Nexo). El que recibe daño retrocede
 * alejándose de la casilla de la que vino el golpe — por eso el motor marca
 * `from` en los eventos de daño de combate; sin ese dato, el retroceso se
 * calculaba «hacia fuera del centro» y en medio tablero salía al revés.
 */
export const impulsesForEvent = (
  event: AnimationEvent | undefined,
  board: readonly BoardPiece[],
  lethalTargets: ReadonlySet<string> = new Set(),
): ReadonlyMap<string, Impulse> => {
  const map = new Map<string, Impulse>()
  if (!event) return map
  const pieceAt = (id?: string) => board.find((candidate) => candidate.instanceId === id)

  if ((event.type === 'attack' || event.type === 'obstacle-break') && event.actorId) {
    const attacker = pieceAt(event.actorId)
    if (attacker) {
      const from = { x: gridToWorldX(attacker.position.x), z: gridToWorldZ(attacker.position.y) }
      const to = event.to
        ? { x: gridToWorldX(event.to.x), z: gridToWorldZ(event.to.y) }
        : { x: 0, z: nexusWorldZ(attacker.owner === 'player' ? 'ai' : 'player') }
      const { dx, dz } = direction(from.x, from.z, to.x, to.z)
      const kind = event.type === 'attack' && (CARD_BY_ID[attacker.cardId]?.range ?? 1) > 1 ? 'release' : 'lunge'
      const lethal = kind === 'lunge' && Boolean(event.targetId && lethalTargets.has(event.targetId))
      map.set(attacker.instanceId, { key: event.id, kind, dx, dz, durationMs: event.durationMs, weight: lethal ? 1 : Math.min(1, (CARD_BY_ID[attacker.cardId]?.attack ?? 2) / 7), lethal })
    }
  }

  if ((event.type === 'damage' || event.type === 'destroy') && event.targetId) {
    const defender = pieceAt(event.targetId)
    if (defender) {
      const to = { x: gridToWorldX(defender.position.x), z: gridToWorldZ(defender.position.y) }
      const from = event.from
        ? { x: gridToWorldX(event.from.x), z: gridToWorldZ(event.from.y) }
        : { x: 0, z: 0 }
      const { dx, dz } = direction(from.x, from.z, to.x, to.z)
      map.set(defender.instanceId, { key: event.id, kind: 'recoil', dx, dz, durationMs: event.durationMs, weight: event.type === 'destroy' ? 1 : Math.min(1, (event.amount ?? 2) / 6) })
    }
  }

  return map
}
