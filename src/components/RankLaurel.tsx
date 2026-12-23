import type { CSSProperties } from 'react'
import { FACTION_RANKS } from '../store/factionRank'
import styles from './RankLaurel.module.css'

const LEAF = 'M0 0C3 -4 9 -6 14 -4C11 1 5 3 0 0Z'

/**
 * F83 · laurel del rango con tu facción, alrededor del retrato del comandante
 * (nunca de una carta): un par de hojas por escalón, de bronce a luz del Nexo.
 */
export function RankLaurel({ name }: { name: string }) {
  const level = FACTION_RANKS.findIndex((rank) => rank.name === name)
  if (level <= 0) return null
  const pairs = level + 1
  return <svg className={styles.laurel} data-level={level} viewBox="-60 -60 120 120" aria-hidden="true">
    {[1, -1].map((side) => <g key={side} transform={`scale(${side} 1)`}>
      <path className={styles.stem} d={`M0 54A54 54 0 0 0 ${(54 * Math.sin((pairs * 17 + 6) * Math.PI / 180)).toFixed(1)} ${(54 * Math.cos((pairs * 17 + 6) * Math.PI / 180)).toFixed(1)}`} />
      {Array.from({ length: pairs }, (_, index) => {
        const angle = 14 + index * 17
        return <g key={index} transform={`rotate(${-angle}) translate(0 54)`} style={{ '--leaf': index } as CSSProperties}>
          <path d={LEAF} transform="rotate(-24)" /><path d={LEAF} transform="rotate(30) scale(.86 -.86)" />
        </g>
      })}
    </g>)}
    {level === FACTION_RANKS.length - 1 && <path className={styles.gem} d="M0 -8L6 0L0 10L-6 0Z" transform="translate(0 54)" />}
  </svg>
}
