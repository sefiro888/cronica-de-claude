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
const TRIES = 3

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
    }
  }
}

/** Baja lo que falte, de ocho en ocho. Si se corta, lo guardado se queda y la próxima vez sigue desde ahí. */
export const saveOffline = async (files: readonly OfflineFile[], onSaved: (bytes: number) => void, signal: AbortSignal): Promise<void> => {
  // El primer día la página se abre antes de que su trabajador la atienda: lo bajado entonces no lo guardaría nadie.
  await navigator.serviceWorker.ready
  if (!navigator.serviceWorker.controller) throw new Error('sin trabajador')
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
