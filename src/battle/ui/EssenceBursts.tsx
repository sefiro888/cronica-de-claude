import { useState, type CSSProperties } from 'react'
import { FACTION_BY_ID } from '../../game/factions'
import type { ResourceState } from '../../game/types'
import { withBase } from '../../utils/assets'
import { BURST_STYLE, type BurstStyle } from '../essenceBurst'
import styles from './EssenceBursts.module.css'

/**
 * Estallido de los cristales del panel «Reserva de Esencia» (11 dic.,
 * petición del propietario). Cuando una fuente pasa de disponible a agotada,
 * su gema suelta un fogonazo, una onda y catorce esquirlas que se mueven según
 * el estilo de su facción: brasas que suben, cristal roto, esporas que flotan,
 * remolino, rayos, polvo de arena, salpicadura o cascotes. Cada estallido
 * ocupa la casilla de su gema en la rejilla sin moverla (va en posición
 * absoluta). Se detecta durante el render comparando con el estado anterior,
 * sin efectos, como el «−N» de EssenceSpend.
 */
export const PIP_SHARDS = 26

export interface PipShard {
  /** Punto medio y final del vuelo, en píxeles desde el centro de la gema. */
  mx: number
  my: number
  x: number
  y: number
  size: number
  delay: number
  duration: number
}

/** Vuelo de la esquirla `index` en el panel, según el estilo de la facción. */
export const pipShard = (style: BurstStyle, index: number): PipShard => {
  const angle = (index / PIP_SHARDS) * Math.PI * 2 + index * .55
  const cos = Math.cos(angle) * 1.6
  const sin = Math.sin(angle) * 1.6
  const tier = index % 3
  const odd = index % 2
  switch (style) {
    case 'embers':
      return { mx: cos * 10, my: -45 - tier * 12, x: cos * 18 + sin * 6, y: -100 - tier * 22, size: (4 + odd) * 1.7, delay: tier * .04, duration: (.9) * 1.35 + tier * .12 }
    case 'spores':
      return { mx: cos * 22 + 6, my: sin * 12 - 18, x: cos * 34 - 4, y: sin * 10 - 30 + tier * 8, size: (5 + tier) * 1.7, delay: tier * .06, duration: (1.15) * 1.35 }
    case 'spiral': {
      const turn = angle + 2.2
      return { mx: Math.cos(turn) * 22, my: Math.sin(turn) * 22 - 26, x: Math.cos(turn + 2.4) * 48, y: Math.sin(turn + 2.4) * 28 - 70, size: (5) * 1.7, delay: index * .02, duration: (.95) * 1.35 }
    }
    case 'radiant':
      return { mx: cos * 26, my: sin * 26, x: cos * 52, y: sin * 52, size: (3 + odd) * 1.7, delay: 0, duration: (.6) * 1.35 }
    case 'sand':
      return { mx: cos * 26, my: -8 - tier * 3, x: cos * 46, y: 10 + tier * 3, size: (3 + odd) * 1.7, delay: tier * .03, duration: (.8) * 1.35 }
    case 'splash':
      return { mx: cos * 12, my: -64 - tier * 12, x: cos * 26, y: 26, size: (4 + odd) * 1.7, delay: tier * .03, duration: (.85) * 1.35 }
    case 'rubble':
      return { mx: cos * 16, my: -18 - odd * 6, x: cos * 26, y: 22, size: (7 + tier) * 1.7, delay: 0, duration: (.7) * 1.35 }
    default:
      return { mx: cos * 20, my: sin * 20 - 14, x: cos * 38, y: sin * 26 + 18, size: (5 + tier) * 1.7, delay: 0, duration: (.8) * 1.35 }
  }
}

interface Burst { id: string; index: number; faction: ResourceState['faction']; key: number }

export function EssenceBursts({ resources, reducedMotion = false, folded = false }: { resources: readonly ResourceState[]; reducedMotion?: boolean; folded?: boolean }) {
  const [previous, setPrevious] = useState(resources)
  const [bursts, setBursts] = useState<readonly Burst[]>([])
  const [serial, setSerial] = useState(0)
  // Con la mano plegada las gemas no se ven y su animación se queda a medias: al
  // volver a abrirla estallaban todas juntas, tarde y sin haber pagado nada.
  if (folded && bursts.length) setBursts([])
  if (resources !== previous) {
    const was = new Map(previous.map((resource) => [resource.instanceId, resource.exhausted]))
    const fresh = reducedMotion || folded ? [] : resources.slice(0, 12).flatMap((resource, index) =>
      was.get(resource.instanceId) === false && resource.exhausted ? [{ id: resource.instanceId, index, faction: resource.faction, key: serial + index }] : [])
    if (fresh.length) {
      setBursts([...bursts.filter((burst) => !fresh.some((entry) => entry.id === burst.id)), ...fresh])
      setSerial(serial + 12)
    }
    setPrevious(resources)
  }
  return bursts.map((burst) => {
    const style = BURST_STYLE[burst.faction]
    const artUrl = `url('${withBase(`/assets/essences/${burst.faction}.webp`)}')`
    return (
      <i key={burst.key} className={styles.burst} data-style={style} data-testid="estallido-esencia" aria-hidden="true"
        // Con posición absoluta, una línea final «auto» llegaría hasta el borde de
        // la rejilla: hay que cerrar la casilla con «span 1».
        style={{
          gridColumn: `${burst.index + 1} / span 1`,
          gridRow: '1 / span 1',
          '--burst-color': FACTION_BY_ID[burst.faction].accentColor,
          '--burst-art': artUrl,
        } as CSSProperties}
        // El resplandor y la columna (::before, ::after) avisan también en nombre
        // del propio estallido: sin descartarlos se borraba a los 0,9 s, con las
        // esquirlas todavía en el aire, en vez de a los 1,9 que dura.
        onAnimationEnd={(event) => { if (event.target === event.currentTarget && !event.pseudoElement) setBursts((current) => current.filter((entry) => entry.key !== burst.key)) }}>
        <b className={styles.flash} />
        <b className={styles.ring} />
        <b className={styles.ring2} />
        <svg className={styles.runeCircle} viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="6 4 2 4" />
          <polygon points="50,8 86,72 14,72" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.85" />
          <polygon points="50,92 86,28 14,28" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.85" />
        </svg>
        <span className={styles.crackLine} />
        <span className={styles.crackLine2} />
        <span className={styles.crackLine3} />
        <span className={styles.q1} />
        <span className={styles.q2} />
        <span className={styles.q3} />
        <span className={styles.q4} />
        <span className={styles.q5} />
        <span className={styles.q6} />
        <span className={styles.q7} />
        <span className={styles.q8} />
        <span className={styles.q9} />
        <span className={styles.q10} />
        <span className={styles.q11} />
        <span className={styles.q12} />
        {Array.from({ length: PIP_SHARDS }, (_, index) => {
          const shard = pipShard(style, index)
          const bx = `${(index * 31) % 100}%`
          const by = `${(index * 47) % 100}%`
          return <em key={index} style={{
            '--mx': `${shard.mx}px`, '--my': `${shard.my}px`, '--x': `${shard.x}px`, '--y': `${shard.y}px`,
            '--size': `${shard.size}px`, '--bx': bx, '--by': by,
            animationDelay: `${shard.delay}s`, animationDuration: `${shard.duration}s`,
          } as CSSProperties} />
        })}
      </i>
    )
  })
}
