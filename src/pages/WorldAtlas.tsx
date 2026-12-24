import type { CSSProperties, ReactNode } from 'react'
import { SCENARIO_ATLAS, type SceneId } from '../battle/scenarioEnvironments'
import { FACTION_LABELS, FactionSigil } from '../components/FactionSigil'
import type { Medal } from '../progress/medals'
import { withBase } from '../utils/assets'
import styles from './WorldAtlas.module.css'

// Coordenadas porcentuales de los hitos en la ilustración, con el Nexo libre
// en el centro. Se indexan por escenario para que el catálogo siga dando los nombres.
export const ATLAS_MARKERS: Readonly<Record<SceneId, readonly [number, number]>> = {
  fimbul: [17, 14],
  'lago-kalevala': [48, 10],
  'aether-citadel': [69.5, 11],
  'acropolis-olimpo': [91, 11],
  grove: [6.8, 29.8],
  'bastion-alba': [17.4, 28.9],
  foundry: [28.1, 28.9],
  'puerta-profunda': [38.5, 25],
  'caverna-micelio': [49.5, 32],
  'llanura-centauros': [50.4, 71.9],
  'laberinto-minotauros': [77.5, 36.8],
  'bastion-orcos': [31, 57.6],
  'jade-court': [79.4, 22.5],
  'wheel-ghat': [91.4, 36.8],
  'baluarte-tercios': [27, 43.2],
  'desguace-goblin': [62.8, 39],
  'umbral-vacio': [79, 51.1],
  'bestiary-ravine': [12, 58.7],
  'valle-colosos': [32, 71.9],
  sanctuary: [50, 57.5],
  'cripta-plaga': [74, 65.5],
  'solar-court': [91, 65.5],
  shore: [14, 87.4],
  'puerto-corsarios': [7.7, 73.1],
  duna: [42, 86.2],
  caldera: [65.6, 81],
  'ciudadela-alba': [13, 44.2],
  'carcel-grillete': [84, 79.9],
}

const SCENES = new Map(SCENARIO_ATLAS.map((scene) => [scene.id, scene]))

/** El Nexo, en el centro de la ilustración: de él salen los caminos. */
const NEXUS: readonly [number, number] = [50, 46]
/** El alto de la lámina en unidades de su ancho (1881 × 836). */
const RATIO = 836 / 1881 * 100

/** Mejora 110 · caminos de luz desde el Nexo hasta cada pueblo con el que ya se ha ganado. */
function Roads({ to }: { to: readonly SceneId[] }) {
  return <svg className={styles.roads} viewBox={`0 0 100 ${RATIO}`} preserveAspectRatio="none" aria-hidden="true">
    {to.map((id, index) => {
      const [x, y] = ATLAS_MARKERS[id]
      const from = [NEXUS[0], NEXUS[1] * RATIO / 100] as const
      const end = [x, y * RATIO / 100] as const
      // Curva suave, alternando el lado para que dos caminos vecinos no se pisen.
      const bend = (index % 2 ? 1 : -1) * 0.14
      const middle = [(from[0] + end[0]) / 2 - (end[1] - from[1]) * bend, (from[1] + end[1]) / 2 + (end[0] - from[0]) * bend]
      const d = `M${from[0]} ${from[1]} Q${middle[0]!.toFixed(2)} ${middle[1]!.toFixed(2)} ${end[0]} ${end[1].toFixed(2)}`
      return <g key={id} style={{ '--scene-accent': SCENES.get(id)!.accent } as CSSProperties}>
        <path className={styles.road} d={d} /><path className={styles.pulse} d={d} pathLength={100} style={{ animationDelay: `${-index * 0.7}s` }} />
      </g>
    })}
  </svg>
}

/** Alianzas y odios del pueblo elegido (G29): un hilo hasta cada uno, con su color. */
function Bonds({ from, to }: { from: SceneId; to: readonly { readonly id: SceneId; readonly kind: 'amistad' | 'odio' }[] }) {
  const [x0, y0] = ATLAS_MARKERS[from]
  return <svg className={styles.roads} viewBox={`0 0 100 ${RATIO}`} preserveAspectRatio="none" aria-hidden="true" key={from}>
    {to.map(({ id, kind }) => {
      const [x1, y1] = ATLAS_MARKERS[id]
      const [ay, by] = [y0 * RATIO / 100, y1 * RATIO / 100]
      return <path key={id} className={styles.bond} data-kind={kind} pathLength={100}
        d={`M${x0} ${ay.toFixed(2)} Q${((x0 + x1) / 2 - (by - ay) * 0.18).toFixed(2)} ${((ay + by) / 2 + (x1 - x0) * 0.18 - 2).toFixed(2)} ${x1} ${by.toFixed(2)}`} />
    })}
  </svg>
}

export function WorldAtlas<T extends SceneId>({ label, markers, selected, onSelect, roads = [], bonds = [], children }: {
  label: string
  markers: readonly { readonly id: T; readonly state?: string; readonly statusLabel?: string; readonly medal?: Medal }[]
  /** Territorios unidos al Nexo por un camino de luz. */
  roads?: readonly SceneId[]
  /** Con quién se lleva bien o mal el territorio elegido. */
  bonds?: readonly { readonly id: SceneId; readonly kind: 'amistad' | 'odio' }[]
  selected: T
  onSelect: (id: T) => void
  children?: ReactNode
}) {
  return <nav className={styles.map} aria-label={label}>
    <img className={styles.mapArt} src={withBase('/assets/scenarios/atlas-del-nexo.webp')} width={1881} height={836} alt="" />
    {roads.length > 0 && <Roads to={roads} />}
    {bonds.length > 0 && <Bonds from={selected} to={bonds} />}
    {children}
    {markers.map(({ id, state, statusLabel, medal }) => {
      const entry = SCENES.get(id)!
      const [x, y] = ATLAS_MARKERS[id]
      const name = `${FACTION_LABELS[entry.faction]} ${entry.name}`
      return <button type="button" key={id} className={styles.marker}
        aria-label={statusLabel ? `${name} · ${statusLabel}` : name} aria-pressed={id === selected}
        data-bond={bonds.find((bond) => bond.id === id)?.kind}
        data-state={state} onClick={() => onSelect(id)}
        style={{ '--map-x': `${x}%`, '--map-y': `${y}%`, '--scene-accent': entry.accent } as CSSProperties}>
        <span className={styles.medallion}><FactionSigil faction={entry.faction} decorative /></span>
        {medal && <span className={styles.medal} data-medal={medal} aria-hidden="true" />}
        {state === 'cleared' && <span className={styles.seal} aria-hidden="true">✓</span>}
        <span className={styles.markerName}>{entry.name}</span>
      </button>
    })}
  </nav>
}
