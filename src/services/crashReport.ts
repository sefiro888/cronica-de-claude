import { downloadJson } from '../utils/downloadJson'

export interface TrappedError {
  readonly at: string
  readonly where: string
  readonly message: string
  readonly stack?: string
}

const KEEP = 20
let trapped: readonly TrappedError[] = []

export const noteError = (error: unknown, where = `${location.pathname}${location.search}`): void => {
  const known = error instanceof Error
  trapped = [...trapped, {
    at: new Date().toISOString(), where,
    message: known ? `${error.name}: ${error.message}` : String(error),
    // Las primeras líneas dicen dónde; el resto solo es ruido de React.
    ...(known && error.stack ? { stack: error.stack.split('\n').slice(0, 14).join('\n') } : {}),
  }].slice(-KEEP)
}

/** Se llama una vez al arrancar: lo que falle fuera de React también queda apuntado. */
export const watchErrors = (): void => {
  window.addEventListener('error', (event) => { if (event.error) noteError(event.error) })
  window.addEventListener('unhandledrejection', (event) => noteError(event.reason))
}

const readStored = (key: string): unknown => {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}

const graphicsCard = (): string => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    return gl ? String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : 'sin WebGL'
  } catch { return 'desconocida' }
}

/**
 * Informe de error (F58). Lee lo guardado en vez de importar los almacenes:
 * si el fallo está en uno de ellos, el informe tiene que poder salir igual.
 */
export const buildCrashReport = () => ({
  version: __APP_VERSION__,
  timestamp: new Date().toISOString(),
  page: `${location.pathname}${location.search}`,
  userAgent: navigator.userAgent,
  graphics: graphicsCard(),
  viewport: { width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio },
  errors: trapped,
  preferences: (readStored('cronicas-nexo-preferences') as { state?: unknown } | null)?.state,
  /** Con la cinta se vuelve a jugar la partida exacta que falló, en Aprender. */
  tape: (readStored('cronicas-nexo-cinta') as { state?: unknown } | null)?.state,
})

export const downloadCrashReport = (): void =>
  downloadJson(`cronicas-nexo-informe-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`, buildCrashReport())
