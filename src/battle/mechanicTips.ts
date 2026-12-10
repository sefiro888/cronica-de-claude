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
  flying: 'Volador: puede moverse y atacar ignorando otras unidades.',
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
