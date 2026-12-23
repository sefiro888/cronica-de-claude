import { FACTION_BY_ID } from './factions';
import { CardDefinitionSchema } from './schemas';
import type { CardDefinition, CardEffect, CardType, FactionId, Keyword, ManaCost, Rarity } from './types';

interface SimpleSeed {
  readonly id: string;
  readonly name: string;
  readonly faction: 'alba' | 'grillete';
  readonly type: CardType;
  readonly subtype: string;
  readonly rarity: Rarity;
  readonly generic: number;
  readonly colored: number;
  readonly attack?: number;
  readonly health?: number;
  readonly resistance?: number;
  readonly range?: number;
  readonly movement?: number;
  readonly keywords?: readonly Keyword[];
  readonly unique?: boolean;
  readonly rules: string;
  readonly flavor: string;
  readonly effects: readonly CardEffect[];
}

const buildCard = (seed: SimpleSeed, collectorNumber: number): CardDefinition => {
  const faction: FactionId = seed.faction;
  const cost: ManaCost = seed.type === 'mana'
    ? { generic: 0, colored: {} }
    : { generic: seed.generic, colored: seed.colored > 0 ? { [faction]: seed.colored } : {} };
  return CardDefinitionSchema.parse({
    id: seed.id,
    name: seed.name,
    faction,
    color: FACTION_BY_ID[faction].color,
    type: seed.type,
    subtype: seed.subtype,
    rarity: seed.rarity,
    cost,
    rules: seed.rules,
    flavor: seed.flavor,
    attack: seed.attack,
    health: seed.health,
    resistance: seed.resistance,
    range: seed.range,
    movement: seed.movement,
    keywords: seed.keywords ?? [],
    set: faction === 'alba' ? 'NEX-27 · Campeones del Alba' : 'NEX-28 · Proscritos del Grillete',
    collectorNumber,
    artist: 'Arte facilitado por el proyecto',
    aiTags: seed.type === 'mana' ? ['resource'] : seed.type === 'unit' ? ['board'] : seed.type === 'structure' ? ['support'] : ['spell'],
    art: {
      webp: `/assets/cards/art/${seed.id}.webp`,
      fallback: `/assets/cards/art/${seed.id}.svg`,
      alt: `Ilustración de ${seed.name}`,
    },
    vfx: {
      summonEffect: `${faction}-summon`,
      attackEffect: seed.type === 'unit' ? 'heavy-impact' : undefined,
      impactEffect: `${faction}-impact`,
    },
    sfx: {
      play: `${faction}-play`,
      impact: `${faction}-impact`,
    },
    unlocked: true,
    unique: seed.unique ?? false,
    effects: seed.effects,
  }) as CardDefinition;
};

