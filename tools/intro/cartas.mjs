/**
 * Caras de las cartas para el remolino de la presentación, fotografiadas de la Galería del juego: así
 * llevan su marco, sus números y su texto de verdad.   node tools/intro/cartas.mjs <carpeta de cine> [puerto]
 * Necesita el juego abierto (npx vite --port 4191). Dos por pueblo, las más raras: el remolino gira
 * cuatrocientas cartas y con menos caras distintas se notaba la repetición. Las que aún están por
 * descubrir no enseñan su cara en la Galería: se pasa a la siguiente de su pueblo.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'

const [cine, puerto = '4191'] = process.argv.slice(2), dest = path.join(cine, 'cartas'); fs.mkdirSync(dest, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium' }), base = `http://127.0.0.1:${puerto}`
const abre = async () => { const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2.4 }); await page.addInitScript(() => localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, reducedMotion: true, openingCinematic: false }, version: 9 }))); await page.goto(base + '/gallery'); await page.getByRole('searchbox').first().waitFor(); return page }
const primera = await abre()
const elegidas = await primera.evaluate(async () => {
  const { CARDS } = await import('/src/game/index.ts'), { FACTION_IDS } = await import('/src/game/types.ts'), orden = ['mythic', 'rare', 'uncommon', 'common']
  return FACTION_IDS.flatMap((faction) => CARDS.filter((card) => card.faction === faction && card.type === 'unit').sort((a, b) => orden.indexOf(a.rarity) - orden.indexOf(b.rarity) || a.id.localeCompare(b.id)).slice(0, 8)).map(({ id, name, faction }) => ({ id, name, faction }))
})
const paginas = [primera, await abre(), await abre()]
await Promise.all(paginas.map(async (page, turno) => {
  const pueblos = [...new Set(elegidas.map((card) => card.faction))].filter((_, index) => index % paginas.length === turno)
  for (const pueblo of pueblos) {
    let hechas = 0
    for (const { id, name } of elegidas.filter((card) => card.faction === pueblo)) {
      if (hechas === 2) break
      await page.getByRole('searchbox').first().fill(name); const carta = page.locator(`[data-card-id="${id}"]`).first()
      if (!await carta.waitFor({ timeout: 2500 }).then(() => true, () => false)) continue
      await carta.scrollIntoViewIfNeeded(); await page.waitForTimeout(900); await carta.screenshot({ path: path.join(dest, id + '.png'), omitBackground: true }); hechas += 1
    }
    if (hechas < 2) console.log(pueblo, 'solo tiene', hechas)
  }
}))
await browser.close()
await sharp('public/assets/interface/dorso-nexo-v1.webp').resize(559 * 2, 835 * 2, { fit: 'cover' }).png().toFile(path.join(cine, 'dorso.png'))
console.log(fs.readdirSync(dest).length, 'cartas y el dorso')
