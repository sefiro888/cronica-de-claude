/**
 * Láminas alternativas en uso: ruta original → ruta que se enseña. Se resuelve
 * aquí, por donde ya pasan todas las imágenes, para que el tablero, la mano, el
 * historial y los menús cambien a la vez sin que cada uno tenga que saberlo.
 */
let swaps: ReadonlyMap<string, string> = new Map()
export const setAssetSwaps = (next: ReadonlyMap<string, string>): void => { swaps = next }

/**
 * Resuelve una ruta absoluta de `public/` respetando la base del despliegue.
 * En local la base es `/`; en GitHub Pages es `/magicfable/`. Los datos de
 * cartas siguen declarando rutas `/assets/...` (validadas por Zod) y la capa
 * de presentación las adapta aquí.
 */
export const withBase = (path: string): string => {
  const shown = swaps.get(path) ?? path
  return shown.startsWith('/') ? import.meta.env.BASE_URL + shown.slice(1) : shown
}

/** Ancho de las miniaturas que hace `tools/arte/miniaturas.py`. */
export const MINI_WIDTH = 280

/**
 * La misma ilustración a 280 px (F60), para donde se ve del tamaño de un sello:
 * pesa seis veces menos. Las láminas alternativas no tienen miniatura y salen
 * a su tamaño.
 */
export const miniArt = (path: string): string => withBase((swaps.get(path) ?? path).replace('/cards/art/', '/cards/art-mini/'))
