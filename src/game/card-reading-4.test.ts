import { expect, it, vi } from 'vitest';
import type * as Cards from './cards';
import { readFaction, untested } from './cardReadingKit';
import type { FactionId } from './types';

vi.mock('./cards', async (importOriginal) => (await import('./cardReadingFigures')).withFigures(await importOriginal<typeof Cards>()));

/**
 * Lo que hace cada carta, jugada en unas cuarenta situaciones, frente a su texto.
 * Si una carta cambia de comportamiento, el informe del pueblo lo enseña junto a
 * su frase: se lee, y solo si dice lo mismo que la carta se acepta (`npx vitest
 * run src/game/card-reading-4.test.ts -u`). Va en cuatro archivos para repartir el tiempo.
 */
const TRIBES: readonly FactionId[] = ['orcos', 'corsarios', 'hongos', 'enanos', 'centauros', 'minotauros', 'colosos'];

it.each(TRIBES)('%s hace lo que dicen sus cartas', async (faction) => {
  const { report, silent } = readFaction(faction);
  expect(untested(silent)).toEqual([]);
  await expect(report).toMatchFileSnapshot(`./__snapshots__/lectura/${faction}.txt`);
}, 60_000);
