export type PadDirection = 'up' | 'down' | 'left' | 'right'
export type PadButton = 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'lt' | 'rt' | 'back' | 'start'
export type PadIntent =
  | { readonly kind: 'move'; readonly direction: PadDirection }
  /** El segundo joystick: en la batalla recorre los botones, que la cruceta es del tablero. */
  | { readonly kind: 'roam'; readonly direction: PadDirection }
  | { readonly kind: 'press'; readonly button: PadButton }

/** Lo que se usa de un `Gamepad`: así se prueba sin tener uno. */
export interface PadState {
  readonly axes: readonly number[]
  readonly buttons: readonly { readonly pressed: boolean; readonly value: number }[]
}

// Distribución «estándar» de la especificación: la misma en Xbox, PlayStation y compatibles.
const BUTTONS: readonly (readonly [number, PadButton])[] = [[0, 'a'], [1, 'b'], [2, 'x'], [3, 'y'], [4, 'lb'], [5, 'rb'], [6, 'lt'], [7, 'rt'], [8, 'back'], [9, 'start']]
const CROSS: readonly (readonly [number, PadDirection])[] = [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']]

/** Un joystick gastado no descansa en cero: hay que empujar de verdad, y soltar de verdad para volver a contar. */
const PUSH = 0.55
const RELEASE = 0.35
const FIRST_REPEAT_MS = 380
const NEXT_REPEAT_MS = 125

const stickDirection = (x: number, y: number, held: PadDirection | undefined): PadDirection | undefined => {
  if (Math.hypot(x, y) < (held ? RELEASE : PUSH)) return undefined
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up')
}

interface Held { readonly direction: PadDirection; next: number }

/** Convierte el estado del mando, fotograma a fotograma, en lo que se ha querido hacer. */
export class PadReader {
  private down = new Set<PadButton>()
  private moving?: Held
  private roaming?: Held

  read(pad: PadState, now: number): readonly PadIntent[] {
    const intents: PadIntent[] = []
    const cross = CROSS.find(([index]) => pad.buttons[index]?.pressed)?.[1]
    const move = cross ?? stickDirection(pad.axes[0] ?? 0, pad.axes[1] ?? 0, this.moving?.direction)
    this.moving = this.hold(this.moving, move, now, () => intents.push({ kind: 'move', direction: move! }))
    const roam = stickDirection(pad.axes[2] ?? 0, pad.axes[3] ?? 0, this.roaming?.direction)
    this.roaming = this.hold(this.roaming, roam, now, () => intents.push({ kind: 'roam', direction: roam! }))
    for (const [index, button] of BUTTONS) {
      const state = pad.buttons[index]
      const pressed = Boolean(state && (state.pressed || state.value > 0.5))
      if (pressed && !this.down.has(button)) intents.push({ kind: 'press', button })
      if (pressed) this.down.add(button)
      else this.down.delete(button)
    }
    return intents
  }

  /** Al volver a la ventana, lo que ya estaba apretado no cuenta como recién pulsado. */
  settle(pad: PadState, now: number): void { this.read(pad, now) }

  private hold(held: Held | undefined, direction: PadDirection | undefined, now: number, emit: () => void): Held | undefined {
    if (!direction) return undefined
    if (held?.direction !== direction) { emit(); return { direction, next: now + FIRST_REPEAT_MS } }
    if (now >= held.next) { emit(); held.next = now + NEXT_REPEAT_MS }
    return held
  }
}
