import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { holdUpdates, watchUpdates } from './liveUpdate'

const workers = (controlled: boolean) => Object.assign(new EventTarget(), { controller: controlled ? {} : null }) as unknown as ServiceWorkerContainer
const arrive = (target: ServiceWorkerContainer) => target.dispatchEvent(new Event('controllerchange'))

describe('recarga al llegar una versión nueva', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('no recarga en la primera visita, pero sí en la siguiente versión', () => {
    const reload = vi.fn()
    const target = workers(false)
    watchUpdates(target, reload)
    arrive(target)
    expect(reload).not.toHaveBeenCalled()
    arrive(target)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('espera a que se cierre la sala abierta', () => {
    const reload = vi.fn()
    const target = workers(true)
    watchUpdates(target, reload)
    const release = holdUpdates()
    arrive(target)
    vi.advanceTimersByTime(60_000)
    expect(reload).not.toHaveBeenCalled()
    release()
    release()
    vi.advanceTimersByTime(5000)
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
