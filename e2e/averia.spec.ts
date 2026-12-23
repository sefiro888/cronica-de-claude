import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('si algo se rompe hay una salida y un informe, no una pantalla negra', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cronicas-nexo-howto-visto', '1'))
  // La Galería se sustituye por una que falla al dibujarse.
  await page.route(/\/src\/pages\/GalleryPage\.tsx/, (route) => route.fulfill({
    contentType: 'application/javascript', body: 'export function GalleryPage() { throw new Error("avería de prueba") }',
  }))
  await page.goto('/gallery')
  const screen = page.getByTestId('pantalla-error')
  await expect(screen).toBeVisible({ timeout: 25000 })
  await expect(screen.getByRole('heading', { name: 'El Nexo se ha quebrado' })).toBeVisible()
  const download = page.waitForEvent('download')
  await screen.getByRole('button', { name: 'Descargar informe' }).click()
  const report = JSON.parse(await readFile(await (await download).path(), 'utf8')) as { errors: { message: string; where: string }[]; version: string }
  expect(report.errors.some(({ message }) => message.includes('avería de prueba'))).toBe(true)
  expect(report.version).toBeTruthy()
  await screen.getByRole('button', { name: 'Ir al inicio' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 25000 })
})

test('sin WebGL el tablero explica cómo arreglarlo', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    const real = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith('webgl') ? null : (real as (...args: unknown[]) => unknown).call(this, kind, ...rest)
    } as typeof real
  })
  await page.goto('/battle?leccion=el-choque')
  await expect(page.getByRole('heading', { name: 'Este navegador no puede dibujar el tablero' })).toBeVisible({ timeout: 25000 })
  await expect(page.getByText('Activa la aceleración por hardware')).toBeVisible()
})
