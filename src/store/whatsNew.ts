import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * G50 · qué novedades se han leído ya. Se guarda la huella de cada frase, no
 * la fecha de la nota: una nota de hoy puede crecer esta misma tarde.
 */
interface WhatsNewState {
  /** Sin definir hasta la primera vez que se terminan de ver. */
  readonly seen?: readonly string[]
  /** Las que Inicio ha llegado a enseñar. Solo esas se dan por vistas al jugar. */
  readonly shown: readonly string[]
  show: (items: readonly string[]) => void
  /** Al acabar una partida, o al pulsar «Entendido». */
  settle: () => void
}

/** Huella corta de una frase: basta para no confundir dos novedades. */
export const noteKey = (text: string): string => {
  let hash = 5381
  for (let index = 0; index < text.length; index += 1) hash = ((hash * 33) ^ text.charCodeAt(index)) >>> 0
  return hash.toString(36)
}

export const useWhatsNew = create<WhatsNewState>()(persist(
  (set) => ({
    shown: [],
    show: (items) => set((state) => {
      const shown = items.map(noteKey)
      return shown.length === state.shown.length && shown.every((key, index) => key === state.shown[index]) ? state : { shown }
    }),
    settle: () => set(({ shown, seen }) => (shown.length ? { seen: shown } : { seen })),
  }),
  { name: 'cronicas-nexo-novedades', version: 1, partialize: ({ seen, shown }) => ({ seen, shown }) as WhatsNewState },
))

/** Lo que falta por leer. Quien ya jugaba antes de que se llevara la cuenta ve lo último publicado. */
export const freshItems = (notes: readonly { readonly items: readonly string[] }[], seen: readonly string[] | undefined): readonly string[] => {
  if (!seen) return notes[0]?.items ?? []
  const known = new Set(seen)
  return notes.flatMap(({ items }) => items).filter((item) => !known.has(noteKey(item)))
}

const DAY = 86_400_000
/** «hoy», «ayer», «hace 5 días»: por días de calendario, no por horas. */
export const daysAgo = (at: number, now: number): string => {
  const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0)
  const days = Math.max(0, Math.round((midnight(now) - midnight(at)) / DAY))
  return days === 0 ? 'hoy' : days === 1 ? 'ayer' : days < 60 ? `hace ${days} días` : `hace ${Math.round(days / 30)} meses`
}
