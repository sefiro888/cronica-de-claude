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
 * Icono delante de la cifra. Antes todos los números eran el mismo rojo y
 * no se distinguía una quemadura de una congelación ni de un veneno.
 */
const KIND_ICON: Readonly<Record<DamageKind, string>> = {
  physical: '', fire: '🔥', ice: '❄', poison: '☠', shadow: '◆', arcane: '✦',
}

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
/** A1,0 el número atravesaba la chapa; a1,7 el golpe grande aún la rozaba
 * 5,6px a1366. A2,0 conserva margen sin desplazar nombres ni estadísticas. */
const SPAWN_HEIGHT = 2.0
/** Sobre un Nexo sale más abajo: a la altura de las fichas, el del rival nacía fuera de la pantalla. */
const NEXUS_SPAWN_HEIGHT = 0.95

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

export const DamageNumbers = memo(function DamageNumbers({ event, reducedMotion = false }: { event?: AnimationEvent; reducedMotion?: boolean }) {
  const { entries: numbers, append } = useTransientEntries<FloatingNumber>(FLOAT_MS)

  useEffect(() => {
    if (!event) return
    const lost = event.type === 'nexus-immune'
    if (event.type !== 'damage' && event.type !== 'shield' && event.type !== 'nexus-damage' && !lost) return
    const value = event.amount ?? 0
    if (value <= 0) return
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
      color: protection === 'vitality' ? 'heal' : protection || lost ? 'shield' : 'damage',
      scale: lost ? 1 : scaleFor(value) * (value >= CRITICAL_DAMAGE ? 1.25 : 1),
      kind: event.type === 'shield' || lost ? 'physical' : damageKind(event),
      critical: event.type !== 'shield' && !lost && value >= CRITICAL_DAMAGE,
      text: lost ? EMPTY_NEXUS_LABEL : undefined,
      absorbed: protection === 'absorb',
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
            {KIND_ICON[num.kind] && <span className={styles.kindIcon}>{KIND_ICON[num.kind]}</span>}
            {num.text ?? <>{num.absorbed ? '⛨ ' : num.color === 'damage' ? '−' : '+'}{num.value}</>}
          </div>
        </Html>
      ))}
    </group>
  )
})
