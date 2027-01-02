/**
 * Guardar el juego entero en el aparato para jugar sin conexión. Lo que se va
 * viendo ya se guarda solo, pero una partida en un escenario que nunca se había
 * abierto se rompía al no encontrar su fondo: en un avión no hay segunda ocasión.
 *
 * Solo pide los archivos; quien los guarda es el trabajador de la página, cada
 * uno en su caja, igual que si se hubieran visto jugando (ver vite/offlineList.ts).
 */
export interface OfflineFile { readonly url: string; readonly bytes: number }

const AT_ONCE = 8
const TRIES = 4
/** Entre intento e intento. Con miles de archivos seguidos, GitHub contesta alguna vez 503: repetir al momento se encontraba lo mismo. */
const PAUSE_MS = 700
/** Lo que se espera al trabajador. Con una recarga forzada no llega nunca, y entonces se dice que recargue. */
const PATIENCE_MS = 15_000

/** La lista que deja la compilación. Sin trabajador (en desarrollo, o un navegador que no lo admite) no hay dónde guardar. */
export const loadOfflineFiles = async (base = import.meta.env.BASE_URL): Promise<readonly OfflineFile[] | undefined> => {
  if (!('serviceWorker' in navigator) || !('caches' in window)) return undefined
  try {
    const answer = await fetch(`${base}offline.json`)
    const list = await answer.json() as readonly (readonly [string, number])[]
    return list.map(([path, bytes]) => ({ url: new URL(base + path, window.location.href).href, bytes }))
  } catch { return undefined }
}

export const missingFiles = async (files: readonly OfflineFile[]): Promise<readonly OfflineFile[]> => {
  const kept = new Set<string>()
  for (const name of await caches.keys()) for (const request of await (await caches.open(name)).keys()) kept.add(request.url)
  return files.filter(({ url }) => !kept.has(url))
}

const fetchFile = async (url: string, signal: AbortSignal): Promise<void> => {
  for (let tries = 1; ; tries += 1) {
    try {
      const answer = await fetch(url, { signal })
      if (!answer.ok) throw new Error(`${answer.status} ${url}`)
      await answer.arrayBuffer()
      return
    } catch (error) {
      if (signal.aborted || tries >= TRIES) throw error
      await new Promise((resolve) => { setTimeout(resolve, PAUSE_MS * tries) })
    }
  }
}

/**
 * Espera a que el trabajador atienda esta página. El primer día se abre antes de
 * que exista, y que esté `ready` no basta: aún se está poniendo en marcha y lo
 * bajado entonces no lo guardaría nadie. En local iba tan seguido que no se veía;
 * en la web publicada, el primer intento se cortaba siempre.
 */
const attended = async (): Promise<void> => {
  const workers = navigator.serviceWorker
  await workers.ready
  if (workers.controller) return
  await new Promise<void>((resolve, reject) => {
    const late = setTimeout(() => { reject(new Error('sin trabajador')) }, PATIENCE_MS)
    workers.addEventListener('controllerchange', () => { clearTimeout(late); resolve() }, { once: true })
  })
}

/** Baja lo que falte, de ocho en ocho. Si se corta, lo guardado se queda y la próxima vez sigue desde ahí. */
export const saveOffline = async (files: readonly OfflineFile[], onSaved: (bytes: number) => void, signal: AbortSignal): Promise<void> => {
  await attended()
  // Pide al navegador que no lo borre si anda justo de sitio. Que diga que no, no impide guardarlo.
  await navigator.storage?.persist?.().catch(() => false)
  const queue = [...files]
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      await fetchFile(file.url, signal)
      onSaved(file.bytes)
    }
  }))
}
