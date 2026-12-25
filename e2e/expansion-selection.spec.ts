import { expect, test } from '@playwright/test';
import { COMMANDER_BY_ID, STARTER_DECKS } from '../src/game';

for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
  test(`la sala de duelo enseña y permite elegir las facciones a ${width} × ${height}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, reducedMotion: true }, version: 7 })));
    await page.setViewportSize({ width, height });
    await page.goto('/play');
    await expect(page.locator('[data-deck]')).toHaveCount(STARTER_DECKS.length);
    // Elegir y entrar tienen que caber en la primera pantalla, sin bajar.
    await expect(page.locator('[data-deck]').last()).toBeInViewport({ ratio: 0.9 });
    await expect(page.getByRole('button', { name: 'Entrar al tablero' })).toBeInViewport({ ratio: 1 });
    const own = page.getByRole('region', { name: 'Tu bando' });
    for (const name of ['El Gremio de la Chispa', 'El Cuadro de Picas', 'Los Cantores de Pohjola']) {
      const tile = page.getByRole('button', { name: new RegExp(`^Jugar con ${name}`) });
      await tile.click();
      await expect(tile).toHaveAttribute('aria-pressed', 'true');
      await expect(own.getByRole('heading', { name, exact: true })).toBeVisible();
      // Con alto de sobra, las tres cartas insignia; en un portátil su sitio es para lo que hace el comandante.
      const cards = own.getByRole('group', { name: 'Cartas insignia' }).locator('img');
      if (height > 800) await expect(cards).toHaveCount(3);
      const commander = COMMANDER_BY_ID[STARTER_DECKS.find((deck) => deck.name === name)!.commanderId]!;
      await expect(own.getByText(commander.power.description)).toBeInViewport({ ratio: 1 });
      // El retrato grande también cuenta: a cuatro facciones les faltaba la cabeza.
      await expect.poll(() => own.locator('img').evaluateAll((elements) => elements.every((element) => (element as HTMLImageElement).complete && (element as HTMLImageElement).naturalWidth > 0))).toBe(true);
    }
  });
}

test('el rival se elige sobre las mismas caras, al azar o en espejo', async ({ page }) => {
  // Solo si no hay nada guardado: al recargar tiene que quedar lo elegido.
  await page.addInitScript(() => localStorage.getItem('cronicas-nexo-preferences') ?? localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, reducedMotion: true }, version: 7 })));
  await page.goto('/play');
  const rival = page.getByRole('region', { name: 'Tu rival' });
  await expect(rival.getByRole('heading', { name: 'Rival al azar' })).toBeVisible();
  await page.getByRole('button', { name: 'Elige a tu rival' }).click();
  await page.getByRole('button', { name: /^Enfrentarte a El Cuadro de Picas/ }).click();
  await expect(rival.getByRole('heading', { name: 'El Cuadro de Picas' })).toBeVisible();
  await expect(page.locator('#rival')).toHaveValue('cuadro-tercios');
  await expect(page.getByTestId('rival-summary')).toContainText('A vigilar');
  // Quedarse con la facción del rival lo devuelve al sorteo, como hará la partida.
  await page.getByRole('button', { name: 'Elige tu facción' }).click();
  await page.getByRole('button', { name: /^Jugar con El Cuadro de Picas/ }).click();
  await expect(rival.getByRole('heading', { name: 'Rival al azar' })).toBeVisible();
  await page.getByRole('button', { name: 'Elige a tu rival' }).click();
  await page.getByRole('button', { name: /^Espejo/ }).click();
  await expect(rival.getByRole('heading', { name: 'Tu propio reflejo' })).toBeVisible();
  await page.getByRole('group', { name: 'Dificultad' }).getByRole('button', { name: 'Maestro' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Maestro' })).toHaveAttribute('aria-pressed', 'true');
});
