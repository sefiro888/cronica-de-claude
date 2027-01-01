import { woundStage } from './wounds'
import styles from './PortraitWounds.module.css'

/** Grietas de cada fase, sobre un lienzo de 160×150: las nuevas salen de las que ya había. */
const CRACKS: readonly (readonly string[])[] = [
  ['M160 18 132 34 122 58', 'M132 34 112 24 104 6'],
  ['M122 58 98 66 90 88', 'M122 58 136 78 160 84', 'M112 24 92 30 78 16', 'M0 122 20 112 30 92'],
  ['M98 66 82 54 62 58', 'M90 88 66 96 48 90 30 104', 'M136 78 128 104 140 128 134 150', 'M66 96 70 118 58 150', 'M30 92 14 74 0 70', 'M128 104 108 112 90 88'],
]

/**
 * I6 · Heridas que se ven: el retrato se agrieta y pierde color según baja la
 * Vida compartida. Va encima de la imagen, que tiene que ser su hermana: así
 * el desgaste no toca el arte y vale para los dos comandantes.
 */
export function PortraitWounds({ health, maxHealth }: { readonly health: number; readonly maxHealth: number }) {
  const stage = woundStage(health, maxHealth)
  return (
    <span className={styles.wounds} data-stage={stage} data-testid="heridas" aria-hidden="true">
      <svg viewBox="0 0 160 150" preserveAspectRatio="none">
        {CRACKS.slice(0, stage).map((paths, level) => (
          <g key={level}>{paths.map((path) => <path key={path} d={path} pathLength={1} />)}</g>
        ))}
      </svg>
    </span>
  )
}
