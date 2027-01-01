import { BATTLE_CARD_BY_ID as CARD_BY_ID, REFILL_EFFECT, type AnimationEvent } from '../game'
import { spectacleOf } from './emblematicSpells'
import { endsExchange, paceScale, type PresentationPace } from './presentation'

/**
 * Un hechizo lanzado tiene ahora su propia animación (bola de fuego,
 * tormenta, curación...) y en 460 ms no daba tiempo a verla caer. Los
 * efectos usan el mismo factor (ver EventEffects) para no desincronizarse.
 */
export const SPELL_CAST_STRETCH = 1.8
/** Lo que cruza la mesa de lado a lado necesita el doble: en 0,75 s una ola de nueve metros pasaba como un parpadeo. */
const SPECTACLE_STRETCH = 2
export const OBSTACLE_CONTACT = .43
/**
 * Un disparo recorre varias casillas y deja algo en el suelo: en los 570 ms de
 * un golpe cuerpo a cuerpo el fuego se apagaba antes de verse arder.
 */
const RANGED_STRETCH = 1.4
/** El disparo de una torre cabe en su propio suceso de daño; el estallido sale cuando ha llegado. */
const STRUCTURE_STRIKE_STRETCH = 1.9
export const STRUCTURE_STRIKE_LEAD = 0.5

const strikeStretch = (event: AnimationEvent): number => {
  if (event.type !== 'attack' && event.type !== 'damage') return 1
  const card = event.cardId ? CARD_BY_ID[event.cardId] : undefined
  if (event.type === 'attack') return (card?.range ?? 1) > 1 ? RANGED_STRETCH : 1
  return card?.type === 'structure' && event.from && !event.retaliation ? STRUCTURE_STRIKE_STRETCH : 1
}

const castStretch = (event: AnimationEvent): number =>
  event.type !== 'spell' || !event.cast ? 1 : SPELL_CAST_STRETCH * (spectacleOf(event.cast.sourceId) ? SPECTACLE_STRETCH : 1)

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
  : Math.max(event.type !== 'draw' ? 70 : event.effectId === REFILL_EFFECT ? 190 : 280, event.durationMs * (EVENT_PACE[event.type] ?? 1) * castStretch(event) * strikeStretch(event) * paceScale(preferences.presentationPace, event.type)
    / Math.max(0.25, preferences.animationSpeed))

/**
 * Reloj del duelo que abre `attack`. La respuesta de quien defiende espera en
 * la cola: saber ya cuándo toca permite que su golpe salga a tiempo y caiga a
 * la vez que su daño, en vez de empezar cuando el daño ya está puesto.
 */
export const exchangeTiming = (
  attack: AnimationEvent, pending: readonly AnimationEvent[], preferences: Parameters<typeof eventDuration>[1],
): { readonly strikeMs: number; readonly counterMs?: number } => {
  const strikeMs = eventDuration(attack, preferences)
  let at = strikeMs
  for (const event of pending) {
    if (endsExchange(event)) break
    if (event.retaliation && event.targetId === attack.actorId && (event.type === 'damage' || event.type === 'shield')) return { strikeMs, counterMs: at }
    at += eventDuration(event, preferences)
  }
  return { strikeMs }
}
