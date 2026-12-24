import { FACTION_BY_ID, type FactionId } from '../../game'

/** G36 · tu estandarte: corte del paño, partición, dos tintes y el emblema del centro. */
export const STANDARD_SHAPES = [
  { id: 'gonfalon', label: 'Dos colas' }, { id: 'punta', label: 'En punta' }, { id: 'recto', label: 'Recto' },
  { id: 'redondo', label: 'Redondo' }, { id: 'dentado', label: 'Dentado' },
] as const
export const STANDARD_FIELDS = [
  { id: 'liso', label: 'Liso' }, { id: 'partido', label: 'Partido' }, { id: 'cortado', label: 'Cortado' }, { id: 'cuartelado', label: 'Cuartelado' },
  { id: 'banda', label: 'Banda' }, { id: 'cabrio', label: 'Cabrio' }, { id: 'jaquelado', label: 'Ajedrezado' }, { id: 'palado', label: 'Palado' }, { id: 'rayos', label: 'Rayos' },
] as const
/** `pueblo` sigue a la facción que lleves: cambia sola al cambiar de mazo. */
export const STANDARD_TINTS = [
  { id: 'pueblo', label: 'El de tu pueblo', hex: '' }, { id: 'carmesi', label: 'Carmesí', hex: '#b3202c' }, { id: 'naranja', label: 'Teja', hex: '#d2652a' },
  { id: 'ambar', label: 'Ámbar', hex: '#d9a032' }, { id: 'musgo', label: 'Musgo', hex: '#6d8f35' }, { id: 'esmeralda', label: 'Esmeralda', hex: '#1f8a63' },
  { id: 'turquesa', label: 'Turquesa', hex: '#1d95a3' }, { id: 'azur', label: 'Azur', hex: '#2b5fc4' }, { id: 'indigo', label: 'Índigo', hex: '#4a3fae' },
  { id: 'purpura', label: 'Púrpura', hex: '#8a35a8' }, { id: 'rosa', label: 'Rosa seca', hex: '#c0567f' }, { id: 'marfil', label: 'Marfil', hex: '#d8cfb8' },
  { id: 'acero', label: 'Acero', hex: '#7c8896' }, { id: 'sable', label: 'Sable', hex: '#24262f' },
] as const

export type StandardShape = typeof STANDARD_SHAPES[number]['id']
export type StandardField = typeof STANDARD_FIELDS[number]['id']
export type StandardTint = typeof STANDARD_TINTS[number]['id']
export interface Standard {
  readonly shape: StandardShape
  readonly field: StandardField
  readonly first: StandardTint
  readonly second: StandardTint
  readonly emblem: FactionId | 'pueblo'
}

/** El de siempre: el paño de la facción. Es de donde parte el editor. */
export const PEOPLE_STANDARD: Standard = { shape: 'gonfalon', field: 'liso', first: 'pueblo', second: 'sable', emblem: 'pueblo' }

const has = <T extends string>(list: readonly { readonly id: T }[], value: unknown): value is T => list.some(({ id }) => id === value)

/** Llega del disco o de la red: lo que no se reconozca entero, no se iza. */
export const readStandard = (value: unknown): Standard | undefined => {
  if (!value || typeof value !== 'object') return undefined
  const { shape, field, first, second, emblem } = value as Record<string, unknown>
  if (!has(STANDARD_SHAPES, shape) || !has(STANDARD_FIELDS, field) || !has(STANDARD_TINTS, first) || !has(STANDARD_TINTS, second)) return undefined
  if (typeof emblem !== 'string' || (emblem !== 'pueblo' && !Object.hasOwn(FACTION_BY_ID, emblem))) return undefined
  return { shape, field, first, second, emblem: emblem as Standard['emblem'] }
}

export const tintHex = (tint: StandardTint, faction: FactionId): string =>
  STANDARD_TINTS.find(({ id }) => id === tint)?.hex || FACTION_BY_ID[faction].accentColor

export const emblemOf = (standard: Standard | undefined, faction: FactionId): FactionId =>
  !standard || standard.emblem === 'pueblo' ? faction : standard.emblem

export const standardKey = (faction: FactionId, standard?: Standard): string =>
  standard ? [standard.shape, standard.field, tintHex(standard.first, faction), tintHex(standard.second, faction), emblemOf(standard, faction)].join('|') : faction

/** Uno cualquiera, pero con dos tintes que se distingan. */
export const randomStandard = (roll: () => number = Math.random): Standard => {
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(roll() * list.length)]!
  const first = pick(STANDARD_TINTS).id
  return {
    shape: pick(STANDARD_SHAPES).id, field: pick(STANDARD_FIELDS).id, first,
    second: pick(STANDARD_TINTS.filter(({ id }) => id !== first)).id, emblem: pick(Object.keys(FACTION_BY_ID) as FactionId[]),
  }
}
