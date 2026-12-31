import { CommanderDefinitionSchema, DeckDefinitionSchema } from './schemas';
import type { CommanderDefinition, DeckDefinition } from './types';

const portrait = (id: string) => ({ webp: `/assets/cards/art/${id}.webp`, fallback: `/assets/cards/art/${id}.svg`, alt: `Retrato de ${id.replaceAll('-', ' ')}` });

export const GENIOS_LICANTROPOS_COMMANDERS: readonly CommanderDefinition[] = [
  CommanderDefinitionSchema.parse({
    id: 'genios-la-guardiana-de-la-lampara', name: 'La Guardiana', title: 'de la Lámpara', faction: 'genios', nexusHealth: 35,
    rules: 'Cada vez que gastas un Deseo, cura 2 a tu Nexo.', flavor: 'No pide nada que no pueda pagar.',
    art: portrait('genios-la-guardiana-de-la-lampara'), vfx: { impactEffect: 'arcane-hit' },
    power: { name: 'La luz que regresa', description: 'Recupera hasta 1 Deseo gastado y roba 2 cartas.', cost: { generic: 2, colored: { genios: 1 } }, effects: [{ kind: 'restore-wish', amount: 1 }, { kind: 'draw', amount: 2 }], effectId: 'arcane-power' },
  }),
  CommanderDefinitionSchema.parse({
    id: 'genios-el-visir-del-trato', name: 'El Visir', title: 'del Trato', faction: 'genios', nexusHealth: 34,
    rules: 'Tus cartas con Deseo cuestan 1 genérico menos.', flavor: 'Lee lo que no se ha escrito.',
    art: portrait('genios-el-visir-del-trato'), vfx: { impactEffect: 'arcane-hit' },
    power: { name: 'Renegociar lo imposible', description: 'Recupera hasta 2 Deseos gastados y cura 3 a tu Nexo.', cost: { generic: 2, colored: { genios: 1 } }, effects: [{ kind: 'restore-wish', amount: 2 }, { kind: 'heal-nexus', amount: 3 }], effectId: 'arcane-power' },
  }),
  CommanderDefinitionSchema.parse({
    id: 'licantropos-la-vieja-alfa', name: 'La Vieja Alfa', title: 'Voz de la Manada', faction: 'licantropos', nexusHealth: 35,
    rules: 'Al comienzo de tu turno, después de las transformaciones, si controlas una unidad en forma bestial, cura 1 a tu Nexo.', flavor: 'Recuerda el primer aullido del valle.',
    art: portrait('licantropos-la-vieja-alfa'), vfx: { impactEffect: 'shadow-hit' },
    power: { name: 'Luna sobre la manada', description: 'Tus unidades con Transformación adoptan su forma bestial hasta la próxima comprobación. Tus unidades ganan Escudo 2. No cura ni recupera acciones.', cost: { generic: 2, colored: { licantropos: 1 } }, effects: [{ kind: 'lycan-form-all', beast: true }, { kind: 'shield-all-allies', amount: 2 }], effectId: 'shadow-power' },
  }),
  CommanderDefinitionSchema.parse({
    id: 'licantropos-el-cazador-mordido', name: 'El Cazador Mordido', title: 'El Rastro Interior', faction: 'licantropos', nexusHealth: 34,
    rules: 'La primera vez por turno que una unidad propia adopta la forma bestial, roba 1 carta.', flavor: 'La presa dejó el rastro dentro de él.',
    art: portrait('licantropos-el-cazador-mordido'), vfx: { impactEffect: 'shadow-hit' },
    power: { name: 'Caza bajo la luna', description: 'Inflige 4 de daño a una unidad enemiga elegida. Tus unidades con Transformación adoptan su forma bestial hasta la próxima comprobación; no cura ni recupera acciones.', cost: { generic: 2, colored: { licantropos: 1 } }, needsEnemyTarget: true, effects: [{ kind: 'damage', amount: 4, target: 'enemy-piece', unitsOnly: true }, { kind: 'lycan-form-all', beast: true }], effectId: 'shadow-power' },
  }),
];

const entries = (faction: 'genios' | 'licantropos', units: readonly string[], bosses: readonly string[], spells: readonly (readonly [string, number])[], structures: readonly string[]) => [
  { cardId: `${faction}-fuente-${faction}`, count: 20 },
  ...units.map((id) => ({ cardId: `${faction}-${id}`, count: 2 })),
  ...bosses.map((id) => ({ cardId: `${faction}-${id}`, count: 1 })),
  ...spells.map(([id, count]) => ({ cardId: `${faction}-${id}`, count })),
  ...structures.map((id) => ({ cardId: `${faction}-${id}`, count: 1 })),
];

/** Tres Deseos y control real: más robo y dos Impulsos dejaban seis cuerpos de apoyo sin presión suficiente. */
export const GENIOS_LICANTROPOS_DECKS: readonly DeckDefinition[] = [
  DeckDefinitionSchema.parse({ id: 'corte-de-las-lamparas', name: 'La Corte de las Lámparas', faction: 'genios', commanderId: 'genios-la-guardiana-de-la-lampara', cards: entries('genios',
    ['aprendiz-de-la-lampara', 'djinn-de-las-brisas', 'marid-de-las-cisternas', 'ifrit-encadenado', 'guardia-de-laton', 'ladrona-de-deseos', 'acechador-de-espejos', 'halcon-de-mercurio', 'bailarina-de-humo'],
    ['ave-roc', 'genio-de-las-nueve-puertas'],
    [['deseo-de-arena', 1], ['deseo-de-vida', 1], ['deseo-de-poder', 1], ['tres-golpes-a-la-lampara', 1], ['corte-del-relampago', 2], ['de-vuelta-a-la-lampara', 2]], ['lampara-antigua', 'jardin-suspendido']) }),
  DeckDefinitionSchema.parse({ id: 'manada-de-la-luna', name: 'La Manada de la Luna', faction: 'licantropos', commanderId: 'licantropos-la-vieja-alfa', cards: entries('licantropos',
    ['cachorro-del-valle', 'pastora-del-valle', 'herrero-insomne', 'lenadora-de-abedules', 'mensajero-descalzo', 'curandera-de-raices', 'tejedora-de-capas', 'vigia-del-campanario', 'trampero-arrepentido'],
    ['lobo-blanco-ancestral', 'soberano-del-eclipse'],
    [['aullido', 2], ['plata-fria', 2], ['fiebre-de-luna', 2], ['luna-adelantada', 1], ['gran-caceria', 1]], ['menhir-lunar', 'hoguera-del-clan']) }),
];
