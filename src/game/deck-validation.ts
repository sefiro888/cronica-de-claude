import { CARD_BY_ID } from './cards';
import { COMMANDER_BY_ID } from './decks';
import { FACTION_BY_ID } from './factions';
import type {
  CardDefinition,
  CommanderDefinition,
  DeckDefinition,
  DeckEntry,
  DeckValidationIssue,
  DeckValidationResult,
  FactionId,
} from './types';

export interface DeckValidationCatalog {
  readonly cards: Readonly<Record<string, CardDefinition>>;
  readonly commanders: Readonly<Record<string, CommanderDefinition>>;
}

const DEFAULT_CATALOG: DeckValidationCatalog = {
  cards: CARD_BY_ID,
  commanders: COMMANDER_BY_ID,
};

/** Un mazo híbrido lleva un solo pueblo aliado, y siempre como apoyo: manda la facción del comandante. */
export const ALLY_ACTION_LIMIT = 12;
export const ALLY_MANA_LIMIT = 10;

/**
 * Pueblo aliado de un mazo: el de sus cartas que no son de la facción principal.
 * Se deduce de las cartas y no se guarda aparte, para que las listas, los códigos
 * y las partidas de siempre sigan valiendo sin convertirlos.
 */
export const allyFactionOf = (
  deck: { readonly faction: FactionId; readonly cards: readonly DeckEntry[] },
  cards: Readonly<Record<string, CardDefinition>> = CARD_BY_ID,
): FactionId | undefined => {
  for (const entry of deck.cards) {
    const faction = cards[entry.cardId]?.faction;
    if (faction && faction !== deck.faction) return faction;
  }
  return undefined;
};

export const validateDeck = (
  deck: DeckDefinition,
  catalog: DeckValidationCatalog = DEFAULT_CATALOG,
): DeckValidationResult => {
  const issues: DeckValidationIssue[] = [];
  const counts = new Map<string, number>();
  let totalCards = 0;
  let manaCards = 0;

  for (const entry of deck.cards) {
    counts.set(entry.cardId, (counts.get(entry.cardId) ?? 0) + entry.count);
    totalCards += entry.count;
    const definition = catalog.cards[entry.cardId];
    if (!definition) {
      issues.push({
        code: 'unknown-card',
        cardId: entry.cardId,
        message: `La carta «${entry.cardId}» no existe en el catálogo.`,
      });
      continue;
    }
    if (definition.type === 'mana') manaCards += entry.count;
  }

  if (totalCards !== 50) {
    issues.push({ code: 'wrong-size', message: `El mazo contiene ${totalCards} cartas; debe contener exactamente 50.` });
  }
  if (manaCards !== 20) {
    issues.push({ code: 'wrong-mana-count', message: `El mazo contiene ${manaCards} fuentes; debe contener exactamente 20.` });
  }

  const ally = allyFactionOf(deck, catalog.cards);
  if (ally) {
    let action = 0;
    let mana = 0;
    for (const entry of deck.cards) {
      const definition = catalog.cards[entry.cardId];
      if (definition?.faction !== ally) continue;
      if (definition.type === 'mana') mana += entry.count;
      else action += entry.count;
    }
    const name = FACTION_BY_ID[ally].name;
    if (action > ALLY_ACTION_LIMIT) {
      issues.push({ code: 'too-many-allies', message: `Llevas ${action} cartas de acción de ${name}; un pueblo aliado aporta como mucho ${ALLY_ACTION_LIMIT}.` });
    }
    if (mana > ALLY_MANA_LIMIT) {
      issues.push({ code: 'too-many-allies', message: `Llevas ${mana} fuentes de ${name}; un pueblo aliado aporta como mucho ${ALLY_MANA_LIMIT}.` });
    }
  }

  const commander = catalog.commanders[deck.commanderId];
  if (!commander) {
    issues.push({ code: 'unknown-commander', message: `El comandante «${deck.commanderId}» no existe.` });
  } else if (commander.faction !== deck.faction) {
    issues.push({
      code: 'wrong-commander-faction',
      message: `El comandante ${commander.name} no pertenece a la facción del mazo.`,
    });
  }

  for (const [cardId, count] of counts) {
    const definition = catalog.cards[cardId];
    if (!definition) continue;
    if (definition.faction !== deck.faction && definition.faction !== ally) {
      issues.push({
        code: 'wrong-faction',
        cardId,
        message: `${definition.name} es de ${FACTION_BY_ID[definition.faction].name}: un mazo admite un solo pueblo aliado.`,
      });
    }
    if (definition.type !== 'mana' && !definition.unique && count > 4) {
      issues.push({
        code: 'too-many-copies',
        cardId,
        message: `${definition.name} aparece ${count} veces; el máximo es 4.`,
      });
    }
    if (definition.unique && count > 1) {
      issues.push({
        code: 'too-many-unique',
        cardId,
        message: `${definition.name} es única y solo admite una copia.`,
      });
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    totalCards,
    manaCards,
    nonManaCards: totalCards - manaCards,
  };
};
