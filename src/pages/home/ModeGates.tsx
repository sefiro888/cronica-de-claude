import type { CSSProperties, PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { usePreferences } from '../../store/preferences'
import { withBase } from '../../utils/assets'
import styles from './ModeGates.module.css'

export type ModeId = 'escaramuza' | 'torre' | 'liga' | 'aprender' | 'atlas' | 'coleccion'

export interface ModeGate {
  readonly id: ModeId
  readonly to: string
  readonly name: string
  readonly tagline: string
  /** Cómo va el jugador en ese modo; cambia con su partida. */
  readonly status: string
  /** Hay algo esperándole: el portal lo señala con luz. */
  readonly calling?: boolean
}

/** Trozo de pintura que se ve al fondo de cada puerta y color de su luz. */
const SCENERY: Readonly<Record<ModeId, { art: string; at: string; zoom: string; light: string }>> = {
  escaramuza: { art: 'territorios-hierro-v1', at: '86% 78%', zoom: '330%', light: '#ff7a3c' },
  torre: { art: 'torre-asedio-v1', at: '70% 10%', zoom: '300%', light: '#4fe0e6' },
  liga: { art: 'territorios-imperios-v1', at: '55% 62%', zoom: '320%', light: '#ffcf5e' },
  aprender: { art: 'territorios-umbrales-v1', at: '55% 34%', zoom: '320%', light: '#ffb347' },
  atlas: { art: 'territorios-salvajes-v1', at: '52% 38%', zoom: '320%', light: '#6fd6ff' },
  coleccion: { art: 'territorios-umbrales-v1', at: '94% 40%', zoom: '330%', light: '#b58bff' },
}

/** El emblema se inclina hacia el puntero, como una pieza de verdad. */
const lean = (event: PointerEvent<HTMLElement>) => {
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--px', ((event.clientX - box.left) / box.width - 0.5).toFixed(3))
  event.currentTarget.style.setProperty('--py', ((event.clientY - box.top) / box.height - 0.5).toFixed(3))
}
const settle = (event: PointerEvent<HTMLElement>) => {
  event.currentTarget.style.setProperty('--px', '0')
  event.currentTarget.style.setProperty('--py', '0')
}

/** Las puertas del Nexo: todos los modos de juego, en grande y a un clic. */
export function ModeGates({ modes }: { modes: readonly ModeGate[] }) {
  const quiet = usePreferences((state) => state.reducedMotion)
  return (
    <nav className={styles.gates} aria-label="Modos de juego" data-quiet={quiet || undefined}>
      <ul>
        {modes.map((mode, index) => {
          const scenery = SCENERY[mode.id]
          return (
            <li key={mode.id} style={{ '--light': scenery.light, '--order': index } as CSSProperties}>
              <Link to={mode.to} className={styles.gate} data-mode={mode.id} data-calling={mode.calling || undefined}
                onPointerMove={lean} onPointerLeave={settle} aria-label={`${mode.name}. ${mode.tagline} ${mode.status}`}>
                <span className={styles.scene} aria-hidden="true" style={{
                  backgroundImage: `url(${withBase(`/assets/interface/${scenery.art}.webp`)})`,
                  backgroundPosition: scenery.at, backgroundSize: `auto ${scenery.zoom}`,
                }} />
                <span className={styles.beam} aria-hidden="true" />
                <img className={styles.emblem} src={withBase(`/assets/interface/modo-${mode.id}.webp`)} alt="" width="720" height="720" decoding="async" />
                <span className={styles.label}>
                  <strong>{mode.name}</strong>
                  <small>{mode.tagline}</small>
                  <em>{mode.status}</em>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
