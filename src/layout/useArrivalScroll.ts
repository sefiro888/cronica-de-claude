import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const PATIENCE_MS = 2500

/**
 * Cada sección se abre por arriba. El enrutador conserva la altura de la página
 * anterior, y al pulsar «Mazos» desde el final del Álbum se aparecía a mitad de
 * los mazos. Con un enlace a un apartado («/settings#reglas») se va hasta él,
 * esperando a que la página termine de cargar. Al volver atrás no se toca: ahí
 * el navegador ya recuerda dónde se estaba.
 */
export const useArrivalScroll = (): void => {
  const { pathname, hash } = useLocation()
  const how = useNavigationType()
  useEffect(() => {
    if (how === 'POP') return undefined
    if (!hash) {
      window.scrollTo(0, 0)
      return undefined
    }
    const id = decodeURIComponent(hash.slice(1))
    const until = performance.now() + PATIENCE_MS
    let frame = 0
    const seek = () => {
      const target = document.getElementById(id)
      if (target) target.scrollIntoView({ block: 'start' })
      else if (performance.now() < until) frame = window.requestAnimationFrame(seek)
    }
    seek()
    return () => window.cancelAnimationFrame(frame)
  }, [pathname, hash, how])
}
