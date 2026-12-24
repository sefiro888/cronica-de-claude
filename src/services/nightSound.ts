/** G42 · sonido de noche: los golpes bajan, lo flojo sube y los graves no traspasan la pared. */
export type NightSound = 'off' | 'auto' | 'on'

export const NIGHT_SOUND_OPTIONS: readonly { value: NightSound; label: string; hint: string }[] = [
  { value: 'off', label: 'No', hint: 'El sonido de siempre, con sus golpes fuertes.' },
  { value: 'auto', label: 'De noche', hint: 'Se pone solo de diez de la noche a ocho de la mañana.' },
  { value: 'on', label: 'Siempre', hint: 'Los golpes bajan y lo flojo sube, para no molestar a nadie.' },
]

export const isNightSound = (choice: NightSound, hour: number): boolean => choice === 'on' || (choice === 'auto' && (hour >= 22 || hour < 8))

export interface Loudness {
  /** Compresor de salida: a partir de qué nivel aprieta y cuánto. */
  readonly threshold: number
  readonly ratio: number
  readonly release: number
  /** Decibelios que se quitan por debajo de 170 Hz: es lo que cruza las paredes. */
  readonly bass: number
  /** El compresor sube solo lo que ha aplastado; esto deja el conjunto más bajo que de día. */
  readonly output: number
}

export const LOUDNESS: Readonly<Record<'day' | 'night', Loudness>> = {
  day: { threshold: -12, ratio: 6, release: 0.18, bass: 0, output: 1 },
  night: { threshold: -28, ratio: 5, release: 0.32, bass: -9, output: 0.8 },
}

/**
 * Cuánto sale cuando entra una señal de `input` decibelios, contando la subida
 * automática del compresor de WebAudio (la inversa de su ganancia a 0 dB,
 * elevada a 0,6). Solo sirve para comprobar que la noche hace lo que dice.
 */
export const outputLevel = (input: number, { threshold, ratio, output }: Loudness): number => {
  const squeeze = (level: number) => (level > threshold ? threshold + (level - threshold) / ratio : level)
  return squeeze(input) - squeeze(0) * 0.6 + 20 * Math.log10(output)
}
