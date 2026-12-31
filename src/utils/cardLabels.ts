import type { CardType, FactionId, Keyword, Rarity } from '../game'

export const FACTION_LABELS: Record<FactionId, string> = {
  fury: 'Furia',
  arcane: 'Arcano',
  nature: 'Naturaleza',
  order: 'Orden',
  shadow: 'Sombra',
  void: 'Vacío',
  duna: 'Duna',
  fimbul: 'Fimbul',
  samsara: 'Samsara',
  jade: 'Jade',
  olimpo: 'Olimpo',
  sol: 'Quinto Sol',
  bestiario: 'Bestiario',
  plaga: 'Plaga',
  marea: 'Marea',
  forja: 'Forja',
  corsarios: 'Corsarios de la Niebla',
  hongos: 'Pueblo de los Hongos',
  enanos: 'Enanos de las Puertas',
  centauros: 'Centauros de las Llanuras',
  minotauros: 'Reyes Minotauro',
  colosos: 'La Era de los Colosos',
  orcos: 'Horda de Ceniza',
  goblins: 'Goblins', tercios: 'Tercios', kalevala: 'Kalevala',
  alba: 'Campeones del Alba', grillete: 'Proscritos del Grillete',

  genios: "Genios",
  licantropos: "Licántropos",
}

export const TYPE_LABELS: Record<CardType, string> = {
  mana: 'Esencia',
  unit: 'Unidad',
  instant: 'Hechizo inmediato',
  structure: 'Estructura',
}

/**
 * Nombre en español de cada palabra clave. Vivía dentro de `CardInspector`, así
 * que la Galería —que filtra por palabra clave— acababa enseñando los
 * identificadores internos en inglés ('swift-strike', 'lifelink') en su
 * desplegable. Aquí lo comparten todas las pantallas.
 */
export const KEYWORD_LABELS: Readonly<Record<Keyword, string>> = {
  impulse: 'Impulso',
  'swift-strike': 'Golpe veloz',
  guard: 'Guardia',
  flying: 'Volador',
  pierce: 'Perforar',
  lifelink: 'Vínculo vital',
  stun: 'Aturdir',
}

export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Común',
  uncommon: 'Infrecuente',
  rare: 'Rara',
  mythic: 'Mítica',
}

export function totalCost(generic: number, colored: Readonly<Record<string, number | undefined>>): number {
  let total = generic
  for (const value of Object.values(colored)) total += value ?? 0
  return total
}

/** Nombre de una facción donde no cabe el completo: selectores y tablas. */
const SHORT_FACTION_NAMES: Partial<Record<FactionId, string>> = {
  corsarios: 'Corsarios', hongos: 'Hongos', enanos: 'Enanos', centauros: 'Centauros', minotauros: 'Minotauros',
  colosos: 'Colosos', orcos: 'Ceniza', alba: 'Alba', grillete: 'Grillete',
};
export const shortFactionName = (faction: FactionId): string => SHORT_FACTION_NAMES[faction] ?? FACTION_LABELS[faction];
