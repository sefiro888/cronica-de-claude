import { expect, test } from '@playwright/test'

// La página /efectos vive en la aplicación; aquí solo hace falta saber qué se le puede pedir.
declare global {
  interface Window {
    efectos?: {
      todos: () => void
      duelo: (attacker: string, defender: string, options: { phase: 'intro' | 'clash'; strikeMs?: number; counterMs?: number }) => void
      hechizo: (sourceId: string, target: string) => void
      ensaya: (sourceIds: readonly string[]) => void
    }
    /** Cuándo pidió el lienzo del golpe cada programa. */
    pedidos?: number[]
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
  // 14 elementos y 7 golpes con dos o tres programas cada uno, y 30 pueblos con dos más el sello.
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

/** Uno de cada manera de golpear: bocas, armas, cuernos, lo que se lanza y lo que se sopla. */
const BLOWS: readonly (readonly [attacker: string, defender: string])[] = [
  ['sabueso-brasa', 'escorpion-de-basalto'], ['raptor-emplumado', 'sanajeh-la-que-espera-en-el-nido'], ['megalodon-sombra-del-abismo', 'vampiro-siniestro'],
  ['rana-del-diablo', 'arana-de-escarcha-azul'], ['devorador-entropico', 'oso-forestal'], ['hongos-explorador-de-las-geodas', 'aragosaurio-joven'],
  ['enanos-cantero-del-porton', 'minotauros-heraldo-de-los-reyes'], ['pelecanimimo-de-las-hoyas', 'infiltrado-volcanico'],
  ['centauros-vigia-del-horizonte', 'paladin-glorioso'], ['minotauros-lancero-del-corredor', 'golem-azur'], ['matriarca-del-hueso', 'golem-azur'],
  ['corsarios-cazador-de-recompensas', 'golem-azur'], ['lanzabombas', 'golem-azur'], ['lanzarredes', 'golem-azur'], ['brakka-jefe-de-la-catapulta', 'golem-azur'],
  ['dragon-caldera', 'golem-azur'], ['espectro-siniestro', 'golem-azur'], ['elemental-tormenta', 'golem-azur'],
  ['roc-de-las-cumbres', 'cangrejo-de-la-bodega-hundida'], ['mantis-del-prisma-inverso', 'pesadilla-mortal'], ['arquera-del-nilo', 'tigre-blanco-del-oeste'],
  ['arquero-de-la-muralla', 'leon-guardian-de-bronce'], ['arponera-de-la-fosa', 'rakshasa-de-la-noche'],
]

/**
 * Cada arma y cada llamarada es un programa de la gráfica, y pedirlo al golpear
 * congelaba la imagen casi un segundo. Al abrir la partida se ensayan todos
 * (strikeWarmup.ts): si un golpe nuevo no está en el ensayo, esto lo caza.
 */
test('ningún golpe pide nada a la gráfica en el momento de darlo', async ({ page }) => {
  test.slow()
  await page.addInitScript(() => {
    window.pedidos = []
    const context = WebGL2RenderingContext.prototype
    const link = context.linkProgram
    context.linkProgram = function (this: WebGL2RenderingContext, program) {
      if ((this.canvas as HTMLCanvasElement).closest('[data-testid=strike-stage]')) window.pedidos!.push(performance.now())
      link.call(this, program)
    }
  })
  await page.goto('/efectos')
  await page.waitForFunction(() => document.body.dataset.efectos === 'listo', undefined, { timeout: 30_000 })
  await page.evaluate((ids) => window.efectos!.ensaya(ids), BLOWS.flat())
  await page.waitForFunction(() => window.pedidos!.length > 20 && performance.now() - window.pedidos!.at(-1)! > 2500, undefined, { timeout: 60_000 })
  const late: string[] = []
  for (const [attacker, defender] of BLOWS) {
    const before = await page.evaluate(() => window.pedidos!.length)
    await page.evaluate(([a, b]) => window.efectos!.duelo(a, b, { phase: 'intro' }), [attacker, defender] as const)
    await page.evaluate(([a, b]) => window.efectos!.duelo(a, b, { phase: 'clash', strikeMs: 500, counterMs: 420 }), [attacker, defender] as const)
    await expect(page.getByTestId('strike-stage')).toHaveAttribute('data-on', 'true')
    await expect(page.getByTestId('strike-stage')).not.toHaveAttribute('data-on', 'true', { timeout: 6000 })
    const asked = await page.evaluate(() => window.pedidos!.length) - before
    if (asked) late.push(`${attacker} contra ${defender}: ${asked}`)
  }
  expect(late).toEqual([])
})