const ALBA_SEEDS: readonly SimpleSeed[] = [
  {
    id: 'fuente-alba', name: 'Esencia del Alba', faction: 'alba', type: 'mana', subtype: 'Fuente', rarity: 'common',
    generic: 0, colored: 0,
    rules: 'Agota esta fuente: genera 1 de Esencia del Alba.',
    flavor: '«La primera luz no es de nadie. Por eso es de todos.»',
    effects: [],
  },
  // Campeones (12 únicos del mazo inicial)
  {
    id: 'vesna-la-que-apaga-velas', name: 'Vesna, la que Apaga Velas', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'rare',
    generic: 1, colored: 1, attack: 3, health: 2, range: 1, movement: 3, unique: true,
    rules: 'Gesta y Juramento. Mientras no haya atacado este turno, no puede ser objetivo de hechizos enemigos. Leyenda: al destruir una unidad, recupera su movimiento.',
    flavor: '«Conoce la oscuridad mejor que quienes viven en ella. Por eso la apaga.»',
    effects: [{ kind: 'passive', id: 'alba-vesna' }],
  },
  {
    id: 'lysandre-la-del-ultimo-indice', name: 'Lysandre, la del Último Índice', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'rare',
    generic: 2, colored: 1, attack: 2, health: 3, range: 3, movement: 1, unique: true,
    rules: 'Gesta y Juramento. Al entrar en juego, roba 1 carta. Leyenda: tus hechizos cuestan 1 genérico menos.',
    flavor: '«Quemaron la biblioteca. Ella se había aprendido el índice.»',
    effects: [{ kind: 'draw', amount: 1 }, { kind: 'passive', id: 'alba-lysandre-discount' }],
  },
  {
    id: 'bran-pastor-de-robles', name: 'Bran, Pastor de Robles', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'rare',
    generic: 3, colored: 1, attack: 3, health: 6, range: 1, movement: 1, keywords: ['guard'], unique: true,
    rules: 'Guardia. Gesta y Juramento. Al final de tu turno, cura 1 a una unidad aliada adyacente. Leyenda: cura 2, y también a sí mismo.',
    flavor: '«Los robles tardan cien años. Él tiene paciencia para los dos.»',
    effects: [{ kind: 'passive', id: 'alba-bran-heal' }],
  },
  {
    id: 'ser-aldric-escudo-de-la-puerta', name: 'Ser Aldric, Escudo de la Puerta', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'rare',
    generic: 2, colored: 2, attack: 3, health: 6, range: 1, movement: 1, keywords: ['guard'], unique: true,
    rules: 'Guardia. Gesta y Juramento. Leyenda: el daño que recibe por Juramento se reduce en 1.',
    flavor: '«La puerta cayó. Él no.»',
    effects: [{ kind: 'passive', id: 'alba-aldric-reduce' }],
  },
  {
    id: 'ilyan-el-que-cierra-portales', name: 'Ilyan, el que Cierra Portales', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'rare',
    generic: 2, colored: 1, attack: 2, health: 4, range: 2, movement: 2, unique: true,
    rules: 'Gesta y Juramento. Al entrar en juego, da Escudo 2 a la unidad que jure proteger. Leyenda: al inicio de tu turno, la unidad jurada gana Escudo 1.',
    flavor: '«Pasó años abriéndolos. Ahora dedica el resto a cerrarlos.»',
    effects: [{ kind: 'passive', id: 'alba-ilyan-shield' }],
  },
  {
    id: 'nefru-la-escriba-justa', name: 'Nefru, la Escriba Justa', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'uncommon',
    generic: 2, colored: 1, attack: 2, health: 3, range: 2, movement: 2, unique: true,
    rules: 'Gesta y Juramento. Al entrar en juego, tu Nexo recupera 2 de Vida. Leyenda: al final de tu turno, tu Nexo recupera 1.',
    flavor: '«Escribió la sentencia del juez. Luego escribió su apelación.»',
    effects: [{ kind: 'heal-nexus', amount: 2 }, { kind: 'passive', id: 'alba-nefru-heal' }],
  },
  {
    id: 'hjordis-portadora-del-fuego-de-invierno', name: 'Hjördis, Portadora del Fuego', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'rare',
    generic: 3, colored: 1, attack: 4, health: 4, range: 1, movement: 2, unique: true,
    rules: 'Gesta y Juramento. Las unidades aliadas adyacentes no pueden ser congeladas ni aturdidas. Leyenda: las unidades aliadas adyacentes tienen +1 de Ataque.',
    flavor: '«En el invierno largo, alguien tiene que llevar la brasa.»',
    effects: [{ kind: 'passive', id: 'alba-hjordis-aura' }],
  },
  {
    id: 'garran-domador-sin-latigo', name: 'Garran, Domador sin Látigo', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'rare',
    generic: 3, colored: 1, attack: 3, health: 5, range: 1, movement: 2, unique: true,
    rules: 'Gesta y Juramento. Al entrar en juego, otra unidad aliada adyacente gana +1/+1 permanente. Leyenda: tus unidades adyacentes tienen Impulso.',
    flavor: '«A las bestias no se les manda. Se les acompaña.»',
    effects: [{ kind: 'passive', id: 'alba-garran-bond' }],
  },
  {
    id: 'pip-la-que-desactiva', name: 'Pip, la que Desactiva', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'uncommon',
    generic: 1, colored: 1, attack: 1, health: 2, range: 1, movement: 3, keywords: ['pierce'], unique: true,
    rules: 'Gesta y Juramento. Al entrar en juego, destruye una estructura enemiga de coste 2 o menos. Leyenda: Perforar.',
    flavor: '«Todos los goblins saben hacer que algo explote. Ella aprendió lo otro.»',
    effects: [{ kind: 'passive', id: 'alba-pip-disarm' }],
  },
  {
    id: 'don-rodrigo-alferez-sin-bandera', name: 'Don Rodrigo, Alférez sin Bandera', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'uncommon',
    generic: 2, colored: 1, attack: 3, health: 3, range: 2, movement: 1, keywords: ['guard'], unique: true,
    rules: 'Guardia. Gesta y Juramento. Leyenda: las unidades aliadas adyacentes tienen Guardia.',
    flavor: '«Perdió su bandera en el río. Desde entonces la bandera es él.»',
    effects: [{ kind: 'passive', id: 'alba-rodrigo-guard' }],
  },
  {
    id: 'torvi-la-que-abrio-la-montana', name: 'Torvi, la que Abrió la Montaña', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'rare',
    generic: 3, colored: 1, attack: 4, health: 5, range: 1, movement: 1, keywords: ['pierce'], unique: true,
    rules: 'Gesta y Juramento. Sus ataques contra estructuras infligen +2 de daño. Leyenda: Perforar.',
    flavor: '«Los suyos sellaron la mina con los mineros dentro. Ella la abrió con un pico.»',
    effects: [{ kind: 'passive', id: 'alba-torvi-siege' }],
  },
  {
    id: 'kyros-el-que-salio-del-laberinto', name: 'Kyros, el que Salió del Laberinto', faction: 'alba', type: 'unit', subtype: 'Campeón', rarity: 'rare',
    generic: 4, colored: 1, attack: 6, health: 5, range: 1, movement: 1, keywords: ['guard'], unique: true,
    rules: 'Guardia. Gesta y Juramento. No puede ser empujado por efectos enemigos. Leyenda: +1 de Ataque.',
    flavor: '«Encontró la salida. Volvió a entrar a buscar a los demás.»',
    effects: [{ kind: 'passive', id: 'alba-kyros-steadfast' }],
  },
  // Compañeros (3 tipos × 2 copias en el mazo)
  {
    id: 'escudero-del-alba', name: 'Escudero del Alba', faction: 'alba', type: 'unit', subtype: 'Compañero', rarity: 'common',
    generic: 0, colored: 1, attack: 1, health: 2, range: 1, movement: 2,
    rules: 'Mientras esté adyacente a un Campeón aliado, ese Campeón tiene +1 de Ataque.',
    flavor: '«Le lleva el escudo. Algún día llevará el suyo.»',
    effects: [{ kind: 'passive', id: 'alba-squire-buff' }],
  },
  {
    id: 'aprendiz-de-heroe', name: 'Aprendiz de Héroe', faction: 'alba', type: 'unit', subtype: 'Compañero', rarity: 'common',
    generic: 1, colored: 1, attack: 2, health: 2, range: 1, movement: 2,
    rules: 'Cuando un Campeón adyacente gana una Gesta, esta unidad gana +1/+1 permanente (máximo +2/+2).',
    flavor: '«Copia cada gesto. Hasta los que no debería.»',
    effects: [{ kind: 'passive', id: 'alba-apprentice-grow' }],
  },
  {
    id: 'lancero-voluntario', name: 'Lancero Voluntario', faction: 'alba', type: 'unit', subtype: 'Compañero', rarity: 'common',
    generic: 1, colored: 1, attack: 3, health: 2, range: 1, movement: 2,
    rules: 'Vanguardia del Alba lista para sostener la línea junto a cualquier Campeón.',
    flavor: '«Nadie le llamó. Vino igual.»',
    effects: [],
  },
  // Hechizos (8 del mazo inicial)
  {
    id: 'juramento-solemne', name: 'Juramento Solemne', faction: 'alba', type: 'instant', subtype: 'Juramento', rarity: 'common',
    generic: 0, colored: 1,
    rules: 'Una unidad aliada jura proteger a otra aliada adyacente. Ambas ganan +1 de Vida permanente.',
    flavor: '«Dos manos de pueblos distintos sobre una misma espada.»',
    effects: [{ kind: 'alba-oath' }],
  },
  {
    id: 'primera-gesta', name: 'Primera Gesta', faction: 'alba', type: 'instant', subtype: 'Gesta', rarity: 'common',
    generic: 0, colored: 1,
    rules: 'Un Campeón aliado gana 1 Gesta (cuenta para el límite de una por turno).',
    flavor: '«Toda leyenda empieza con un paso que nadie pidió.»',
    effects: [{ kind: 'alba-gesta', amount: 1 }],
  },
  {
    id: 'relevo-de-la-guardia', name: 'Relevo de la Guardia', faction: 'alba', type: 'instant', subtype: 'Táctica', rarity: 'common',
    generic: 0, colored: 1,
    rules: 'Dos unidades aliadas adyacentes intercambian sus casillas. La más adelantada gana Escudo 1.',
    flavor: '«Un paso atrás para que el escudo siga en pie.»',
    effects: [{ kind: 'alba-swap-guard' }],
  },
  {
    id: 'rescate-a-tiempo', name: 'Rescate a Tiempo', faction: 'alba', type: 'instant', subtype: 'Táctica', rarity: 'common',
    generic: 1, colored: 1,
    rules: 'Devuelve una unidad aliada a tu mano y roba 1 carta.',
    flavor: '«Ninguno de los nuestros se queda bajo los escombros.»',
    effects: [{ kind: 'alba-bounce-draw' }],
  },
  {
    id: 'estocada-justa', name: 'Estocada Justa', faction: 'alba', type: 'instant', subtype: 'Golpe', rarity: 'common',
    generic: 1, colored: 1,
    rules: 'Inflige a una unidad enemiga tanto daño como el Ataque de tu Campeón con más Gestas.',
    flavor: '«Acero limpio contra cualquier sombra.»',
    effects: [{ kind: 'alba-gesta-strike' }],
  },
  {
    id: 'luz-del-amanecer', name: 'Luz del Amanecer', faction: 'alba', type: 'instant', subtype: 'Bendición', rarity: 'uncommon',
    generic: 2, colored: 1,
    rules: 'Cura 3 a todas tus unidades. Tu Nexo recupera 2 de Vida.',
    flavor: '«Cuando rompe el alba, hasta las heridas viejas respiran.»',
    effects: [{ kind: 'alba-heal-all', amount: 3, nexusHeal: 2 }],
  },
  {
    id: 'consejo-de-heroes', name: 'Consejo de Héroes', faction: 'alba', type: 'instant', subtype: 'Consejo', rarity: 'uncommon',
    generic: 2, colored: 1,
    rules: 'Roba 2 cartas. Si controlas 3 Campeones o más, roba 3.',
    flavor: '«Nadie manda en la mesa; todos escuchan.»',
    effects: [{ kind: 'alba-consejo' }],
  },
  {
    id: 'marcha-del-alba', name: 'Marcha del Alba', faction: 'alba', type: 'instant', subtype: 'Táctica', rarity: 'common',
    generic: 1, colored: 1,
    rules: 'Tus unidades tienen +1 de Movimiento este turno.',
    flavor: '«Unidos, el camino se acorta.»',
    effects: [{ kind: 'alba-march', amount: 1 }],
  },
  // Estructuras (4 del mazo inicial)
  {
    id: 'torre-del-alba', name: 'Torre del Alba', faction: 'alba', type: 'structure', subtype: 'Santuario', rarity: 'common',
    generic: 2, colored: 1, resistance: 5,
    rules: 'Al final de tu turno, cura 1 a cada unidad aliada adyacente.',
    flavor: '«Una llama dorada visible desde diez leguas.»',
    effects: [{ kind: 'passive', id: 'alba-torre-heal' }],
  },
  {
    id: 'salon-de-las-gestas', name: 'Salón de las Gestas', faction: 'alba', type: 'structure', subtype: 'Santuario', rarity: 'uncommon',
    generic: 2, colored: 1, resistance: 4,
    rules: 'Cuando un Campeón aliado se convierte en Leyenda, tu Nexo recupera 3 de Vida.',
    flavor: '«Las paredes guardan los nombres que el miedo intentó borrar.»',
    effects: [{ kind: 'passive', id: 'alba-salon-legend' }],
  },
  {
    id: 'faro-del-juramento', name: 'Faro del Juramento', faction: 'alba', type: 'structure', subtype: 'Santuario', rarity: 'common',
    generic: 1, colored: 1, resistance: 3,
    rules: 'Las unidades aliadas con Juramento adyacentes tienen +1 de Vida.',
    flavor: '«Cada cinta blanca atada a la piedra es una promesa cumplida.»',
    effects: [{ kind: 'passive', id: 'alba-faro-oath' }],
  },
  {
    id: 'campamento-de-voluntarios', name: 'Campamento de Voluntarios', faction: 'alba', type: 'structure', subtype: 'Campamento', rarity: 'uncommon',
    generic: 2, colored: 1, resistance: 4,
    rules: 'Al inicio de tu turno, si controlas menos de 3 unidades, invoca un Escudero del Alba 1/2 en una casilla adyacente libre.',
    flavor: '«Llegan sin armadura y salen con propósito.»',
    effects: [{ kind: 'passive', id: 'alba-camp-spawn' }],
  },
];

