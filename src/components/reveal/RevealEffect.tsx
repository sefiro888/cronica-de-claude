import { useEffect, useRef, type RefObject } from 'react'
import type { FactionId, Rarity } from '../../game/types'
import { createRevealParticles } from './revealParticles'
import { createRevealRenderer, REVEAL_POWER, type RevealRenderer } from './revealRenderer'
import styles from './RevealEffect.module.css'

/** Alto máximo del lienzo de la escena: más no se aprecia y cuesta fluidez. */
const MAX_HEIGHT = 1080
const STILL_SECOND = 3

/**
 * Escena propia de la facción detrás de la carta descubierta, y sus partículas
 * por delante. Es solo decorado: si no hay WebGL 2 queda el resplandor de CSS.
 */
export function RevealEffect({ faction, rarity, cardId, anchor, reducedMotion }: {
  faction: FactionId
  rarity: Rarity
  /** Al cambiar de carta la escena vuelve a estallar sin recompilarse. */
  cardId: string
  anchor: RefObject<HTMLElement | null>
  reducedMotion: boolean
}) {
  const back = useRef<HTMLCanvasElement>(null)
  const front = useRef<HTMLCanvasElement>(null)
  const renderer = useRef<{ faction: FactionId; canvas: HTMLCanvasElement; value: RevealRenderer | null } | null>(null)

  useEffect(() => {
    const canvas = back.current
    const context = front.current?.getContext('2d')
    if (!canvas || !context || !front.current) return
    if (renderer.current?.canvas !== canvas || renderer.current.faction !== faction) {
      renderer.current?.value?.dispose()
      let value: RevealRenderer | null = null
      try {
        value = createRevealRenderer(canvas, faction)
      } catch (error) {
        // Un controlador gráfico caprichoso no puede impedir ver la carta.
        console.warn(error)
      }
      renderer.current = { faction, canvas, value }
    }
    const scene = renderer.current.value
    const power = REVEAL_POWER[rarity]
    const particles = createRevealParticles(context, faction, power)
    const overlay = front.current
    let quality = 0.8
    const resize = () => {
      const scale = Math.min(quality * Math.min(window.devicePixelRatio, 1.25), (MAX_HEIGHT * quality) / window.innerHeight)
      canvas.width = Math.round(window.innerWidth * scale)
      canvas.height = Math.round(window.innerHeight * scale)
      overlay.width = window.innerWidth
      overlay.height = window.innerHeight
    }
    const place = () => {
      const box = anchor.current?.getBoundingClientRect()
      if (!box || box.width === 0) return { x: window.innerWidth * 0.31, y: window.innerHeight / 2, halfWidth: window.innerHeight * 0.29, halfHeight: window.innerHeight * 0.41 }
      return { x: box.left + box.width / 2, y: box.top + box.height / 2, halfWidth: box.width / 2, halfHeight: box.height / 2 }
    }
    resize()
    let frame = 0
    const still = () => { resize(); scene?.draw({ card: place(), seconds: STILL_SECOND, power }) }
    if (reducedMotion) {
      // Una sola imagen quieta de la escena ya abierta; se repite cuando la
      // ilustración termina de cargar y ocupa su sitio.
      still()
      const settle = window.setTimeout(still, 350)
      window.addEventListener('resize', still)
      return () => { window.clearTimeout(settle); window.removeEventListener('resize', still) }
    }
    let start = 0
    let last = 0
    let slow = 0
    const tick = (now: number) => {
      if (!start) { start = now; last = now }
      const delta = Math.min(0.05, (now - last) / 1000)
      // En un equipo modesto se baja la resolución de la escena, nunca el ritmo.
      slow = now - last > 24 ? slow + 1 : Math.max(0, slow - 0.5)
      if (slow > 12 && quality > 0.35) { quality *= 0.75; slow = 0; resize() }
      last = now
      const seconds = (now - start) / 1000
      const card = place()
      scene?.draw({ card, seconds, power })
      particles.step(delta, seconds, card, overlay.width, overlay.height)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    window.addEventListener('resize', resize)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize) }
  }, [anchor, cardId, faction, rarity, reducedMotion])

  useEffect(() => () => { renderer.current?.value?.dispose(); renderer.current = null }, [])

  return (
    <>
      <canvas ref={back} className={styles.back} data-testid="escena-revelado" data-faction={faction} aria-hidden="true" />
      <canvas ref={front} className={styles.front} aria-hidden="true" />
    </>
  )
}
