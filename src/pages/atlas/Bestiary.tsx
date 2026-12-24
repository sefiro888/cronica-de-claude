import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { CardInspector } from '../../components'
import { FactionSigil } from '../../components/FactionSigil'
import { CARD_BY_ID, FACTION_BY_ID } from '../../game'
import { playSynthCue } from '../../services/audio'
import { isCardDiscovered, useCollection } from '../../store/collection'
import { usePreferences } from '../../store/preferences'
import { withBase } from '../../utils/assets'
import { BESTIARY, BESTIARY_LEFT, PERSON, metresLabel, rulerStep } from './bestiaryEntries'
import styles from './Bestiary.module.css'

interface View { readonly scale: number; readonly centre: number; readonly person: number }

const art = (id: string) => withBase(`assets/bestiario/${id}.webp`)
const PERSON_WIDTH = PERSON.height * PERSON.ratio
const TRAVEL_MS = 1100
/** La línea del suelo y el centro de la elegida, en parte de la ventana: arriba a la izquierda va el texto. */
const GROUND = 0.89
const CENTRE = 0.59

/** Encuadre que deja a una criatura entera, con la persona a su izquierda. */
const viewOf = (index: number, width: number, height: number): View => {
  const { height: tall, ratio, lift = 0 } = BESTIARY[index]!
  const wide = tall * ratio
  // Las que miden menos que una persona se encuadran con ella entera al lado; el colibrí, no: sería un punto.
  const frame = tall > 0.5 ? Math.max(tall + lift, PERSON.height * 1.35) : tall + lift
  const scale = Math.min(height * 0.62 / frame, width * 0.56 / wide)
  const person = BESTIARY_LEFT[index]! - PERSON_WIDTH * 1.25
  return { scale, centre: BESTIARY_LEFT[index]! + wide * 0.5, person }
}

/**
 * Bestiario a escala: una sola línea de suelo con todas las criaturas en su
 * tamaño. La cámara se aleja al pasar a la siguiente, y la persona va con ella.
 */
