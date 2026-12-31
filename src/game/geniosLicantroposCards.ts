import data from './geniosLicantroposData.json' with { type: 'json' };
import { CardDefinitionSchema } from './schemas';
import type { CardDefinition } from './types';

/** Las fichas del buzón se validan igual que las cartas existentes, incluidas las dos formas. */
export const GENIOS_LICANTROPOS_CARDS: readonly CardDefinition[] = data.map((card) => CardDefinitionSchema.parse(card));
