import { useEffect } from 'react'
import { FACTION_BY_ID, type FactionId } from '../game'
import { usePreferences } from '../store/preferences'

type Shape = 'llama' | 'cristal' | 'hoja' | 'espada' | 'guadana' | 'grieta' | 'pluma' | 'loto' | 'rayo' | 'diente' | 'garra' | 'gota' | 'tridente' | 'engranaje' | 'hacha' | 'sable' | 'seta' | 'martillo' | 'flecha' | 'eslabon'

/**
 * Cada punta se dibuja derecha, mirando arriba y con la punta en (0, 0): así
 * todas señalan exactamente al mismo píxel. `line` es el grabado del centro.
 */
const SHAPES: Readonly<Record<Shape, { readonly body: string; readonly line: string }>> = {
  llama: { body: 'M0 0C5 6 2.8 8 6 12 8.4 16 6 22.5 0 25-6 22.5-8 16-5.2 11-3.6 8.4-4 5 0 0Z', line: 'M0 12.5C3 15.4 2.4 19 0 21.4-2.6 19-2.8 16 0 12.5Z' },
  cristal: { body: 'M0 0 5.6 10 3.8 21.5 0 25-3.8 21.5-5.6 10Z', line: 'M0 2V24M-5.2 10 0 13.2 5.2 10' },
  hoja: { body: 'M0 0C7.4 6 8.2 14 1.2 21L1.2 25.5-1.2 25.5-1.2 21C-8.2 14-7.4 6 0 0Z', line: 'M0 4V21M0 10 3.6 7.4M0 10-3.6 7.4M0 15.4 4 12.4M0 15.4-4 12.4' },
  espada: { body: 'M0 0 3.3 5 2.7 15.6 6.8 15.6 6.8 18.4 1.6 18.4 1.6 22.6 0 25.4-1.6 22.6-1.6 18.4-6.8 18.4-6.8 15.6-2.7 15.6-3.3 5Z', line: 'M0 4V15' },
  guadana: { body: 'M0 0C9.4 4 10.4 17 1.6 23-2 25.4-6.4 24.4-7.4 21 .4 20 4 9.4 0 0Z', line: 'M4.6 7.6C6.2 12.6 4.6 18-1 21.4' },
  grieta: { body: 'M0 0 5.2 8 2.6 10 7.2 18 1 25-1.4 17.2-6.2 16-2.6 10.6-4.7 7Z', line: 'M.4 5 .4 11 2.6 17.6' },
  pluma: { body: 'M0 0C5.8 4 6.8 12 4.8 17.6L6.4 17 3.6 21 1.1 20.6 1 26-1 26-1.1 20.6-4.2 20-5.2 15.4-3.4 16C-6.2 10-4.8 4 0 0Z', line: 'M0 4V20.6M0 11 3 8.4M0 15.4-2.8 13' },
  loto: { body: 'M0 0C4 4 5.2 8 4.1 11 7.4 9.8 9 14 6.4 18 4.6 21.2 2.4 22 1.3 22.4L1.1 26-1.1 26-1.3 22.4C-2.4 22-4.6 21.2-6.4 18-9 14-7.4 9.8-4.1 11-5.2 8-4 4 0 0Z', line: 'M0 5.4C2.2 9.4 2.2 14.6 0 19.4-2.2 14.6-2.2 9.4 0 5.4Z' },
  rayo: { body: 'M0 0 5.4 9 2.4 9 6.6 17 2.9 16.6 4.2 25.4-5.2 13-1.7 13.4-4.7 6Z', line: 'M.2 4.6 .8 11 3 15.4' },
  diente: { body: 'M0 0 2.7 5 4.2 4.8 4.8 10 6.4 10 6.6 15.8 8.2 16.8C7.2 23 3.4 25.2 0 25.2-5.2 25.2-8 22-7.2 16-5 14.8-2 8 0 0Z', line: 'M-.6 7C-1.6 13-3.6 16.6-4.6 18.6' },
  garra: { body: 'M0 0C7.4 5 8.8 14 4.4 23.6 1.2 26-4.2 25-5.4 21.8 .4 17 1.2 9 0 0Z', line: 'M3.6 8C4.8 13 4.2 18 1.6 21.8' },
  gota: { body: 'M0 0C4.2 8 7.7 12 7.7 17.4A7.7 7.7 0 0 1-7.7 17.4C-7.7 12-4.2 8 0 0Z', line: 'M-4 17.4A4 4 0 0 0 0 21.4' },
  tridente: { body: 'M0 0 2 5 1.7 9.8 4.4 9.4 5 3.6 7.6 8.2 6.4 13.6 1.7 14.2 1.7 25.4-1.7 25.4-1.7 14.2-6.4 13.6-7.6 8.2-5 3.6-4.4 9.4-1.7 9.8-2 5Z', line: 'M0 4V24' },
  engranaje: { body: 'M0 0 4.6 8 7.7 8.6 7.7 12 6 12.8 7.7 15.6 5.2 18.2 2.4 17 2 25.4-2 25.4-2.4 17-5.2 18.2-7.7 15.6-6 12.8-7.7 12-7.7 8.6-4.6 8Z', line: 'M0 9.6A2.6 2.6 0 1 0 .1 9.6Z' },
  hacha: { body: 'M0 0 2.2 5C7.2 3 9.4 8 8.4 13.6 6.4 11.4 4.4 11.2 2.2 12.2L2.2 25.4-2.2 25.4-2.2 12.2C-4.4 11.2-6.4 11.4-8.4 13.6-9.4 8-7.2 3-2.2 5Z', line: 'M0 5V24' },
  sable: { body: 'M0 0C4.4 5 5.4 12 3.6 17.4L6.8 18.8 5.8 21.6 2 20.4 1 25.4-2.2 24.8-1.2 19.8-4.6 18.2-3.6 15.8 0 16.8C1.4 11 1.2 5 0 0Z', line: 'M2 5.4C3 9.6 2.8 13 1.8 16.4' },
  seta: { body: 'M0 0 6.8 8.4C8 11.2 5.2 12.4 2.4 12L3 22C2.2 25.4-2.2 25.4-3 22L-2.4 12C-5.2 12.4-8 11.2-6.8 8.4Z', line: 'M-3.6 8.6H3.6M0 13V22' },
  martillo: { body: 'M0 0 4.2 5.8 8.2 7 8.2 13.2 2.2 13.2 2.2 25.4-2.2 25.4-2.2 13.2-8.2 13.2-8.2 7-4.2 5.8Z', line: 'M-5.4 10H5.4M0 13.4V24' },
  flecha: { body: 'M0 0 5.4 8.2 1.5 7.2 1.5 16.8 4.8 20 4.8 25.4 0 22.4-4.8 25.4-4.8 20-1.5 16.8-1.5 7.2-5.4 8.2Z', line: 'M0 4V21' },
  eslabon: { body: 'M0 0 5.2 9 2.4 9.6C6.6 11.4 6.8 16 4.8 18.8 6.4 22.4 3.4 26 0 26-3.4 26-6.4 22.4-4.8 18.8-6.8 16-6.6 11.4-2.4 9.6L-5.2 9Z', line: 'M0 12A1.9 2.6 0 1 0 .1 12ZM0 19.6A1.9 2 0 1 0 .1 19.6Z' },
}