export function Bestiary({ onClose }: { readonly onClose: () => void }) {
  const [index, setIndex] = useState(1)
  const [inspecting, setInspecting] = useState(false)
  const { muted, reducedMotion } = usePreferences()
  const owned = useCollection((state) => state.owned)
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const person = useRef<HTMLImageElement>(null)
  const tag = useRef<HTMLSpanElement>(null)
  const figures = useRef<(HTMLButtonElement | null)[]>([])
  const view = useRef<View | undefined>(undefined)
  const entry = BESTIARY[index]!
  const card = CARD_BY_ID[entry.cardId]!
  const known = isCardDiscovered(entry.cardId, owned)

  const paint = useCallback((now: View) => {
    const box = stage.current
    const surface = canvas.current
    const pen = surface?.getContext('2d')
    if (!box || !surface || !pen) return
    view.current = now
    const { clientWidth: width, clientHeight: height } = box
    const ground = height * GROUND
    const put = (element: HTMLElement | null, left: number, base: number, wide: number, tall: number) => {
      if (!element) return
      const x = (left - now.centre) * now.scale + width * CENTRE
      const w = wide * now.scale
      const h = tall * now.scale
      const y = ground - base * now.scale - h
      // Fuera de la vista o tan enorme que solo sería una mancha: no se pinta.
      const seen = x < width && x + w > 0 && y < height && w > 1 && h < height * 40
      element.style.visibility = seen ? 'visible' : 'hidden'
      if (seen) { element.style.width = `${w}px`; element.style.height = `${h}px`; element.style.transform = `translate(${x}px, ${y}px)` }
    }
    BESTIARY.forEach((item, at) => put(figures.current[at] ?? null, BESTIARY_LEFT[at]!, (item.lift ?? 0) - (item.sunk ?? 0) * item.height, item.height * item.ratio, item.height))
    put(person.current, now.person, 0, PERSON_WIDTH, PERSON.height)
    if (tag.current) {
      const top = Math.max(ground - PERSON.height * now.scale - 44, height * 0.34)
      tag.current.style.transform = `translate(${(now.person + PERSON_WIDTH / 2 - now.centre) * now.scale + width * CENTRE}px, ${top}px)`
      tag.current.dataset.tiny = String(PERSON.height * now.scale < 60)
    }
    const dense = window.devicePixelRatio || 1
    if (surface.width !== Math.round(width * dense) || surface.height !== Math.round(height * dense)) { surface.width = Math.round(width * dense); surface.height = Math.round(height * dense) }
    pen.setTransform(dense, 0, 0, dense, 0, 0)
    pen.clearRect(0, 0, width, height)
    pen.strokeStyle = '#4a3318'
    pen.fillStyle = '#4a3318'
    pen.lineWidth = 2
    pen.beginPath(); pen.moveTo(0, ground); pen.lineTo(width, ground); pen.stroke()
    pen.lineWidth = 1
    pen.globalAlpha = 0.35
    // El rayado del suelo se mueve con la cámara: sin él no se nota que avanza.
    const grain = 26
    for (let x = -((now.centre * now.scale) % grain) - grain; x < width + grain; x += grain) { pen.beginPath(); pen.moveTo(x, ground + 4); pen.lineTo(x - 12, ground + 18); pen.stroke() }
    const step = rulerStep(ground / now.scale)
    pen.font = '600 15px Georgia, serif'
    pen.textAlign = 'right'
    for (let mark = 0; mark * step * now.scale < ground - 8; mark += 1) {
      const y = ground - mark * step * now.scale
      pen.globalAlpha = 0.16
      if (mark) { pen.beginPath(); pen.moveTo(0, y); pen.lineTo(width, y); pen.stroke() }
      pen.globalAlpha = 0.85
      pen.beginPath(); pen.moveTo(width - 14, y); pen.lineTo(width, y); pen.stroke()
      pen.fillText(metresLabel(mark * step), width - 20, y - 5)
    }
    pen.globalAlpha = 1
  }, [])

  useLayoutEffect(() => {
    const box = stage.current
    if (!box) return undefined
    const goal = viewOf(index, box.clientWidth, box.clientHeight)
    const from = view.current
    if (!from || reducedMotion) { paint(goal); return undefined }
    let frame = 0
    const began = performance.now()
    const tick = (time: number) => {
      const t = Math.min(1, Math.max(0, (time - began) / TRAVEL_MS))
      const ease = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
      // El tamaño se interpola por proporción: pasar de 1 a 10 m se ve igual de suave que de 10 a 100.
      const scale = from.scale * (goal.scale / from.scale) ** ease
      const zoomed = goal.scale === from.scale ? ease : (1 / scale - 1 / from.scale) / (1 / goal.scale - 1 / from.scale)
      paint({ scale, centre: from.centre + (goal.centre - from.centre) * zoomed, person: from.person + (goal.person - from.person) * zoomed })
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [index, paint, reducedMotion])

  useEffect(() => {
    const box = stage.current
    if (!box) return undefined
    // El primer aviso llega al empezar a observar, no porque haya cambiado el tamaño: cortaría el viaje.
    let first = true
    const observer = new ResizeObserver(() => { if (first) first = false; else paint(viewOf(index, box.clientWidth, box.clientHeight)) })
    observer.observe(box)
    return () => observer.disconnect()
  }, [index, paint])

  useEffect(() => {
    const previous = document.activeElement
    root.current?.focus()
    return () => { if (previous instanceof HTMLElement) previous.focus() }
  }, [])

  const go = (next: number) => {
    if (next < 0 || next >= BESTIARY.length || next === index) return
    setIndex(next)
    if (!muted) playSynthCue('shuffle')
  }

  return (
    <div ref={root} className={styles.plate} role="dialog" aria-modal="true" aria-label="Bestiario a escala" tabIndex={-1} data-testid="bestiario"
      style={{ '--accent': FACTION_BY_ID[entry.faction].accentColor } as CSSProperties}
      onKeyDown={(event) => {
        if (inspecting) return
        if (event.key === 'Escape') { event.stopPropagation(); onClose() }
        else if (event.key === 'ArrowRight') go(index + 1)
        else if (event.key === 'ArrowLeft') go(index - 1)
        else if (event.key === 'Home') go(0)
        else if (event.key === 'End') go(BESTIARY.length - 1)
      }}>
      <div ref={stage} className={styles.stage}>
        <canvas ref={canvas} aria-hidden="true" />
        {BESTIARY.map((item, at) => (
          <button key={item.cardId} type="button" tabIndex={-1} ref={(element) => { figures.current[at] = element }} className={styles.figure}
            data-known={isCardDiscovered(item.cardId, owned) || undefined} aria-label={CARD_BY_ID[item.cardId]!.name}
            onClick={() => { if (at === index) setInspecting(known); else go(at) }}>
            <img src={art(item.cardId)} alt="" draggable={false} loading={Math.abs(at - index) < 3 ? 'eager' : 'lazy'} />
          </button>
        ))}
        <img ref={person} className={styles.person} src={art(PERSON.id)} alt="" draggable={false} />
        <span ref={tag} className={styles.tag}><b>Una persona</b></span>
      </div>
      <header className={styles.entry} aria-live="polite" key={entry.cardId}>
        <p><FactionSigil faction={entry.faction} size="small" decorative />{FACTION_BY_ID[entry.faction].name}</p>
        <h2>{card.name.split(' · ')[0]}</h2>
        <strong>{entry.measure}</strong>
        <em>{entry.like}</em>
        {known ? <span>{entry.note}</span> : <span className={styles.unknown}>Aquí falta la página del naturalista: descubre su carta y podrás leerla.</span>}
        {known && <button type="button" onClick={() => setInspecting(true)}>Ver su carta</button>}
      </header>
      <nav className={styles.nav} aria-label="Criaturas del bestiario">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0}>Más pequeña</button>
        <ol>{BESTIARY.map((item, at) => <li key={item.cardId}><button type="button" aria-label={`${CARD_BY_ID[item.cardId]!.name}, ${item.measure}`} aria-current={at === index || undefined}
          title={CARD_BY_ID[item.cardId]!.name} onClick={() => go(at)} style={{ '--tall': `${8 + at * 1.1}px` } as CSSProperties} /></li>)}</ol>
        <button type="button" onClick={() => go(index + 1)} disabled={index === BESTIARY.length - 1}>Más grande</button>
        <button type="button" className={styles.close} onClick={onClose}>Cerrar el bestiario</button>
      </nav>
      {inspecting && <CardInspector card={card} onClose={() => setInspecting(false)} />}
    </div>
  )
}
