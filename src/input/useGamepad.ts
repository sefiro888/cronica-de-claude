import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePreferences } from '../store/preferences'
import { PadReader, type PadDirection, type PadIntent } from './padReader'
import { familyOf, usePad } from './padStore'
import { focusables, focusOn, moveFocus, nudgeValue, openDialog } from './spatialFocus'

const ARROWS: Readonly<Record<PadDirection, string>> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }

/** El mando escribe las mismas teclas que ya entiende el juego: una sola manera de jugar, tres formas de pedirlo. */
const press = (key: string, target: EventTarget = document.activeElement ?? document.body): boolean =>
  !target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

const release = (): void => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }
const focused = (): HTMLElement | undefined => (document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : undefined)

const stepThrough = (options: readonly HTMLElement[], step: 1 | -1, current: number): HTMLElement | undefined =>
  options.length ? options[current < 0 ? (step > 0 ? 0 : options.length - 1) : (current + step + options.length) % options.length] : undefined

const scrollPage = (direction: PadDirection): void => {
  if (direction === 'left' || direction === 'right') return
  let box: HTMLElement | null = focused() ?? openDialog() ?? null
  while (box && !(box.scrollHeight > box.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement
  const target: Element | Window = box ?? window
  target.scrollBy({ top: (direction === 'down' ? 1 : -1) * window.innerHeight * 0.3, behavior: 'smooth' })
}

const activate = (): void => {
  const target = focused()
  // Sin foco, la tecla va a quien escuche (saltar una presentación, abrir la mesa); si nadie la quiere, se enseña por dónde empezar.
  if (!target) { if (!press('Enter')) moveFocus('down') }
  else target.click()
}

const inMenus = (intent: PadIntent, goHome: () => void): void => {
  if (intent.kind === 'move') { if (!nudgeValue(document.activeElement, intent.direction)) moveFocus(intent.direction); return }
  if (intent.kind === 'roam') { scrollPage(intent.direction); return }
  const { button } = intent
  if (button === 'a' || button === 'start') activate()
  else if (button === 'b') { const covered = Boolean(openDialog()); if (!press('Escape') && !covered) goHome() }
  else if (button === 'x') press('i')
  else if (button === 'back') press('p')
  else if ((button === 'lb' || button === 'rb') && !openDialog()) {
    const sections = [...document.querySelectorAll<HTMLElement>('nav[aria-label="Navegación principal"] a')]
    const next = stepThrough(sections, button === 'rb' ? 1 : -1, sections.findIndex((link) => link.dataset.active === 'true'))
    if (next) { focusOn(next); next.click() }
  }
}

const inBattle = (intent: PadIntent): void => {
  const { keyBindings } = usePreferences.getState()
  // Si el tablero no la quiere (partida acabada, nada que elegir en él), recorre los botones.
  if (intent.kind === 'move') { if (!press(ARROWS[intent.direction])) moveFocus(intent.direction); return }
  // La cruceta es del tablero; con el otro joystick se llega a los botones que lo rodean.
  if (intent.kind === 'roam') { moveFocus(intent.direction); return }
  switch (intent.button) {
    case 'a': {
      const target = focused()
      if (target) target.click()
      else press('Enter', document.body)
      return
    }
    case 'b': release(); press('Escape', document.body); return
    case 'x': press(focused()?.closest('[data-testid="hand-scroll-rail"]') ? 'i' : keyBindings.inspect); return
    case 'y': press('n', document.body); return
    case 'start': release(); press(keyBindings.endTurn, document.body); return
    case 'back': press('p', document.body); return
    case 'lt': release(); press('Tab', document.body); return
    case 'rt': press(keyBindings.overview, document.body); return
    default: {
      const rail = document.querySelector('[data-testid="hand-scroll-rail"]')
      const cards = rail ? focusables(rail).filter((element) => element.matches('article')) : []
      const next = stepThrough(cards, intent.button === 'rb' ? 1 : -1, cards.findIndex((card) => card === document.activeElement))
      if (next) focusOn(next)
    }
  }
}

/** G49 · jugar con un mando. Solo mira el mando si hay alguno conectado. */
export const useGamepad = (isBattle: boolean): void => {
  const navigate = useNavigate()
  useEffect(() => {
    if (typeof navigator.getGamepads !== 'function') return undefined
    const reader = new PadReader()
    let frame = 0
    let away = false
    const take = (inUse: boolean) => {
      if (usePad.getState().inUse === inUse) return
      usePad.setState({ inUse })
      // El anillo de foco del navegador no sale cuando el foco lo mueve un programa.
      if (inUse) document.documentElement.dataset.mando = ''
      else delete document.documentElement.dataset.mando
    }
    const tick = (now: number) => {
      frame = 0
      const pad = navigator.getGamepads().find((candidate) => candidate?.connected)
      if (!pad) { usePad.setState({ connected: false }); take(false); return }
      frame = requestAnimationFrame(tick)
      if (!document.hasFocus()) { away = true; return }
      if (away) { away = false; reader.settle(pad, now); return }
      for (const intent of reader.read(pad, now)) {
        take(true)
        if (isBattle && !openDialog()) inBattle(intent)
        else inMenus(intent, () => { if (!isBattle && window.location.pathname !== import.meta.env.BASE_URL) navigate('/') })
      }
    }
    const start = () => {
      const pad = navigator.getGamepads().find((candidate) => candidate?.connected)
      if (!pad) return
      usePad.setState({ connected: true, family: familyOf(pad.id) })
      if (!frame) frame = requestAnimationFrame(tick)
    }
    // Al desplazarse la página bajo un ratón quieto, el navegador también avisa: eso no es usar el ratón.
    const byHand = (event: PointerEvent) => { if (event.movementX || event.movementY) take(false) }
    window.addEventListener('gamepadconnected', start)
    window.addEventListener('pointermove', byHand)
    start()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('gamepadconnected', start)
      window.removeEventListener('pointermove', byHand)
    }
  }, [isBattle, navigate])
}
