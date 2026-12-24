import { z } from 'zod'

/**
 * Copia de seguridad (idea G44). Todo el progreso vive en este navegador: si se
 * borran sus datos, se pierde la colección entera. La copia es literal —las
 * mismas claves que guarda el juego— para que ningún almacén nuevo se quede
 * fuera por no haberse acordado de añadirlo aquí.
 */
const PREFIX = 'cronicas-nexo'
/** La sala abierta y la partida a medias en red no tienen sentido en otro momento ni en otro equipo. */
const LEFT_OUT: ReadonlySet<string> = new Set(['cronicas-nexo-sala'])
const FORMAT = 'cronicas-nexo-copia'

const backupSchema = z.object({
  format: z.literal(FORMAT),
  savedAt: z.string().max(40),
  entries: z.record(z.string().startsWith(PREFIX).max(120), z.string()),
})
export type Backup = z.infer<typeof backupSchema>

const ownKeys = (storage: Storage): string[] =>
  Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter((key): key is string => key !== null && key.startsWith(PREFIX) && !LEFT_OUT.has(key))

export const createBackup = (storage: Storage = localStorage, now = new Date()): Backup => ({
  format: FORMAT,
  savedAt: now.toISOString(),
  entries: Object.fromEntries(ownKeys(storage).sort().map((key) => [key, storage.getItem(key) ?? ''])),
})

export const readBackup = (text: string): Backup | undefined => {
  try {
    const parsed = backupSchema.safeParse(JSON.parse(text))
    return parsed.success && Object.keys(parsed.data.entries).length > 0 ? parsed.data : undefined
  } catch {
    return undefined
  }
}

/**
 * Sustituye lo guardado por la copia. O entra entera o se deja todo como
 * estaba: media copia (el navegador sin sitio) sería peor que ninguna.
 * Hay que recargar la página en el acto, antes de que un almacén en memoria
 * vuelva a escribir lo de antes.
 */
export const restoreBackup = (backup: Backup, storage: Storage = localStorage): boolean => {
  const before = createBackup(storage)
  const write = (entries: Backup['entries']) => {
    for (const key of ownKeys(storage)) storage.removeItem(key)
    for (const [key, value] of Object.entries(entries)) if (!LEFT_OUT.has(key)) storage.setItem(key, value)
  }
  try {
    write(backup.entries)
    return true
  } catch {
    write(before.entries)
    return false
  }
}

/** Qué hay dentro, para decidir con datos y no con una fecha: cartas descubiertas, mazos y partidas. */
export interface BackupSummary {
  readonly cards: number
  readonly decks: number
  readonly matches: number
}

const savedSchema = z.object({ state: z.record(z.string(), z.unknown()) })
export const summarizeBackup = ({ entries }: Backup): BackupSummary => {
  const size = (key: string, field: string): number => {
    try {
      const value = savedSchema.parse(JSON.parse(entries[key] ?? 'null')).state[field]
      return Array.isArray(value) ? value.length : value && typeof value === 'object' ? Object.keys(value).length : 0
    } catch {
      return 0
    }
  }
  return { cards: size('cronicas-nexo-coleccion', 'owned'), decks: size('cronicas-nexo-mazos', 'lists'), matches: size('cronicas-nexo-records', 'records') }
}
