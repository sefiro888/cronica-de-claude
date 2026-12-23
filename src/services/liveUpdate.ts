/**
 * Cuándo recargar al llegar una versión nueva. Dos momentos en que hacerlo
 * estropeaba la partida en red: la primera visita (el amigo abre el enlace, el
 * juego termina de instalarse y la página se recargaba sin que hubiera nada
 * viejo que cambiar) y con una sala abierta (se perdía el código recién dado).
 */
let openRooms = 0

/** Avisa de que hay una sala abierta; devuelve cómo cerrarla (una sola vez). */
export const holdUpdates = (): (() => void) => {
  let held = true
  openRooms += 1
  return () => {
    if (!held) return
    held = false
    openRooms -= 1
  }
}

const RETRY_MS = 5000

export const watchUpdates = (workers: ServiceWorkerContainer, reload: () => void): void => {
  let controlled = Boolean(workers.controller)
  let waiting = false
  const attempt = () => {
    if (openRooms > 0) window.setTimeout(attempt, RETRY_MS)
    else reload()
  }
  workers.addEventListener('controllerchange', () => {
    const first = !controlled
    controlled = true
    if (first || waiting) return
    waiting = true
    attempt()
  })
}
