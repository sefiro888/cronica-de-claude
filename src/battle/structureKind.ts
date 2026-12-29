import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../game'

/**
 * G38 · qué vida tiene una estructura mientras sigue en pie. `obra`: chimenea,
 * chispas y gente trabajando; `guardia`: banderines, antorchas y centinelas;
 * `culto`: velas y motas que suben; `vivo`: luciérnagas o esporas; `cripta`:
 * ánimas; `arcano`: luces que dan vueltas.
 */
export type StructureKind = 'obra' | 'guardia' | 'culto' | 'vivo' | 'cripta' | 'arcano'

const WORDS: readonly (readonly [StructureKind, RegExp])[] = [
  ['obra', /forja|fragua|horno|yunque|taller|fundición|laboratorio|depósito|reloj|dique|cultivo|astillero|cantera|mina|criba/],
  ['guardia', /fortaleza|torre|bastión|campamento|barrera|muralla|faro|cadena|arena|palacio|plaza|salón|barco|calzada|cuartel|puesto|guarida|máquina|artillería/],
  ['vivo', /arboleda|árbol|nido|criadero|arrecife|manantial|estanque|pozo|cueva|jardín|seto|colmena|micelio|hongo/],
  ['cripta', /mausoleo|necrópolis|osario|fosa|cripta|tumba|cementerio|pasadizo/],
  ['culto', /altar|templo|santuario|pagoda|pira|campana|recinto|capilla|teatro|columna|catedral/],
  ['arcano', /obelisco|portal|archivo|observatorio|monolito|monumento|piedra|tótem|biblioteca/],
]

export const structureKind = (cardId: string): StructureKind | undefined => {
  const card = CARD_BY_ID[cardId]
  if (card?.type !== 'structure') return undefined
  const text = `${card.subtype ?? ''} ${card.name}`.toLocaleLowerCase('es-ES')
  // El subtipo manda sobre el nombre: «Torre del Tambor» es torre antes que tambor.
  const own = WORDS.find(([, words]) => words.test((card.subtype ?? '').toLocaleLowerCase('es-ES')))
  return (own ?? WORDS.find(([, words]) => words.test(text)))?.[0] ?? 'arcano'
}

/** Cuántas luces quedan encendidas: con la Vida se van apagando, pero la última no se apaga hasta que cae. */
export const liveliness = (health: number, maximum: number): number => Math.max(0.25, Math.min(1, health / Math.max(1, maximum)))
