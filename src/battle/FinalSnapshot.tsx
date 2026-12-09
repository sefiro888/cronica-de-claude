import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { saveFinalPhoto } from './finalPhotos'

const WIDTH = 640

/**
 * Toma la foto final (V88) un instante después del desenlace, cuando las
 * cartas ya saludan o se inclinan. Se pinta el fotograma y se copia en el
 * mismo instante: sin `preserveDrawingBuffer` el lienzo WebGL se borra
 * después de presentarse, así que no vale leerlo más tarde.
 */
export function FinalSnapshot({ active, won, delayMs }: { active: boolean; won: boolean; delayMs: number }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    if (!active) return undefined
    const timer = window.setTimeout(() => {
      try {
        gl.render(scene, camera)
        const source = gl.domElement
        const copy = document.createElement('canvas')
        copy.width = WIDTH
        copy.height = Math.round(WIDTH * source.height / Math.max(1, source.width))
        copy.getContext('2d')?.drawImage(source, 0, 0, copy.width, copy.height)
        saveFinalPhoto({ takenAt: Date.now(), won, image: copy.toDataURL('image/jpeg', 0.74) })
      } catch {
        // Una foto que falla no debe estropear el final de la partida.
      }
    }, delayMs)
    return () => window.clearTimeout(timer)
  }, [active, won, delayMs, gl, scene, camera])
  return null
}
