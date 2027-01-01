import type { CSSOptions } from 'vite'

type PostcssPlugin = NonNullable<Exclude<NonNullable<CSSOptions['postcss']>, string>['plugins']>[number]

/** Ninguna letra de la interfaz baja de aquí. Con 9 px, el menú no se leía sin acercarse a la pantalla. */
export const SMALLEST_TEXT = 12
/** Desde aquí la letra ya se lee cómoda y se respeta tal como se escribió. */
export const COMFORTABLE_TEXT = 13
/** Por debajo de esto todo vale lo mismo: la escalera de tamaños se reparte entre 9 y 13. */
const TINY_TEXT = 9

/**
 * Sube la letra pequeña sin aplanarla: lo que era más pequeño que su vecino lo
 * sigue siendo. Un mínimo a secas dejaba del mismo tamaño la etiqueta y el dato.
 */
export const readableSize = (px: number): number => {
  if (px >= COMFORTABLE_TEXT) return px
  const step = Math.max(0, px - TINY_TEXT) / (COMFORTABLE_TEXT - TINY_TEXT)
  return Math.round((SMALLEST_TEXT + step * (COMFORTABLE_TEXT - SMALLEST_TEXT)) * 100) / 100
}

/**
 * Lo que va dibujado sobre la mesa 3D o dentro de una carta crece con la pieza, no
 * con la pantalla: agrandarlo aquí lo sacaba de su marco. La mesa tiene su propio
 * ajuste, «Tamaño del texto en el tablero».
 */
const DRAWN_ON_A_PIECE = /\/src\/(?:battle\/(?:nexus\/)?[^/]+|components\/Card\.module)\.css$/

const LENGTH = /(?<![\w.#-])(\d*\.?\d+)(px|rem)\b/g
const SIZE_START = /(?<![\w.#-])(?:(?:calc|clamp|max|min)\(|\d*\.?\d+(?:px|rem)\b)/
/** Ya sigue a otra medida (la carta, su caja, el texto de alrededor): no se toca. */
const FOLLOWS_SOMETHING = /var\(|\dcq|\d(?<!r)em\b|%/

const closingParenthesis = (value: string, from: number): number => {
  let depth = 0
  for (let index = from; index < value.length; index += 1) {
    if (value[index] === '(') depth += 1
    else if (value[index] === ')' && (depth -= 1) === 0) return index + 1
  }
  return value.length
}

/** `rem` ya crece con el ajuste, porque depende de la letra de la página; los píxeles necesitan la variable. */
const readable = (size: string): string => {
  const raised = size.replace(LENGTH, (_, amount: string, unit: string) =>
    unit === 'px' ? `${readableSize(Number(amount))}px` : `${Math.round(readableSize(Number(amount) * 16) / 16 * 10_000) / 10_000}rem`)
  return size.includes('px') ? `calc(${raised} * var(--text-scale, 1))` : raised
}

/** El tamaño dentro de `font-size` o de la forma corta `font`, donde va justo antes de la familia. */
export const readableFont = (value: string): string => {
  const start = SIZE_START.exec(value)
  if (!start) return value
  const open = value.indexOf('(', start.index)
  const end = start[0].endsWith('(') ? closingParenthesis(value, open) : start.index + start[0].length
  const size = value.slice(start.index, end)
  return FOLLOWS_SOMETHING.test(size) ? value : value.slice(0, start.index) + readable(size) + value.slice(end)
}

/**
 * Los rótulos en mayúsculas iban muy espaciados para compensar lo pequeños que eran.
 * Con la letra ya legible, la misma proporción los partía en dos líneas: se conserva
 * el hueco de antes, no su proporción.
 */
export const sameGap = (spacing: string, grown: number): string =>
  spacing.replace(/^(-?\d*\.?\d+)em$/, (_, amount: string) => `${Math.round(Number(amount) / grown * 1000) / 1000}em`)

/** Lo que crece la letra de una regla al subirla al mínimo: 1 si ya era cómoda. */
const growth = (before: string, after: string): number => {
  const [old, raised] = [before, after].map((value) => Number(/(\d*\.?\d+)(?:px|rem)/.exec(value)?.[1] ?? 1)) as [number, number]
  return raised / old
}

export const isReadableSheet = (file: string): boolean => !DRAWN_ON_A_PIECE.test(file.replace(/\\/g, '/').replace(/\?.*$/, ''))

/**
 * Letra legible en todo el juego (petición del propietario, 1 de enero). Había 1.100
 * tamaños escritos a mano en píxeles: casi 400 no llegaban a 13 y el ajuste «Tamaño de
 * texto de la interfaz» no movía ninguno. Se resuelve al compilar, en un solo sitio,
 * para que también alcance a las pantallas que se hagan más adelante.
 */
export const readableText = (): PostcssPlugin => ({
  postcssPlugin: 'texto-legible',
  Once(root) {
    if (!isReadableSheet(root.source?.input.file ?? '')) return
    root.walkDecls(/^font(?:-size)?$/, (declaration) => {
      const before = declaration.value
      declaration.value = readableFont(before)
      const grown = growth(before, declaration.value)
      if (grown === 1) return
      declaration.parent?.walkDecls('letter-spacing', (spacing) => { spacing.value = sameGap(spacing.value, grown) })
    })
  },
})
