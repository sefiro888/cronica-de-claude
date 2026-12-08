import type { CSSProperties } from 'react'
import type { AnimationEvent } from '../game'
import styles from './ImpactFlash.module.css'

interface FlashLook {
  readonly tone: string
  readonly core: string
  readonly strength: number
  readonly durationMs: number
}

/**
 * Qué golpes merecen destello de pantalla. Se reserva a los momentos
 * importantes: si cada pinchazo de 1 tiñera la pantalla, el golpazo dejaría
 * de distinguirse y la partida cansaría a los diez minutos.
 */
export const impactFlashFor = (event?: AnimationEvent): FlashLook | undefined => {
  if (!event) return undefined
  if (event.type === 'nexus-damage') return { tone: 'rgba(150, 10, 0, .85)', core: 'rgba(255, 210, 160, .9)', strength: .7, durationMs: 460 }
  if (event.type === 'destroy') return { tone: 'rgba(60, 0, 0, .8)', core: 'rgba(255, 240, 210, .75)', strength: .5, durationMs: 380 }
  if (event.type === 'damage' && (event.amount ?? 0) >= 3) {
    const heft = Math.min(1, ((event.amount ?? 0) - 2) / 5)
    return { tone: 'rgba(90, 20, 0, .75)', core: 'rgba(255, 230, 190, .7)', strength: .22 + .3 * heft, durationMs: 260 + 140 * heft }
  }
  if (event.type === 'spell' && /^commander-[a-z]+-power$/.test(event.effectId ?? '')) return { tone: 'rgba(40, 20, 80, .75)', core: 'rgba(255, 250, 230, .85)', strength: .55, durationMs: 420 }
  return undefined
}

/** Capa HTML sobre el lienzo: viñeta y núcleo de luz del golpe, sin tocar la escena 3D. */
export function ImpactFlash({ event, reducedMotion }: { event?: AnimationEvent; reducedMotion: boolean }) {
  const look = reducedMotion ? undefined : impactFlashFor(event)
  if (!look || !event) return null
  const style = {
    '--flash-tone': look.tone,
    '--flash-core': look.core,
    '--flash-strength': look.strength,
    '--flash-ms': `${look.durationMs}ms`,
  } as CSSProperties
  return (
    <>
      <div key={`v-${event.id}`} className={styles.flash} style={style} data-testid="impact-flash" aria-hidden="true" />
      {/* El núcleo blanco va centrado en pantalla: solo encaja en los golpes
          que llenan el encuadre (Nexo y poderes), no en un choque lateral. */}
      {look.strength >= .55 && <div key={`c-${event.id}`} className={styles.core} style={style} aria-hidden="true" />}
    </>
  )
}
