import { useEffect, useRef, useState } from 'react'
import { usePreferences } from '../../store/preferences'
import { withBase } from '../../utils/assets'
import { createLivingRenderer, type LivingRenderer } from './livingRenderer'
import styles from './LivingPainting.module.css'

export type PaintingName = 'nexo-convergencia-v1' | 'torre-asedio-v1' | 'territorios-hierro-v1' | 'territorios-imperios-v1' | 'territorios-salvajes-v1' | 'territorios-umbrales-v1'

const toRgb = (hex: string): [number, number, number] => {
  const value = Number.parseInt(hex.replace('#', ''), 16)
  return Number.isNaN(value) ? [0.66, 0.66, 0.66] : [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
}

/**
 * Una de las grandes pinturas del juego, con vida: agua, nubes, fuego y magia.
 * La imagen de siempre está debajo y es lo que se ve con movimiento reducido,
 * calidad gráfica baja, sin WebGL 2 o mientras carga.
 */
export function LivingPainting({ name, focus = [0.5, 0.5], className = '', eager = false, storm = 0, embers = 0.8, zoom = 1.05, tint = '#a8a8a8', alt }: {
  name: PaintingName
  focus?: readonly [number, number]
  className?: string | undefined
  eager?: boolean
  storm?: number
  embers?: number
  zoom?: number
  tint?: string
  /** Solo si la pintura cuenta algo que el texto de al lado no dice. */
  alt?: string
}) {
  const quiet = usePreferences((state) => state.reducedMotion || state.graphicsQuality === 'low')
  const holder = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [alive, setAlive] = useState(false)
  const [fx, fy] = focus

  useEffect(() => {
    const target = canvas.current
    const box = holder.current
    if (!target || !box || quiet || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const abort = new AbortController()
    let renderer: LivingRenderer | null = null
    let loading = false
    let visible = false
    let frame = 0
    let quality = 1
    let slow = 0
    let stuck = 0
    let last = 0
    const start = performance.now()
    const goal = { x: 0, y: 0 }
    const look = { x: 0, y: 0 }
    const color = toRgb(tint)
    const resize = () => {
      const scale = Math.min(window.devicePixelRatio, 1.25) * quality
      target.width = Math.max(2, Math.round(box.clientWidth * scale))
      target.height = Math.max(2, Math.round(box.clientHeight * scale))
    }
    const tick = (now: number) => {
      frame = 0
      if (!visible || !renderer) return
      const gap = last ? now - last : 0
      // Sin aceleración gráfica cada fotograma tarda décimas y arrastra a toda la
      // página: mejor la pintura quieta. Más de dos segundos es una pestaña dormida.
      stuck = gap > 110 && gap < 2000 ? stuck + 1 : 0
      if (stuck > 5) { renderer.dispose(); renderer = null; setAlive(false); return }
      slow = gap > 26 && gap < 2000 ? slow + 1 : Math.max(0, slow - 0.5)
      if (slow > 14 && quality > 0.45) { quality *= 0.78; slow = 0; resize() }
      last = now
      look.x += (goal.x - look.x) * 0.045
      look.y += (goal.y - look.y) * 0.045
      renderer.draw({ seconds: 20 + (now - start) / 1000, look: [look.x, look.y], focus: [fx, fy], zoom, storm, embers, tint: color })
      frame = requestAnimationFrame(tick)
    }
    const wake = () => { if (!frame && visible && renderer) { last = 0; frame = requestAnimationFrame(tick) } }
    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting)
      if (visible && !loading) {
        // La pintura y su mapa se piden al acercarse, no al abrir la página.
        loading = true
        createLivingRenderer(target, withBase(`/assets/interface/${name}.webp`), withBase(`/assets/interface/${name}-vida.png`), abort.signal)
          .then((made) => {
            if (abort.signal.aborted) { made?.dispose(); return }
            renderer = made
            if (!made) return
            resize()
            setAlive(true)
            wake()
          })
          .catch((error: unknown) => { if (!abort.signal.aborted) console.warn(error) })
      }
      wake()
    }, { rootMargin: '120px' })
    observer.observe(box)
    const onMove = (event: PointerEvent) => {
      goal.x = (event.clientX / window.innerWidth) * 2 - 1
      goal.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    const sizes = new ResizeObserver(() => { if (renderer) resize() })
    sizes.observe(box)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      abort.abort()
      cancelAnimationFrame(frame)
      observer.disconnect()
      sizes.disconnect()
      window.removeEventListener('pointermove', onMove)
      renderer?.dispose()
      setAlive(false)
    }
  }, [embers, fx, fy, name, quiet, storm, tint, zoom])

  const source = `/assets/interface/${name}`
  return (
    <div ref={holder} className={`${styles.painting} ${className}`} data-alive={alive || undefined} data-painting={name} aria-hidden={alt ? undefined : true}>
      <img src={withBase(`${source}.webp`)} alt={alt ?? ''} style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
        loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  )
}
