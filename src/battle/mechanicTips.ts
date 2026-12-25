import type { BoardPiece, Keyword } from '../game/types'

/**
 * Mejora 69 · consejo la primera vez que aparece una mecánica: cuando una
 * palabra clave sale por primera vez en el tablero (de cualquier bando), el
 * juego la explica una sola vez. Lo ya visto se guarda en el navegador.
 * Los textos son los de las reglas de las cartas, para no contradecirlas.
 */
export const KEYWORD_TIPS: Readonly<Record<Keyword, string>> = {
  impulse: 'Impulso: puede moverse el turno en que entra en juego.',
  'swift-strike': 'Golpe veloz: puede atacar el turno en que entra en juego.',
  guard: 'Guardia: las unidades enemigas adyacentes solo pueden atacarle a ella.',
  flying: 'Volador: al moverse pasa por encima de unidades, estructuras y puertas.',
  pierce: 'Perforar: el daño que sobra al destruir a una unidad pasa al Nexo enemigo.',
  lifelink: 'Vínculo vital: el daño que reparte cura tu Nexo en la misma cantidad.',
  stun: 'Aturdir: la unidad que golpea no podrá atacar en su próximo turno.',
}

const STORAGE_KEY = 'cronicas-nexo-consejos-vistos'

export const loadSeenTips = (): ReadonlySet<Keyword> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return new Set(raw ? (JSON.parse(raw) as Keyword[]) : [])
  } catch {
    return new Set()
  }
}

export const markTipSeen = (keyword: Keyword): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set([...loadSeenTips(), keyword])]))
  } catch {
    // Sin almacenamiento: el consejo podrá repetirse, sin más.
  }
}

/**
 * Primera palabra clave del tablero que aún no se ha explicado. Recibe una
 * función que da las palabras de cada ficha (las de su carta y las prestadas).
 */
export const nextMechanicTip = (
  board: readonly BoardPiece[],
  keywordsOf: (piece: BoardPiece) => readonly Keyword[],
  seen: ReadonlySet<Keyword>,
): { readonly keyword: Keyword; readonly text: string } | undefined => {
  for (const piece of board) {
    for (const keyword of keywordsOf(piece)) {
      if (!seen.has(keyword) && KEYWORD_TIPS[keyword]) return { keyword, text: KEYWORD_TIPS[keyword] }
    }
  }
  return undefined
}

/** Mecánicas de facción que viven en el estado de la partida, no en una palabra clave. */
export type FieldMechanic = 'mist' | 'spoils' | 'gates'

export const FIELD_TIPS: Readonly<Record<FieldMechanic, string>> = {
  mist: 'Niebla: la ficha que está en Niebla recibe 1 de daño menos de los ataques a distancia. La Niebla se disipa al comenzar el turno de quien la creó.',
  spoils: 'Despojos: quedan donde cae una unidad. Un Orco que llega a esa casilla los devora y gana +1/+1 permanente.',
  gates: 'Puertas: una puerta cerrada corta el paso. Su dueño puede abrirla o cerrarla una vez por turno.',
}

const FIELD_KEY = 'cronicas-nexo-consejos-campo'

export const loadSeenFieldTips = (): ReadonlySet<FieldMechanic> => {
  try {
    const raw = localStorage.getItem(FIELD_KEY)
    return new Set(raw ? (JSON.parse(raw) as FieldMechanic[]) : [])
  } catch {
    return new Set()
  }
}

export const markFieldTipSeen = (mechanic: FieldMechanic): void => {
  try {
    localStorage.setItem(FIELD_KEY, JSON.stringify([...new Set([...loadSeenFieldTips(), mechanic])]))
  } catch {
    // Sin almacenamiento: el consejo podrá repetirse.
  }
}

/** Primera mecánica de campo presente que aún no se ha explicado. */
export const nextFieldTip = (
  field: { readonly mist?: readonly unknown[]; readonly spoils?: readonly unknown[]; readonly gates?: readonly unknown[] },
  seen: ReadonlySet<FieldMechanic>,
): { readonly mechanic: FieldMechanic; readonly text: string } | undefined => {
  for (const mechanic of ['mist', 'spoils', 'gates'] as const) {
    if (!seen.has(mechanic) && (field[mechanic]?.length ?? 0) > 0) return { mechanic, text: FIELD_TIPS[mechanic] }
  }
  return undefined
}
