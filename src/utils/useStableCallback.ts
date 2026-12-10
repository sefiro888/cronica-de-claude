import { useCallback, useLayoutEffect, useRef } from 'react'

/**
 * Función con identidad fija que siempre llama a la versión más reciente.
 *
 * Para manejadores que se pasan a muchos componentes memorizados: con
 * `useCallback` y sus dependencias (la partida, la selección…), cambiaban en
 * cada render y anulaban el `memo` de todas las fichas del tablero. Medido en
 * `fluidez.spec.ts`: 522 renders de `BoardCard` durante un hechizo.
 */
export function useStableCallback<Args extends unknown[], Result>(handler: (...args: Args) => Result): (...args: Args) => Result {
  const latest = useRef(handler)
  useLayoutEffect(() => {
    latest.current = handler
  })
  return useCallback((...args: Args) => latest.current(...args), [])
}
