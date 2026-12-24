import { useEffect, type CSSProperties } from 'react'
import { SCENARIO_ATLAS, type SceneId } from '../battle/scenarioEnvironments'
import { SLEEP_MINUTES, useListening } from '../store/listening'
import { usePreferences } from '../store/preferences'
import { withBase } from '../utils/assets'
import styles from './ListeningBar.module.css'

const neighbour = (scene: SceneId, step: 1 | -1): SceneId => {
  const at = SCENARIO_ATLAS.findIndex((entry) => entry.id === scene)
  return SCENARIO_ATLAS[(at + step + SCENARIO_ATLAS.length) % SCENARIO_ATLAS.length]!.id
}

/** G41 · el lugar que suena de fondo mientras se mira el juego o se hace otra cosa. */
export function ListeningBar() {
  const { scene, minutes, until, listen, sleepIn, stop } = useListening()
  const { musicVolume, masterVolume, muted, setVolume, setMuted } = usePreferences()
  useEffect(() => {
    if (!scene || until === undefined) return undefined
    const timer = window.setTimeout(stop, Math.max(0, until - Date.now()))
    return () => window.clearTimeout(timer)
  }, [scene, until, stop])
  const place = SCENARIO_ATLAS.find((entry) => entry.id === scene)
  if (!place) return null
  const silent = muted || musicVolume === 0 || masterVolume === 0
  return (
    <aside className={styles.bar} aria-label="Lugar que estás escuchando" data-testid="escuchando" data-silent-click data-silent={silent || undefined}
      style={{ '--place': place.accent } as CSSProperties}>
      <img src={withBase(place.panorama)} alt="" />
      <span className={styles.waves} aria-hidden="true">{[0, 1, 2, 3, 4].map((wave) => <i key={wave} />)}</span>
      <p aria-live="polite"><small>{silent ? 'Sonido apagado' : 'Estás escuchando'}</small><strong>{place.name}</strong></p>
      <div className={styles.controls}>
        <button type="button" onClick={() => listen(neighbour(place.id, -1))} aria-label="Lugar anterior">‹</button>
        <button type="button" onClick={() => listen(neighbour(place.id, 1))} aria-label="Lugar siguiente">›</button>
      </div>
      <label className={styles.volume}><span>Volumen</span>
        <input type="range" min="0" max="1" step="0.05" value={muted ? 0 : musicVolume}
          onChange={(event) => { setMuted(false); setVolume('musicVolume', Number(event.target.value)) }} />
      </label>
      <label className={styles.sleep}><span>Se apaga</span>
        <select value={minutes} onChange={(event) => sleepIn(Number(event.target.value), Date.now())}>
          {SLEEP_MINUTES.map((option) => <option key={option} value={option}>{option ? `en ${option} min` : 'nunca'}</option>)}
        </select>
      </label>
      <button type="button" className={styles.close} onClick={stop} aria-label="Dejar de escuchar">×</button>
    </aside>
  )
}
