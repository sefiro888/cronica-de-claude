import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { usePreferences } from '../store/preferences'
import { withBase } from '../utils/assets'
import styles from './OpeningCinematic.module.css'
import { useOpening } from './openingStore'

/** Con menos de 1.400 píxeles reales la versión ligera no se distingue y pesa menos de la mitad. */
const filmFor = (): string => {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  const wide = window.innerWidth * window.devicePixelRatio >= 1400
  return withBase(`/assets/intro/nexo-${wide && !connection?.saveData ? '1080' : 'ligera'}.mp4`)
}

const CONTROLS_MS = 2600
const FADE_MS = 700

export function OpeningCinematic() {
  const stage = useOpening((state) => state.stage)
  const { pathname, search } = useLocation()
  const arrival = useRef({ pathname, search })

  useEffect(() => {
    const { openingCinematic, reducedMotion } = usePreferences.getState()
    useOpening.getState().begin({
      enabled: openingCinematic,
      reducedMotion: reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
      path: arrival.current.pathname,
      automated: navigator.webdriver === true,
      forced: new URLSearchParams(arrival.current.search).has('presentacion'),
    })
  }, [])

  return stage === 'closed' ? null : <Overlay stage={stage} />
}

function Overlay({ stage }: { stage: 'gate' | 'film' }) {
  const video = useRef<HTMLVideoElement>(null)
  const primary = useRef<HTMLButtonElement>(null)
  const leavingTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [leaving, setLeaving] = useState(false)
  const [buffering, setBuffering] = useState(false)
  const [controls, setControls] = useState(true)
  const [source] = useState(filmFor)
  const muted = usePreferences((state) => state.muted)
  const volume = usePreferences((state) => state.masterVolume)
  const enabled = usePreferences((state) => state.openingCinematic)
  const setEnabled = usePreferences((state) => state.setOpeningCinematic)

  const leave = useCallback(() => {
    if (leavingTimer.current) return
    setLeaving(true)
    const film = video.current
    // El sonido baja con la imagen: cortarlo en seco suena a error.
    if (film) {
      const start = film.volume
      const began = performance.now()
      const fade = () => {
        const left = 1 - (performance.now() - began) / FADE_MS
        film.volume = Math.max(0, start * left)
        if (left > 0) requestAnimationFrame(fade); else film.pause()
      }
      fade()
    }
    leavingTimer.current = setTimeout(() => useOpening.getState().close(), FADE_MS)
  }, [])
  useEffect(() => () => clearTimeout(leavingTimer.current), [])

  const start = useCallback(() => {
    const film = video.current
    useOpening.getState().play()
    if (!film) return
    film.muted = muted
    film.volume = volume
    film.currentTime = 0
    // Si el navegador no puede reproducirlo, nadie se queda ante un fondo negro.
    film.play().catch((error: unknown) => { if ((error as DOMException).name !== 'AbortError') leave() })
  }, [leave, muted, volume])

  // «Ver la presentación» desde Inicio o Ajustes entra directamente en el vídeo.
  useEffect(() => {
    if (useOpening.getState().stage === 'film' && video.current?.paused) start()
    else primary.current?.focus()
    // Solo al abrir: `start` cambia si se toca el volumen y no debe rebobinar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); leave() }
      else if (stage === 'film') setControls(true)
    }
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = overflow; window.removeEventListener('keydown', onKey) }
  }, [leave, stage])

  useEffect(() => {
    if (stage !== 'film' || !controls) return
    const timer = setTimeout(() => setControls(false), CONTROLS_MS)
    return () => clearTimeout(timer)
  }, [controls, stage])

  return (
    <div className={styles.overlay} data-stage={stage} data-leaving={leaving || undefined} data-controls={controls || undefined}
      role="dialog" aria-modal="true" aria-label="Presentación de Crónicas del Nexo" data-testid="presentacion"
      onPointerMove={() => { if (stage === 'film') setControls(true) }}>
      <video ref={video} className={styles.film} src={source} preload={stage === 'gate' ? 'metadata' : 'auto'} playsInline
        aria-label="Vuelo hasta el Nexo, criaturas de los pueblos del juego, un sobre que se abre y el asedio de una torre" tabIndex={-1}
        onEnded={leave} onError={() => { if (stage === 'film') leave() }}
        onWaiting={() => setBuffering(true)} onPlaying={() => setBuffering(false)} />
      {stage === 'gate' && (
        <div className={styles.gate}>
          <img className={styles.backdrop} src={withBase('/assets/interface/nexo-convergencia-v1.webp')} alt="" />
          <span className={styles.shade} aria-hidden="true" />
          <div className={styles.titleBlock}>
            <p className={styles.name}>Crónicas<span>del Nexo</span></p>
            <button ref={primary} type="button" className={styles.enter} onClick={start}><span aria-hidden="true">▶</span> Entrar</button>
            <button type="button" className={styles.skipGate} onClick={leave}>Ir directamente al juego</button>
            <p className={styles.note}>Minuto y medio, con sonido e imágenes rápidas. Se puede saltar en cualquier momento.</p>
            <label className={styles.remember}>
              <input type="checkbox" checked={!enabled} onChange={(event) => setEnabled(!event.target.checked)} /> No mostrarla al abrir
            </label>
          </div>
        </div>
      )}
      {stage === 'film' && (
        <>
          {buffering && <span className={styles.loading} role="status">Cargando…</span>}
          <button type="button" className={styles.skip} onClick={leave} onFocus={() => setControls(true)}>Saltar <span aria-hidden="true">▸▸</span></button>
        </>
      )}
    </div>
  )
}
