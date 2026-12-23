import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { collectLicenses, readRoadmap } from '../../../vite/generatedPages'

const root = process.cwd()

describe('F99 · licencias', () => {
  const licenses = collectLicenses(root)

  it('recoge cada paquete de package.json, los suyos por dentro y los sonidos de terceros', () => {
    const direct = Object.keys((JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string> }).dependencies)
    const names = licenses.map(({ name }) => name)
    expect(direct.filter((name) => !names.includes(name))).toEqual([])
    expect(names).toContain('scheduler')
    expect(licenses.filter(({ kind }) => kind === 'asset').length).toBeGreaterThanOrEqual(5)
  })

  it('no hay ninguna que obligue a publicar el juego entero o prohíba usarla', () => {
    // Si esto salta es que ha entrado un paquete con una licencia que hay que mirar antes de publicar.
    expect(licenses.filter(({ license }) => /GPL|AGPL|Sin declarar|UNLICENSED|NC/i.test(license) && !/ OR /i.test(license)).map(({ name, license }) => `${name}: ${license}`)).toEqual([])
  })
})

describe('149 · hoja de ruta', () => {
  it('lee el plan de verdad, sin notas internas ni formato', () => {
    const phases = readRoadmap(readFileSync(join(root, 'docs/PLAN-DE-ACCION-UNICO-2026-12-23.md'), 'utf8').replace(/\r\n/g, '\n'))
    const items = phases.flatMap((phase) => phase.items)
    expect(phases.length).toBeGreaterThan(9)
    expect(items.length).toBeGreaterThan(80)
    expect(items.filter(({ text }) => text.length < 6 || text.length > 170 || /[*_`]|\bF\d+\b|cronicasss|src\//.test(text))).toEqual([])
  })

  it('se salta lo descartado y lo interno, y une las líneas partidas', () => {
    expect(readRoadmap('## Uno\n- 🟢 1.1 No\n## FASE 1 · Cosas (lo primero)\n- 🟢 1.1 (F3) **Mazos**: cosas.\n- ⛔ 1.2 Fuera.\n- ⬜ 1.3 Dos\n  líneas. Más.\n  - detalle\n- 🟡 1.4 Notas. <!-- interno -->\n')).toEqual([
      { title: 'Cosas', items: [{ id: '1.1', state: 'done', text: 'Mazos: cosas' }, { id: '1.3', state: 'next', text: 'Dos líneas' }] },
    ])
  })
})