const FACTION_SHAPE: Readonly<Record<FactionId, Shape>> = {
  fury: 'llama', arcane: 'cristal', nature: 'hoja', order: 'espada', shadow: 'guadana', void: 'grieta', duna: 'pluma', fimbul: 'cristal',
  samsara: 'loto', jade: 'hoja', olimpo: 'rayo', sol: 'diente', bestiario: 'garra', plaga: 'gota', marea: 'tridente', forja: 'engranaje',
  goblins: 'engranaje', tercios: 'espada', kalevala: 'pluma', orcos: 'hacha', corsarios: 'sable', hongos: 'seta', enanos: 'martillo',
  centauros: 'flecha', minotauros: 'hacha', colosos: 'diente', alba: 'espada', grillete: 'eslabon',

  genios: 'cristal',
  licantropos: 'guadana',
}

/** Dónde queda la punta dentro del dibujo de 32 píxeles. */
const TIP = { x: 4, y: 3 } as const

/** En reposo, metal oscuro con el color del pueblo; sobre algo que se puede pulsar, la pieza se enciende. */
export const cursorImage = (faction: FactionId, lit: boolean): string => {
  const accent = FACTION_BY_ID[faction].accentColor
  const { body, line } = SHAPES[FACTION_SHAPE[faction]]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><defs><linearGradient id="m" x1="0" x2="1"><stop stop-color="${lit ? '#fffdf2' : '#e9e2d0'}"/><stop offset=".48" stop-color="${lit ? '#fff3cf' : accent}"/><stop offset=".52" stop-color="${lit ? accent : '#2a2a33'}"/><stop offset="1" stop-color="${lit ? accent : '#14151c'}"/></linearGradient></defs>`
    + `<g transform="translate(${TIP.x} ${TIP.y}) rotate(-36)" stroke-linejoin="round" stroke-linecap="round">`
    + (lit ? `<path d="${body}" fill="none" stroke="${accent}" stroke-width="5.5" opacity=".45"/>` : '')
    + `<path d="${body}" fill="url(#m)" stroke="#07080c" stroke-width="2.6"/><path d="${body}" fill="url(#m)" stroke="${lit ? '#fff' : '#f3ead2'}" stroke-width=".7"/>`
    + `<path d="${line}" fill="none" stroke="${lit ? '#5a3a12' : '#f3ead2'}" stroke-width=".9" opacity=".75"/></g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${TIP.x} ${TIP.y}`
}

/** G43 · viste el puntero con el pueblo que se lleva. Los estilos leen `--cursor-rest` y `--cursor-press`. */
export const useFactionCursor = (faction: FactionId | undefined, active = true): void => {
  const wanted = usePreferences((state) => state.factionCursor)
  useEffect(() => {
    if (!active) return undefined
    const root = document.documentElement
    if (!wanted || !faction) {
      delete root.dataset.cursor
      root.style.removeProperty('--cursor-rest')
      root.style.removeProperty('--cursor-press')
      return undefined
    }
    root.dataset.cursor = faction
    root.style.setProperty('--cursor-rest', `${cursorImage(faction, false)}, default`)
    root.style.setProperty('--cursor-press', `${cursorImage(faction, true)}, pointer`)
    return undefined
  }, [faction, wanted, active])
}
