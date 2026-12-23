import type { CSSProperties } from 'react'
import type { CommanderDefinition } from '../../game'
import { commanderFace } from '../../utils/commanderArt'
import styles from './Ascent.module.css'

export interface AscentFloor {
  readonly floor: number
  readonly commander?: CommanderDefinition | undefined
}

/** Sitio de cada piso: en zigzag, y más juntos cuantos más pisos hay. */
const place = (floor: number, count: number): { x: number; y: number } => ({
  x: 50 + (floor % 2 ? -1 : 1) * (count > 12 ? 27 : 19) + Math.sin(floor * 1.7) * 7,
  y: count === 1 ? 50 : 97 - ((floor - 1) / (count - 1)) * 92,
})

/** El camino hasta la cima, con la cara de cada rival en cuanto se conoce.
 * Es decorativo: el recorrido accesible está más abajo, en la lista de pisos. */
export function Ascent({ count, current, floors }: { count: number; current?: number | undefined; floors: readonly AscentFloor[] }) {
  const steps = Array.from({ length: count }, (_, index) => ({ floor: index + 1, ...place(index + 1, count) }))
  const line = (last: number) => steps.slice(0, last).map(({ x, y }) => `${x},${y}`).join(' ')
  return (
    <div className={styles.ascent} aria-hidden="true" data-long={count > 12 || undefined}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points={line(count)} />
        {current !== undefined && <polyline className={styles.walked} points={line(current)} />}
      </svg>
      <ol>
        {steps.map(({ floor, x, y }) => {
          const commander = floors.find((entry) => entry.floor === floor)?.commander
          const state = current === undefined ? undefined : floor < current ? 'done' : floor === current ? 'current' : undefined
          return (
            <li key={floor} data-state={state} data-summit={floor === count || undefined} style={{ '--x': `${x}%`, '--y': `${y}%` } as CSSProperties}>
              {commander ? <img src={commanderFace(commander)} alt="" /> : null}
              <b>{state === 'done' ? '✓' : floor}</b>
              {floor === count && <small>La cima: tu reflejo</small>}
              {state === 'current' && floor !== count && <small>Estás aquí</small>}
              {current === undefined && floor === 1 && <small>El primer umbral</small>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
