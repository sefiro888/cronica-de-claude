import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'

/** Lo que se le da al navegador para recuperar la gráfica por sí mismo. */
const PATIENCE = 4000

/** Avisa si la tarjeta gráfica suelta el lienzo y no vuelve: antes se quedaba negro sin decir nada. */
export function ContextWatch({ onLost }: { readonly onLost: () => void }) {
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(() => {
    let timer = 0
    const lost = (event: Event) => { event.preventDefault(); timer = window.setTimeout(onLost, PATIENCE) }
    const back = () => window.clearTimeout(timer)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', back)
    return () => {
      window.clearTimeout(timer)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', back)
    }
  }, [canvas, onLost])
  return null
}
