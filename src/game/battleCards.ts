import { CARD_BY_ID } from './cards';
import { COMMANDERS } from './decks';
import { FACTION_BY_ID } from './factions';
import { CardDefinitionSchema } from './schemas';
import type { CardDefinition } from './types';

export const commanderCardId = (id: string): string => `figura-comandante-${id}`;

/** Las figuras de comandante no son cartas coleccionables ni entran en los mazos. */
export const COMMANDER_CARDS: Readonly<Record<string, CardDefinition>> = Object.freeze(Object.fromEntries(COMMANDERS.map(commander => {
  const card = CardDefinitionSchema.parse({
    id: commanderCardId(commander.id), name: commander.name, faction: commander.faction,
    color: FACTION_BY_ID[commander.faction]?.color ?? '#d6ae5e', type: 'unit', subtype: 'Comandante',
    rarity: 'mythic', cost: { generic: 0, colored: {} }, attack: 2, health: commander.nexusHealth,
    range: 1, movement: 1, keywords: [], unique: true, unlocked: true,
    rules: 'Vida compartida con tu Nexo. Movimiento 1. Estandarte: el primer ataque propio de una criatura aliada pegada recibe +1 de Ataque cada turno. Puede regresar desde tu fila inicial gastando su movimiento.',
    flavor: commander.flavor, art: commander.art, vfx: commander.vfx,
    sfx: { play: 'summon-unit', attack: 'attack-melee', death: 'unit-death' },
    set: 'Prueba local · Comandantes', collectorNumber: 1, artist: 'Arte original del comandante', aiTags: ['commander'], effects: [],
  });
  return [card.id, card];
})));

export const BATTLE_CARD_BY_ID: Readonly<Record<string, CardDefinition>> = Object.freeze({ ...CARD_BY_ID, ...COMMANDER_CARDS });
