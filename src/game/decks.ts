import { CommanderDefinitionSchema, DeckDefinitionSchema } from './schemas';
import { } from './cards';
import { nextRandom } from './random';
import { SECOND_COMMANDERS } from './secondCommanderData';
import { GENIOS_LICANTROPOS_COMMANDERS, GENIOS_LICANTROPOS_DECKS } from './geniosLicantroposContent';
import type { CommanderDefinition, DeckDefinition } from './types';

export const COMMANDERS = [
  CommanderDefinitionSchema.parse({
    id: 'kaela-corazon-caldera',
    name: 'Kaela',
    title: 'Corazón de la Caldera',
    faction: 'fury',
    nexusHealth: 35,
    rules: 'La primera vez que tu Nexo reciba daño cada turno, tu siguiente unidad cuesta 1 genérico menos.',
    flavor: 'Mientras quede una brasa, la montaña tendrá voz.',
    art: {
      webp: '/assets/cards/art/kaela-corazon-caldera.webp',
      fallback: '/assets/cards/art/kaela-corazon-caldera.svg',
      alt: 'Kaela ante el corazón incandescente de la Caldera',
    },
    vfx: { persistentEffect: 'commander-caldera-aura', impactEffect: 'commander-fury-hit' },
    power: {
      name: 'Erupción de la Caldera',
      description: 'Inflige 2 de daño a todas las unidades enemigas.',
      cost: { generic: 2, colored: { fury: 1 } },
      effects: [{ kind: 'damage-all-enemies', amount: 2 }],
      effectId: 'commander-fury-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'oriel-custodio-septima-runa',
    name: 'Oriel',
    title: 'Custodio de la Séptima Runa',
    faction: 'arcane',
    nexusHealth: 35,
    rules: 'La primera vez que lances tu segundo hechizo cada turno, robas 1 carta.',
    flavor: 'Las respuestas son puertas; las preguntas deciden cuál abrir.',
    art: {
      webp: '/assets/cards/art/oriel-custodio-septima-runa.webp',
      fallback: '/assets/cards/art/oriel-custodio-septima-runa.svg',
      alt: 'Oriel custodiando una runa suspendida entre cristales',
    },
    vfx: { persistentEffect: 'commander-rune-aura', impactEffect: 'commander-arcane-hit' },
    power: {
      name: 'Quietud de la Séptima Runa',
      description: 'Congela una unidad enemiga 2 turnos y robas 1 carta.',
      cost: { generic: 1, colored: { arcane: 1 } },
      needsEnemyTarget: true,
      effects: [{ kind: 'freeze', duration: 2 }, { kind: 'draw', amount: 1 }],
      effectId: 'commander-arcane-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'verdania-guardiana-raices',
    name: 'Verdania',
    title: 'Guardiana de las Raíces',
    faction: 'nature',
    nexusHealth: 35,
    rules: 'Siempre que una unidad aliada entra en juego, gana +1 Vida.',
    flavor: 'El bosque antiguo recuerda los tiempos anteriores a las montañas.',
    art: {
      webp: '/assets/cards/art/verdania-guardiana-raices.webp',
      fallback: '/assets/cards/art/verdania-guardiana-raices.svg',
      alt: 'Verdania rodeada de antiguos árboles y magia verdadera',
    },
    vfx: { persistentEffect: 'commander-nature-aura', impactEffect: 'commander-nature-hit' },
    power: {
      name: 'Savia del Origen',
      description: 'Cura 7 de Vida a tu Nexo y escruta 1.',
      cost: { generic: 1, colored: { nature: 1 } },
      effects: [{ kind: 'heal-nexus', amount: 7 }, { kind: 'scry', amount: 1 }],
      effectId: 'commander-nature-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'asterin-protector-luz',
    name: 'Asterin',
    title: 'Protector de la Luz Eterna',
    faction: 'order',
    nexusHealth: 35,
    rules: 'Cuando una unidad aliada entra en juego, gana escudo preventivo 1.',
    flavor: 'Portador de la luz que juzga con justicia y protege sin error.',
    art: {
      webp: '/assets/cards/art/asterin-protector-luz.webp',
      fallback: '/assets/cards/art/asterin-protector-luz.svg',
      alt: 'Asterin con alas de luz celestial y armadura dorada',
    },
    vfx: { persistentEffect: 'commander-order-aura', impactEffect: 'commander-order-hit' },
    power: {
      name: 'Égida Eterna',
      description: 'Inflige 1 de daño a todas las unidades enemigas y cura 3 a tu Nexo.',
      cost: { generic: 1, colored: { order: 1 } },
      effects: [{ kind: 'damage-all-enemies', amount: 1 }, { kind: 'heal-nexus', amount: 3 }],
      effectId: 'commander-order-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'malachar-reidor-sombra',
    name: 'Malachar',
    title: 'Reidor de la Sombra',
    faction: 'shadow',
    nexusHealth: 35,
    rules: 'Tus unidades drenan 1 Vida adicional cuando atacan.',
    flavor: 'Rey del vacío que sonríe mientras sus enemigos olvidan cómo vivir sin miedo.',
    art: {
      webp: '/assets/cards/art/malachar-reidor-sombra.webp',
      fallback: '/assets/cards/art/malachar-reidor-sombra.svg',
      alt: 'Malachar flotando en sombras púrpuras y neblina oscura',
    },
    vfx: { persistentEffect: 'commander-shadow-aura', impactEffect: 'commander-shadow-hit' },
    power: {
      name: 'Diezmo de Malachar',
      description: 'El rival descarta 1 carta y tu Nexo se cura 4.',
      cost: { generic: 1, colored: { shadow: 1 } },
      effects: [{ kind: 'discard', amount: 1, target: 'enemy-hand' }, { kind: 'heal-nexus', amount: 4 }],
      effectId: 'commander-shadow-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'nyxaris-heraldo-vacio',
    name: 'Nyxaris',
    title: 'Heraldo del Vacío',
    faction: 'void',
    nexusHealth: 35,
    rules: 'La primera unidad que despliegues cada turno entra con Golpe veloz: puede atacar ese turno.',
    flavor: 'Donde el espacio se pliega, Nyxaris ya estaba esperando.',
    art: {
      webp: '/assets/cards/art/nyxaris-heraldo-vacio.webp',
      fallback: '/assets/cards/art/nyxaris-heraldo-vacio.svg',
      alt: 'Nyxaris emergiendo de una fractura violeta en el espacio',
    },
    vfx: { persistentEffect: 'commander-void-aura', impactEffect: 'commander-void-hit' },
    power: {
      name: 'Fractura del Heraldo',
      description: 'Inflige 3 de daño a una unidad enemiga.',
      cost: { generic: 2, colored: { void: 1 } },
      needsEnemyTarget: true,
      effects: [{ kind: 'damage', amount: 3, target: 'enemy-piece' }],
      effectId: 'commander-void-power',
    },
  }) as CommanderDefinition,
  // --- Comandantes alternativos (NEX-02 «Fractura») ---
  // Uno por facción. No traen cartas nuevas: reorientan el mazo entero desde
  // la pasiva, así que la misma lista de 60 cartas se juega de otra manera
  // según a quién pongas al mando.
  CommanderDefinitionSchema.parse({
    id: 'borran-yunque-vivo',
    name: 'Borrán',
    title: 'Yunque Vivo',
    faction: 'fury',
    nexusHealth: 35,
    rules: 'Tus estructuras entran con +2 de Resistencia. La primera unidad que destruyas cada turno cura 1 a tu Nexo.',
    flavor: 'Se injertó el yunque para no tener que soltarlo nunca.',
    art: {
      webp: '/assets/cards/art/borran-yunque-vivo.webp',
      fallback: '/assets/cards/art/borran-yunque-vivo.svg',
      alt: 'Borrán, herrero gigantesco con un yunque incandescente por brazo',
    },
    vfx: { persistentEffect: 'commander-caldera-aura', impactEffect: 'commander-fury-hit' },
    power: {
      name: 'Temple del Yunque',
      description: 'Inflige 4 de daño a una unidad enemiga y cura 2 a tu Nexo.',
      cost: { generic: 2, colored: { fury: 1 } },
      needsEnemyTarget: true,
      effects: [{ kind: 'damage', amount: 4, target: 'enemy-piece' }, { kind: 'heal-nexus', amount: 2 }],
      effectId: 'commander-fury-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'sialu-lengua-de-hielo',
    name: 'Síalu',
    title: 'Lengua de Hielo',
    faction: 'arcane',
    nexusHealth: 35,
    rules: 'La primera vez que congelas o aturdes a una unidad cada turno, robas 1 carta.',
    flavor: 'Habla despacio. El aire se queda quieto para escucharla.',
    art: {
      webp: '/assets/cards/art/sialu-lengua-de-hielo.webp',
      fallback: '/assets/cards/art/sialu-lengua-de-hielo.svg',
      alt: 'Síalu, hechicera de piel azulada con el aliento helado',
    },
    vfx: { persistentEffect: 'commander-rune-aura', impactEffect: 'commander-arcane-hit' },
    power: {
      name: 'Palabra de Escarcha',
      description: 'Aturde a una unidad enemiga y robas 1 carta.',
      cost: { generic: 1, colored: { arcane: 1 } },
      needsEnemyTarget: true,
      effects: [{ kind: 'stun' }, { kind: 'draw', amount: 1 }],
      effectId: 'commander-arcane-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'marnak-raiz-profunda',
    name: 'Márnak',
    title: 'Raíz Profunda',
    faction: 'nature',
    nexusHealth: 35,
    rules: 'Tus unidades con Guardia entran en juego con un escudo de 2. Al final de tu turno, tu unidad con menos Vida que no se haya movido gana escudo 1.',
    flavor: 'Lleva tanto tiempo quieto que ya no distingue dónde acaba él y empieza el bosque.',
    art: {
      webp: '/assets/cards/art/marnak-raiz-profunda.webp',
      fallback: '/assets/cards/art/marnak-raiz-profunda.svg',
      alt: 'Márnak, guardián anciano medio humano medio árbol',
    },
    vfx: { persistentEffect: 'commander-nature-aura', impactEffect: 'commander-nature-hit' },
    power: {
      name: 'Raíz que Sostiene',
      description: 'Cura 5 a tu Nexo y una unidad aliada gana +2 de Ataque hasta el final del turno.',
      cost: { generic: 1, colored: { nature: 1 } },
      effects: [{ kind: 'heal-nexus', amount: 5 }, { kind: 'passive', id: 'leader-deep-root', value: 2 }],
      effectId: 'commander-nature-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'veyra-espada-consagrada',
    name: 'Veyra',
    title: 'Espada Consagrada',
    faction: 'order',
    nexusHealth: 35,
    rules: 'Tus unidades voladoras entran con escudo 1 y tienen Vínculo vital.',
    flavor: 'El juramento no se pronuncia: se sostiene.',
    art: {
      webp: '/assets/cards/art/veyra-espada-consagrada.webp',
      fallback: '/assets/cards/art/veyra-espada-consagrada.svg',
      alt: 'Veyra, caballero de armadura de mármol sosteniendo una espada de luz',
    },
    vfx: { persistentEffect: 'commander-order-aura', impactEffect: 'commander-order-hit' },
    power: {
      name: 'Voto de Luz',
      description: 'Cura 6 a tu Nexo y todas tus unidades ganan escudo 1.',
      cost: { generic: 1, colored: { order: 1 } },
      effects: [{ kind: 'heal-nexus', amount: 6 }, { kind: 'shield-all-allies', amount: 1 }],
      effectId: 'commander-order-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'oren-el-tercer-luto',
    name: 'Orén',
    title: 'el Tercer Luto',
    faction: 'shadow',
    nexusHealth: 35,
    rules: 'Cada vez que tu Nexo se cura, el Nexo enemigo pierde 1 de Vida y tu unidad sin escudo con menos Vida gana escudo 1 (como mucho 2 veces por turno).',
    flavor: 'Guarda tres lutos: el que llevó, el que lleva y el que ya tiene preparado.',
    art: {
      webp: '/assets/cards/art/oren-el-tercer-luto.webp',
      fallback: '/assets/cards/art/oren-el-tercer-luto.svg',
      alt: 'Orén, hombre enjuto de luto ceremonial con una vela de llama violeta',
    },
    vfx: { persistentEffect: 'commander-shadow-aura', impactEffect: 'commander-shadow-hit' },
    power: {
      name: 'Tercer Luto',
      description: 'Inflige 1 de daño a todas las unidades enemigas, cura 6 a tu Nexo y el rival descarta 1 carta.',
      cost: { generic: 1, colored: { shadow: 1 } },
      effects: [{ kind: 'damage-all-enemies', amount: 1 }, { kind: 'heal-nexus', amount: 6 }, { kind: 'discard', amount: 1, target: 'enemy-hand' }],
      effectId: 'commander-shadow-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'zeph-sin-orilla',
    name: 'Zeph',
    title: 'Sin Orilla',
    faction: 'void',
    nexusHealth: 35,
    rules: 'La primera unidad que despliegues cada turno entra con escudo 1 y puede moverse ese mismo turno.',
    flavor: 'No llegó de ninguna parte. Solo dejó de no estar.',
    art: {
      webp: '/assets/cards/art/zeph-sin-orilla.webp',
      fallback: '/assets/cards/art/zeph-sin-orilla.svg',
      alt: 'Zeph, figura andrógina cuyo contorno se deshace en vidrio púrpura',
    },
    vfx: { persistentEffect: 'commander-void-aura', impactEffect: 'commander-void-hit' },
    power: {
      name: 'Marea sin Orilla',
      description: 'Una unidad aliada puede volver a moverse y a atacar, y gana Perforar hasta el final del turno.',
      cost: { generic: 1, colored: { void: 1 } },
      effects: [{ kind: 'passive', id: 'leader-shoreless' }],
      effectId: 'commander-void-power',
    },
  }) as CommanderDefinition,
  // --- Duna (NEX-03 «El Tribunal de Arena») ---
  CommanderDefinitionSchema.parse({
    id: 'khaeris-la-balanza',
    name: 'Khaeris',
    title: 'La Balanza',
    faction: 'duna',
    nexusHealth: 35,
    rules: 'La primera vez cada turno que pagas una Ofrenda, robas 1 carta y tu unidad sin escudo con menos Vida gana escudo 1.',
    flavor: 'No juzga lo que hiciste. Pesa lo que queda de ti.',
    art: {
      webp: '/assets/cards/art/khaeris-la-balanza.webp',
      fallback: '/assets/cards/art/khaeris-la-balanza.svg',
      alt: 'Khaeris con máscara ceremonial de chacal sosteniendo una balanza de oro',
    },
    vfx: { persistentEffect: 'commander-duna-aura', impactEffect: 'commander-duna-hit' },
    power: {
      name: 'Pesaje del Corazón',
      description: 'Cura 8 a tu Nexo y el rival descarta 1 carta.',
      cost: { generic: 2, colored: { duna: 1 } },
      effects: [{ kind: 'heal-nexus', amount: 8 }, { kind: 'discard', amount: 1, target: 'enemy-hand' }],
      effectId: 'commander-duna-power',
    },
  }) as CommanderDefinition,
  // --- Fimbul (NEX-04 «El Invierno que No Termina») ---
  CommanderDefinitionSchema.parse({
    id: 'hildr-la-que-elige',
    name: 'Hildr',
    title: 'La que Elige a los Caídos',
    faction: 'fimbul',
    nexusHealth: 35,
    rules: 'La primera vez cada turno que una unidad tuya ataca a otra con más Ataque, robas 1 carta y la tuya gana escudo 1.',
    flavor: 'No decide quién gana. Decide a quién se lleva.',
    art: {
      webp: '/assets/cards/art/hildr-la-que-elige.webp',
      fallback: '/assets/cards/art/hildr-la-que-elige.svg',
      alt: 'Hildr con lanza y yelmo de hierro ante un campo nevado bajo la aurora boreal',
    },
    vfx: { persistentEffect: 'commander-fimbul-aura', impactEffect: 'commander-fimbul-hit' },
    power: {
      name: 'Elección del Campo',
      description: 'Todas tus unidades ganan +2 de Ataque hasta el final del turno y pueden volver a atacar.',
      cost: { generic: 2, colored: { fimbul: 1 } },
      effects: [{ kind: 'buff-all-allies-attack', amount: 2 }, { kind: 'refresh-attack-all' }],
      effectId: 'commander-fimbul-power',
    },
  }) as CommanderDefinition,
  // --- Samsara (NEX-05 «La Rueda que no se Detiene») ---
  CommanderDefinitionSchema.parse({
    id: 'indrayani-la-rueda',
    name: 'Indrayani',
    title: 'La que Hace Girar la Rueda',
    faction: 'samsara',
    nexusHealth: 35,
    rules: 'La primera unidad aliada que muere cada turno te hace robar 1 carta.',
    flavor: 'No castiga ni perdona. Solo se asegura de que la rueda siga girando.',
    art: {
      webp: '/assets/cards/art/indrayani-la-rueda.webp',
      fallback: '/assets/cards/art/indrayani-la-rueda.svg',
      alt: 'Indrayani, figura de cuatro brazos con corona de oro y aureola de fuego',
    },
    vfx: { persistentEffect: 'commander-samsara-aura', impactEffect: 'commander-samsara-hit' },
    power: {
      name: 'Vuelta Completa',
      description: 'Devuelve a tu mano todas tus unidades destruidas esta partida que tuvieran Renacer.',
      cost: { generic: 2, colored: { samsara: 1 } },
      effects: [{ kind: 'return-graveyard-renacer' }],
      effectId: 'commander-samsara-power',
    },
  }) as CommanderDefinition,
  // --- Jade (NEX-06 «El Mandato del Cielo») ---
  CommanderDefinitionSchema.parse({
    id: 'xiwangmu-la-reina-madre',
    name: 'Xiwangmu',
    title: 'La Reina Madre de Occidente',
    faction: 'jade',
    nexusHealth: 35,
    rules: 'Mientras tengas el Mandato, la primera carta que juegas cada turno cuesta 1 genérico menos y, si es una unidad, entra con escudo 1.',
    flavor: 'Su jardín da fruta cada tres mil años. Sabe esperar.',
    art: {
      webp: '/assets/cards/art/xiwangmu-la-reina-madre.webp',
      fallback: '/assets/cards/art/xiwangmu-la-reina-madre.svg',
      alt: 'Xiwangmu con tocado de jade y oro sosteniendo un melocotón de la inmortalidad',
    },
    vfx: { persistentEffect: 'commander-jade-aura', impactEffect: 'commander-jade-hit' },
    power: {
      name: 'Melocotón de la Inmortalidad',
      description: 'Cura 8 a tu Nexo, robas 1 carta y reclamas el Mandato Celestial.',
      cost: { generic: 2, colored: { jade: 1 } },
      effects: [{ kind: 'heal-nexus', amount: 8 }, { kind: 'draw', amount: 1 }, { kind: 'claim-mandate' }],
      effectId: 'commander-jade-power',
    },
  }) as CommanderDefinition,
  // --- Olimpo (NEX-07 «La Medida y el Exceso») ---
  CommanderDefinitionSchema.parse({
    id: 'nemesis-la-que-mide',
    name: 'Némesis',
    title: 'La que Mide',
    faction: 'olimpo',
    nexusHealth: 35,
    rules: 'Mientras tu Hybris sea 5 o menos, tus unidades entran en juego con +1 de Vida.',
    flavor: 'No castiga la maldad. Castiga la desproporción, que es más común.',
    art: {
      webp: '/assets/cards/art/nemesis-la-que-mide.webp',
      fallback: '/assets/cards/art/nemesis-la-que-mide.svg',
      alt: 'Némesis con alas oscuras sosteniendo una vara de medir y una brida',
    },
    vfx: { persistentEffect: 'commander-olimpo-aura', impactEffect: 'commander-olimpo-hit' },
    power: {
      name: 'Restitución',
      description: 'Pon tu Hybris a cero y cura a tu Nexo tanta Vida como el contador que has borrado.',
      cost: { generic: 2, colored: { olimpo: 1 } },
      effects: [{ kind: 'reset-hybris-and-heal' }],
      effectId: 'commander-olimpo-power',
    },
  }) as CommanderDefinition,
  // --- Quinto Sol (NEX-08 «El que hay que Alimentar») ---
  CommanderDefinitionSchema.parse({
    id: 'itzpapalotl-mariposa-obsidiana',
    name: 'Itzpapálotl',
    title: 'Mariposa de Obsidiana',
    faction: 'sol',
    nexusHealth: 35,
    rules: 'El primer Sacrificio de cada turno también inflige 1 de daño al Nexo enemigo.',
    flavor: 'No pide nada que no vaya a devolver convertido en amanecer.',
    art: {
      webp: '/assets/cards/art/itzpapalotl-mariposa-obsidiana.webp',
      fallback: '/assets/cards/art/itzpapalotl-mariposa-obsidiana.svg',
      alt: 'Itzpapálotl con alas de hojas de obsidiana bajo un cielo de estrellas cayendo',
    },
    vfx: { persistentEffect: 'commander-sol-aura', impactEffect: 'commander-sol-hit' },
    power: {
      name: 'Caída de las Estrellas',
      description: 'Inflige a todas las unidades enemigas daño igual a tu Cuenta del Sol.',
      cost: { generic: 2, colored: { sol: 1 } },
      effects: [{ kind: 'damage-all-enemies-by-sun-count' }],
      effectId: 'commander-sol-power',
    },
  }) as CommanderDefinition,
  // --- Bestiario (NEX-09 «Las Bestias que Ningún Pueblo Pudo Domesticar») ---
  CommanderDefinitionSchema.parse({
    id: 'vaelith-la-guardabestias',
    name: 'Vaelith',
    title: 'La Guardabestias',
    faction: 'bestiario',
    nexusHealth: 35,
    rules: 'Mientras controles una unidad con Guardia, tus unidades entran en juego con +1 de Vida.',
    flavor: 'No las domó. Aprendió a pedir permiso.',
    art: {
      webp: '/assets/cards/art/vaelith-la-guardabestias.webp',
      fallback: '/assets/cards/art/vaelith-la-guardabestias.svg',
      alt: 'Vaelith con ropa de cuero remendado sosteniendo una cadena suelta ante el bosque',
    },
    vfx: { persistentEffect: 'commander-bestiario-aura', impactEffect: 'commander-bestiario-hit' },
    power: {
      name: 'Instinto de Caza',
      description: 'Inflige 6 de daño a la unidad enemiga con más Ataque y cura 6 a tu Nexo.',
      cost: { generic: 2, colored: { bestiario: 1 } },
      effects: [{ kind: 'passive', id: 'entry-damage-strongest', value: 6 }, { kind: 'heal-nexus', amount: 6 }],
      effectId: 'commander-bestiario-power',
    },
  }) as CommanderDefinition,
  // --- Plaga (NEX-10 «Lo que Muerde, no Perdona») ---
  CommanderDefinitionSchema.parse({
    id: 'kessra-paciente-cero',
    name: 'Kessra',
    title: 'La Paciente Cero',
    faction: 'plaga',
    nexusHealth: 35,
    rules: 'Cuando infectas a la segunda unidad enemiga en un mismo turno, robas 1 carta.',
    flavor: 'No recuerda haber estado enferma. Recuerda que dejó de importarle.',
    art: {
      webp: '/assets/cards/art/kessra-paciente-cero.webp',
      fallback: '/assets/cards/art/kessra-paciente-cero.svg',
      alt: 'Kessra con máscara de pico de peste vacía en una tienda de cuarentena',
    },
    vfx: { persistentEffect: 'commander-plaga-aura', impactEffect: 'commander-plaga-hit' },
    power: {
      name: 'Brote Final',
      description: 'Infecta a todas las unidades enemigas y todas las unidades Infectadas pierden 2 de Vida de inmediato.',
      cost: { generic: 2, colored: { plaga: 1 } },
      effects: [
        { kind: 'passive', id: 'infect-all-enemies' },
        { kind: 'passive', id: 'damage-all-infected-enemies', value: 2 },
      ],
      effectId: 'commander-plaga-power',
    },
  }) as CommanderDefinition,
  // --- Marea (NEX-11 «El Ciclo de las Aguas») ---
  CommanderDefinitionSchema.parse({
    id: 'nerith-voz-de-la-resaca',
    name: 'Nerith',
    title: 'Voz de la Resaca',
    faction: 'marea',
    nexusHealth: 35,
    rules: 'En Pleamar, la primera unidad que juegues cada turno entra con un escudo de 2.',
    flavor: 'El mar no discute. Vuelve.',
    art: {
      webp: '/assets/cards/art/nerith-voz-de-la-resaca.webp',
      fallback: '/assets/cards/art/nerith-voz-de-la-resaca.svg',
      alt: 'Nerith cubierta por una segunda piel de agua, con corona de coral',
    },
    vfx: { persistentEffect: 'commander-marea-aura', impactEffect: 'commander-marea-hit' },
    power: {
      name: 'Resaca',
      description: 'Empuja 1 casilla hacia atrás a todas las unidades enemigas y cura 3 a tu Nexo.',
      cost: { generic: 2, colored: { marea: 1 } },
      effects: [
        { kind: 'push-all-enemies', amount: 1, toward: 'away' },
        { kind: 'heal-nexus', amount: 3 },
      ],
      effectId: 'commander-marea-power',
    },
  }) as CommanderDefinition,
  // --- Forja (NEX-12 «El Gremio de los Engranajes») ---
  CommanderDefinitionSchema.parse({
    id: 'torvald-maestro-del-yunque',
    name: 'Torvald',
    title: 'Maestro del Yunque',
    faction: 'forja',
    nexusHealth: 35,
    rules: 'Tus estructuras cuestan 1 genérico menos y entran en juego con +1 de Resistencia.',
    flavor: 'Una pieza bien hecha no necesita que la animen. Solo que la dejen girar.',
    art: {
      webp: '/assets/cards/art/torvald-maestro-del-yunque.webp',
      fallback: '/assets/cards/art/torvald-maestro-del-yunque.svg',
      alt: 'Torvald, artesano corpulento con brazo mecánico de latón, en su taller',
    },
    vfx: { persistentEffect: 'commander-forja-aura', impactEffect: 'commander-forja-hit' },
    power: {
      name: 'Dar cuerda',
      description: 'Todas tus unidades ganan +2 de Ataque hasta el final del turno y pueden volver a moverse.',
      cost: { generic: 2, colored: { forja: 1 } },
      effects: [
        { kind: 'buff-all-allies-attack', amount: 2 },
        { kind: 'refresh-move-all' },
      ],
      effectId: 'commander-forja-power',
    },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'bromuro-el-afortunado', name: 'Bromuro', title: 'El Afortunado', faction: 'goblins', nexusHealth: 35,
    rules: 'La primera Chispa de cada turno se lanza dos veces: te quedas con el resultado que prefieras.',
    flavor: 'Ha perdido tres dedos, dos cejas y un ayudante. Dice que va ganando.',
    art: { webp: '/assets/cards/art/bromuro-el-afortunado.webp', fallback: '/assets/cards/art/bromuro-el-afortunado.svg', alt: 'Bromuro ante su taller de chatarra' },
    vfx: { impactEffect: 'goblins-impact' },
    power: { name: '¿Y si…?', description: 'Todas tus unidades ganan Petardazo hasta tu próximo turno y +2 de Ataque hasta el final del turno.', cost: { generic: 2, colored: { goblins: 1 } }, effects: [{ kind: 'grant-petardazo-all' }, { kind: 'buff-all-allies-attack', amount: 2 }], effectId: 'goblins-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'farnesio-duque-de-parma', name: 'Alejandro Farnesio', title: 'Duque de Parma', faction: 'tercios', nexusHealth: 34,
    rules: 'Tus unidades con Formación la mantienen con una sola aliada adyacente.',
    flavor: 'No he perdido una plaza en veinte años. He perdido veinte años.',
    art: { webp: '/assets/cards/art/farnesio-duque-de-parma.webp', fallback: '/assets/cards/art/farnesio-duque-de-parma.svg', alt: 'Alejandro Farnesio ante una ciudad sitiada' },
    vfx: { impactEffect: 'tercios-impact' },
    power: { name: 'El cuadro no se rompe', description: 'Tus unidades en Formación ganan un escudo de 3 y no pueden ser desplazadas durante un turno.', cost: { generic: 2, colored: { tercios: 1 } }, effects: [{ kind: 'formation-protection', amount: 3 }], effectId: 'tercios-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'vainamoinen-el-cantor-eterno', name: 'Väinämöinen', title: 'El Cantor Eterno', faction: 'kalevala', nexusHealth: 32,
    rules: 'Tus hechizos generan 1 contador de Runo adicional la primera vez que lanzas uno cada turno.',
    flavor: 'Nació viejo, con la barba crecida. No ha tenido tiempo de ser joven.',
    art: { webp: '/assets/cards/art/vainamoinen-el-cantor-eterno.webp', fallback: '/assets/cards/art/vainamoinen-el-cantor-eterno.svg', alt: 'Väinämöinen, cantor de Pohjola' },
    vfx: { impactEffect: 'kalevala-impact' },
    power: { name: 'El canto que hunde', description: 'Hunde hasta dos unidades enemigas con Canto y gana 3 contadores de Runo.', cost: { generic: 2, colored: { kalevala: 1 } }, effects: [{ kind: 'choose-sinks', count: 2, adjacent: false }, { kind: 'gain-runo', amount: 3 }], effectId: 'kalevala-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'ghorak-el-que-cuenta-cascos', name: 'Ghorak', title: 'El que Cuenta Cascos', faction: 'orcos', nexusHealth: 34,
    rules: 'La primera unidad enemiga destruida cada turno te da 1 Trofeo adicional.',
    flavor: 'Se sabe de memoria de quién es cada casco.',
    art: { webp: '/assets/cards/art/ghorak-el-que-cuenta-cascos.webp', fallback: '/assets/cards/art/ghorak-el-que-cuenta-cascos.svg', alt: 'Ghorak, comandante de la Horda' },
    vfx: { impactEffect: 'fury-impact' },
    power: { name: 'Otra vez', description: 'Quema 5 Trofeos: tus unidades que han atacado este turno pueden atacar otra vez.', cost: { generic: 2, colored: { orcos: 1 } }, effects: [{ kind: 'passive', id: 'horde-spend-refresh-attacks', value: 5 }], effectId: 'fury-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'ghorza-memoria-de-la-pila', name: 'Ghorza', title: 'Memoria de la Pila', faction: 'orcos', nexusHealth: 34,
    rules: 'La primera unidad tuya destruida cada turno cura 2 de Vida a tu Nexo.',
    flavor: 'Los nombres se le olvidan. Los cascos, nunca.',
    art: { webp: '/assets/cards/art/ghorza-memoria-de-la-pila.webp', fallback: '/assets/cards/art/ghorza-memoria-de-la-pila.svg', alt: 'Ghorza, orca de trenzas blancas, sentada ante una pared de cascos con uno en las manos' },
    vfx: { impactEffect: 'fury-impact' },
    power: { name: 'Pasar lista', description: 'Roba 1 carta por cada umbral de Trofeos que tengas (1 como mínimo) y cura 3 de Vida a tu Nexo.', cost: { generic: 2, colored: { orcos: 1 } }, effects: [{ kind: 'passive', id: 'horde-draw-per-threshold' }, { kind: 'heal-nexus', amount: 3 }], effectId: 'fury-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'marek-el-sin-puerto', name: 'Marek', title: 'El Sin Puerto', faction: 'corsarios', nexusHealth: 35,
    rules: 'La primera vez cada turno que una de tus unidades entra en Niebla, gana +1 Ataque hasta el final del turno.', flavor: 'El hogar es la cubierta que elegimos defender.',
    art: { webp: '/assets/cards/art/marek-el-sin-puerto.webp', fallback: '/assets/cards/art/marek-el-sin-puerto.svg', alt: 'Marek ante el puerto oculto' },
    vfx: { impactEffect: 'water-impact' },
    power: { name: 'Marea de velos', description: 'Crea Niebla en hasta tres casillas y roba una carta.', cost: { generic: 2, colored: { corsarios: 1 } }, effects: [{ kind: 'passive', id: 'corsair-choose-mist', value: 3 }, { kind: 'draw', amount: 1 }], effectId: 'marea-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'lumino-voz-de-la-red', name: 'Lumino', title: 'Voz de la Red', faction: 'hongos', nexusHealth: 35,
    rules: 'La primera vez en cada uno de tus turnos que una unidad aliada entra conectada a otra pieza de Hongos, gana escudo 1 y cura 1 a tu Nexo.',
    flavor: 'Un pueblo entero responde a cada llamada.',
    art: { webp: '/assets/cards/art/lumino-voz-de-la-red.webp', fallback: '/assets/cards/art/lumino-voz-de-la-red.svg', alt: 'Lumino, voz del micelio' },
    vfx: { impactEffect: 'nature-impact' },
    power: { name: 'Comunidad floreciente', description: 'Elige una unidad aliada; todas las unidades de su red ganan +1/+1 permanente.', cost: { generic: 2, colored: { hongos: 1 } }, effects: [{ kind: 'passive', id: 'mycelium-power-buff', value: 1 }], effectId: 'nature-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'brottor-guardian-del-umbral', name: 'Brottor', title: 'Guardián del Umbral', faction: 'enanos', nexusHealth: 35,
    rules: 'La primera vez en cada uno de tus turnos que creas una puerta, tus unidades junto a ella ganan escudo 1 y tu Nexo se cura 1.',
    flavor: 'Una puerta abierta también es una promesa.',
    art: { webp: '/assets/cards/art/brottor-guardian-del-umbral.webp', fallback: '/assets/cards/art/brottor-guardian-del-umbral.svg', alt: 'Brottor ante la fortaleza' },
    vfx: { impactEffect: 'heavy-impact' },
    power: { name: 'Las puertas resisten', description: 'Crea hasta dos puertas cerradas en casillas vacías y tus unidades ganan escudo 2.', cost: { generic: 2, colored: { enanos: 1 } }, effects: [{ kind: 'passive', id: 'dwarf-spell-gates-optional', value: 2 }, { kind: 'shield-all-allies', amount: 2 }], effectId: 'forge-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'sairon-explorador-del-horizonte', name: 'Sairon', title: 'Explorador del Horizonte', faction: 'centauros', nexusHealth: 35,
    rules: 'La primera vez en cada uno de tus turnos que mueves una unidad aliada, gana +1 Ataque hasta el final del turno.',
    flavor: 'Un horizonte compartido nunca está lejos.',
    art: { webp: '/assets/cards/art/sairon-explorador-del-horizonte.webp', fallback: '/assets/cards/art/sairon-explorador-del-horizonte.svg', alt: 'Sairon de las Grandes Llanuras' },
    vfx: { impactEffect: 'heavy-impact' },
    power: { name: 'La llanura despierta', description: 'Tus unidades ganan +1 Ataque y +1 Movimiento hasta el final del turno. Roba 1 carta.', cost: { generic: 2, colored: { centauros: 1 } }, effects: [{ kind: 'passive', id: 'centaur-power-march' }, { kind: 'draw', amount: 1 }], effectId: 'nature-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'maera-la-del-farol', name: 'Maera', title: 'La del Farol', faction: 'corsarios', nexusHealth: 34,
    rules: 'La primera unidad enemiga que destruyes en cada uno de tus turnos deja Niebla en su casilla y cura 2 de Vida a tu Nexo.',
    flavor: 'La luz verde no guía al puerto. Guía a los suyos.',
    art: { webp: '/assets/cards/art/maera-la-del-farol.webp', fallback: '/assets/cards/art/maera-la-del-farol.svg', alt: 'Maera, capitana de trenzas grises, alza un farol verde al timón entre la bruma' },
    vfx: { impactEffect: 'water-impact' },
    power: { name: 'Luz entre la bruma', description: 'Crea Niebla bajo cada una de tus unidades, roba 1 carta y cura 2 de Vida a tu Nexo.', cost: { generic: 2, colored: { corsarios: 1 } }, effects: [{ kind: 'passive', id: 'corsair-mist-under-own-units' }, { kind: 'draw', amount: 1 }, { kind: 'heal-nexus', amount: 2 }], effectId: 'marea-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'saira-flecha-del-ocaso', name: 'Saira', title: 'Flecha del Ocaso', faction: 'centauros', nexusHealth: 34,
    rules: 'La primera unidad tuya que mueves en cada uno de tus turnos gana escudo 1 y Retirada: después de atacar puede moverse una casilla.',
    flavor: 'Cuando oyes el arco, ella ya está en la colina siguiente.',
    art: { webp: '/assets/cards/art/saira-flecha-del-ocaso.webp', fallback: '/assets/cards/art/saira-flecha-del-ocaso.svg', alt: 'Saira, centáuride de trenzas al viento, galopa con el arco en la mano bajo la tormenta' },
    vfx: { impactEffect: 'heavy-impact' },
    power: { name: 'Última luz', description: 'Inflige 3 de daño a una unidad enemiga y roba 1 carta.', cost: { generic: 2, colored: { centauros: 1 } }, needsEnemyTarget: true, effects: [{ kind: 'damage', amount: 3, target: 'enemy-piece' }, { kind: 'draw', amount: 1 }], effectId: 'nature-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'dhorak-rey-del-umbral-de-arena', name: 'Dhorak', title: 'Rey del Umbral de Arena', faction: 'minotauros', nexusHealth: 35,
    rules: 'La primera vez en cada uno de tus turnos que una unidad aliada carga, gana escudo 1.',
    flavor: 'El honor se demuestra avanzando.',
    art: { webp: '/assets/cards/art/dhorak-rey-del-umbral-de-arena.webp', fallback: '/assets/cards/art/dhorak-rey-del-umbral-de-arena.svg', alt: 'Dhorak ante la arena del laberinto' },
    vfx: { impactEffect: 'heavy-impact' },
    power: { name: 'El desafío del rey', description: 'Tus unidades ganan +1 Ataque y +1 Movimiento hasta el final del turno y tu Nexo recupera 2 de Vida.', cost: { generic: 2, colored: { minotauros: 1 } }, effects: [{ kind: 'passive', id: 'minotaur-power-challenge' }, { kind: 'heal-nexus', amount: 2 }], effectId: 'fury-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'turia-la-madre-de-la-manada', name: 'Turia', title: 'La Madre de la Manada', faction: 'colosos', nexusHealth: 35,
    rules: 'Tus Herbívoros tienen +1/+1. Tus Nidos tienen +2 de Resistencia.',
    flavor: 'Ha visto pasar cuarenta inviernos. Últimamente mira más al cielo que al suelo.',
    art: { webp: '/assets/cards/art/turia-la-madre-de-la-manada.webp', fallback: '/assets/cards/art/turia-la-madre-de-la-manada.svg', alt: 'Turia protege a las crías bajo el cielo del presagio' },
    vfx: { impactEffect: 'heavy-impact' },
    power: { name: 'La Extinción', description: 'Inicia una cuenta atrás de 3 turnos. Si ya está en marcha, la adelanta un turno.', cost: { generic: 2, colored: { colosos: 1 } }, effects: [{ kind: 'passive', id: 'colosos-extinction', value: 3 }], effectId: 'nature-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'ysolde-la-que-reune-pueblos', name: 'Ysolde', title: 'La que Reúne Pueblos', faction: 'alba', nexusHealth: 34,
    rules: 'Cada Gesta que gana un Campeón tuyo le da también escudo 2. Cuando se convierte en Leyenda, robas 1 carta.',
    flavor: 'No les pido que olviden de dónde vienen. Les pido que vengan.',
    art: { webp: '/assets/cards/art/ysolde-la-que-reune-pueblos.webp', fallback: '/assets/cards/art/ysolde-la-que-reune-pueblos.svg', alt: 'Ysolde en lo alto de la colina al amanecer' },
    vfx: { impactEffect: 'order-hit' },
    power: { name: 'El Llamamiento', description: 'Elige un Campeón de coste 4 o menos de tu mazo y ponlo en juego junto a tu Nexo con 1 Gesta.', cost: { generic: 2, colored: { alba: 1 } }, effects: [{ kind: 'commander-ysolde-call' }], effectId: 'order-power' },
  }) as CommanderDefinition,
  CommanderDefinitionSchema.parse({
    id: 'el-hombre-de-las-mil-marcas', name: 'Corvan', title: 'El Hombre de las Mil Marcas', faction: 'grillete', nexusHealth: 30,
    rules: 'Empiezas la partida con 3 Infamia.',
    flavor: 'Cada pueblo le marcó la piel al echarlo. Ya no queda sitio.',
    art: { webp: '/assets/cards/art/el-hombre-de-las-mil-marcas.webp', fallback: '/assets/cards/art/el-hombre-de-las-mil-marcas.svg', alt: 'Corvan en el cruce de caminos bajo la luna' },
    vfx: { impactEffect: 'shadow-hit' },
    power: { name: 'Saldar cuentas', description: 'Inflige a la unidad enemiga que elijas tanto daño como tu Infamia. Después, tu Infamia baja a 3.', cost: { generic: 2, colored: { grillete: 1 } }, needsEnemyTarget: true, effects: [{ kind: 'commander-corvan-reckoning' }], effectId: 'shadow-power' },
  }) as CommanderDefinition,
  ...GENIOS_LICANTROPOS_COMMANDERS.filter((commander) => commander.id === 'genios-la-guardiana-de-la-lampara' || commander.id === 'licantropos-la-vieja-alfa'),
  ...SECOND_COMMANDERS,
] as const;

export const COMMANDER_BY_ID: Readonly<Record<string, CommanderDefinition>> = Object.freeze(
  Object.fromEntries(COMMANDERS.map((commander) => [commander.id, commander])),
);

const furyDeck = DeckDefinitionSchema.parse({
  id: 'furia-caldera',
  name: 'Furia de la Caldera',
  faction: 'fury',
  commanderId: 'kaela-corazon-caldera',
  cards: [
    // Equilibrio (25 jul): Furia tenía fuera del mazo a sus dos mayores
    // amenazas (Gigante y Draco de Magma) y abusaba de criaturas de 1-2 de
    // Vida, que con el combate cuerpo a cuerpo mutuo mueren en cada cambio.
    { cardId: 'fuente-furia', count: 20 },
    { cardId: 'sabueso-brasa', count: 3 },
    { cardId: 'berserker-ignivoro', count: 3 },
    { cardId: 'dragon-caldera', count: 1 },
    { cardId: 'lluvia-ceniza', count: 2 },
    { cardId: 'forja-carmesi', count: 2 },
    { cardId: 'lancera-magma', count: 2 },
    { cardId: 'fenix-pavesa', count: 2 },
    { cardId: 'ariete-volcanico', count: 3 },
    { cardId: 'pacto-ascuas', count: 1 },
    { cardId: 'altar-combustion', count: 2 },
    { cardId: 'temblor-rojo', count: 2 },
    { cardId: 'gigante-magma', count: 1 },
    { cardId: 'draco-magma', count: 1 },
    { cardId: 'elemental-tormenta', count: 2 },
    { cardId: 'heraldo-de-la-ruina', count: 2 },
    { cardId: 'pira-de-los-caidos', count: 1 },
  ],
}) as DeckDefinition;

const arcaneDeck = DeckDefinitionSchema.parse({
  id: 'secretos-arcano',
  name: 'Secretos del Arcano',
  faction: 'arcane',
  commanderId: 'oriel-custodio-septima-runa',
  cards: [
    // Equilibrio (26 dic): ganaba el 81 %, el que más. Pierde cuatro de sus mejores cuerpos y
    // gana control: sigue siendo el pueblo de los hechizos, pero ya no lo hace todo.
    { cardId: 'fuente-arcana', count: 20 },
    { cardId: 'centinela-cristal', count: 3 },
    { cardId: 'tejedora-escarcha', count: 2 },
    { cardId: 'duelista-prisma', count: 2 },
    { cardId: 'golem-azur', count: 3 },
    { cardId: 'archivo-viviente', count: 1 },
    { cardId: 'dragon-escarcha', count: 1 },
    { cardId: 'mago-celestial', count: 1 },
    { cardId: 'custodio-del-solsticio', count: 1 },
    { cardId: 'garza-de-escarcha', count: 3 },
    { cardId: 'guardian-escarchado', count: 3 },
    { cardId: 'prision-glacial', count: 1 },
    { cardId: 'cometa-arcano', count: 1 },
    { cardId: 'destello-runico', count: 1 },
    { cardId: 'silencio-prismatico', count: 2 },
    { cardId: 'torre-horizonte', count: 1 },
    { cardId: 'biblioteca-sumergida', count: 1 },
    { cardId: 'convergencia-astral', count: 1 },
    { cardId: 'congelacion-rapida', count: 1 },
    { cardId: 'eco-cronomante', count: 1 },
  ],
}) as DeckDefinition;

const natureDeck = DeckDefinitionSchema.parse({
  id: 'sabiduria-bosque',
  name: 'Sabiduría del Bosque',
  faction: 'nature',
  commanderId: 'verdania-guardiana-raices',
  cards: [
    // Equilibrio (26 dic): ganaba el 34 %. Con cuerpos de 2/2 no aguantaba. Menos cura del Nexo
    // y un Oso, un Guardabosques y un Guardián del Robledal que sostengan la línea.
    // Equilibrio (25 jul): segunda más fuerte; se le recortan Guardias
    // (de 5 copias a 3) que es la palabra clave que más desnivela.
    { cardId: 'fuente-naturaleza', count: 20 },
    { cardId: 'ciervo-sagrado', count: 2 },
    { cardId: 'lobo-salvaje', count: 3 },
    { cardId: 'driada-manantial', count: 3 },
    { cardId: 'jabali-embestida', count: 2 },
    { cardId: 'guardian-robledal', count: 3 },
    { cardId: 'crecimiento-salvaje', count: 3 },
    { cardId: 'oso-forestal', count: 2 },
    { cardId: 'centauro-cazador', count: 2 },
    { cardId: 'elfo-ancestral', count: 2 },
    { cardId: 'arboleda-sagrada', count: 2 },
    { cardId: 'muralla-zarzas', count: 1 },
    { cardId: 'aliento-primavera', count: 1 },
    { cardId: 'guardabosques-tenaz', count: 3 },
    { cardId: 'corazon-del-manantial', count: 1 },
  ],
}) as DeckDefinition;

const orderDeck = DeckDefinitionSchema.parse({
  id: 'orden-celestial',
  name: 'Orden Celestial',
  faction: 'order',
  commanderId: 'asterin-protector-luz',
  cards: [
    // Equilibrio (26 dic): un retoque: un Paladín por un Pegaso. Cuesta uno más y no vuela.
    // Equilibrio (25 jul): dominaba con un 95% de victorias por acumular 7
    // copias de Guardia (Lancero, Paladín y Grifo). Guardia obliga a atacar
    // al muro y bloquea el Nexo, y con el combate mutuo romperlo cuesta aún
    // más: se baja a 3 copias y se compensa con cartas sin Guardia.
    // v2: aun así subió a 74% — el problema real no era solo Guardia, era
    // que 17 de sus 21 unidades tenían Alcance 2+ (el mayor desequilibrio
    // de los 6 mazos). Se recorta el Alcance también, no solo Guardia.
    // v3: subió a 77% — sin querer también le había subido su remoción y
    // curación (Bendición del Escudo, Columna de Luz, Juicio Divino) a la
    // vez que recortaba Guardia/Alcance, tapando el efecto del recorte.
    // Se corrige eso específicamente y se devuelve peso a cuerpos simples.
    { cardId: 'fuente-orden', count: 20 },
    { cardId: 'lancero-alba', count: 2 },
    { cardId: 'clerigo-luz', count: 3 },
    { cardId: 'aguila-celestial', count: 4 },
    { cardId: 'centinela-solar', count: 1 },
    { cardId: 'angel-celestial', count: 2 },
    { cardId: 'bendicion-escudo', count: 3 },
    { cardId: 'pegaso-celestial', count: 2 },
    { cardId: 'paladin-glorioso', count: 2 },
    { cardId: 'grifo-orden', count: 1 },
    { cardId: 'heraldo-juicio', count: 2 },
    { cardId: 'columna-luz', count: 2 },
    { cardId: 'juicio-divino', count: 1 },
    { cardId: 'escudera-del-alba', count: 4 },
    { cardId: 'arcangel-del-veredicto', count: 1 },
  ],
}) as DeckDefinition;

const shadowDeck = DeckDefinitionSchema.parse({
  id: 'reidores-sombra',
  name: 'Reidor de la Sombra',
  faction: 'shadow',
  commanderId: 'malachar-reidor-sombra',
  cards: [
    // Equilibrio (26 dic): ganaba el 33 %. Curarse no gana partidas: sale el Diezmo y entran la
    // Guadaña, el Señor del Osario y dos hechizos que quitan de en medio a alguien.
    { cardId: 'fuente-sombra', count: 20 },
    { cardId: 'nigromante-oscuro', count: 3 },
    { cardId: 'vampiro-siniestro', count: 3 },
    { cardId: 'pesadilla-mortal', count: 3 },
    { cardId: 'sacerdote-carrona', count: 1 },
    { cardId: 'senor-osario', count: 3 },
    { cardId: 'senora-de-la-mortaja', count: 1 },
    { cardId: 'carronero-del-osario', count: 2 },
    { cardId: 'sabueso-tumba', count: 3 },
    { cardId: 'murcielago-sombra', count: 2 },
    { cardId: 'esqueleto-guerrero', count: 2 },
    { cardId: 'maldicion-sombra', count: 3 },
    { cardId: 'guadana-espectral', count: 3 },
    { cardId: 'mausoleo-hambriento', count: 1 },
  ],
}) as DeckDefinition;

const voidDeck = DeckDefinitionSchema.parse({
  id: 'fractura-vacio',
  name: 'Fractura del Vacío',
  faction: 'void',
  commanderId: 'nyxaris-heraldo-vacio',
  cards: [
    { cardId: 'fuente-vacio', count: 20 },
    { cardId: 'heraldo-fractura', count: 3 },
    { cardId: 'horror-abisal', count: 3 },
    { cardId: 'caminante-umbral', count: 3 },
    { cardId: 'basilisco-caos', count: 3 },
    { cardId: 'singularidad', count: 2 },
    { cardId: 'quimera-caos', count: 2 },
    { cardId: 'devorador-entropico', count: 2 },
    { cardId: 'tejedor-entropia', count: 2 },
    { cardId: 'colapso-dimensional', count: 1 },
    { cardId: 'paradoja-vacio', count: 1 },
    { cardId: 'portal-inestable', count: 2 },
    { cardId: 'aniquilacion-vacio', count: 1 },
    { cardId: 'leviatan-abismal', count: 1 },
    { cardId: 'devorador-de-ecos', count: 2 },
    { cardId: 'faro-de-la-fractura', count: 1 },
    { cardId: 'arquitecta-del-vacio', count: 1 },
  ],
}) as DeckDefinition;

/**
 * Duna: 20 fuentes y una lista que gira sobre Ofrenda y Juicio. Lleva más
 * curación de la que parece razonable a propósito — es lo que le permite
 * pagar Ofrendas sin morirse y volver a subir después de que el Tribunal ya
 * haya fallado a su favor.
 */
const dunaDeck = DeckDefinitionSchema.parse({
  id: 'tribunal-duna',
  name: 'Tribunal de Arena',
  faction: 'duna',
  commanderId: 'khaeris-la-balanza',
  cards: [
    // Equilibrio (26 dic): alargaba las batallas sin ganarlas. Menos pozos y templos, y dos
    // cuerpos que pelean con una Tormenta de Arena detrás.
    { cardId: 'fuente-duna', count: 20 },
    { cardId: 'escriba-del-tribunal', count: 3 },
    { cardId: 'lancero-de-arena', count: 2 },
    { cardId: 'chacal-guardian', count: 1 },
    { cardId: 'portadora-de-ofrendas', count: 2 },
    { cardId: 'embalsamador', count: 2 },
    { cardId: 'guardiana-de-la-tumba', count: 1 },
    { cardId: 'sacerdote-solar', count: 2 },
    { cardId: 'momia-funcionaria', count: 3 },
    { cardId: 'arquera-del-nilo', count: 2 },
    { cardId: 'escorpion-de-basalto', count: 2 },
    { cardId: 'heraldo-con-cabeza-de-ibis', count: 1 },
    { cardId: 'devoradora-del-inframundo', count: 1 },
    { cardId: 'visir-de-la-arena', count: 1 },
    { cardId: 'leon-de-la-sequia', count: 1 },
    { cardId: 'plegaria-al-sol', count: 1 },
    { cardId: 'vendaje-ritual', count: 1 },
    { cardId: 'maldicion-del-sello', count: 1 },
    { cardId: 'obelisco', count: 1 },
    { cardId: 'balanza-de-maat', count: 1 },
    { cardId: 'tormenta-de-arena', count: 1 },
  ],
}) as DeckDefinition;

/**
 * Fimbul: quiere el intercambio difícil, no el fácil. 20 fuentes y una lista
 * que se apoya en Desafío y Furor tal como pide el dosier — Húscarle, Lobo y
 * Valquiria buscan chocar con lo grande del rival, y Berserker y Gigante
 * rinden justo cuando ya les han pegado.
 */
const fimbulDeck = DeckDefinitionSchema.parse({
  id: 'invierno-fimbul',
  name: 'El Invierno que No Termina',
  faction: 'fimbul',
  commanderId: 'hildr-la-que-elige',
  cards: [
    // Equilibrio (26 dic): una de cada diez batallas no terminaba: barría la mesa una y otra
    // vez sin tener con qué rematar. Salen el Ocaso, el Fresno, el Salón y el Muro y entran la
    // Arquera, el Jinete, la Valquiria y quien empuja.
    { cardId: 'fuente-fimbul', count: 20 },
    { cardId: 'escudero-del-thing', count: 2 },
    { cardId: 'doncella-escudo', count: 1 },
    { cardId: 'cuervo-de-la-horca', count: 1 },
    { cardId: 'berserker-de-piel-de-oso', count: 3 },
    { cardId: 'arquera-de-hielo', count: 4 },
    { cardId: 'huscarle-del-rey', count: 2 },
    { cardId: 'skald-de-las-sagas', count: 1 },
    { cardId: 'jinete-del-drakkar', count: 2 },
    { cardId: 'draugr-del-tumulo', count: 2 },
    { cardId: 'jarl-de-la-costa', count: 1 },
    { cardId: 'herrero-de-los-enanos', count: 1 },
    { cardId: 'lobo-de-fenrir', count: 1 },
    { cardId: 'valquiria-de-la-eleccion', count: 2 },
    { cardId: 'gigante-de-la-escarcha', count: 1 },
    { cardId: 'serpiente-del-mundo', count: 1 },
    { cardId: 'martillo-que-vuelve', count: 2 },
    { cardId: 'runa-de-la-victoria', count: 1 },
    { cardId: 'invierno-de-fimbul', count: 1 },
    { cardId: 'lanza-que-no-falla', count: 1 },
  ],
}) as DeckDefinition;

/**
 * Samsara: gira sobre Renacer y Avatar tal como pide el dosier — Peregrino y
 * Mono Saltarín entran, mueren, vuelven mayores; Garuda, Rakshasa y Avatar del
 * Jabalí premian que ya haya muerto algo tuyo ese turno.
 */
const samsaraDeck = DeckDefinitionSchema.parse({
  id: 'rueda-samsara',
  name: 'La Rueda que no se Detiene',
  faction: 'samsara',
  commanderId: 'indrayani-la-rueda',
  cards: [
    // Equilibrio (26 dic): curaba más de lo que pegaba. El Estanque, la Vaca y el Karma dejan
    // sitio al Arquero, la Tigresa y el Elefante.
    { cardId: 'fuente-samsara', count: 20 },
    { cardId: 'peregrino-del-ganges', count: 1 },
    { cardId: 'guardian-de-la-puerta', count: 2 },
    { cardId: 'tigresa-de-la-diosa', count: 3 },
    { cardId: 'mono-saltarin', count: 1 },
    { cardId: 'bailarina-de-los-cien-brazos', count: 1 },
    { cardId: 'naga-del-pozo', count: 2 },
    { cardId: 'asceta-de-la-ceniza', count: 1 },
    { cardId: 'arquero-del-arco-de-cuerno', count: 3 },
    { cardId: 'vaca-de-la-abundancia', count: 1 },
    { cardId: 'elefante-de-guerra', count: 2 },
    { cardId: 'garuda-de-alas-de-sol', count: 1 },
    { cardId: 'rakshasa-de-la-noche', count: 1 },
    { cardId: 'nino-de-la-flauta', count: 1 },
    { cardId: 'avatar-del-jabali', count: 1 },
    { cardId: 'danzante-de-la-destruccion', count: 1 },
    { cardId: 'flecha-de-brahma', count: 1 },
    { cardId: 'rueda-que-gira', count: 1 },
    { cardId: 'ofrenda-de-fuego', count: 1 },
    { cardId: 'monzon', count: 1 },
    { cardId: 'templo-de-la-rueda', count: 1 },
    { cardId: 'pira-del-ghat', count: 1 },
    { cardId: 'montana-batida', count: 1 },
    { cardId: 'veneno-de-la-serpiente', count: 1 },
  ],
}) as DeckDefinition;

/**
 * Jade: gira sobre el Mandato Celestial tal como pide el dosier — Qilin y
 * General lo reclaman al entrar, Monje y Zorra rinden más mientras lo tengas,
 * y Sello Imperial/Mandato Revocado te dejan pelear por él fuera de turno.
 */
const jadeDeck = DeckDefinitionSchema.parse({
  id: 'mandato-jade',
  name: 'El Mandato del Cielo',
  faction: 'jade',
  commanderId: 'xiwangmu-la-reina-madre',
  cards: [
    { cardId: 'fuente-jade', count: 20 },
    { cardId: 'guardia-de-terracota', count: 2 },
    { cardId: 'grulla-mensajera', count: 1 },
    { cardId: 'jinete-de-la-estepa', count: 2 },
    { cardId: 'funcionario-del-censo', count: 2 },
    { cardId: 'arquero-de-la-muralla', count: 1 },
    { cardId: 'monje-de-la-montana', count: 1 },
    { cardId: 'alquimista-del-cinabrio', count: 1 },
    { cardId: 'tigre-blanco-del-oeste', count: 1 },
    { cardId: 'tortuga-negra-del-norte', count: 1 },
    { cardId: 'ave-bermeja-del-sur', count: 1 },
    { cardId: 'qilin-de-buen-augurio', count: 1 },
    { cardId: 'zorra-de-nueve-colas', count: 1 },
    { cardId: 'leon-guardian-de-bronce', count: 1 },
    { cardId: 'dragon-del-rio-amarillo', count: 1 },
    { cardId: 'general-de-los-mil-estandartes', count: 1 },
    { cardId: 'sello-imperial', count: 1 },
    { cardId: 'mandato-revocado', count: 1 },
    { cardId: 'fuegos-de-artificio', count: 2 },
    { cardId: 'viento-del-este', count: 1 },
    { cardId: 'inundacion-del-rio', count: 1 },
    { cardId: 'examen-imperial', count: 1 },
    { cardId: 'decreto-de-jade', count: 1 },
    { cardId: 'gran-muralla', count: 1 },
    { cardId: 'torre-del-tambor', count: 1 },
    { cardId: 'altar-del-cielo', count: 1 },
    { cardId: 'palacio-de-jade', count: 1 },
  ],
}) as DeckDefinition;

/**
 * Olimpo: busca golpear el Nexo pronto para que Hybris crezca, y decide
 * cuándo frenar antes de que la desmesura le pase factura — Sacerdotisa y
 * Templo aguantan el peaje, Némesis lo borra una vez por partida.
 */
const olimpoDeck = DeckDefinitionSchema.parse({
  id: 'medida-olimpo',
  name: 'La Medida y el Exceso',
  faction: 'olimpo',
  commanderId: 'nemesis-la-que-mide',
  cards: [
    // Equilibrio (26 dic): ganaba el 69 %. Tenía alcance y peso a la vez: cede tres tiradores y
    // la Tempestad.
    { cardId: 'fuente-olimpo', count: 20 },
    { cardId: 'hoplita-de-la-falange', count: 3 },
    { cardId: 'corredor-de-maraton', count: 3 },
    { cardId: 'arquera-de-creta', count: 1 },
    { cardId: 'oraculo-de-delfos', count: 2 },
    { cardId: 'sirena-de-las-rocas', count: 1 },
    { cardId: 'escultor-de-marmol', count: 1 },
    { cardId: 'pegaso-de-corinto', count: 1 },
    { cardId: 'medusa-de-mirada-fija', count: 1 },
    { cardId: 'minotauro-del-laberinto', count: 1 },
    { cardId: 'quimera-de-licia', count: 1 },
    { cardId: 'sacerdotisa-de-eleusis', count: 1 },
    { cardId: 'heroe-de-los-doce-trabajos', count: 1 },
    { cardId: 'hidra-de-lerna', count: 1 },
    { cardId: 'titan-encadenado', count: 1 },
    { cardId: 'rayo-del-olimpo', count: 1 },
    { cardId: 'ambrosia', count: 1 },
    { cardId: 'hilo-de-las-moiras', count: 1 },
    { cardId: 'canto-de-las-musas', count: 2 },
    { cardId: 'hybris', count: 1 },
    { cardId: 'templo-de-columnas', count: 1 },
    { cardId: 'muralla-ciclopea', count: 1 },
    { cardId: 'agora', count: 1 },
    { cardId: 'altar-de-los-doce', count: 1 },
    { cardId: 'juicio-de-paris', count: 1 },
  ],
}) as DeckDefinition;

/**
 * Quinto Sol: despliega barato y lo gasta. Cargador y Perro son munición con
 * beneficio propio al morir; Portador, Colibrí y Tzitzimitl exigen esa
 * munición para entrar; Sacerdote, Danzante, Serpiente y Cuenta de los Días
 * tiran de la Cuenta del Sol que todos esos Sacrificios van dejando atrás.
 */
const solDeck = DeckDefinitionSchema.parse({
  id: 'alimentar-sol',
  name: 'El que hay que Alimentar',
  faction: 'sol',
  commanderId: 'itzpapalotl-mariposa-obsidiana',
  cards: [
    // Equilibrio (26 dic): ganaba el 27 %. El Muro de Cráneos y la Calzada ocupaban el turno
    // sin acercar el Nexo rival; entran arcos, el Guerrero Águila y la Lluvia de Obsidiana.
    { cardId: 'fuente-sol', count: 20 },
    { cardId: 'cargador-de-tributo', count: 2 },
    { cardId: 'guerrero-aguila', count: 3 },
    { cardId: 'guerrero-jaguar', count: 1 },
    { cardId: 'perro-guia-del-inframundo', count: 1 },
    { cardId: 'arquero-de-chinampa', count: 3 },
    { cardId: 'portador-del-cuchillo', count: 3 },
    { cardId: 'tejedora-de-plumas', count: 1 },
    { cardId: 'mensajero-de-obsidiana', count: 1 },
    { cardId: 'sacerdote-del-templo-mayor', count: 1 },
    { cardId: 'colibri-del-sur', count: 1 },
    { cardId: 'danzante-del-fuego-nuevo', count: 1 },
    { cardId: 'senora-de-la-falda-de-jade', count: 1 },
    { cardId: 'monolito-viviente', count: 2 },
    { cardId: 'serpiente-emplumada', count: 1 },
    { cardId: 'tzitzimitl-estrella-caida', count: 1 },
    { cardId: 'lluvia-de-obsidiana', count: 2 },
    { cardId: 'fuego-nuevo', count: 1 },
    { cardId: 'espejo-humeante', count: 1 },
    { cardId: 'cuenta-de-los-dias', count: 1 },
    { cardId: 'templo-mayor', count: 1 },
    { cardId: 'piedra-del-sol', count: 1 },
  ],
}) as DeckDefinition;

/**
 * Bestiario: sin mecánica propia a propósito — solo palabras clave que ya
 * existen (Guardia, Impulso, Golpe veloz, Volador, Perforar, Vínculo vital,
 * Aturdir) y los cuerpos más grandes del juego coste por coste.
 */
const bestiarioDeck = DeckDefinitionSchema.parse({
  id: 'bestias-legendarias',
  name: 'Bestiario',
  faction: 'bestiario',
  commanderId: 'vaelith-la-guardabestias',
  cards: [
    // Equilibrio (26 dic): ganaba el 77 %. Menos quitar de en medio sin esfuerzo y menos muro
    // con alcance.
    { cardId: 'fuente-bestiario', count: 20 },
    { cardId: 'chupacabras', count: 3 },
    { cardId: 'yeti-de-la-cumbre', count: 2 },
    { cardId: 'viborno-alado', count: 2 },
    { cardId: 'manticora-del-desfiladero', count: 2 },
    { cardId: 'esfinge-del-umbral', count: 1 },
    { cardId: 'cancerbero', count: 1 },
    { cardId: 'anzu-tormenta', count: 1 },
    { cardId: 'roc-de-las-cumbres', count: 1 },
    { cardId: 'simurgh-de-plumas-de-cobre', count: 1 },
    { cardId: 'leon-de-piel-de-hierro', count: 1 },
    { cardId: 'tarasca-del-rio', count: 1 },
    { cardId: 'bakunawa', count: 1 },
    { cardId: 'aspidoquelone', count: 1 },
    { cardId: 'kraken-del-abismo', count: 1 },
    { cardId: 'behemot', count: 1 },
    { cardId: 'coraza-de-escamas', count: 1 },
    { cardId: 'presa-debilitada', count: 1 },
    { cardId: 'instinto-de-manada', count: 1 },
    { cardId: 'estampida', count: 1 },
    { cardId: 'sangre-antigua', count: 1 },
    { cardId: 'guarida-profunda', count: 1 },
    { cardId: 'osario-de-huesos', count: 1 },
    { cardId: 'fosa-de-alimentacion', count: 1 },
    { cardId: 'nido-en-lo-alto', count: 1 },
    { cardId: 'aullido-que-paraliza', count: 1 },
  ],
}) as DeckDefinition;

/**
 * Plaga: siembra Contagio pronto (Mordedor, Verdugo) para que las piezas
 * infectadas rivales acaben convirtiéndose en Zombis Contagiados propios, y
 * deja que Fosa Común Andante y Turba Devoradora crezcan con esa horda.
 */
const plagaDeck = DeckDefinitionSchema.parse({
  id: 'contagio-plaga',
  name: 'Lo que Muerde, no Perdona',
  faction: 'plaga',
  commanderId: 'kessra-paciente-cero',
  cards: [
    // Equilibrio (26 dic): ganaba el 74 %. Una Avalancha menos: con los infectados bastaba para
    // limpiar la mesa.
    { cardId: 'fuente-plaga', count: 20 },
    { cardId: 'mordedor-recien-alzado', count: 3 },
    { cardId: 'zombi-contagiado', count: 3 },
    { cardId: 'enjambre-de-moscas', count: 2 },
    { cardId: 'paciente-en-cuarentena', count: 2 },
    { cardId: 'verdugo-podrido', count: 2 },
    { cardId: 'enterrador-ciego', count: 1 },
    { cardId: 'fosa-comun-andante', count: 1 },
    { cardId: 'nino-infectado', count: 1 },
    { cardId: 'alguacil-reanimado', count: 1 },
    { cardId: 'medica-de-la-peste', count: 1 },
    { cardId: 'golem-de-carne-cosida', count: 1 },
    { cardId: 'turba-devoradora', count: 1 },
    { cardId: 'alcalde-caido', count: 1 },
    { cardId: 'horda-sin-fin', count: 1 },
    { cardId: 'titan-de-la-plaga', count: 1 },
    { cardId: 'mordisco-infeccioso', count: 1 },
    { cardId: 'niebla-infecciosa', count: 1 },
    { cardId: 'saqueo-de-tumbas', count: 1 },
    { cardId: 'resurreccion-forzada', count: 1 },
    { cardId: 'foso-comun', count: 1 },
    { cardId: 'campana-de-cuarentena', count: 1 },
    { cardId: 'criadero-de-horda', count: 1 },
    { cardId: 'cuarentena', count: 1 },
  ],
}) as DeckDefinition;


/**
 * Marea. La primera lista que escribí para esta facción sacó un 16% de
 * victorias en la simulación, la peor de las dieciséis, con derrotas de 0% a
 * 100% contra Orden, Samsara y Bestiario. No era un fallo del motor —el empuje
 * y el ciclo funcionaban— sino de construcción: había cargado en lo defensivo
 * y en lo barato hasta dejar un mazo de control SIN NADA CON QUÉ CONTROLAR y
 * sin forma de cerrar. Cuatro cartas de 1 de Ataque, la carta con más copias
 * era un 2/3 de movimiento 1, y los Nexos se quedaban a 35 y 35 durante veinte
 * turnos hasta que Marea se quedaba sin cartas.
 *
 * Rehecha en torno a lo que la facción hace de verdad: presionar barato y
 * pronto, y usar el empuje para que el rival no pueda devolver el golpe. Fuera
 * el Centinela de Coral, el Pez Linterna y la Tejedora (los tres de 1 de
 * Ataque); dentro más Ahogado y más Rémora, que son las que corren. El
 * Lanzarredes baja de tres copias a dos: su empuje aparta al objetivo FUERA de
 * su propio alcance, así que acumularlo estorba en vez de sumar.
 *
 * Y SIN ESTRUCTURAS, que fue el cambio que más movió la aguja (de 22% a 28%).
 * En la traza se veía a la IA gastando los turnos tres y cuatro en levantar el
 * Arrecife y el Faro mientras el rival desplegaba; con dos estructuras de cero
 * ataque en la mesa, Marea llegaba al turno doce con una sola unidad. Marea no
 * es una facción que construya: es una que empuja y corre.
 *
 * Queda en el 28%, que sigue siendo parte baja. Es previsible y conviene no
 * sobreajustarlo: el valor de esta facción es POSICIONAL, y la IA valora
 * presencia y daño pero no reposicionamiento, así que su plan le resulta
 * invisible. Le pasa lo mismo que a Duna (29%) y al Quinto Sol (20%). Antes de
 * seguir tocando números hace falta jugarla a mano. (Cifras de entonces: con
 * el reparto de cinco cartas y la IA del 26 de diciembre anda por el 50 %.)
 *
 * Las cartas de Bajamar van por delante de las de Pleamar porque el primer
 * turno de la partida es impar, y una facción que solo despertara en los pares
 * empezaría siempre por detrás.
 */
const mareaDeck = DeckDefinitionSchema.parse({
  id: 'ciclo-marea',
  name: 'El Ciclo de las Aguas',
  faction: 'marea',
  commanderId: 'nerith-voz-de-la-resaca',
  cards: [
    // Equilibrio (26 dic): iba justo (43 %). Dos cuerpos que no hacían nada por dos que dan
    // cartas y aguante.
    { cardId: 'fuente-marea', count: 20 },
    { cardId: 'ahogado-rencoroso', count: 2 },
    { cardId: 'remora-oportunista', count: 3 },
    { cardId: 'nadadora-de-arrecife', count: 3 },
    { cardId: 'mensajera-de-espuma', count: 2 },
    { cardId: 'heraldo-de-la-corriente', count: 2 },
    { cardId: 'lanzarredes', count: 2 },
    { cardId: 'crustaceo-acorazado', count: 1 },
    { cardId: 'arponera-de-la-fosa', count: 2 },
    { cardId: 'guardiana-del-faro', count: 1 },
    { cardId: 'coloso-de-marea', count: 1 },
    { cardId: 'leviatan-de-las-simas', count: 1 },
    { cardId: 'abrazo-del-abismo', count: 2 },
    { cardId: 'sal-en-la-herida', count: 2 },
    { cardId: 'marea-viva', count: 1 },
    { cardId: 'nautilo-blindado', count: 2 },
    { cardId: 'resaca-subita', count: 1 },
    { cardId: 'oraculo-de-las-mareas', count: 1 },
    { cardId: 'tejedora-de-algas', count: 1 },
  ],
});


/**
 * Forja: la lista carga en estructuras baratas por delante, porque cada una da
 * cuerda a los autómatas y sube el Ensamblaje de lo que venga después. Los dos
 * autómatas de coste cero están a cuatro copias a propósito: son el relleno que
 * hace de suelo mientras se monta la máquina, y sin ellos la facción se pasa
 * los tres primeros turnos sin poder hacer nada.
 */
const forjaDeck = DeckDefinitionSchema.parse({
  id: 'gremio-forja',
  name: 'El Gremio de los Engranajes',
  faction: 'forja',
  commanderId: 'torvald-maestro-del-yunque',
  cards: [
    // Equilibrio (26 dic): un retoque: el Cronista rinde más que la segunda Muralla.
    { cardId: 'fuente-forja', count: 20 },
    { cardId: 'automata-de-taller', count: 4 },
    { cardId: 'chatarrero', count: 2 },
    { cardId: 'remachadora', count: 2 },
    { cardId: 'carguero-oxidado', count: 2 },
    { cardId: 'capataz-del-gremio', count: 2 },
    { cardId: 'ingeniera-de-campo', count: 1 },
    { cardId: 'soldadora-veterana', count: 1 },
    { cardId: 'centinela-de-engranaje', count: 2 },
    { cardId: 'perforadora-de-vapor', count: 1 },
    { cardId: 'martillo-automata', count: 1 },
    { cardId: 'titan-de-cuerda', count: 1 },
    { cardId: 'coloso-de-la-fundicion', count: 1 },
    { cardId: 'yunque-del-gremio', count: 3 },
    { cardId: 'torre-de-vapor', count: 2 },
    { cardId: 'deposito-de-piezas', count: 1 },
    { cardId: 'dar-cuerda', count: 1 },
    { cardId: 'sobrecarga', count: 1 },
    { cardId: 'martillo-de-precision', count: 1 },
    { cardId: 'cronista-de-laton', count: 1 },
  ],
});

const goblinsDeck = DeckDefinitionSchema.parse({
  id: 'gremio-chispa', name: 'El Gremio de la Chispa', faction: 'goblins', commanderId: 'bromuro-el-afortunado',
  cards: [
    // Equilibrio (26 dic): ganaba el 19 %. Con un coste medio de 1,80 se quedaba sin fuerza en
    // cuanto la mesa crecía. Mazo nuevo alrededor de la Máquina andante, la Ingeniera y las
    // Chispas de daño.
    { cardId: 'fuente-goblin', count: 20 },
    { cardId: 'pinche-de-polvora', count: 1 },
    { cardId: 'artillero-chapucero', count: 3 },
    { cardId: 'jinete-de-jabali', count: 4 },
    { cardId: 'lanzabombas', count: 4 },
    { cardId: 'coheteador', count: 2 },
    { cardId: 'ingeniera-jefa', count: 3 },
    { cardId: 'maquina-andante', count: 4 },
    { cardId: 'el-gran-petardo', count: 1 },
    { cardId: 'chispazo', count: 4 },
    { cardId: 'mecha-corta', count: 1 },
    { cardId: 'invento-sin-probar', count: 1 },
    { cardId: 'torreta-de-chatarra', count: 2 },
  ],
}) as DeckDefinition;

const terciosDeck = DeckDefinitionSchema.parse({
  id: 'cuadro-tercios', name: 'El Cuadro de Picas', faction: 'tercios', commanderId: 'farnesio-duque-de-parma',
  cards: [
    // Equilibrio (26 dic): ganaba el 35 %. Más mando y menos aparejo: la Formación necesita
    // quien la mantenga en pie.
    { cardId: 'fuente-tercios', count: 20 }, { cardId: 'piquero-de-flandes', count: 4 }, { cardId: 'arcabucero-bisono', count: 4 },
    { cardId: 'rodelero', count: 2 }, { cardId: 'mosquetero-veterano', count: 3 },
    { cardId: 'tambor-del-tercio', count: 1 }, { cardId: 'alferez-de-la-cruz', count: 2 }, { cardId: 'coselete', count: 2 },
    { cardId: 'sargento-mayor', count: 1 }, { cardId: 'jinete-herreruelo', count: 1 },
    { cardId: 'capitan-de-infanteria', count: 2 }, { cardId: 'maestre-de-campo', count: 3 }, { cardId: 'el-ultimo-cuadro', count: 1 },
    { cardId: 'el-gran-capitan', count: 1 }, { cardId: 'descarga-cerrada', count: 1 },
    { cardId: 'camino-espanol', count: 1 },
    { cardId: 'el-brulote', count: 1 },
  ],
}) as DeckDefinition;

const kalevalaDeck = DeckDefinitionSchema.parse({
  id: 'cantores-pohjola', name: 'Los Cantores de Pohjola', faction: 'kalevala', commanderId: 'vainamoinen-el-cantor-eterno',
  cards: [
    // Equilibrio (26 dic): ganaba el 70 %. Menos cuerpos gratis por la vía de los versos y más
    // canto.
    { cardId: 'fuente-kalevala', count: 20 }, { cardId: 'pescador-del-lago', count: 4 }, { cardId: 'cantor-de-aldea', count: 3 },
    { cardId: 'tejedora-de-patrones', count: 2 }, { cardId: 'cazador-de-lapones', count: 2 }, { cardId: 'ilmarinen-el-herrero', count: 1 },
    { cardId: 'lemminkainen', count: 1 }, { cardId: 'oso-otso', count: 2 },
    { cardId: 'louhi-senora-de-pohjola', count: 1 }, { cardId: 'kullervo', count: 1 },
    { cardId: 'antero-vipunen', count: 1 }, { cardId: 'lucio-de-tuonela', count: 1 }, { cardId: 'aguila-de-pohjola', count: 1 },
    { cardId: 'vieja-madre-del-agua', count: 1 }, { cardId: 'verso-de-apertura', count: 1 }, { cardId: 'hundirlo-en-la-cienaga', count: 2 },
    { cardId: 'casa-de-troncos', count: 1 }, { cardId: 'piedra-de-ofrendas', count: 1 }, { cardId: 'fragua-de-ilmarinen', count: 1 },
    { cardId: 'canto-de-la-helada', count: 1 },
    { cardId: 'la-barca-de-un-tronco', count: 1 },
    { cardId: 'el-duelo-de-versos', count: 1 },
  ],
}) as DeckDefinition;

const orcosDeck = DeckDefinitionSchema.parse({
  id: 'horda-ceniza-prueba', name: 'La Horda de Ceniza', faction: 'orcos', commanderId: 'ghorak-el-que-cuenta-cascos',
  cards: [
    // Equilibrio (26 dic): ganaba el 19 %. Era una copia de cada carta, sin plan: salen seis
    // que no hacen nada sin Trofeos guardados y se repiten las que pegan por sí solas.
    { cardId: 'fuente-orcos', count: 20 },
    { cardId: 'chamana-de-la-ceniza', count: 1 },
    { cardId: 'el-que-vuelve-de-la-pila', count: 1 },
    { cardId: 'golpe-al-caido', count: 2 },
    { cardId: 'la-ultima-carga', count: 1 },
    { cardId: 'hoguera-del-campamento', count: 1 },
    { cardId: 'pozo-de-despojos', count: 1 },
    { cardId: 'arena-de-desafios', count: 1 },
    { cardId: 'rufian-de-primera-linea', count: 1 },
    { cardId: 'cachorro-de-la-horda', count: 1 },
    { cardId: 'arquera-de-colmillo', count: 2 },
    { cardId: 'jinete-de-hiena-gris', count: 1 },
    { cardId: 'tamborilero-de-guerra', count: 1 },
    { cardId: 'comedor-de-despojos', count: 1 },
    { cardId: 'portador-de-cascos', count: 1 },
    { cardId: 'bruto-de-hierro-viejo', count: 1 },
    { cardId: 'rastreadora-de-sangre', count: 1 },
    { cardId: 'berserker-de-la-pira', count: 2 },
    { cardId: 'matriarca-del-hueso', count: 2 },
    { cardId: 'verdugo-de-la-horda', count: 2 },
    { cardId: 'rinoceronte-de-guerra', count: 2 },
    { cardId: 'grito-de-guerra', count: 1 },
    { cardId: 'banquete-tras-la-batalla', count: 1 },
    { cardId: 'empalizada-de-huesos', count: 1 },
    { cardId: 'estandarte-de-cascos', count: 1 },
  ],
}) as DeckDefinition;

const corsariosDeck = DeckDefinitionSchema.parse({
  id: 'corsarios-niebla-prueba', name: 'Corsarios de la Niebla', faction: 'corsarios', commanderId: 'marek-el-sin-puerto',
  cards: [
    // Equilibrio (26 dic): iba justo (41 %). Tres cartas de preparación por tres que cobran
    // presa.
    { cardId: 'corsarios-fuente-de-bruma', count: 20 },
    { cardId: 'corsarios-vigia-de-la-niebla', count: 1 },
    { cardId: 'corsarios-timonel-del-arrecife', count: 1 },
    { cardId: 'corsarios-artillero-de-la-bruma', count: 3 },
    { cardId: 'corsarios-buzo-del-naufragio', count: 1 },
    { cardId: 'corsarios-navegante-del-faro-roto', count: 2 },
    { cardId: 'corsarios-cazador-de-recompensas', count: 3 },
    { cardId: 'corsarios-observatorio-de-las-rocas', count: 1 },
    { cardId: 'corsarios-corsario-de-las-mil-tormentas', count: 1 },
    { cardId: 'corsarios-abordador-del-velo', count: 3 },
    { cardId: 'corsarios-espadachin-del-muelle', count: 3 },
    { cardId: 'corsarios-guardian-del-botin', count: 1 },
    { cardId: 'corsarios-capitan-de-la-quilla-negra', count: 3 },
    { cardId: 'corsarios-contramaestre-del-puerto-oculto', count: 1 },
    { cardId: 'corsarios-emboscada-del-faro', count: 2 },
    { cardId: 'corsarios-la-ultima-travesia', count: 2 },
    { cardId: 'corsarios-faro-del-puerto-oculto', count: 1 },
    { cardId: 'corsarios-grumete-de-la-campana', count: 1 },
  ],
}) as DeckDefinition;

const hongosDeck = DeckDefinitionSchema.parse({
  id: 'hongos-red-prueba', name: 'Pueblo de los Hongos', faction: 'hongos', commanderId: 'lumino-voz-de-la-red',
  cards: [
    // Equilibrio (26 dic): ganaba el 37 %. Tenía red, pero nadie que pegara: entran los
    // Ancianos, otro Vigía y el segundo Coloso.
    { cardId: 'hongos-fuente-de-micelio', count: 20 },
    { cardId: 'hongos-guardian-del-micelio', count: 2 },
    { cardId: 'hongos-caminante-de-raices', count: 3 },
    { cardId: 'hongos-corredor-del-estanque', count: 4 },
    { cardId: 'hongos-portador-de-luz-esporada', count: 2 },
    { cardId: 'hongos-vigia-del-puente-vivo', count: 4 },
    { cardId: 'hongos-tejedor-de-filamentos', count: 3 },
    { cardId: 'hongos-defensor-de-las-laminas', count: 2 },
    { cardId: 'hongos-anciano-de-las-geodas', count: 3 },
    { cardId: 'hongos-coloso-de-la-caverna', count: 2 },
    { cardId: 'hongos-luz-entre-sombras', count: 3 },
    { cardId: 'hongos-corazon-del-micelio', count: 1 },
    { cardId: 'hongos-santuario-de-esporas', count: 1 },
  ],
}) as DeckDefinition;

const enanosDeck = DeckDefinitionSchema.parse({
  id: 'enanos-puertas-prueba', name: 'Enanos de las Puertas', faction: 'enanos', commanderId: 'brottor-guardian-del-umbral',
  cards: [
    // Equilibrio (26 dic): ganaba el 36 %. Más lanzas y vigías que golpean por encima de su
    // puerta, y menos piezas que solo la esperan.
    { cardId: 'enanos-fuente-del-umbral', count: 20 },
    { cardId: 'enanos-heraldo-del-porton', count: 1 },
    { cardId: 'enanos-centinela-del-salon', count: 4 },
    { cardId: 'enanos-maestro-de-llaves', count: 2 },
    { cardId: 'enanos-lancero-del-pasadizo', count: 4 },
    { cardId: 'enanos-vigia-de-las-murallas', count: 4 },
    { cardId: 'enanos-constructor-de-murallas', count: 3 },
    { cardId: 'enanos-defensor-de-los-ancestros', count: 2 },
    { cardId: 'enanos-coloso-de-las-puertas', count: 2 },
    { cardId: 'enanos-atalaya-de-piedra', count: 3 },
    { cardId: 'enanos-juramento-del-portero', count: 2 },
    { cardId: 'enanos-ultima-linea', count: 2 },
    { cardId: 'enanos-gran-puerta-profunda', count: 1 },
  ],
}) as DeckDefinition;

const centaurosDeck = DeckDefinitionSchema.parse({
  id: 'centauros-marcha-prueba', name: 'Centauros de las Llanuras', faction: 'centauros', commanderId: 'sairon-explorador-del-horizonte',
  cards: [
    { cardId: 'centauros-fuente-del-horizonte', count: 20 },
    { cardId: 'centauros-rastreador-de-las-hierbas', count: 1 },
    { cardId: 'centauros-guardian-de-las-tiendas', count: 2 },
    { cardId: 'centauros-sanador-del-rebano', count: 1 },
    { cardId: 'centauros-vigia-del-horizonte', count: 2 },
    { cardId: 'centauros-constructor-de-estandartes', count: 1 },
    { cardId: 'centauros-heraldo-de-las-tribus', count: 1 },
    { cardId: 'centauros-veterano-del-alba', count: 2 },
    { cardId: 'centauros-mensajero-de-la-llanura', count: 1 },
    { cardId: 'centauros-arquero-de-la-colina', count: 1 },
    { cardId: 'centauros-lancero-del-campamento', count: 2 },
    { cardId: 'centauros-corredor-del-rio', count: 2 },
    { cardId: 'centauros-jinete-de-la-tormenta', count: 2 },
    { cardId: 'centauros-arquero-de-la-luna', count: 2 },
    { cardId: 'centauros-defensor-de-la-caravana', count: 1 },
    { cardId: 'centauros-senor-de-las-grandes-llanuras', count: 1 },
    { cardId: 'centauros-flecha-en-movimiento', count: 1 },
    { cardId: 'centauros-lluvia-de-flechas', count: 1 },
    { cardId: 'centauros-carga-de-las-llanuras', count: 1 },
    { cardId: 'centauros-el-gran-galope', count: 1 },
    { cardId: 'centauros-corral-de-la-caravana', count: 1 },
    { cardId: 'centauros-circulo-de-los-ancianos', count: 1 },
    { cardId: 'centauros-estandarte-del-viento', count: 1 },
    { cardId: 'centauros-campamento-de-las-tribus', count: 1 },
  ],
}) as DeckDefinition;

const minotaurosDeck = DeckDefinitionSchema.parse({
  id: 'minotauros-carga-prueba', name: 'Reyes Minotauro', faction: 'minotauros', commanderId: 'dhorak-rey-del-umbral-de-arena',
  cards: [
    { cardId: 'minotauros-fuente-del-laberinto', count: 20 },
    { cardId: 'minotauros-guerrero-del-umbral', count: 2 },
    { cardId: 'minotauros-vigia-de-la-arena', count: 1 },
    { cardId: 'minotauros-lancero-del-corredor', count: 4 },
    { cardId: 'minotauros-caminante-del-laberinto', count: 2 },
    { cardId: 'minotauros-heredero-del-asta-rota', count: 2 },
    { cardId: 'minotauros-heraldo-de-los-reyes', count: 1 },
    { cardId: 'minotauros-juez-de-los-desafios', count: 1 },
    { cardId: 'minotauros-portador-del-gran-escudo', count: 1 },
    { cardId: 'minotauros-veterano-de-la-arena', count: 3 },
    { cardId: 'minotauros-defensor-de-las-puertas', count: 1 },
    { cardId: 'minotauros-campeon-de-bronce', count: 3 },
    { cardId: 'minotauros-senor-de-la-puerta', count: 2 },
    { cardId: 'minotauros-titan-de-los-pasajes', count: 1 },
    { cardId: 'minotauros-desafio-de-honor', count: 2 },
    { cardId: 'minotauros-furia-del-campeon', count: 1 },
    { cardId: 'minotauros-rugido-del-laberinto', count: 1 },
    { cardId: 'minotauros-corredor-de-bronce', count: 1 },
    { cardId: 'minotauros-corazon-del-laberinto', count: 1 },
  ],
}) as DeckDefinition;

const colososDeck = DeckDefinitionSchema.parse({
  id: 'colosos-ecosistema', name: 'La Era de los Colosos', faction: 'colosos', commanderId: 'turia-la-madre-de-la-manada',
  cards: [
    // Equilibrio (26 dic): salen las criaturas de coste 1 y la Caza en manada, que pedía tres
    // cazadores juntos, y entran cuerpos grandes y el Mosasaurio: cuestan más, así que tardan
    // más en llenar la mesa.
    { cardId: 'fuente-colosos', count: 20 },
    { cardId: 'pelecanimimo-de-las-hoyas', count: 2 },
    { cardId: 'iberomesornis-de-cuenca', count: 1 },
    { cardId: 'demandasaurio-de-la-sierra', count: 1 },
    { cardId: 'proa-de-teruel', count: 2 },
    { cardId: 'raptor-emplumado', count: 3 },
    { cardId: 'concavenator-el-jorobado', count: 2 },
    { cardId: 'el-tirano-de-las-marismas', count: 1 },
    { cardId: 'hatzegopteryx-de-la-isla', count: 1 },
    { cardId: 'tiranosaurio-rex-el-ultimo-rey', count: 1 },
    { cardId: 'estegosaurio-guardian-de-las-placas', count: 1 },
    { cardId: 'arquelon-escudo-del-mar', count: 1 },
    { cardId: 'xiphactinus-fauces-de-plata', count: 2 },
    { cardId: 'megalodon-sombra-del-abismo', count: 1 },
    { cardId: 'nido-de-raptores', count: 2 },
    { cardId: 'nido-de-la-manada', count: 1 },
    { cardId: 'smilodon-colmillos-del-ocaso', count: 2 },
    { cardId: 'aragosaurio-joven', count: 1 },
    { cardId: 'lohuecotitan-el-gigante-de-cuenca', count: 1 },
    { cardId: 'elasmosaurio-del-estrecho', count: 2 },
    { cardId: 'mamut-el-viejo-colmillo', count: 1 },
    { cardId: 'el-mosasaurio-emerge', count: 1 },
  ],
}) as DeckDefinition;

const albaDeck = DeckDefinitionSchema.parse({
  id: 'campeones-alba', name: 'Los Campeones del Alba', faction: 'alba', commanderId: 'ysolde-la-que-reune-pueblos',
  cards: [
    // Equilibrio (26 dic): ganaba el 22 %. Menos preparativos y más golpe: el Campeón que ya
    // está en pie decide el combate.
    { cardId: 'fuente-alba', count: 20 },
    { cardId: 'vesna-la-que-apaga-velas', count: 1 },
    { cardId: 'lysandre-la-del-ultimo-indice', count: 1 },
    { cardId: 'bran-pastor-de-robles', count: 1 },
    { cardId: 'ser-aldric-escudo-de-la-puerta', count: 1 },
    { cardId: 'ilyan-el-que-cierra-portales', count: 1 },
    { cardId: 'nefru-la-escriba-justa', count: 1 },
    { cardId: 'hjordis-portadora-del-fuego-de-invierno', count: 1 },
    { cardId: 'garran-domador-sin-latigo', count: 1 },
    { cardId: 'pip-la-que-desactiva', count: 1 },
    { cardId: 'don-rodrigo-alferez-sin-bandera', count: 1 },
    { cardId: 'torvi-la-que-abrio-la-montana', count: 1 },
    { cardId: 'kyros-el-que-salio-del-laberinto', count: 1 },
    { cardId: 'escudero-del-alba', count: 3 },
    { cardId: 'aprendiz-de-heroe', count: 3 },
    { cardId: 'lancero-voluntario', count: 4 },
    { cardId: 'primera-gesta', count: 1 },
    { cardId: 'estocada-justa', count: 3 },
    { cardId: 'luz-del-amanecer', count: 2 },
    { cardId: 'salon-de-las-gestas', count: 1 },
    { cardId: 'torre-del-alba', count: 1 },
  ],
}) as DeckDefinition;

const grilleteDeck = DeckDefinitionSchema.parse({
  id: 'proscritos-grillete', name: 'Los Proscritos del Grillete', faction: 'grillete', commanderId: 'el-hombre-de-las-mil-marcas',
  cards: [
    { cardId: 'fuente-grillete', count: 20 },
    { cardId: 'brasen-el-que-prendio-su-aldea', count: 1 },
    { cardId: 'espino-el-que-envenena-raices', count: 1 },
    { cardId: 'sir-edmar-el-perjuro', count: 1 },
    { cardId: 'oszar-el-que-abrio-sin-permiso', count: 1 },
    { cardId: 'hetep-el-juez-comprado', count: 1 },
    { cardId: 'el-desterrado-del-monte', count: 1 },
    { cardId: 'el-boticario-de-la-fosa', count: 1 },
    { cardId: 'ferro-el-de-las-llaves-falsas', count: 1 },
    { cardId: 'el-sargento-que-huyo', count: 1 },
    { cardId: 'ghul-mak-el-desertor-de-la-horda', count: 1 },
    { cardId: 'el-sin-cuernos', count: 1 },
    { cardId: 'ratero-del-muelle', count: 2 },
    { cardId: 'carcelero-comprado', count: 2 },
    { cardId: 'envenenador-a-sueldo', count: 3 },
    { cardId: 'mercenario-sin-bandera', count: 4 },
    { cardId: 'rematar', count: 1 },
    { cardId: 'soborno', count: 1 },
    { cardId: 'cuchillo-en-la-espalda', count: 2 },
    { cardId: 'marca-de-la-presa', count: 1 },
    { cardId: 'rumor-de-motin', count: 1 },
    { cardId: 'tablon-de-recompensas', count: 1 },
    { cardId: 'mercado-negro', count: 1 },
  ],
}) as DeckDefinition;

export const STARTER_DECKS = Object.freeze([
  furyDeck, arcaneDeck, natureDeck, orderDeck, shadowDeck, voidDeck,
  dunaDeck, fimbulDeck, samsaraDeck, jadeDeck, olimpoDeck, solDeck, bestiarioDeck, plagaDeck, mareaDeck, forjaDeck,
  goblinsDeck,
  terciosDeck, kalevalaDeck, orcosDeck, corsariosDeck, hongosDeck, enanosDeck, centaurosDeck, minotaurosDeck, colososDeck,
  albaDeck, grilleteDeck,
  ...GENIOS_LICANTROPOS_DECKS,
]) as readonly DeckDefinition[];

export const DECK_BY_ID: Readonly<Record<string, DeckDefinition>> = Object.freeze(
  Object.fromEntries(STARTER_DECKS.map((deck) => [deck.id, deck])),
);

/** El mazo del pueblo de ese comandante, sea el de siempre o el segundo. */
export const deckLedBy = (commanderId: string): DeckDefinition | undefined => {
  const faction = COMMANDER_BY_ID[commanderId]?.faction;
  return STARTER_DECKS.find((deck) => deck.faction === faction);
};

/** Cuál de los dos líderes del mazo toca con esa semilla. */
export const drawnLeader = (deck: DeckDefinition, seed: number): string => {
  const leaders = COMMANDERS.filter(({ faction }) => faction === deck.faction);
  // Desplazada: con la semilla a secas saldría emparejado con el sorteo del rival, que usa la misma.
  return leaders[Math.floor(nextRandom(seed ^ 0x2c9277b5).value * leaders.length)]?.id ?? deck.commanderId;
};

export const expandDeck = (deck: DeckDefinition): readonly string[] =>
  deck.cards.flatMap((entry) => Array.from({ length: entry.count }, () => entry.cardId));
