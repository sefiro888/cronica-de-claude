import { expect, test, type Page } from '@playwright/test'
import { COMMANDER_BY_ID, type MatchState } from '../src/game'
import { localRooms } from './helpers/localRooms'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/** H12 entre dos personas: dos navegadores en una misma sala, de elegir mazos a ganar la serie. */
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${name}.png`, fullPage: name.startsWith('sala') })
}
/** Pueblos en la mesa, contados desde cada lado: el anfitrión se sienta en «player» y el invitado en «ai». */
const table = (page: Page) => page.evaluate(() => {
  const match = (JSON.parse(localStorage.getItem('cronicas-nexo-match') ?? 'null') as { state?: { match?: MatchState } } | null)?.state?.match
  return match && !match.winner ? [match.players.player.commanderId, match.players.ai.commanderId] : undefined
}).then((ids) => ids?.map((id) => COMMANDER_BY_ID[id]?.faction))

test('la serie de tres mazos se pacta en la sala y se juega entera entre dos', async ({ browser }) => {
  test.setTimeout(240_000)
  const rooms = localRooms()
  const contexts = await Promise.all([{ width: 1366, height: 768 }, { width: 975, height: 810 }].map((viewport) => browser.newContext({ viewport })))
  try {
    await Promise.all(contexts.map(async (context) => {
      await rooms.attach(context)
      await context.addInitScript(() => {
        localStorage.setItem('cronicas-nexo-howto-visto', '1')
        if (!localStorage.getItem('cronicas-nexo-preferences')) localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { selectedDeckId: 'furia-caldera', muted: true, graphicsQuality: 'low', reducedMotion: true }, version: 7 }))
      })
    }))
    const [host, guest] = await Promise.all(contexts.map((context) => context.newPage())) as [Page, Page]
    const both = [host, guest]
    // Sin esto, un botón que no aparece gasta los cuatro minutos enteros antes de decir cuál era.
    for (const page of both) page.setDefaultTimeout(20_000)
    const store = matchStoreUrl(host)
    await Promise.all(both.map((page) => page.goto('/multiplayer')))
    const url = await store
    await host.getByRole('textbox', { name: 'Tu nombre en la sala' }).fill('Marta')
    await guest.getByRole('textbox', { name: 'Tu nombre en la sala' }).fill('Leo')
    await host.getByRole('button', { name: /Crear sala/ }).click()
    await guest.getByRole('textbox', { name: 'Código de sala' }).fill(await host.locator('[class*="codeRow"] strong').innerText())
    await guest.getByRole('button', { name: 'Unirse', exact: true }).click()
    await expect(host.getByTestId('cara-a-cara')).toContainText('Leo')

    // Con uno solo no hay serie: se sigue pudiendo entrar a una partida normal.
    await host.getByRole('button', { name: /^Serie de tres mazos/ }).click()
    await expect(host.getByRole('button', { name: /^Serie de tres mazos/ })).toContainText('Falta Leo')
    await expect(host.getByRole('button', { name: 'Entrar a la batalla' })).toBeEnabled()
    await guest.getByRole('button', { name: /^Serie de tres mazos/ }).click()
    await expect(host.getByRole('button', { name: /^Serie de tres mazos/ })).toContainText('Acordado')
    await expect(host.getByRole('button', { name: 'Entrar a la batalla' })).toBeDisabled()

    const take = async (page: Page, names: readonly string[]) => { for (const name of names) await page.getByRole('button', { name: new RegExp(`Llevar .* · ${name}`) }).click() }
    await take(host, ['Furia', 'Arcano'])
    await expect(guest.getByTestId('serie-sala')).toContainText('Marta está eligiendo: lleva 2 de 3')
    await shot(host, 'sala-elegir')
    await take(host, ['Naturaleza'])
    // Los dos llevan Arcano a propósito: dos mazos iguales no se pueden confundir.
    await take(guest, ['Arcano', 'Goblins', 'Tercios'])

    const ban = (page: Page, rival: string, name: string) => page.getByLabel(`Los tres mazos de ${rival}`).getByRole('button', { name: new RegExp(name) }).click()
    await ban(host, 'Leo', 'Tercios')
    await expect(host.getByTestId('serie-sala')).toContainText('Falta que Leo prohíba')
    // Lo prohibido no se ve hasta que han elegido los dos.
    await expect(guest.getByTestId('serie-sala')).toContainText('Marta ya ha prohibido uno de los tuyos')
    await expect(guest.getByText('Prohibido', { exact: true })).toHaveCount(0)
    await shot(guest, 'sala-prohibir')
    await ban(guest, 'Marta', 'Naturaleza')
    for (const page of both) await expect(page.getByText('Prohibido', { exact: true })).toHaveCount(2)

    await expect(host.getByRole('button', { name: 'Entrar a la batalla' })).toBeDisabled()
    await host.getByLabel('Tus tres mazos').getByRole('button', { name: /Furia/ }).click()
    await guest.getByLabel('Tus tres mazos').getByRole('button', { name: /Arcano/ }).click()
    await shot(host, 'sala-salir')
    for (const page of both) { await page.getByRole('button', { name: 'Entrar a la batalla' }).click(); await page.waitForURL('**/battle') }
    for (const page of both) await expect.poll(() => table(page), { timeout: 30_000 }).toEqual(['fury', 'arcane'])

    const finish = (winner: 'player' | 'ai') => host.evaluate(async ({ url, winner }) => {
      const { useMatchStore } = await import(/* @vite-ignore */ url)
      const store = useMatchStore.getState()
      const loser = winner === 'player' ? 'ai' : 'player'
      store.replaceMatch({ ...store.match, phase: 'finished', winner, players: { ...store.match.players, [loser]: { ...store.match.players[loser], nexusHealth: 0 } } })
    }, { url, winner })
    const next = (page: Page, name = 'Siguiente partida') => page.getByRole('button', { name, exact: true })

    await finish('player')
    await expect(host.getByTestId('marcador-duelo')).toContainText('Serie de tres mazos: 1 a 0', { timeout: 30_000 })
    await expect(guest.getByTestId('marcador-duelo')).toContainText('Serie de tres mazos: 0 a 1', { timeout: 30_000 })
    // Marta ganó con Furia: solo le queda Arcano y no tiene que elegir. Leo sí.
    await expect(next(host)).toBeEnabled()
    await expect(next(guest)).toBeDisabled()
    await shot(guest, 'final-perder')
    await shot(host, 'final-ganar')
    await guest.getByLabel('Tus tres mazos').getByRole('button', { name: /Goblins/ }).click()
    await next(guest).click()
    await next(host).click()
    for (const page of both) await expect.poll(() => table(page), { timeout: 30_000 }).toEqual(['arcane', 'goblins'])

    // Una recarga a mitad no olvida ni la serie ni el mazo con el que se juega.
    await guest.reload()
    await expect.poll(() => table(guest), { timeout: 30_000 }).toEqual(['arcane', 'goblins'])
    await finish('player')
    await expect(host.getByTestId('marcador-duelo')).toContainText('Has ganado la serie, 2 a 0.', { timeout: 30_000 })
    await expect(guest.getByTestId('marcador-duelo')).toContainText('Marta se lleva la serie, 2 a 0.', { timeout: 30_000 })
    // Otra serie: vuelven a valer los dos mazos que no están prohibidos.
    await expect(next(host, 'Jugar otra serie')).toBeDisabled()
    await expect(host.getByLabel('Tus tres mazos').getByRole('button')).toHaveCount(2)
    await shot(host, 'final-serie')
  } finally { await Promise.all(contexts.map((context) => context.close())) }
})
