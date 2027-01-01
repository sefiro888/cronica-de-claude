import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { COMFORTABLE_TEXT, SMALLEST_TEXT, isReadableSheet, readableFont, readableSize, sameGap } from './readableText'

const filesUnder = (folder: string, ending: string): string[] =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith(ending)).map((name) => join(folder, name))

describe('letra legible', () => {
  it('no deja ninguna letra por debajo del mínimo ni cambia el orden de los tamaños', () => {
    const sizes = [6, 7, 8, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 14, 40]
    const raised = sizes.map(readableSize)
    expect(Math.min(...raised)).toBe(SMALLEST_TEXT)
    expect(raised).toEqual([...raised].sort((a, b) => a - b))
    expect(readableSize(10)).toBeLessThan(readableSize(11))
    for (const size of sizes.filter((px) => px >= COMFORTABLE_TEXT)) expect(readableSize(size)).toBe(size)
  })

  it('encuentra el tamaño en la forma larga, en la corta y dentro de una fórmula', () => {
    expect(readableFont('9px')).toBe('calc(12px * var(--text-scale, 1))')
    expect(readableFont("700 11px/1.2 'Segoe UI', sans-serif")).toBe("700 calc(12.5px * var(--text-scale, 1))/1.2 'Segoe UI', sans-serif")
    expect(readableFont('700 clamp(8px, .75vw, 20px) var(--display)')).toBe('700 calc(clamp(12px, .75vw, 20px) * var(--text-scale, 1)) var(--display)')
    expect(readableFont('.5rem')).toBe('0.75rem')
  })

  it('respeta lo que ya sigue a otra medida', () => {
    for (const value of ['0.8em', 'var(--card-font)', 'calc(11px * var(--chip))', 'clamp(.8rem, 4cqw, 1rem)', 'inherit', '125%']) {
      expect(readableFont(value)).toBe(value)
    }
  })

  it('al agrandar un rótulo no agranda el hueco entre sus letras', () => {
    expect(sameGap('.2em', 12 / 9)).toBe('0.15em')
    expect(sameGap('-.01em', 1.25)).toBe('-0.008em')
    expect(sameGap('1px', 2)).toBe('1px')
  })

  it('deja en paz lo dibujado sobre la mesa o dentro de la carta, que crece con su pieza', () => {
    expect(isReadableSheet('C:\\juego\\src\\battle\\Board3D.module.css')).toBe(false)
    expect(isReadableSheet('/juego/src/battle/nexus/Nexus.module.css')).toBe(false)
    expect(isReadableSheet('/juego/src/components/Card.module.css')).toBe(false)
    expect(isReadableSheet('/juego/src/battle/ui/HandFan.module.css')).toBe(true)
    expect(isReadableSheet('/juego/src/layout/AppShell.module.css')).toBe(true)
  })

  it('nadie escribe la letra dentro del componente: ahí la regla no llega', () => {
    const offenders = filesUnder('src', '.tsx').filter((file) => /fontSize:\s*\d/.test(readFileSync(file, 'utf8')))
    expect(offenders).toEqual([])
  })
})
