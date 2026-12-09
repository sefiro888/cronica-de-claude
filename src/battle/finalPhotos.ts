/**
 * Fotografía final automática (V88): el tablero en el desenlace, con las
 * cartas saludando o inclinadas, se guarda como JPEG pequeño para verla en el
 * resumen y descargarla. Solo se conservan las últimas, para no llenar el
 * almacenamiento del navegador.
 */
export interface FinalPhoto {
  readonly takenAt: number
  readonly won: boolean
  readonly image: string
}

const KEY = 'cronicas-nexo-fotos-finales'
const LIMIT = 6
/** El resumen solo muestra una foto recién tomada, no la de otra partida. */
const FRESH_MS = 30_000

export const loadFinalPhotos = (): FinalPhoto[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((entry): entry is FinalPhoto => typeof entry?.image === 'string') : []
  } catch {
    return []
  }
}

export const saveFinalPhoto = (photo: FinalPhoto): void => {
  const photos = [photo, ...loadFinalPhotos()].slice(0, LIMIT)
  // Si no cabe, se van quitando las más antiguas hasta que quepa.
  for (let count = photos.length; count > 0; count -= 1) {
    try {
      localStorage.setItem(KEY, JSON.stringify(photos.slice(0, count)))
      return
    } catch {
      // cuota llena: se prueba con una menos
    }
  }
}

export const freshFinalPhoto = (now = Date.now()): FinalPhoto | undefined => {
  const latest = loadFinalPhotos()[0]
  return latest && now - latest.takenAt < FRESH_MS ? latest : undefined
}
