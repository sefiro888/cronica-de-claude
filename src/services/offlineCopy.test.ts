import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveOffline } from './offlineCopy'

const FILE = { url: 'https://nexo.test/mesa.webp', bytes: 10 }

/** Un navegador recién abierto: el trabajador existe, pero todavía no atiende la página. */
const firstVisit = () => {
  const workers = Object.assign(new EventTarget(), { ready: Promise.resolve({}), controller: null as object | null })
  vi.stubGlobal('navigator', { serviceWorker: workers })
  return { takeOver: () => { workers.controller = {}; workers.dispatchEvent(new Event('controllerchange')) } }
}

describe('guardar el juego para jugar sin internet', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

  it('el primer día espera al trabajador en vez de rendirse, y no baja nada antes', async () => {
    const { takeOver } = firstVisit()
    const fetched = vi.fn(async () => new Response('x'))
    vi.stubGlobal('fetch', fetched)
    const saved: number[] = []
    const saving = saveOffline([FILE], (bytes) => saved.push(bytes), new AbortController().signal)
    await new Promise((resolve) => { setTimeout(resolve, 20) })
    expect(fetched).not.toHaveBeenCalled()
    takeOver()
    await saving
    expect(saved).toEqual([10])
  })

  it('si el trabajador no llega nunca, avisa', async () => {
    vi.useFakeTimers()
    firstVisit()
    const saving = expect(saveOffline([FILE], () => undefined, new AbortController().signal)).rejects.toThrow('sin trabajador')
    await vi.advanceTimersByTimeAsync(16_000)
    await saving
  })

  it('si un archivo falla, lo vuelve a pedir', async () => {
    const { takeOver } = firstVisit()
    takeOver()
    const answers = [new Response('', { status: 503 }), new Response('x')]
    vi.stubGlobal('fetch', vi.fn(async () => answers.shift()))
    const saved: number[] = []
    await saveOffline([FILE], (bytes) => saved.push(bytes), new AbortController().signal)
    expect(saved).toEqual([10])
  })
})
