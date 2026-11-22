import { createJSONStorage, type PersistStorage, type StorageValue } from 'zustand/middleware'
import { shallow } from 'zustand/shallow'

/** Las selecciones y los fotogramas de presentación no cambian el guardado.
 * Comparar antes de serializar evita recorrer toda la partida en cada evento. */
export function unchangedStorage<T>(): PersistStorage<T> {
  const storage = createJSONStorage<T>(() => localStorage)
  const previous = new Map<string, StorageValue<T>>()
  return {
    getItem(name) {
      previous.delete(name)
      return storage?.getItem(name) ?? null
    },
    setItem(name, value) {
      const saved = previous.get(name)
      if (saved && saved.version === value.version && shallow(saved.state, value.state)) return
      // Se conserva la referencia solo después de que la escritura tenga éxito.
      const result = storage?.setItem(name, value)
      if (result instanceof Promise) return result.then(() => { previous.set(name, value) })
      previous.set(name, value)
    },
    removeItem(name) {
      previous.delete(name)
      return storage?.removeItem(name)
    },
  }
}
