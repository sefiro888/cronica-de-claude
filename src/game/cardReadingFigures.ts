import type { CardDefinition, CardEffect, FactionId } from './types';

/**
 * Figurantes para la lectura de cartas: unidades y muros sin texto, y una copia
 * muda de cada carta (mismas cifras, sin efectos). Comparar la mesa con la carta
 * de verdad y con su copia muda deja a la vista justo lo que hace su texto.
 * Aquí no se importa `cards`: este módulo se usa al sustituirlo en las pruebas.
 */
const passive = (id: string): CardEffect => ({ kind: 'passive', id });
/** Lo que hace falta para que la gente de cada pueblo se reconozca entre sí. */
const TRIBE: Partial<Record<FactionId, Partial<CardDefinition>>> = {
  forja: { subtype: 'Autómata' }, plaga: { effects: [{ kind: 'passive', id: 'horda-attack-bonus', value: 0 }] }, hongos: { effects: [passive('mycelium-node')] },
  colosos: { effects: [passive('colosos-herbivore'), passive('colosos-hunter')] }, tercios: { effects: [passive('formation')] },
  alba: { subtype: 'Campeón' }, orcos: { subtype: 'Orco' }, grillete: { subtype: 'Villano' },
};

export const withFigures = <Module extends { readonly CARDS: readonly CardDefinition[]; readonly CARD_BY_ID: Readonly<Record<string, CardDefinition>> }>(real: Module): Module => {
  const plain = { cost: { generic: 1, colored: {} }, effects: [], keywords: [], rules: '' };
  const man: CardDefinition = { ...real.CARD_BY_ID['lancero-voluntario']!, ...plain, attack: 0, health: 30, movement: 2, range: 1 };
  const wall: CardDefinition = { ...real.CARD_BY_ID['bastion-marmoreo']!, ...plain, resistance: 20 };
  const extras: readonly CardDefinition[] = [
    { ...man, id: 'figurante' }, { ...man, id: 'figurante-lejano', range: 3 }, { ...wall, id: 'figurante-muro' },
    ...[...new Set(real.CARDS.map((card) => card.faction))].flatMap((faction): CardDefinition[] => [
      { ...man, ...TRIBE[faction], id: `figurante-${faction}`, faction },
      { ...wall, ...(faction === 'hongos' ? TRIBE.hongos : {}), id: `muro-${faction}`, faction },
    ]),
    // El hechizo que lanza cualquiera: gratis y con un golpe pequeño, para ver qué le suman tus fichas.
    { ...real.CARD_BY_ID['martillo-que-vuelve']!, id: 'figurante-hechizo', cost: plain.cost },
    ...real.CARDS.filter((card) => card.type !== 'mana').map((card) => ({ ...card, id: `muda-${card.id}`, effects: [], rules: '' })),
  ];
  return { ...real, CARD_BY_ID: { ...real.CARD_BY_ID, ...Object.fromEntries(extras.map((card) => [card.id, card])) } };
};
