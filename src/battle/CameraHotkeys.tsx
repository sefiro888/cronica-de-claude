import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { CAMERA_TARGET } from './grid/gridCoordinates'

const STORAGE_KEY = 'cronicas-nexo-vistas-camara'
const GLIDE_MS = 420
/** El ángulo más cenital que permite la partida (minPolarAngle de OrbitControls). */
const TOP_POLAR = 0.73

type SavedView = readonly [number, number, number]

const loadViews = (): (SavedView | null)[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? [0, 1, 2].map((index) => {
      const view = parsed[index] as unknown
      return Array.isArray(view) && view.length === 3 && view.every((n) => typeof n === 'number') ? view as unknown as SavedView : null
    }) : [null, null, null]
  } catch {
    return [null, null, null]
  }
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/**
 * Atajos de cámara para PC (V64 y V68):
 * - **V** alterna la vista desde arriba (lo más cenital que permite la
 *   partida) y vuelve a la posición anterior.
 * - **F1, F2, F3** recuperan una vista guardada; **Mayús + F1…F3** guardan la
 *   actual. Se recuerdan en este navegador.
 *
 * - **Z** acerca la cámara a la ficha seleccionada (V65) y vuelve al pulsarla
 *   otra vez; el doble clic ya abre la ficha de la carta y no se toca.
 *
 * La cámara se desliza en vez de saltar, y OrbitControls sigue mandando:
 * solo se mueve su posición y, al acercarse, el punto que orbita.
 */
export function CameraHotkeys({ disabled = false, focus }: { disabled?: boolean; focus?: readonly [number, number] }) {
  const camera = useThree((state) => state.camera)
  const glide = useRef<{ from: Vector3; to: Vector3; start: number; aimFrom?: Vector3; aimTo?: Vector3 } | null>(null)
  const zoomed = useRef<{ position: Vector3 } | null>(null)
  const focusRef = useRef(focus)
  useEffect(() => { focusRef.current = focus }, [focus])
  const beforeTop = useRef<Vector3 | null>(null)
  const views = useRef<(SavedView | null)[]>(loadViews())

  useEffect(() => {
    if (disabled) return undefined
    const target = new Vector3(...CAMERA_TARGET)
    const goTo = (to: Vector3) => { glide.current = { from: camera.position.clone(), to, start: performance.now() } }
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || isTyping(event.target)) return
      const key = event.key.toLowerCase()
      if (key === 'z') {
        const aim = new Vector3(...CAMERA_TARGET)
        if (zoomed.current) {
          // Vuelta: posición previa y de nuevo el centro del tablero.
          glide.current = { from: camera.position.clone(), to: zoomed.current.position, start: performance.now(), aimFrom: undefined, aimTo: aim }
          zoomed.current = null
          event.preventDefault()
          return
        }
        const spot = focusRef.current
        if (!spot) return
        event.preventDefault()
        const card = new Vector3(spot[0], 0.6, spot[1])
        // Lo más cerca que permite la partida (CAMERA_MIN_DISTANCE = 7), sobre la ficha.
        const offset = camera.position.clone().sub(aim).setLength(7.2)
        zoomed.current = { position: camera.position.clone() }
        glide.current = { from: camera.position.clone(), to: card.clone().add(offset), start: performance.now(), aimFrom: undefined, aimTo: card }
        return
      }
      if (key === 'v') {
        event.preventDefault()
        if (beforeTop.current) {
          goTo(beforeTop.current)
          beforeTop.current = null
          return
        }
        beforeTop.current = camera.position.clone()
        const offset = camera.position.clone().sub(target)
        const radius = offset.length()
        const azimuth = Math.atan2(offset.x, offset.z)
        goTo(new Vector3(
          target.x + radius * Math.sin(TOP_POLAR) * Math.sin(azimuth),
          target.y + radius * Math.cos(TOP_POLAR),
          target.z + radius * Math.sin(TOP_POLAR) * Math.cos(azimuth),
        ))
        return
      }
      const slot = ['f1', 'f2', 'f3'].indexOf(key)
      if (slot < 0) return
      event.preventDefault()
      if (event.shiftKey) {
        views.current[slot] = [camera.position.x, camera.position.y, camera.position.z]
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(views.current)) } catch { /* sin almacenamiento: la vista vale para esta sesión */ }
        return
      }
      const saved = views.current[slot]
      if (saved) {
        beforeTop.current = null
        goTo(new Vector3(...saved))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [camera, disabled])

  useFrame(({ camera: current, controls }) => {
    const run = glide.current
    if (!run) return
    const t = Math.min(1, (performance.now() - run.start) / GLIDE_MS)
    const eased = 1 - (1 - t) ** 3
    current.position.lerpVectors(run.from, run.to, eased)
    const orbit = controls as { update?: () => void; target?: Vector3 } | null
    if (run.aimTo && orbit?.target) {
      if (!run.aimFrom) run.aimFrom = orbit.target.clone()
      orbit.target.lerpVectors(run.aimFrom, run.aimTo, eased)
    }
    orbit?.update?.()
    if (t >= 1) glide.current = null
  })
  return null
}
