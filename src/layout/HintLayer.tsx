import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HINT_DELAY_MS, usePreferences } from '../store/preferences'
import styles from './HintLayer.module.css'

interface Hint {
  readonly text: string
  readonly box: DOMRect
}

/** Un título que repite lo que ya se lee en el propio botón no enseña nada. */
const repeats = (element: Element, text: string) => element.textContent?.trim() === text.trim()

/**
 * Ayudas emergentes del juego (F70). Las del navegador tardan lo que él quiere
 * y no se pueden ni retrasar ni vestir, así que mientras el puntero está
 * encima se le quita el `title` al elemento y lo enseña esta capa, con la
 * espera elegida en Ajustes. Al salir se le devuelve tal cual.
 */
export function HintLayer() {
  const pace = usePreferences((state) => state.hintDelay)
  const [hint, setHint] = useState<Hint>()
  const bubble = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.documentElement.style.setProperty('--hint-delay', pace === 'never' ? '86400s' : `${HINT_DELAY_MS[pace]}ms`)
    let held: { element: Element; text: string; named: boolean } | undefined
    let timer = 0

    const release = () => {
      window.clearTimeout(timer)
      setHint(undefined)
      if (!held) return
      const { element, text, named } = held
      // Si React ha puesto otro título mientras tanto, manda el suyo.
      if (!element.hasAttribute('title')) element.setAttribute('title', text)
      if (named) element.removeAttribute('aria-label')
      held = undefined
    }
    const hold = (element: Element) => {
      const text = element.getAttribute('title')
      if (!text) return
      release()
      // Sin texto ni etiqueta, el título era su nombre accesible: se conserva mientras falta.
      const named = !element.hasAttribute('aria-label') && !element.textContent?.trim()
      if (named) element.setAttribute('aria-label', text)
      element.removeAttribute('title')
      held = { element, text, named }
      if (pace === 'never' || repeats(element, text)) return
      timer = window.setTimeout(() => {
        if (element.isConnected) setHint({ text, box: element.getBoundingClientRect() })
      }, HINT_DELAY_MS[pace])
    }
    const over = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return
      if (held?.element.contains(event.target) && !event.target.closest('[title]')) return
      const next = event.target.closest('[title]')
      if (next) hold(next)
      else release()
    }
    const focus = (event: FocusEvent) => {
      // Con el teclado el navegador no enseñaba nunca los títulos.
      if (event.target instanceof Element && event.target.matches(':focus-visible[title]')) hold(event.target)
    }
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { window.clearTimeout(timer); setHint(undefined) } }

    document.addEventListener('pointerover', over)
    document.addEventListener('pointerdown', release)
    document.addEventListener('focusin', focus)
    document.addEventListener('focusout', release)
    document.addEventListener('keydown', key)
    window.addEventListener('scroll', release, true)
    window.addEventListener('blur', release)
    return () => {
      release()
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerdown', release)
      document.removeEventListener('focusin', focus)
      document.removeEventListener('focusout', release)
      document.removeEventListener('keydown', key)
      window.removeEventListener('scroll', release, true)
      window.removeEventListener('blur', release)
    }
  }, [pace])

  // Se mide ya pintada: así no se sale por ningún borde de la ventana.
  useLayoutEffect(() => {
    const element = bubble.current
    if (!element || !hint) return
    const { width, height } = element.getBoundingClientRect()
    const left = Math.max(10, Math.min(window.innerWidth - width - 10, hint.box.left + hint.box.width / 2 - width / 2))
    const below = hint.box.top < height + 18
    element.style.left = `${left}px`
    element.style.top = `${below ? Math.min(window.innerHeight - height - 10, hint.box.bottom + 10) : hint.box.top - height - 10}px`
    element.dataset.below = String(below)
    element.style.setProperty('--tip', `${Math.max(12, Math.min(width - 12, hint.box.left + hint.box.width / 2 - left))}px`)
  }, [hint])

  return hint ? <div ref={bubble} className={styles.hint} role="tooltip" data-testid="ayuda-emergente" key={hint.text}>{hint.text}</div> : null
}
