import type { CSSProperties, ReactNode } from 'react'
import { SCENARIO_ATLAS, type SceneId } from '../battle/scenarioEnvironments'
import { FACTION_LABELS, FactionSigil } from '../components/FactionSigil'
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

export function WorldAtlas<T extends SceneId>({ label, markers, selected, onSelect, children }: {
  label: string
  markers: readonly { readonly id: T; readonly state?: string; readonly statusLabel?: string }[]
  selected: T
  onSelect: (id: T) => void
  children?: ReactNode
}) {
  return <nav className={styles.map} aria-label={label}>
    <img className={styles.mapArt} src={withBase('/assets/scenarios/atlas-del-nexo.webp')} width={1881} height={836} alt="" />
    {children}
    {markers.map(({ id, state, statusLabel }) => {
      const entry = SCENES.get(id)!
      const [x, y] = ATLAS_MARKERS[id]
      const name = `${FACTION_LABELS[entry.faction]} ${entry.name}`
      return <button type="button" key={id} className={styles.marker}
        aria-label={statusLabel ? `${name} · ${statusLabel}` : name} aria-pressed={id === selected}
        data-state={state} onClick={() => onSelect(id)}
        style={{ '--map-x': `${x}%`, '--map-y': `${y}%`, '--scene-accent': entry.accent } as CSSProperties}>
        <span className={styles.medallion}><FactionSigil faction={entry.faction} decorative /></span>
        {state === 'cleared' && <span className={styles.seal} aria-hidden="true">✓</span>}
        <span className={styles.markerName}>{entry.name}</span>
      </button>
    })}
  </nav>
}