const GRILLETE_SEEDS: readonly SimpleSeed[] = [
  {
    id: 'fuente-grillete', name: 'Esencia del Grillete', faction: 'grillete', type: 'mana', subtype: 'Fuente', rarity: 'common',
    generic: 0, colored: 0,
    rules: 'Agota esta fuente: genera 1 de Esencia del Grillete.',
    flavor: '«La cadena se rompe una vez. El hierro sirve para siempre.»',
    effects: [],
  },
  // Villanos (11 únicos del mazo inicial)
  {
    id: 'brasen-el-que-prendio-su-aldea', name: 'Brasen, el que Prendió su Aldea', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'rare',
    generic: 2, colored: 1, attack: 4, health: 3, range: 1, movement: 2, unique: true,
    rules: 'Infamia y Deserción. Al entrar en juego, inflige 1 de daño a cada unidad adyacente. Con 6 Infamia: 2 de daño solo a enemigas.',
    flavor: '«Dicen que fue un accidente. Él nunca lo ha dicho.»',
    effects: [{ kind: 'passive', id: 'grillete-brasen-entry' }],
  },
  {
    id: 'espino-el-que-envenena-raices', name: 'Espino, el que Envenena Raíces', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'uncommon',
    generic: 2, colored: 1, attack: 2, health: 4, range: 1, movement: 1, unique: true,
    rules: 'Infamia y Deserción. Las unidades enemigas adyacentes no pueden curarse. Con 6 Infamia: pierden 1 de Vida al final de tu turno.',
    flavor: '«El bosque lo echó. Ahora el bosque no crece donde pisa.»',
    effects: [{ kind: 'passive', id: 'grillete-espino-aura' }],
  },
  {
    id: 'sir-edmar-el-perjuro', name: 'Sir Edmar, el Perjuro', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'rare',
    generic: 3, colored: 1, attack: 4, health: 5, range: 1, movement: 1, keywords: ['guard', 'pierce'], unique: true,
    rules: 'Guardia. Perforar con 3 Infamia. Tiene +2 de Ataque si hay una unidad enemiga con Guardia o Escudo adyacente.',
    flavor: '«Juró defender la puerta. Luego vendió la llave.»',
    effects: [{ kind: 'passive', id: 'grillete-edmar-aura' }],
  },
  {
    id: 'oszar-el-que-abrio-sin-permiso', name: 'Oszar, el que Abrió sin Permiso', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'rare',
    generic: 3, colored: 1, attack: 3, health: 4, range: 2, movement: 2, unique: true,
    rules: 'Infamia y Deserción. Al entrar en juego, aturde a una unidad enemiga dañada si tienes 6 Infamia.',
    flavor: '«Abrió una puerta que no debía. Lo que salió le dio las gracias.»',
    effects: [{ kind: 'passive', id: 'grillete-oszar-entry' }],
  },
  {
    id: 'hetep-el-juez-comprado', name: 'Hetep, el Juez Comprado', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'uncommon',
    generic: 2, colored: 1, attack: 1, health: 4, range: 2, movement: 1, unique: true,
    rules: 'Infamia y Deserción. Al entrar en juego, aturde a una unidad enemiga.',
    flavor: '«Siempre fue justo. Lo que cambió fue el precio.»',
    effects: [{ kind: 'stun' }],
  },
  {
    id: 'el-desterrado-del-monte', name: 'El Desterrado del Monte', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'mythic',
    generic: 4, colored: 2, attack: 7, health: 5, range: 1, movement: 2, unique: true,
    rules: 'Infamia y Deserción. Al entrar en juego, tu Nexo pierde 3 de Vida. Con 9 Infamia: +2/+2 permanente.',
    flavor: '«Le borraron el nombre de todas las columnas. Él grabó el suyo en otras.»',
    effects: [{ kind: 'passive', id: 'grillete-desterrado-entry' }],
  },
  {
    id: 'el-boticario-de-la-fosa', name: 'El Boticario de la Fosa', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'uncommon',
    generic: 1, colored: 1, attack: 1, health: 3, range: 2, movement: 1, unique: true,
    rules: 'Al final de tu turno, inflige 1 de daño a una unidad enemiga sin daño a 2 casillas o menos.',
    flavor: '«No contagia a nadie. Solo los deja débiles. Lo demás lo hacen otros.»',
    effects: [{ kind: 'passive', id: 'grillete-boticario-end' }],
  },
  {
    id: 'ferro-el-de-las-llaves-falsas', name: 'Ferro, el de las Llaves Falsas', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'uncommon',
    generic: 2, colored: 1, attack: 2, health: 4, range: 1, movement: 2, unique: true,
    rules: 'Al entrar en juego, silencia una estructura enemiga o la destruye si tienes 6 Infamia y tiene 3 o menos de Resistencia.',
    flavor: '«Hizo la cerradura del tesoro del gremio. Y otra llave.»',
    effects: [{ kind: 'passive', id: 'grillete-ferro-entry' }],
  },
  {
    id: 'el-sargento-que-huyo', name: 'El Sargento que Huyó', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'uncommon',
    generic: 2, colored: 1, attack: 3, health: 3, range: 2, movement: 2, unique: true,
    rules: 'Cuenta como dos unidades Proscritas para la Deserción.',
    flavor: '«Sabe cómo se rompe un cuadro. Lo vio desde dentro.»',
    effects: [{ kind: 'passive', id: 'grillete-sargento-double' }],
  },
  {
    id: 'ghul-mak-el-desertor-de-la-horda', name: 'Ghul-Mak, el Desertor de la Horda', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'rare',
    generic: 3, colored: 1, attack: 5, health: 4, range: 1, movement: 2, unique: true,
    rules: 'Cuando destruye una unidad dañada, cura 2 a tus Proscritas adyacentes. Con 6 Infamia: +1 de Ataque.',
    flavor: '«Se fue de la horda sin pelear por el puesto. Eso no se perdona.»',
    effects: [{ kind: 'passive', id: 'grillete-ghulmak-kill' }],
  },
  {
    id: 'el-sin-cuernos', name: 'El Sin Cuernos', faction: 'grillete', type: 'unit', subtype: 'Villano', rarity: 'rare',
    generic: 4, colored: 1, attack: 6, health: 5, range: 1, movement: 1, unique: true,
    rules: 'Al entrar en juego, ganas 1 Infamia. Las unidades enemigas adyacentes tienen −1 de Ataque.',
    flavor: '«Le serraron los cuernos y lo echaron del laberinto. Ahora es el laberinto el que le teme.»',
    effects: [{ kind: 'passive', id: 'grillete-sincuernos' }],
  },
  // Secuaces (4 tipos × 2 copias)
  {
    id: 'ratero-del-muelle', name: 'Ratero del Muelle', faction: 'grillete', type: 'unit', subtype: 'Secuaz', rarity: 'common',
    generic: 0, colored: 1, attack: 1, health: 2, range: 1, movement: 3,
    rules: 'Ligero y rápido: rodea objetivos heridos para forzar su Deserción.',
    flavor: '«Conoce cada callejón donde no entra la guardia.»',
    effects: [],
  },
  {
    id: 'carcelero-comprado', name: 'Carcelero Comprado', faction: 'grillete', type: 'unit', subtype: 'Secuaz', rarity: 'common',
    generic: 1, colored: 1, attack: 1, health: 4, range: 1, movement: 1,
    rules: 'Las unidades enemigas adyacentes no pueden moverse.',
    flavor: '«Abre cualquier reja si el precio suena a hierro.»',
    effects: [{ kind: 'passive', id: 'grillete-carcelero-anchor' }],
  },
  {
    id: 'envenenador-a-sueldo', name: 'Envenenador a Sueldo', faction: 'grillete', type: 'unit', subtype: 'Secuaz', rarity: 'uncommon',
    generic: 1, colored: 1, attack: 1, health: 1, range: 2, movement: 2,
    rules: 'Al entrar en juego, inflige 1 de daño a una unidad enemiga.',
    flavor: '«Dos gotas bastan para que cualquiera dude de su señor.»',
    effects: [{ kind: 'damage', amount: 1, target: 'enemy-piece' }],
  },
  {
    id: 'mercenario-sin-bandera', name: 'Mercenario sin Bandera', faction: 'grillete', type: 'unit', subtype: 'Secuaz', rarity: 'common',
    generic: 2, colored: 1, attack: 3, health: 4, range: 1, movement: 2,
    rules: 'Fuerza de choque fiel solo al que paga a tiempo.',
    flavor: '«Sin blasón ni juramento: solo acero.»',
    effects: [],
  },
  // Hechizos (8 del mazo inicial)
  {
    id: 'rematar', name: 'Rematar', faction: 'grillete', type: 'instant', subtype: 'Infamia', rarity: 'common',
    generic: 0, colored: 1,
    rules: 'Destruye una unidad enemiga con 2 de Vida o menos.',
    flavor: '«Nadie vuelve a levantarse si rematas en silencio.»',
    effects: [{ kind: 'grillete-execute', maxHealth: 2 }],
  },
  {
    id: 'soborno', name: 'Soborno', faction: 'grillete', type: 'instant', subtype: 'Corrupción', rarity: 'uncommon',
    generic: 2, colored: 1,
    rules: 'Una unidad enemiga de coste 2 o menos deserta a tu bando, aunque no esté dañada ni rodeada.',
    flavor: '«Todo juramento tiene un precio en plata fría.»',
    effects: [{ kind: 'grillete-bribe', maxCost: 2 }],
  },
  {
    id: 'cuchillo-en-la-espalda', name: 'Cuchillo en la Espalda', faction: 'grillete', type: 'instant', subtype: 'Infamia', rarity: 'common',
    generic: 1, colored: 1,
    rules: 'Inflige 3 de daño a una unidad enemiga que no tenga Guardia.',
    flavor: '«El hierro más peligroso es el que llega por detrás.»',
    effects: [{ kind: 'grillete-backstab', amount: 3 }],
  },
  {
    id: 'rumor-de-motin', name: 'Rumor de Motín', faction: 'grillete', type: 'instant', subtype: 'Corrupción', rarity: 'uncommon',
    generic: 1, colored: 1,
    rules: 'Hasta el final del turno, la Deserción solo necesita una unidad Proscrita adyacente.',
    flavor: '«Basta una chispa para que la fila entera se dé la vuelta.»',
    effects: [{ kind: 'grillete-rumor' }],
  },
  {
    id: 'emboscada', name: 'Emboscada', faction: 'grillete', type: 'instant', subtype: 'Táctica', rarity: 'uncommon',
    generic: 2, colored: 1,
    rules: 'Pon en juego un Secuaz de tu mano en una casilla libre adyacente a una unidad enemiga. Tiene Impulso.',
    flavor: '«Saltan desde las sombras cuando la antorcha parpadea.»',
    effects: [{ kind: 'grillete-ambush' }],
  },
  {
    id: 'marca-de-la-presa', name: 'Marca de la Presa', faction: 'grillete', type: 'instant', subtype: 'Infamia', rarity: 'common',
    generic: 0, colored: 1,
    rules: 'Inflige 1 de daño a una unidad enemiga. Tus unidades infligen +1 de daño contra ella este turno.',
    flavor: '«Una cruz de ceniza en la puerta basta para condenarla.»',
    effects: [{ kind: 'grillete-mark' }],
  },
  {
    id: 'sin-honor', name: 'Sin Honor', faction: 'grillete', type: 'instant', subtype: 'Infamia', rarity: 'uncommon',
    generic: 1, colored: 1,
    rules: 'Una unidad tuya gana Golpe veloz y Perforar este turno.',
    flavor: '«Patea arena a los ojos antes de que suene la trompeta.»',
    effects: [{ kind: 'grillete-no-honor' }],
  },
  {
    id: 'fuga-de-la-prision', name: 'Fuga de la Prisión', faction: 'grillete', type: 'instant', subtype: 'Infamia', rarity: 'rare',
    generic: 3, colored: 1,
    rules: 'Vuelve a tu mano hasta dos Villanos destruidos esta partida. Ganas 1 Infamia.',
    flavor: '«Ningún muro aguanta cuando todos empujan desde dentro.»',
    effects: [{ kind: 'grillete-prison-break' }],
  },
  // Estructuras (3 del mazo inicial)
  {
    id: 'guarida-de-ladrones', name: 'Guarida de Ladrones', faction: 'grillete', type: 'structure', subtype: 'Guarida', rarity: 'common',
    generic: 1, colored: 1, resistance: 4,
    rules: 'Los Secuaces que entran en juego adyacentes a ella ganan Impulso.',
    flavor: '«Oculta tras ramas secas y un farol tapado a medias.»',
    effects: [{ kind: 'passive', id: 'grillete-guarida-impulse' }],
  },
  {
    id: 'tablon-de-recompensas', name: 'Tablón de Recompensas', faction: 'grillete', type: 'structure', subtype: 'Mercado negro', rarity: 'uncommon',
    generic: 2, colored: 1, resistance: 3,
    rules: 'Cuando destruyes una unidad enemiga dañada, ganas 1 Esencia genérica temporal este turno.',
    flavor: '«Carteles clavados con cuchillos en el cruce de caminos.»',
    effects: [{ kind: 'passive', id: 'grillete-tablon-bounty' }],
  },
  {
    id: 'mercado-negro', name: 'Mercado Negro', faction: 'grillete', type: 'structure', subtype: 'Mercado negro', rarity: 'uncommon',
    generic: 2, colored: 1, resistance: 4,
    rules: 'Al comienzo de tu turno, si tienes 3 Infamia o más, ganas 1 Esencia genérica temporal este turno.',
    flavor: '«Todo se compra a medianoche si no preguntas su origen.»',
    effects: [{ kind: 'passive', id: 'grillete-mercado-mana' }],
  },
];

export const ALBA_GRILLETE_CARDS: readonly CardDefinition[] = [
  ...ALBA_SEEDS.map((seed, index) => buildCard(seed, 650 + index)),
  ...GRILLETE_SEEDS.map((seed, index) => buildCard(seed, 680 + index)),
];
