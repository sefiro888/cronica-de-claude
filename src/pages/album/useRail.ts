import { useCallback, useEffect, useRef, useState } from 'react'

/** Sala que se recorre de lado: sabe si queda algo antes o después, para las flechas y el desvanecido. */
export const useRail = () => {
  const rail = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const measure = useCallback(() => {
    const element = rail.current
    if (!element) return
    const start = element.scrollLeft < 8
    const end = element.scrollLeft + element.clientWidth > element.scrollWidth - 8
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }))
  }, [])
  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  /** Avanza casi una pantalla: la última pieza a la vista queda como referencia. */
  const walk = (direction: 1 | -1) => {
    const element = rail.current
    if (!element) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: still ? 'auto' : 'smooth' })
  }

  return { rail, edges, measure, walk }
}
