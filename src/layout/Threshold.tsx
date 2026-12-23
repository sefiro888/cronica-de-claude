import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react'
import { useLocation } from 'react-router-dom'
import { ENTRY_CRIES } from '../battle/entryCries'
import { SCENARIO_ATLAS } from '../battle/scenarioEnvironments'
import { resolveScenario } from '../battle/scenarioForFaction'
import { FactionSigil } from '../components/FactionSigil'
import { FACTION_BY_ID, STARTER_DECKS } from '../game'
import { playSynthCue } from '../services/audio'
import { usePreferences } from '../store/preferences'
import { withBase } from '../utils/assets'
import { useThreshold } from './thresholdStore'
import styles from './Threshold.module.css'

/** Lo mínimo que se queda cerrada: lo justo para leer la frase. */
const HOLD_MS = 1500
const OPEN_MS = 900
/** Si la batalla no avisa, la puerta se abre igual: nunca deja a nadie fuera. */
const LIMIT_MS = 9000

function useGateArt(turn: number) {
  const selectedDeckId = usePreferences((state) => state.selectedDeckId)
  const scenario = usePreferences((state) => state.scenario)
  const faction = FACTION_BY_ID[STARTER_DECKS.find((deck) => deck.id === selectedDeckId)?.faction ?? 'fury']
  const scene = SCENARIO_ATLAS.find((entry) => entry.id === resolveScenario(scenario, faction.id)) ?? SCENARIO_ATLAS[0]!
  const lines = ENTRY_CRIES[faction.id]
  return { faction, scene, line: lines[turn % lines.length]! }
}

/** F39 · lo que se ve mientras llega una página: el campo de tu facción y su voz. */
export function LoadingArt() {
  const { faction, scene, line } = useGateArt(new Date().getMinutes())
  return <div className={styles.loading} role="status" aria-label="Cargando" style={{ '--accent': faction.accentColor } as CSSProperties}>
    <img src={withBase(scene.panorama)} alt="" />
    <div className={styles.words}><FactionSigil faction={faction.id} size="large" decorative /><strong>{faction.name}</strong><q>{line}</q></div>
  </div>
}

function Gate({ onDone }: { onDone: () => void }) {
  const [turn] = useState(() => Math.floor(Math.random() * 97))
  const { faction, scene, line } = useGateArt(turn)
  const [open, setOpen] = useState(false)
  const [rested, setRested] = useState(false)
  const ready = useThreshold((state) => state.ready)
  // Antes de pintar: la batalla no debe llegar a enseñar su primer fotograma suelto.
  useLayoutEffect(() => {
    useThreshold.setState({ holding: true })
    return () => useThreshold.setState({ holding: false })
  }, [])
  useEffect(() => {
    const rest = window.setTimeout(() => setRested(true), HOLD_MS)
    const limit = window.setTimeout(() => setOpen(true), LIMIT_MS)
    return () => { window.clearTimeout(rest); window.clearTimeout(limit) }
  }, [])
  const opening = open || (rested && ready)
  useEffect(() => {
    if (!opening) return undefined
    useThreshold.setState({ holding: false })
    if (!usePreferences.getState().muted) playSynthCue('gate')
    const timer = window.setTimeout(onDone, OPEN_MS)
    return () => window.clearTimeout(timer)
  }, [opening, onDone])
  const leaf = (side: 'left' | 'right') => <div className={styles.leaf} data-side={side}><img src={withBase(scene.panorama)} alt="" /></div>
  return <div className={styles.gate} data-open={opening || undefined} data-testid="umbral" role="status" aria-label={`Entrando en ${scene.name}`}
    style={{ '--accent': faction.accentColor } as CSSProperties}>
    {leaf('left')}{leaf('right')}
    <span className={styles.seam} aria-hidden="true" />
    <div className={styles.words}>
      <FactionSigil faction={faction.id} size="large" decorative />
      <strong>{scene.name}</strong>
      <small>{scene.setting}</small>
      <q>{line}</q>
    </div>
  </div>
}

/**
 * Se cierra solo al ir del menú a la batalla. Al recargar una partida, o con
 * movimiento reducido, no aparece: ahí lo que se quiere es seguir jugando.
 */
export function Threshold() {
  const { pathname } = useLocation()
  const reducedMotion = usePreferences((state) => state.reducedMotion)
  const [seen, setSeen] = useState(pathname)
  const [run, setRun] = useState(0)
  const [shut, setShut] = useState(false)
  const [done] = useState(() => () => setShut(false))
  // El arte se pide desde el menú: la puerta tiene que cerrarse ya pintada.
  const { scene } = useGateArt(0)
  const panorama = scene.panorama
  useEffect(() => {
    if (pathname === '/battle' || reducedMotion) return undefined
    const timer = window.setTimeout(() => { new Image().src = withBase(panorama) }, 1200)
    return () => window.clearTimeout(timer)
  }, [panorama, pathname, reducedMotion])
  if (seen !== pathname) {
    setSeen(pathname)
    const entering = pathname === '/battle' && !reducedMotion
    setShut(entering)
    if (entering) setRun(run + 1)
  }
  return shut ? <Gate key={run} onDone={done} /> : null
}
