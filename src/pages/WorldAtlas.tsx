import { useState, type CSSProperties, type ReactNode } from 'react'
import { SCENARIO_ATLAS, type SceneId } from '../battle/scenarioEnvironments'
import { FACTION_LABELS, FactionSigil } from '../components/FactionSigil'
import type { Medal } from '../progress/medals'
import { withBase } from '../utils/assets'
import { shortFactionName } from '../utils/cardLabels'
import styles from './WorldAtlas.module.css'

// Hitos repartidos alrededor del Nexo en un mundo continuo, sin franjas para las facciones nuevas.
// Los marcadores se sitúan bajo cada hito para dejar visible la arquitectura.
export const ATLAS_MARKERS: Readonly<Record<SceneId, readonly [number, number]>> = {
  'fimbul': [8, 14],
  'lago-kalevala': [25, 15],
  'aether-citadel': [42, 15],
  'ciudadela-alba': [58, 16],
  'acropolis-olimpo': [76, 14],
  'jade-court': [91, 16],
  'grove': [8, 35],
  'bastion-alba': [24, 33],
  'foundry': [38, 33],
  'puerta-profunda': [64, 34],
  'wheel-ghat': [79, 34],
  'llanura-centauros': [93, 36],
  'bestiary-ravine': [8, 55],
  'baluarte-tercios': [24, 53],
  'sanctuary': [65, 56],
  'laberinto-minotauros': [80, 54],
  'solar-court': [93, 55],
  'puerto-corsarios': [7, 73],
  'shore': [22, 72],
  'bastion-orcos': [36, 73],
  'caverna-micelio': [50, 72],
  'valle-colosos': [64, 73],
  'umbral-vacio': [78, 72],
  'cripta-plaga': [92, 74],
  'corte-de-las-lamparas': [9, 91],
  'duna': [25, 92],
  'caldera': [41, 91],
  'desguace-goblin': [57, 92],
  'carcel-grillete': [73, 91],
  'claro-de-la-luna': [89, 92],
}

const SCENES = new Map(SCENARIO_ATLAS.map((scene) => [scene.id, scene]))

/** El Nexo, en el centro de la ilustración: de él salen los caminos. */
const NEXUS: readonly [number, number] = [49, 47]
/** El alto de la lámina en unidades de su ancho (1536 × 1024). */
const RATIO = 1024 / 1536 * 100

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
  const [zoom, setZoom] = useState(1)
  return <>
    <div className={styles.mapControls} aria-label="Tamaño del Atlas">
      <span>Un solo mundo · 30 pueblos</span>
      <button type="button" disabled={zoom === 1} onClick={() => setZoom(Math.max(1, zoom - .25))}>Reducir</button>
      <button type="button" disabled={zoom === 2} onClick={() => setZoom(Math.min(2, zoom + .25))}>Ampliar</button>
      <button type="button" disabled={zoom === 1} onClick={() => setZoom(1)}>Ver todo</button>
      <small>30 territorios con el mismo espacio. Selecciona un pueblo o amplía para ver sus detalles.</small>
    </div>
    <div className={styles.mapViewport}>
    <nav className={styles.map} aria-label={label} style={{ width: `${zoom * 100}%`, maxWidth: `${zoom * 117}vh` }}>
    <img className={styles.mapArt} src={withBase('/assets/scenarios/atlas-organico-30.webp')} width={1536} height={1024} alt="" />
    {roads.length > 0 && <Roads to={roads} />}
    {bonds.length > 0 && <Bonds from={selected} to={bonds} />}
    {children}
    {markers.map(({ id, state, statusLabel, medal }) => {
      const entry = SCENES.get(id)!
      const [x, y] = ATLAS_MARKERS[id]
      const name = `${FACTION_LABELS[entry.faction]} ${entry.name}`
      return <button type="button" key={id} className={styles.marker}
        title={name} aria-label={statusLabel ? `${name} · ${statusLabel}` : name} aria-pressed={id === selected}
        data-bond={bonds.find((bond) => bond.id === id)?.kind}
        data-state={state} onClick={() => onSelect(id)}
        style={{ '--map-x': `${x}%`, '--map-y': `${y}%`, '--scene-accent': entry.accent } as CSSProperties}>
        <span className={styles.medallion}><FactionSigil faction={entry.faction} decorative /></span>
        {medal && <span className={styles.medal} data-medal={medal} aria-hidden="true" />}
        {state === 'cleared' && <span className={styles.seal} aria-hidden="true">✓</span>}
        <span className={styles.markerName}>{shortFactionName(entry.faction)}</span>
      </button>
    })}
  </nav></div></>
}
