import { useEffect, useRef } from 'react'
import type { FactionId } from '../../game'
import { CLOTH_HEIGHT, CLOTH_WIDTH, drawStandard } from './paintStandard'
import type { Standard } from './standard'

const MARGIN = 14

/** El paño fuera del tablero. Con `wave`, ondea: tiras horizontales que se mecen más cuanto más abajo. */
export function StandardCloth({ faction, standard, wave = false, label, className }: {
  readonly faction: FactionId
  readonly standard?: Standard
  readonly wave?: boolean
  readonly label?: string
  readonly className?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const target = canvas.current?.getContext('2d')
    const source = document.createElement('canvas')
    source.width = CLOTH_WIDTH
    source.height = CLOTH_HEIGHT
    const cloth = source.getContext('2d')
    if (!target || !cloth) return undefined
    const draw = (time: number) => {
      target.clearRect(0, 0, CLOTH_WIDTH + MARGIN * 2, CLOTH_HEIGHT)
      if (!wave) { target.drawImage(source, MARGIN, 0); return }
      for (let y = 0; y < CLOTH_HEIGHT; y += 4) {
        const loose = (y / CLOTH_HEIGHT) ** 1.4
        const sway = Math.sin(time * 1.1) * 5 * loose + Math.sin(y * 0.021 - time * 2.4) * 7 * loose
        target.drawImage(source, 0, y, CLOTH_WIDTH, 4, MARGIN + sway, y, CLOTH_WIDTH, 4)
        const fold = Math.cos(y * 0.021 - time * 2.4) * loose
        target.globalCompositeOperation = 'source-atop'
        target.fillStyle = fold > 0 ? `rgba(255,244,220,${fold * 0.16})` : `rgba(4,5,10,${-fold * 0.34})`
        target.fillRect(0, y, CLOTH_WIDTH + MARGIN * 2, 4)
        target.globalCompositeOperation = 'source-over'
      }
    }
    const forget = drawStandard(cloth, faction, standard, () => draw(0))
    if (!wave) return forget
    let frame = 0
    let last = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (now - last < 33) return
      last = now
      draw(now / 1000)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); forget() }
  }, [faction, standard, wave])
  return <canvas ref={canvas} className={className} width={CLOTH_WIDTH + MARGIN * 2} height={CLOTH_HEIGHT} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />
}
