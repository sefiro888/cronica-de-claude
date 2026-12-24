import { create } from 'zustand'
import { usePreferences } from '../store/preferences'
import type { PadButton } from './padReader'

interface PadStore {
  /** Hay un mando y es lo último que se ha tocado: al mover el ratón deja de mandar. */
  readonly inUse: boolean
  readonly connected: boolean
  readonly family: PadFamily
}
export type PadFamily = 'letras' | 'figuras'

export const usePad = create<PadStore>()(() => ({ inUse: false, connected: false, family: 'letras' }))

/** Los de PlayStation llevan figuras en los botones; los demás, letras. */
export const familyOf = (id: string): PadFamily => (/054c|dualsense|dualshock|playstation|wireless controller/i.test(id) ? 'figuras' : 'letras')

const NAMES: Readonly<Record<PadFamily, Readonly<Record<PadButton, string>>>> = {
  letras: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', back: '⧉', start: '☰' },
  figuras: { a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', back: 'Crear', start: 'Opciones' },
}
export const buttonName = (family: PadFamily, button: PadButton): string => NAMES[family][button]

/** Un golpe en las manos. Solo si se está jugando con el mando y no se ha quitado en Ajustes. */
export const rumble = (power: number, ms: number): void => {
  if (!usePad.getState().inUse || !usePreferences.getState().padRumble) return
  const strength = Math.max(0, Math.min(1, power))
  for (const pad of navigator.getGamepads?.() ?? []) {
    void pad?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.6 }).catch(() => undefined)
  }
}
