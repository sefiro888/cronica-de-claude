import type { EffectsIntensity, GraphicsQuality, HintDelay } from '../../store/preferences'

/** Las mismas opciones en Ajustes y en el panel rápido de la batalla: una sola lista, un solo texto. */
export const QUALITY_OPTIONS: readonly { value: GraphicsQuality; label: string; hint: string }[] = [
  { value: 'low', label: 'Bajo', hint: 'Sin sombras ni partículas; máxima fluidez.' },
  { value: 'medium', label: 'Medio', hint: 'Equilibrio recomendado para equipos de gama media.' },
  { value: 'high', label: 'Alto', hint: 'Sombras, partículas y resolución completas.' },
]

export const SPEED_OPTIONS = [
  { value: 1, label: 'Normal' },
  { value: 1.5, label: 'Rápida' },
  { value: 2, label: 'Muy rápida' },
] as const

/** V96: aparte de la calidad gráfica, cuánto se notan partículas y temblores. */
export const EFFECTS_OPTIONS: readonly { value: EffectsIntensity; label: string; hint: string }[] = [
  { value: 1, label: 'Alta', hint: 'Todas las chispas y sacudidas' },
  { value: 0.6, label: 'Media', hint: 'Algo más contenidos' },
  { value: 0.3, label: 'Baja', hint: 'Mínimos, para no distraer' },
]

export const HINT_DELAYS: readonly { value: HintDelay; label: string; hint: string }[] = [
  { value: 'instant', label: 'Al instante', hint: 'Salen nada más pasar por encima.' },
  { value: 'normal', label: 'Normales', hint: 'Esperan casi medio segundo.' },
  { value: 'calm', label: 'Tranquilas', hint: 'Esperan más de un segundo: solo salen si te paras.' },
  { value: 'never', label: 'Nunca', hint: 'No sale ninguna. Las reglas siguen en la ficha y en el glosario.' },
]

export const VOLUME_CHANNELS = [
  ['masterVolume', 'Volumen general'],
  ['musicVolume', 'Música'],
  ['effectsVolume', 'Efectos'],
] as const
