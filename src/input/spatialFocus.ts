import type { PadDirection } from './padReader'

export interface Box { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }

const overlap = (a1: number, a2: number, b1: number, b2: number): number => Math.min(a2, b2) - Math.max(a1, b1)

/**
 * El siguiente elemento en una dirección, como lo elegiría el ojo: primero lo
 * que queda enfrente y cerca; lo que está de lado cuenta el doble de lejos.
 */
export const nextInDirection = (from: Box, boxes: readonly Box[], direction: PadDirection): number | undefined => {
  const sideways = direction === 'left' || direction === 'right'
  const sign = direction === 'right' || direction === 'down' ? 1 : -1
  let best: number | undefined
  let bestCost = Number.POSITIVE_INFINITY
  boxes.forEach((box, index) => {
    const [fromStart, fromEnd, start, end] = sideways ? [from.left, from.right, box.left, box.right] : [from.top, from.bottom, box.top, box.bottom]
    const ahead = sign > 0 ? (start + end) / 2 - (fromStart + fromEnd) / 2 : (fromStart + fromEnd) / 2 - (start + end) / 2
    if (ahead <= 1) return
    const gap = Math.max(0, sign > 0 ? start - fromEnd : fromStart - end)
    const [a1, a2, b1, b2] = sideways ? [from.top, from.bottom, box.top, box.bottom] : [from.left, from.right, box.left, box.right]
    const facing = overlap(a1, a2, b1, b2)
    const aside = facing > 0 ? 0 : -facing
    const centres = Math.abs((a1 + a2) / 2 - (b1 + b2) / 2)
    const cost = gap + ahead * 0.12 + aside * 2 + centres * 0.18
    if (cost < bestCost) { bestCost = cost; best = index }
  })
  return best
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])'

const isUsable = (element: HTMLElement): boolean => {
  if (element.closest('[inert], [aria-hidden="true"]')) return false
  const { width, height } = element.getBoundingClientRect()
  return width > 1 && height > 1 && getComputedStyle(element).visibility !== 'hidden'
}

/** Lo que se puede enfocar ahora: el cuadro de encima si hay alguno, o la página entera. */
export const openDialog = (): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>('[aria-modal="true"]')].filter(isUsable).at(-1)

export const focusables = (scope: ParentNode): HTMLElement[] => [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(isUsable)

export const focusOn = (element: HTMLElement): void => {
  element.focus({ preventScroll: true })
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

/** Mueve el foco. Sin nada enfocado, empieza por lo primero que se ve del contenido. */
export const moveFocus = (direction: PadDirection, scope: ParentNode = openDialog() ?? document): HTMLElement | undefined => {
  const options = focusables(scope)
  const active = document.activeElement
  if (!(active instanceof HTMLElement) || active === document.body || !options.includes(active)) {
    const visible = options.filter((option) => { const { top, bottom } = option.getBoundingClientRect(); return bottom > 0 && top < window.innerHeight })
    const first = visible.find((option) => option.closest('main')) ?? visible[0] ?? options[0]
    if (first) focusOn(first)
    return first
  }
  const others = options.filter((option) => option !== active && !active.contains(option))
  const index = nextInDirection(active.getBoundingClientRect(), others.map((option) => option.getBoundingClientRect()), direction)
  const next = index === undefined ? undefined : others[index]
  if (next) focusOn(next)
  return next
}

/** Con el foco en un deslizador o un desplegable, izquierda y derecha cambian su valor. */
export const nudgeValue = (element: Element | null, direction: PadDirection): boolean => {
  if (direction !== 'left' && direction !== 'right') return false
  const step = direction === 'right' ? 1 : -1
  if (element instanceof HTMLInputElement && element.type === 'range') {
    if (step > 0) element.stepUp()
    else element.stepDown()
    element.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }
  if (element instanceof HTMLSelectElement) {
    const index = Math.max(0, Math.min(element.options.length - 1, element.selectedIndex + step))
    if (index !== element.selectedIndex) {
      element.selectedIndex = index
      element.dispatchEvent(new Event('change', { bubbles: true }))
    }
    return true
  }
  return false
}
