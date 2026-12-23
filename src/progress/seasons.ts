/**
 * Mejora 120 · temporadas cosméticas. Van con las estaciones del año, se
 * calculan con el reloj del equipo y no necesitan servidor. Solo dan adornos,
 * y los mismos cada año: quien no llegue a tiempo los tiene al año siguiente.
 */
export type SeasonKind = 'invierno' | 'primavera' | 'verano' | 'otono'

export interface SeasonInfo {
  readonly kind: SeasonKind
  readonly name: string
  readonly motto: string
  readonly color: string
  readonly title: string
}

export const SEASONS: Readonly<Record<SeasonKind, SeasonInfo>> = {
  invierno: { kind: 'invierno', name: 'La Escarcha Larga', motto: 'El Nexo duerme bajo el hielo y solo despierta para quien insiste.', color: '#a9dcff', title: 'Vigía de la Escarcha' },
  primavera: { kind: 'primavera', name: 'El Primer Brote', motto: 'Donde cayó una torre, la hierba ya ha elegido bando.', color: '#a8e08a', title: 'Heraldo del Brote' },
  verano: { kind: 'verano', name: 'El Sol Rojo', motto: 'Las noches son cortas y las hogueras, altas.', color: '#ff9d5c', title: 'Llama del Solsticio' },
  otono: { kind: 'otono', name: 'La Hoja Errante', motto: 'Todo lo que cae vuelve a contarse junto al fuego.', color: '#e0a458', title: 'Voz de la Hojarasca' },
}

export type SeasonRewardKind = 'titulo' | 'marco' | 'dorso'

/** Huellas que pide cada adorno. Un día completo deja cinco: con dos semanas sueltas se llega al último. */
export const SEASON_REWARDS: readonly { readonly kind: SeasonRewardKind; readonly at: number; readonly label: string }[] = [
  { kind: 'titulo', at: 8, label: 'Título' },
  { kind: 'marco', at: 20, label: 'Marco de retrato' },
  { kind: 'dorso', at: 40, label: 'Dorso de cartas' },
]

export const seasonRewardId = (season: SeasonKind, reward: SeasonRewardKind): string => `temporada:${season}:${reward}`

const KINDS: readonly SeasonKind[] = ['invierno', 'primavera', 'verano', 'otono']

export interface CurrentSeason extends SeasonInfo {
  /** «invierno-2026»: el invierno lleva el año en que empieza. */
  readonly id: string
  readonly endsAt: number
  readonly daysLeft: number
}

export const seasonAt = (date: Date): CurrentSeason => {
  const month = date.getMonth()
  const quarter = Math.floor(((month + 1) % 12) / 3)
  const startYear = month < 2 ? date.getFullYear() - 1 : date.getFullYear()
  const endsAt = new Date(quarter === 0 ? startYear + 1 : startYear, quarter * 3 + 2, 1).getTime()
  const info = SEASONS[KINDS[quarter]!]
  return { ...info, id: `${info.kind}-${startYear}`, endsAt, daysLeft: Math.max(1, Math.ceil((endsAt - date.getTime()) / 86_400_000)) }
}
