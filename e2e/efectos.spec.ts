import { expect, test } from '@playwright/test'

// La página /efectos vive en la aplicación; aquí solo hace falta saber qué se le puede pedir.
declare global {
  interface Window {
    efectos?: { todos: () => void; duelo: (attacker: string, defender: string, options: { phase: 'clash'; strikeMs: number }) => void; hechizo: (sourceId: string, target: string) => void }
  }
}

/**
 * Los efectos son programas que escribe el propio juego y compila la tarjeta
 * gráfica: TypeScript no los ve, y uno roto no da más que un aviso en la consola
 * y un golpe invisible. Ya pasó con dos pueblos a la vez.
 */
test('todos los efectos de elementos, golpes y pueblos se dibujan sin errores', async ({ page }) => {
  const broken: string[] = []
  page.on('console', (message) => { if (/shader|WebGL|program/i.test(message.text()) && message.type() === 'error') broken.push(message.text().slice(0, 400)) })
  page.on('pageerror', (error) => broken.push(error.message))
  await page.goto('/efectos')
  await page.waitForFunction(() => document.body.dataset.efectos === 'listo', undefined, { timeout: 30_000 })
  await page.evaluate(() => window.efectos!.todos())
  await page.waitForFunction(() => document.body.dataset.programas !== undefined, undefined, { timeout: 60_000 })
  expect(broken).toEqual([])
  // 14 elementos y 6 golpes con dos o tres programas cada uno, y 30 pueblos con dos más el sello.
  expect(Number(await page.evaluate(() => document.body.dataset.programas))).toBeGreaterThan(110)
})

test('un duelo y un hechizo sacan su golpe grande, de carta a carta', async ({ page }) => {
  await page.goto('/efectos')
  await page.waitForFunction(() => document.body.dataset.efectos === 'listo', undefined, { timeout: 30_000 })
  const stage = page.getByTestId('strike-stage')
  await page.evaluate(() => window.efectos!.duelo('raptor-emplumado', 'golem-azur', { phase: 'clash', strikeMs: 900 }))
  await expect(stage).toHaveAttribute('data-on', 'true', { timeout: 10_000 })
  await page.evaluate(() => window.efectos!.hechizo('prision-glacial', 'golem-azur'))
  await expect(page.getByTestId('cast-spotlight')).toBeVisible()
  await expect(stage).toHaveAttribute('data-scope', 'cast')
  await expect(stage).toHaveAttribute('data-on', 'true', { timeout: 10_000 })
})
