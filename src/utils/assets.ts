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
