import type { CSSProperties } from 'react'
import type { CardDefinition, FactionId } from '../../game/types'
import { SCENARIO_ENVIRONMENTS } from '../../battle/scenarioEnvironments'
import { usePreferences } from '../../store/preferences'
import { withBase } from '../../utils/assets'
import styles from './InspectorWorld.module.css'

const WORLD_BY_FACTION = Object.fromEntries(
  Object.values(SCENARIO_ENVIRONMENTS).map((scene) => [scene.faction, scene]),
) as Partial<Record<FactionId, (typeof SCENARIO_ENVIRONMENTS)[keyof typeof SCENARIO_ENVIRONMENTS]>>

/**
 * El mundo de la carta como sala de exposición: la panorámica de su facción al
 * fondo, el color de su ilustración en la niebla y lo que flota en su aire
 * (brasas, nieve, hojas, esporas…). Todo es CSS: no compite con el tablero.
 */
export function InspectorWorld({ card }: { readonly card: CardDefinition }) {
  const quiet = usePreferences((state) => state.reducedMotion || state.graphicsQuality === 'low')
  const world = WORLD_BY_FACTION[card.faction]
  return (
    <div className={styles.world} data-quiet={quiet || undefined} aria-hidden="true">
      {world && <div className={styles.vista} style={{ backgroundImage: `url(${withBase(world.panorama)})` }} />}
      <div className={styles.haze} style={{ backgroundImage: `url(${withBase(card.art.webp)})` }} />
      <div className={styles.floor} />
      <div className={styles.air} data-family={world?.family ?? 'motes'}>
        {Array.from({ length: 22 }, (_, index) => (
          <i key={index} style={{
            '--x': `${(index * 41 + 7) % 100}%`, '--y': `${(index * 29 + 11) % 100}%`, '--size': 0.6 + ((index * 7) % 10) / 9,
            '--delay': `${-index * 1.37}s`, '--time': `${8 + (index * 5) % 9}s`,
          } as CSSProperties} />
        ))}
      </div>
    </div>
  )
}
