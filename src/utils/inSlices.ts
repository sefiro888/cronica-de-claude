const SLICE_MS = 10

/**
 * Trabaja a ratos cortos: volver a jugar una partida larga no puede dejar la
 * pantalla congelada. Devuelve cómo pararlo.
 */
export const inSlices = <T,>(work: Generator<void, T>, done: (value: T) => void): (() => void) => {
  let timer = 0
  const go = () => {
    const started = performance.now()
    let step = work.next()
    while (!step.done && performance.now() - started < SLICE_MS) step = work.next()
    if (step.done) done(step.value)
    else timer = window.setTimeout(go, 8)
  }
  timer = window.setTimeout(go, 0)
  return () => window.clearTimeout(timer)
}
