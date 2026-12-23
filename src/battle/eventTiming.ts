import { REFILL_EFFECT, type AnimationEvent } from '../game'
import { paceScale, type PresentationPace } from './presentation'

/**
 * Un hechizo lanzado tiene ahora su propia animación (bola de fuego,
 * tormenta, curación...) y en 460 ms no daba tiempo a verla caer. Los
 * efectos usan el mismo factor (ver EventEffects) para no desincronizarse.
 */
export const SPELL_CAST_STRETCH = 1.8
export const OBSTACLE_CONTACT = .43

/** La contabilidad pasa rápido; golpes e invocaciones conservan su recorrido. */
const EVENT_PACE: Readonly<Partial<Record<AnimationEvent['type'], number>>> = {
  draw: 0.6, resource: 0.6, 'mana-flow': 0.5, reveal: 0.85, turn: 0.9,
  // La caída del Nexo es el final de la partida: 2,7 s para tragarse la luz, reventar y asentarse.
  victory: 3,
}

/**
 * Mejora 21 · ritmo de cadenas largas. Cuando un barrido o una cadena de
 * muertes deja seis o más eventos detrás, los secundarios (daño, bajas,
 * escudos, congelaciones, robos y Esencia) se aprietan, como mucho hasta ×0,6. Los
 * ataques, hechizos e invocaciones nunca: el propietario pidió el choque
 * lento y eso se respeta.
 */
const CHAIN_COMPRESSIBLE: ReadonlySet<AnimationEvent['type']> = new Set<AnimationEvent['type']>(['damage', 'destroy', 'shield', 'freeze', 'resource', 'mana-flow', 'draw'])
export const CHAIN_BACKLOG = 6
export const chainScale = (event: AnimationEvent, backlog: number): number =>
  backlog < CHAIN_BACKLOG || !CHAIN_COMPRESSIBLE.has(event.type) || event.cast ? 1 : Math.max(0.6, CHAIN_BACKLOG / (backlog + 1))

/**
 * Director y render comparten el reloj: antes la cola aceleraba pero el shader
 * mantenía la duración original y desaparecía a media trayectoria a velocidad 2.
 */
export const eventDuration = (
  event: AnimationEvent,
  preferences: { readonly animationSpeed: number; readonly reducedMotion: boolean; readonly presentationPace?: PresentationPace },
): number => preferences.reducedMotion
  ? 40
  : Math.max(event.type !== 'draw' ? 70 : event.effectId === REFILL_EFFECT ? 190 : 280, event.durationMs * (EVENT_PACE[event.type] ?? 1) * (event.type === 'spell' && event.cast ? SPELL_CAST_STRETCH : 1) * paceScale(preferences.presentationPace, event.type)
    / Math.max(0.25, preferences.animationSpeed))
