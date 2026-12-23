import { bareQuote } from './cardText';
import rawPool from './newPoolData.json' with { type: 'json' };
import { FACTION_BY_ID } from './factions';
import { CardDefinitionSchema } from './schemas';
import type { CardDefinition, FactionId } from './types';

/**
 * Cartas adicionales de las 28 facciones (20 o más por facción, 584 en total)
 * preparadas para descubrimiento en sobres de facción y construcción de mazos.
 */
export const NEW_POOL_CARDS: readonly CardDefinition[] = Object.freeze(
  rawPool.map((entry) => {
    const faction = entry.faction as FactionId;
    return CardDefinitionSchema.parse({
      ...entry,
      flavor: bareQuote(entry.flavor),
      faction,
      color: FACTION_BY_ID[faction].color,
      set: `NEX-EXP · ${FACTION_BY_ID[faction].name}`,
      artist: 'Arte facilitado por el proyecto',
      aiTags: entry.type === 'unit' ? ['board'] : entry.type === 'structure' ? ['support'] : ['spell'],
      art: {
        webp: `/assets/cards/art/${entry.id}.webp`,
        fallback: `/assets/cards/art/${entry.id}.svg`,
        alt: `Ilustración de ${entry.name}`,
      },
      vfx: {
        summonEffect: `${faction}-summon`,
        attackEffect: entry.type === 'unit' ? 'heavy-impact' : undefined,
        impactEffect: `${faction}-impact`,
      },
      sfx: {
        play: `${faction}-play`,
        impact: `${faction}-impact`,
      },
      unlocked: true,
    }) as CardDefinition;
  }),
);
