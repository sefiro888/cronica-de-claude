import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const here = join(process.cwd(), 'src/game/rules')
const door = readFileSync(join(here, '../engine.ts'), 'utf8')
/** El orden de las piezas, de abajo arriba, tal como lo cuenta la puerta. */
const order = [...door.matchAll(/^ \* - `(\w+)\.ts`:/gm)].map((match) => match[1]!)
const files = readdirSync(here).filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts')).map((name) => name.slice(0, -3))

/**
 * Las reglas vivían en un archivo de 6.200 líneas donde todo podía llamar a
 * todo. Repartidas, lo que las mantiene legibles es que cada pieza se apoye solo
 * en las de abajo: con una flecha al revés vuelven a ser un único ovillo.
 */
describe('las piezas de las reglas', () => {
  it('están todas en la lista de la puerta', () => {
    expect([...order].sort()).toEqual([...files].sort())
  })

  it.each(files)('%s solo se apoya en las de abajo', (name) => {
    const text = readFileSync(join(here, `${name}.ts`), 'utf8')
    const above = [...text.matchAll(/from '\.\/(\w+)'/g)].map((match) => match[1]!).filter((other) => order.indexOf(other) >= order.indexOf(name))
    expect(above).toEqual([])
    // Ni por la puerta, que es dar la vuelta entera.
    expect(text).not.toMatch(/from '\.\.\/engine'/)
  })
})
