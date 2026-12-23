import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { useThreshold } from '../layout/thresholdStore'

/**
 * Mejora 85 · precompilar toda la escena. Lo que está en el encuadre se
 * compila al dibujarlo, pero lo que queda fuera (al girar la cámara o abrir
 * la vista cenital) se compilaba la primera vez que aparecía, con un tirón.
 * Se monta dentro del Suspense del escenario, así que solo corre cuando el
 * escenario ya ha cargado, y se hace en un momento libre del navegador.
 */
export function ScenePrecompile() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  useEffect(() => {
    let cancelled = false
    const prepare = () => {
      if (cancelled) return
      // `compile` y no `compileAsync`: este último llama a `compile` igual y
      // luego sondea cada material con `currentProgram.isReady()`; si un
      // material se libera entre medias (cambios de decorado), el sondeo
      // lanzaba «reading 'isReady'» sin que nada lo capturase (visto en
      // Laberinto, e2e/new-faction-routes.spec.ts).
      try {
        gl.compile(scene, camera)
      } catch {
        // Sin soporte, el render normal compilará cada material al usarlo.
      }
      // F31: el tirón de compilar queda detrás de la puerta; ahora ya puede abrirse.
      // Dos fotogramas después: la gráfica termina de compilar al dibujar el primero.
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!cancelled) useThreshold.setState({ ready: true }) }))
    }
    if (typeof window.requestIdleCallback === 'function') {
      const handle = window.requestIdleCallback(prepare, { timeout: 1500 })
      return () => { cancelled = true; window.cancelIdleCallback(handle) }
    }
    const handle = window.setTimeout(prepare, 600)
    return () => { cancelled = true; window.clearTimeout(handle) }
  }, [gl, scene, camera])
  return null
}
