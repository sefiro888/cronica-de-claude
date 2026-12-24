import type { Backup } from './backup'

/**
 * Donde esperan los jugadores que no están jugando (G48). Va en IndexedDB y no
 * junto al progreso: el navegador da unos 5 MB para todo lo demás, y con tres
 * jugadores y sus fotos no cabría.
 */
export interface PlayerVault {
  get: (id: string) => Promise<Backup | undefined>
  put: (id: string, backup: Backup) => Promise<void>
  remove: (id: string) => Promise<void>
}

const STORE = 'progreso'

const open = (): Promise<IDBDatabase> => new Promise((resolve, reject) => {
  const request = indexedDB.open('nexo-jugadores', 1)
  request.onupgradeneeded = () => { request.result.createObjectStore(STORE) }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error ?? new Error('No se abre el almacén de jugadores'))
})

const run = async <T,>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const database = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode)
      const request = action(transaction.objectStore(STORE))
      // Se da por guardado cuando cierra la transacción, no cuando se acepta la petición.
      transaction.oncomplete = () => resolve(request.result)
      transaction.onerror = () => reject(transaction.error ?? new Error('El almacén de jugadores ha fallado'))
      transaction.onabort = () => reject(transaction.error ?? new Error('No hay sitio para guardar al jugador'))
    })
  } finally {
    database.close()
  }
}

export const browserVault: PlayerVault = {
  get: (id) => run<Backup | undefined>('readonly', (store) => store.get(id) as IDBRequest<Backup | undefined>),
  put: async (id, backup) => { await run('readwrite', (store) => store.put(backup, id)) },
  remove: async (id) => { await run('readwrite', (store) => store.delete(id)) },
}
