import { Html } from '@react-three/drei'
import { memo, useEffect, useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import type { AnimationEvent } from '../game'
import { gridToWorldX, gridToWorldZ, NEXUS_WORLD } from './grid/gridCoordinates'
import styles from './DamageNumbers.module.css'
import { useTransientEntries } from './useTransientEntries'
import { CRITICAL_DAMAGE } from './creatureFx'
import { damageMark, damagePicture, drawnSize, type DamageFace } from './damageArt'
import { periodicEffect, protectionEffect } from './resolvedEffects'
import { EMPTY_NEXUS_LABEL } from './ui/battleHints'

interface FloatingNumber extends DamageFace {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly z: number
  /** Tamaño relativo del número, creciente con la cantidad (ver `scaleFor`). */
  readonly scale: number
  /** Frase en vez de cifra: un golpe que se pierde no quita ni pone. */
  readonly phrase?: boolean
}

/**
 * Escala continua según la cantidad: antes solo los golpes de 4+ se veían
 * distintos de un pinchazo de 1, así que la inmensa mayoría de los combates
 * (la mayoría de las unidades pegan 1-3) no notaban NINGÚN cambio respecto a
 * la versión de siempre. Ahora todo golpe crece un poco, y uno grande de
 * verdad destaca mucho más.
 */
const scaleFor = (amount: number): number => Math.min(1.5, 0.94 + amount * 0.1)

/** Cuánto dura la subida del número, en milisegundos. Debe casar con el CSS. */
const FLOAT_MS = 1300
/**
 * La cifra apoya aquí el pie y crece hacia arriba. Centrada, la altura que
 * libraba la chapa de vida con un golpe grande dejaba los pequeños flotando
 * lejos de su carta.
 */
const SPAWN_HEIGHT = 1.36
/** Sobre un Nexo sale más abajo: a la altura de las fichas, el del rival nacía fuera de la pantalla. */
const NEXUS_SPAWN_HEIGHT = 0.62
/**
 * La cifra del contraataque sale al costado de su carta. Los dos combatientes
 * están pegados: encima, la del que va delante caía justo sobre la del otro y
 * se leía «−3−4» como si fuera un solo golpe.
 */
const BESIDE = 1.18
const BESIDE_HEIGHT = 0.34
/** Desde esta columna hacia fuera, al otro costado: la cifra se salía de la mesa. */
const RIGHTMOST_X = 2.2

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

/** Cuántas esquirlas saltan del sello al estamparse. */
const MOTES = [0, 1, 2, 3, 4, 5, 6, 7] as const

/** Un lienzo ya pintado, puesto en su sitio: el mismo dibujo puede estar en varias cifras a la vez, así que cada una lleva su copia. */
function Painted({ source, className }: { source: HTMLCanvasElement; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => { if (source.width && source.height) ref.current?.getContext('2d')?.drawImage(source, 0, 0) }, [source])
  const { wide, high } = drawnSize(source)
  return <canvas ref={ref} className={className} width={source.width} height={source.height} style={{ width: wide, height: high }} />
}

/**
 * El sello se estampa, la cifra cae a su lado con un destello que la recorre y
 * las dos suben despacio hasta apagarse. Se usa también en el laboratorio.
 */
export function DamageFigure({ face, drift = 0, scale = 1, still = false }: { face: DamageFace; drift?: number; scale?: number; still?: boolean }) {
  const picture = damagePicture(face), { inks } = picture
  return (
    <div className={styles.number} data-testid="cifra" data-mark={face.mark} data-figure={face.text} data-critical={face.critical || undefined} data-reduced-motion={still || undefined}
      style={{ '--num-scale': scale, '--num-drift': `${drift}px`, '--ink': inks.ink, '--top': inks.top } as CSSProperties} aria-hidden="true">
      <div className={styles.row}>
        <div className={styles.seal}>
          <Painted source={picture.flare} className={styles.flare} />
          {!still && MOTES.map((mote) => <i key={mote} className={styles.mote} style={{ '--turn': `${mote * 45 + (mote % 2) * 17}deg`, '--far': `${34 + (mote * 13) % 22}px` } as CSSProperties} />)}
          <div className={styles.stamp}><Painted source={picture.disc} /><Painted source={picture.symbol} className={styles.symbol} /></div>
        </div>
        <div className={styles.figure}><Painted source={picture.figure} /><Painted source={picture.glare} className={styles.glare} /></div>
      </div>
      {/* Debajo y montado en la cifra: encima se lo comía la cabecera de la mesa. */}
      {picture.label && <Painted source={picture.label} className={styles.label} />}
    </div>
  )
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
    const critical = event.type !== 'shield' && !lost && value >= CRITICAL_DAMAGE, saved = Boolean(protection) || lost || nothing, beside = Boolean(event.retaliation) && !onNexus
    const entry: FloatingNumber = {
      id: `num-${nextId++}`,
      x: position[0] + (beside ? (position[0] > RIGHTMOST_X ? -BESIDE : BESIDE) : 0),
      y: onNexus ? NEXUS_SPAWN_HEIGHT : beside ? BESIDE_HEIGHT : SPAWN_HEIGHT,
      z: position[1],
      mark: protection === 'vitality' ? 'heal' : saved ? 'shield' : damageMark(event),
      text: lost ? EMPTY_NEXUS_LABEL : nothing ? 'Sin daño' : `${protection === 'absorb' ? '' : saved ? '+' : '−'}${value}`,
      phrase: lost || nothing,
      scale: lost || nothing ? 0.95 : scaleFor(value) * (critical ? 1.06 : 1),
      critical,
      label: critical ? '¡Crítico!' : protection === 'absorb' ? 'Bloqueado' : protection === 'grant' ? 'Escudo' : protection === 'vitality' ? 'Aura vital' : periodicEffect(event) ?? (event.retaliation && event.type === 'damage' ? 'Contraataque' : undefined),
    }
    append(entry)
  }, [event, append])

  return (
    <group>
      {numbers.map((num) => (
        // Por delante de todos los rótulos: la chapa de un comandante cruzaba el sello por la mitad.
        <Html key={num.id} center position={[num.x, num.y, num.z]} distanceFactor={8} zIndexRange={[28, 24]}>
          <DamageFigure face={num} drift={num.phrase ? 0 : numberDrift(num.id)} scale={num.scale} still={reducedMotion} />
        </Html>
      ))}
    </group>
  )
})
