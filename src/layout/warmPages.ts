/** Las mismas funciones que usa `lazy()` en App: el segundo `import()` ya no descarga nada. */
const PAGES = [
  () => import('../pages/PlayPage'),
  () => import('../pages/DecksPage'),
  () => import('../pages/GalleryPage'),
  () => import('../pages/TowerPage'),
] as const

let started = false

const whenIdle = (work: () => void) => {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(work, { timeout: 8000 })
  else window.setTimeout(work, 1200)
}

/**
 * Descarga por adelantado las secciones más visitadas (F61), de una en una y
 * solo en ratos libres: al pulsarlas en el menú se abren sin pantalla de espera.
 */
export const warmPages = (): void => {
  if (started) return
  started = true
  const next = (index: number) => {
    const page = PAGES[index]
    if (!page) return
    whenIdle(() => { void page().catch(() => undefined).then(() => next(index + 1)) })
  }
  next(0)
}
