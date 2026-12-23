import { create } from 'zustand'

const SESSION_KEY = 'cronicas-nexo-presentacion'

/** sessionStorage puede estar vetado (modo privado estricto): sin él, se comporta como «ya vista». */
const seenThisVisit = (): boolean => {
  try { return sessionStorage.getItem(SESSION_KEY) === '1' } catch { return true }
}
const rememberVisit = (): void => {
  try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* sin almacenamiento, no se vuelve a ofrecer en esta carga */ }
}

export interface OpeningContext {
  readonly enabled: boolean
  readonly reducedMotion: boolean
  readonly seen: boolean
  readonly path: string
  readonly automated: boolean
  readonly forced: boolean
}

/**
 * La presentación solo sale al entrar por la portada: quien abre un enlace a
 * una carta, a su partida o a los mazos quiere llegar allí, no ver un vídeo.
 */
export const shouldOpen = ({ enabled, reducedMotion, seen, path, automated, forced }: OpeningContext): boolean =>
  forced || (enabled && !reducedMotion && !seen && path === '/' && !automated)

interface OpeningState {
  /** `gate`: la portada que pide un gesto (el navegador no deja sonar sin él). */
  readonly stage: 'closed' | 'gate' | 'film'
  readonly begin: (context: Omit<OpeningContext, 'seen'>) => void
  readonly play: () => void
  readonly close: () => void
}

export const useOpening = create<OpeningState>()((set) => ({
  stage: 'closed',
  begin: (context) => { if (shouldOpen({ ...context, seen: seenThisVisit() })) set({ stage: 'gate' }) },
  play: () => { rememberVisit(); set({ stage: 'film' }) },
  close: () => { rememberVisit(); set({ stage: 'closed' }) },
}))
