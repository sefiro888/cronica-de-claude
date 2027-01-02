import { Html } from '@react-three/drei'
import { memo, useEffect } from 'react'
import type { CSSProperties } from 'react'
import type { AnimationEvent } from '../game'
import { gridToWorldX, gridToWorldZ, NEXUS_WORLD } from './grid/gridCoordinates'
import styles from './DamageNumbers.module.css'
import { useTransientEntries } from './useTransientEntries'
import { CRITICAL_DAMAGE, damageKind, type DamageKind } from './creatureFx'
import { periodicEffect, protectionEffect } from './resolvedEffects'
import { EMPTY_NEXUS_LABEL } from './ui/battleHints'

interface FloatingNumber {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly z: number
  readonly value: number
  readonly color: 'damage' | 'heal' | 'shield'
  /** Tamaño relativo del número, creciente con la cantidad (ver `scaleFor`). */
  readonly scale: number
  /** Tipo de daño: cada uno con su color, icono y forma de subir. */
  readonly kind: DamageKind
  readonly critical: boolean
  readonly caption?: string
  readonly absorbed?: boolean
  /** Frase en vez de cifra: un golpe que se pierde no quita ni pone. */
  readonly text?: string
}

/**
 * Dibujo delante de la cifra, para no confundir una quemadura con una
 * congelación. Eran emojis y cada equipo los pintaba a su manera, siempre con
 * aire de mensaje de móvil; estos llevan la tinta y el canto de la cifra.
 */
const KIND_SHAPE: Readonly<Partial<Record<DamageKind, string>>> = {
  fire: 'M12.6 1.5c.5 3.4-1.3 5-2.9 6.9C8 10.3 6.3 12.3 6.3 15.3c0 4 2.8 7.2 6 7.2s6-2.9 6-6.9c0-2.6-1.1-4.7-2.3-6.3-.1 1.7-.7 2.9-1.8 3.6.6-3.9-.1-8.1-1.6-11.4Zm-.3 19.2c-1.7 0-2.9-1.4-2.9-3.1 0-1.8 1.4-2.9 2.5-4.5.9 1.5 3.2 2.5 3.2 4.7 0 1.7-1.2 2.9-2.8 2.9Z',
  ice: 'M11 1h2v4.3l2.7-2.7 1.4 1.4L13 8.1v2.2l1.9-1.1 1.1-5.6 1.9.4-.7 3.7 3.7-2.2 1 1.8-3.7 2.1 3.6 1.2-.6 1.9-5.4-1.7L14 12l1.8 1.2 5.4-1.7.6 1.9-3.6 1.2 3.7 2.1-1 1.8-3.7-2.2.7 3.7-1.9.4-1.1-5.6L13 13.7v2.2l4.1 4.1-1.4 1.4-2.7-2.7V23h-2v-4.3l-2.7 2.7-1.4-1.4 4.1-4.1v-2.2l-1.9 1.1L8 20.4l-1.9-.4.7-3.7-3.7 2.2-1-1.8 3.7-2.1-3.6-1.2.6-1.9 5.4 1.7L10 12l-1.8-1.2-5.4 1.7-.6-1.9 3.6-1.2-3.7-2.1 1-1.8 3.7 2.2L6.1 4 8 3.6l1.1 5.6 1.9 1.1V8.1L6.9 4l1.4-1.4L11 5.3V1Z',
  poison: 'M12 1.5C9 6.5 5.5 10.3 5.5 15a6.5 6.5 0 0 0 13 0C18.5 10.3 15 6.5 12 1.5ZM9.4 13.2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm5.2 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM10 17.9h4v1.8h-4v-1.8Z',
  shadow: 'M15.5 1.8A10.5 10.5 0 1 0 22 17.6 9 9 0 0 1 15.5 1.8ZM17.8 5l.9 2.3L21 8.2l-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3Z',
  arcane: 'M12 .8l2.3 7.7L22 11l-7.7 2.5L12 23.2l-2.3-9.7L2 11l7.7-2.5L12 .8ZM19.5 2l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2ZM4.8 15.8l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7.7-1.9Z',
}
/** Escudo: lo que se ha parado y lo que no ha hecho nada. */
const SHIELD_SHAPE = 'M12 1.5 20.5 4.5V11c0 5.3-3.4 9.3-8.5 11.5C6.9 20.3 3.5 16.3 3.5 11V4.5L12 1.5Zm0 2.6L6 6.2V11c0 3.9 2.3 6.9 6 8.8V4.1Z'

/**
 * Escala continua según la cantidad: antes solo los golpes de 4+ se veían
 * distintos de un pinchazo de 1, así que la inmensa mayoría de los combates
 * (la mayoría de las unidades pegan 1-3) no notaban NINGÚN cambio respecto a
 * la versión de siempre. Ahora todo golpe crece un poco, y uno grande de
 * verdad destaca mucho más.
 */
const scaleFor = (amount: number): number => Math.min(2.1, 1 + amount * 0.16)

/** Cuánto dura la subida del número, en milisegundos. Debe casar con el CSS. */
const FLOAT_MS = 1200
/**
 * La cifra apoya aquí el pie y crece hacia arriba. Centrada, la altura que
 * libraba la chapa de vida con un golpe grande dejaba los pequeños flotando
 * lejos de su carta.
 */
