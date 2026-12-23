import { useProgress } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect } from 'react'
import { WebGLRenderTarget, type Camera, type Scene, type WebGLProgram, type WebGLRenderer } from 'three'
import { REFLECTING_WATER } from './materials/reflectionSkip'

/** Si la gráfica no contesta en este tiempo, se dibuja igual y ya compilará sobre la marcha. */
const PATIENCE = 6000
/** Lo que se espera a los modelos que aún se descargan, y el rato sin descargas que los da por llegados. */
const LOADING_PATIENCE = 3500
const QUIET = 140

const pending = (programs: readonly WebGLProgram[] | null): boolean =>
  (programs ?? []).some((program) => {
    try {
      return !(program as unknown as { isReady: () => boolean }).isReady()
    } catch {
      // Un material retirado entre medias se lleva su programa: ya no hay nada que esperar.
      return false
    }
  })

/** Pide todos los programas; el agua que refleja necesita los suyos, porque dibuja a una textura. */
const compileAll = (gl: WebGLRenderer, scene: Scene, camera: Camera): void => {
  try {
    gl.compile(scene, camera)
    if (!scene.getObjectByName(REFLECTING_WATER)) return
    const previous = gl.getRenderTarget()
    const target = new WebGLRenderTarget(1, 1)
    try {
      gl.setRenderTarget(target)
      gl.compile(scene, camera)
    } finally {
      gl.setRenderTarget(previous)
      target.dispose()
    }
  } catch {
    // Sin soporte, el render normal compilará cada material al usarlo.
  }
}

/**
 * Mejora 85 · compilar toda la escena antes de enseñarla.
 *
 * Al dibujar, Three estrena los programas de uno en uno y espera a cada cual.
 * Además, el campo se dibujaba antes de tener el escenario: todo se compilaba
 * una vez sin sus luces y otra con ellas, varios segundos con la página
 * parada. Ahora el lienzo no dibuja nada (`Board3D` lo tiene en pausa) hasta
 * que esto, que vive dentro del Suspense del escenario, pide todos los
 * programas de golpe y la gráfica los tiene listos. Antes espera a los modelos
 * sueltos: un farol que llega tarde trae su luz, y una luz más obliga a
 * compilar otra vez el campo entero.
 */
export function ScenePrecompile({ onBuilt }: { onBuilt: () => void }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)

  useLayoutEffect(() => {
    const started = performance.now()
    let quietSince = started
    let asked = 0
    const watch = window.setInterval(() => {
      const now = performance.now()
      if (!asked) {
        if (useProgress.getState().active) quietSince = now
        if (now - quietSince < QUIET && now - started < LOADING_PATIENCE) return
        asked = now
        compileAll(gl, scene, camera)
        return
      }
      if (pending(gl.info.programs) && now - asked < PATIENCE) return
      window.clearInterval(watch)
      onBuilt()
    }, 30)
    return () => window.clearInterval(watch)
  }, [gl, scene, camera, onBuilt])

  // Lo que llega después (efectos, piezas que aún se descargaban) se prepara en un rato libre.
  useEffect(() => {
    const timer = window.setTimeout(() => compileAll(gl, scene, camera), 2500)
    return () => window.clearTimeout(timer)
  }, [gl, scene, camera])
  return null
}

/**
 * Primer fotograma con el campo completo: lo pide (con movimiento reducido el
 * lienzo solo dibuja a petición) y avisa a la puerta (F31) dos después, cuando
 * ya está en pantalla.
 */
export function FirstFrame({ onShown }: { onShown: () => void }) {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    invalidate()
    let handle = requestAnimationFrame(() => { handle = requestAnimationFrame(onShown) })
    return () => cancelAnimationFrame(handle)
  }, [invalidate, onShown])
  return null
}