const SPAWN_HEIGHT = 1.52
/** Sobre un Nexo sale más abajo: a la altura de las fichas, el del rival nacía fuera de la pantalla. */
const NEXUS_SPAWN_HEIGHT = 0.62

let nextId = 0

/**
 * Números flotantes de daño, curación y escudo sobre la casilla afectada.
 *
 * Dos arreglos respecto a la primera versión:
 *
 * 1. Salían en el sitio equivocado. La posición era `[x, z + subida, 0]`, que
 *    usa la coordenada Z del tablero como ALTURA y deja la profundidad fija en
 *    0 — el número aparecía flotando sobre la fila central del tablero y a una
 *    altura proporcional a la fila, en vez de encima de la ficha golpeada.
 * 2. No se movían. El progreso se leía con `performance.now()` durante el
 *    render y la lista vivía en un ref, así que la animación solo avanzaba
 *    cuando React volvía a renderizar por otro motivo. Ahora la subida y el
 *    desvanecido los hace el CSS, que va por su cuenta y no cuesta renders.
 */
/**
 * Hacia qué lado salta la cifra (V23): estable por id, entre −26 y +26 px,
 * para que dos golpes seguidos no se tapen y caigan como algo con peso.
 */
const numberDrift = (id: string): number => ([...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 100003, 7) % 53) - 26

const figureOf = ({ text, absorbed, color, value }: FloatingNumber): string => text ?? `${absorbed ? '' : color === 'damage' ? '−' : '+'}${value}`

function KindMark({ shape }: { shape?: string }) {
  return shape ? <svg className={styles.kindIcon} viewBox="0 0 24 24" aria-hidden="true"><path d={shape} /></svg> : null
}

export const DamageNumbers = memo(function DamageNumbers({ event, reducedMotion = false }: { event?: AnimationEvent; reducedMotion?: boolean }) {
  const { entries: numbers, append } = useTransientEntries<FloatingNumber>(FLOAT_MS)

  useEffect(() => {
    if (!event) return
    const lost = event.type === 'nexus-immune'
    if (event.type !== 'damage' && event.type !== 'shield' && event.type !== 'nexus-damage' && !lost) return
    const value = event.amount ?? 0
    const nothing = event.type === 'damage' && value <= 0
    if (value <= 0 && !nothing) return
    // El golpe al Nexo no lleva `to` (no es una casilla del tablero): se
    // ubica por el propio id del Nexo, que ya coincide con las claves de
    // NEXUS_WORLD (`player-nexus`/`ai-nexus`). Antes este evento no tenía
    // NINGÚN número flotante — solo el destello 3D del Nexo,
    // que pasaba fácilmente desapercibido.
    const onNexus = event.type === 'nexus-damage' || lost
    const position = onNexus
      ? (event.targetId ? NEXUS_WORLD[event.targetId] : undefined)
      : event.to && [gridToWorldX(event.to.x), gridToWorldZ(event.to.y)] as const
    if (!position) return
    const protection = event.type === 'shield' ? protectionEffect(event) : undefined
    const entry: FloatingNumber = {
      id: `num-${nextId++}`,
      x: position[0],
      y: onNexus ? NEXUS_SPAWN_HEIGHT : SPAWN_HEIGHT,
      z: position[1],
      value,
      color: protection === 'vitality' ? 'heal' : protection || lost || nothing ? 'shield' : 'damage',
      scale: lost || nothing ? 1 : scaleFor(value) * (value >= CRITICAL_DAMAGE ? 1.25 : 1),
      kind: event.type === 'shield' || lost || nothing ? 'physical' : damageKind(event),
      critical: event.type !== 'shield' && !lost && value >= CRITICAL_DAMAGE,
      text: lost ? EMPTY_NEXUS_LABEL : nothing ? 'Sin daño' : undefined,
      absorbed: protection === 'absorb' || nothing,
      caption: protection === 'absorb' ? 'Bloqueado' : protection === 'grant' ? 'Escudo' : protection === 'vitality' ? 'Aura vital' : periodicEffect(event) ?? (event.retaliation && event.type === 'damage' ? 'Contraataque' : undefined),
    }
    append(entry)
  }, [event, append])

  return (
    <group>
      {numbers.map((num) => (
        <Html key={num.id} center position={[num.x, num.y, num.z]} distanceFactor={8} zIndexRange={[16, 0]}>
          <div className={styles.number} data-color={num.color} data-kind={num.kind} data-critical={num.critical || undefined} data-lost={num.text ? true : undefined} data-reduced-motion={reducedMotion || undefined} style={{ '--num-scale': num.scale, '--num-drift': `${numberDrift(num.id)}px` } as CSSProperties}>
            {num.critical && <span className={styles.critLabel}>¡Crítico!</span>}
            {num.caption && <span className={styles.effectCaption}>{num.caption}</span>}
            <span className={styles.figure}>
              <KindMark shape={num.absorbed ? SHIELD_SHAPE : KIND_SHAPE[num.kind]} />
              <span className={styles.digits} data-text={figureOf(num)}>{figureOf(num)}</span>
            </span>
          </div>
        </Html>
      ))}
    </group>
  )
})
