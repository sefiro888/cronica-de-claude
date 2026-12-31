import { CommanderDefinitionSchema } from './schemas';
import { GENIOS_LICANTROPOS_COMMANDERS } from './geniosLicantroposContent';
import type { CardEffect, CommanderDefinition, FactionId } from './types';

/**
 * Los diecinueve segundos comandantes (25 de diciembre de 2026). Nacen de los
 * retratos y las propuestas de `docs/arte-conceptual/segundos-comandantes`;
 * lo que hace cada pasiva y cada poder está en `secondCommanders.ts`.
 *
 * Todos comparten factura —2 genéricos y 1 de su color, una vez por partida— y
 * 34 de Vida, uno menos que el líder de siempre, como los demás alternativos.
 * Nara paga uno más, como Odran, el otro líder de Grillete.
 */
interface Leader {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly faction: FactionId;
  readonly nexusHealth?: number;
  /** Lo que cuesta su poder además del punto de su color. */
  readonly powerCost?: number;
  readonly rules: string;
  readonly flavor: string;
  readonly alt: string;
  readonly impact: string;
  readonly power: { readonly name: string; readonly description: string; readonly effects: readonly CardEffect[]; readonly effectId: string };
}

const leader = ({ id, name, title, faction, nexusHealth = 34, powerCost = 2, rules, flavor, alt, impact, power }: Leader): CommanderDefinition =>
  CommanderDefinitionSchema.parse({
    id, name, title, faction, nexusHealth, rules, flavor,
    art: { webp: `/assets/cards/art/${id}.webp`, fallback: `/assets/cards/art/${id}.svg`, alt },
    vfx: { impactEffect: impact },
    power: { ...power, cost: { generic: powerCost, colored: { [faction]: 1 } } },
  }) as CommanderDefinition;

const own = (id: string, value?: number): CardEffect => ({ kind: 'passive', id, ...(value === undefined ? {} : { value }) });

export const SECOND_COMMANDERS: readonly CommanderDefinition[] = [
  ...GENIOS_LICANTROPOS_COMMANDERS.filter((commander) => commander.id === 'genios-el-visir-del-trato' || commander.id === 'licantropos-el-cazador-mordido'),
  leader({
    id: 'nebet-cartografa-de-las-dunas', name: 'Nebet', title: 'Cartógrafa de las Dunas', faction: 'duna', impact: 'commander-duna-hit',
    rules: 'La primera vez en cada uno de tus turnos que una unidad tuya se mueve y acaba en la mitad rival, escrutas 1. Cuando cae una estructura tuya, robas 1 carta.',
    flavor: 'El desierto borra los caminos. Ella dibuja otros.',
    alt: 'Nebet, anciana de trenzas blancas, dibuja un mapa de dunas con arena luminosa',
    power: { name: 'La Ruta de la Arena', description: 'Mueve una unidad aliada hasta 4 casillas; gana escudo 3. Roba 1 carta.',
      effects: [{ kind: 'choose-moves', count: 1, distance: 4, shield: 3 }, { kind: 'draw', amount: 1 }], effectId: 'commander-duna-power' },
  }),
  leader({
    id: 'eldrik-herrero-de-la-escarcha', name: 'Eldrik', title: 'Herrero de la Escarcha', faction: 'fimbul', impact: 'commander-fimbul-hit',
    rules: 'La primera unidad tuya que resiste un golpe en cada turno gana escudo 1.',
    flavor: 'El hierro que no se rompe con el frío aprende de él.',
    alt: 'Eldrik, herrero pelirrojo, forja con tenazas un hielo que brilla bajo la aurora',
    power: { name: 'El Ancla del Drakkar', description: 'Una unidad aliada gana escudo 3 y congela 1 turno a las unidades enemigas adyacentes.',
      effects: [own('leader-anchor', 3)], effectId: 'commander-fimbul-power' },
  }),
  leader({
    id: 'viren-barquero-de-la-rueda', name: 'Viren', title: 'Barquero de la Rueda', faction: 'samsara', impact: 'commander-samsara-hit',
    rules: 'La primera vez en cada turno que cae una unidad tuya junto a otras aliadas, las de al lado ganan escudo 1.',
    flavor: 'No pregunta adónde vas. Pregunta qué dejas en la orilla.',
    alt: 'Viren, anciano de barba blanca, rema entre flores de loto encendidas',
    power: { name: 'La Otra Orilla', description: 'Dos unidades aliadas intercambian su casilla. Cada una se cura 3 y gana escudo 2.',
      effects: [own('leader-swap', 2)], effectId: 'commander-samsara-power' },
  }),
  leader({
    id: 'shen-luo-maestro-de-las-esclusas', name: 'Shen Luo', title: 'Maestro de las Esclusas', faction: 'jade', impact: 'commander-jade-hit',
    rules: 'La primera unidad que mueves en cada uno de tus turnos reclama el Mandato Celestial. Si ya era tuyo, gana escudo 2.',
    flavor: 'El agua obedece a quien sabe cuándo soltarla.',
    alt: 'Shen Luo, anciano de mano dorada, gira la rueda de jade de una esclusa',
    power: { name: 'Abrir las Esclusas', description: 'Mueve hasta tres unidades aliadas 1 casilla; cada una gana escudo 1. Reclama el Mandato Celestial y roba 1 carta.',
      effects: [{ kind: 'choose-moves', count: 3, distance: 1, shield: 1 }, { kind: 'claim-mandate' }, { kind: 'draw', amount: 1 }], effectId: 'commander-jade-power' },
  }),
  leader({
    id: 'melanto-alfarero-de-los-juramentos', name: 'Melanto', title: 'Alfarero de los Juramentos', faction: 'olimpo', impact: 'commander-olimpo-hit',
    rules: 'Tus unidades entran en juego con escudo 1; si tu Hybris es 4 o más, con escudo 2.',
    flavor: 'Una promesa se cuece a fuego lento. Romperla se oye en toda la casa.',
    alt: 'Melanto modela un toro de barro ante el horno encendido',
    power: { name: 'El Toro de Barro', description: 'Una unidad aliada gana Guardia permanente y escudo 3, más 1 por cada 2 de tu Hybris.',
      effects: [own('leader-bull', 3)], effectId: 'commander-olimpo-power' },
  }),
  leader({
    id: 'tecuan-guardian-del-eclipse', name: 'Tecuán', title: 'Guardián del Eclipse', faction: 'sol', impact: 'commander-sol-hit',
    rules: 'La primera unidad que mueves en cada uno de tus turnos gana escudo 1. Con 3 o más en tu Cuenta del Sol, escudo 2; con 6 o más, escudo 3.',
    flavor: 'Guarda fuego en las piedras por si el sol no vuelve.',
    alt: 'Tecuán, con tocado de jaguar, alza un disco de obsidiana ante el eclipse',
    power: { name: 'El Eclipse', description: 'Hasta tres unidades aliadas quedan ocultas hasta tu próximo turno: no pueden ser atacadas. Roba 1 carta.',
      effects: [own('leader-eclipse', 3), { kind: 'draw', amount: 1 }], effectId: 'commander-sol-power' },
  }),
  leader({
    id: 'odran-pastor-de-grifos', name: 'Odran', title: 'Pastor de Grifos', faction: 'bestiario', impact: 'commander-bestiario-hit',
    rules: 'Al comienzo de tu turno, tus unidades sin ninguna aliada al lado ganan +1 Movimiento hasta el final del turno.',
    flavor: 'Un silbido corto, y el cielo se llena de alas.',
    alt: 'Odran, colgado de una cuerda, protege un huevo en un risco junto a una cría de grifo',
    power: { name: 'El Silbido', description: 'Elige en tu mazo una criatura del Bestiario de coste 3 o menos y ponla en juego en una columna lateral de tu mitad del tablero.',
      effects: [own('leader-beast-call')], effectId: 'commander-bestiario-power' },
  }),
  leader({
    id: 'morbel-sepulturero-del-pantano', name: 'Morbel', title: 'Sepulturero del Pantano', faction: 'plaga', impact: 'commander-plaga-hit',
    rules: 'La primera vez en cada turno que cae una unidad enemiga Infectada, las unidades enemigas adyacentes quedan Infectadas.',
    flavor: 'Cava despacio. Nadie de aquí abajo tiene prisa.',
    alt: 'Morbel, cubierto de musgo, talla un nombre en el mango de su pala',
    power: { name: 'Cavar Hondo', description: 'Inflige 3 de daño a todas las unidades enemigas Infectadas y las congela 1 turno.',
      effects: [own('leader-dig', 3)], effectId: 'commander-plaga-power' },
  }),
  leader({
    id: 'brum-piloto-de-arrecifes', name: 'Brum', title: 'Piloto de Arrecifes', faction: 'marea', impact: 'commander-marea-hit',
    rules: 'En Bajamar, tus unidades tienen +1 Movimiento.',
    flavor: 'Debajo de la quilla hay calles. Él aún se sabe los nombres.',
    alt: 'Brum, viejo piloto de caparazón y pinzas, mide el rumbo con un sextante',
    power: { name: 'Contracorriente', description: 'La marea cambia ahora mismo; todas tus unidades ganan escudo 1 y pueden volver a moverse.',
      effects: [own('leader-tide'), { kind: 'shield-all-allies', amount: 1 }, { kind: 'refresh-move-all' }], effectId: 'commander-marea-power' },
  }),
  leader({
    id: 'yrsa-sopladora-de-vidrio', name: 'Yrsa', title: 'Sopladora de Vidrio', faction: 'forja', impact: 'commander-forja-hit',
    rules: 'Al final de tu turno, si controlas una estructura, tu unidad sin escudo con menos Vida gana escudo 1. Con tres estructuras o más, escudo 2.',
    flavor: 'Sus máquinas respiran. Ella les prestó el aire.',
    alt: 'Yrsa sopla una burbuja de vidrio al rojo con una figurilla dentro',
    power: { name: 'Soplar el Cristal', description: 'Repara por completo todas tus estructuras y da escudo 2 a todas tus unidades.',
      effects: [{ kind: 'restore-structures' }, { kind: 'shield-all-allies', amount: 2 }], effectId: 'commander-forja-power' },
  }),
  leader({
    id: 'pizca-jefa-de-evacuacion', name: 'Pizca', title: 'Jefa de Evacuación', faction: 'goblins', impact: 'goblins-impact',
    rules: 'Los Petardazos de tus unidades no dañan a las tuyas.',
    flavor: 'Primero la salida. Luego, si queda tiempo, el invento.',
    alt: 'Pizca, goblin de coletas blancas, conduce la carreta de evacuación bajo una lluvia de chatarra',
    power: { name: '¡Todos Fuera!', description: 'Devuelve a tu mano una unidad aliada. Su casilla estalla e inflige 4 de daño a las unidades enemigas adyacentes.',
      effects: [own('leader-evacuate', 4)], effectId: 'goblins-power' },
  }),
  leader({
    id: 'ines-de-lujan-maestra-de-puentes', name: 'Inés de Luján', title: 'Maestra de Puentes', faction: 'tercios', impact: 'tercios-impact',
    rules: 'Para la Formación de tus unidades también cuentan las aliadas que tengan en diagonal. En Formación, tienen +1 Movimiento.',
    flavor: 'Un puente es una orden que se puede pisar.',
    alt: 'Inés de Luján sale del río a nado con la cuerda del puente entre los dientes',
    power: { name: 'Puente de Barcas', description: 'Mueve hasta tres unidades aliadas hasta 2 casillas; cada una gana escudo 2.',
      effects: [{ kind: 'choose-moves', count: 3, distance: 2, shield: 2 }], effectId: 'tercios-power' },
  }),
  leader({
    id: 'ailikki-zurcidora-de-auroras', name: 'Ailikki', title: 'Zurcidora de Auroras', faction: 'kalevala', nexusHealth: 32, impact: 'kalevala-impact',
    rules: 'Tu primer hechizo de cada turno da escudo 2 a tu unidad con menos Vida.',
    flavor: 'Remendó el cielo con una canción. Aún se le nota la costura.',
    alt: 'Ailikki, sentada en su trineo sobre el lago helado, cose la aurora con hilo de luz',
    power: { name: 'Puntada de Aurora', description: 'Dos unidades aliadas intercambian su casilla. Ganas 3 contadores de Runo y robas 1 carta.',
      effects: [own('leader-swap', 0), { kind: 'gain-runo', amount: 3 }, { kind: 'draw', amount: 1 }], effectId: 'kalevala-power' },
  }),
  leader({
    id: 'velo-mensajera-de-las-esporas', name: 'Velo', title: 'Mensajera de las Esporas', faction: 'hongos', impact: 'nature-impact',
    rules: 'La primera vez en cada turno que cae una unidad tuya conectada a tu red, la unidad de esa red con menos Vida gana +1/+1 permanente.',
    flavor: 'Nació en una rama aislada. Por eso aprendió a volar.',
    alt: 'Velo, criatura de alas de polilla, lleva una espora encendida entre setas gigantes',
    power: { name: 'El Vuelo de las Esporas', description: 'Hasta el final de tu próximo turno, todas tus piezas de Hongos forman una sola red, estén donde estén. Roba 1 carta.',
      effects: [own('leader-unite-network'), { kind: 'draw', amount: 1 }], effectId: 'nature-power' },
  }),
  leader({
    id: 'sigrun-escucha-de-las-vetas', name: 'Sigrun', title: 'Escucha de las Vetas', faction: 'enanos', impact: 'heavy-impact',
    rules: 'Al comienzo de tu turno, si hay una unidad enemiga junto a una de tus puertas, escrutas 1 y tu unidad sin escudo con menos Vida gana escudo 1.',
    flavor: 'La piedra habla bajo. Hay que acercar la oreja.',
    alt: 'Sigrun, enana pelirroja, escucha una veta azul con un diapasón en la mano',
    power: { name: 'La Galería Oculta', description: 'Una unidad aliada aparece en una casilla libre junto a una de tus puertas y gana escudo 2. Roba 1 carta.',
      effects: [own('leader-gate-exit', 2), { kind: 'draw', amount: 1 }], effectId: 'forge-power' },
  }),
  leader({
    id: 'ardea-trazadora-del-laberinto', name: 'Ardea', title: 'Trazadora del Laberinto', faction: 'minotauros', impact: 'heavy-impact',
    rules: 'La primera vez en cada uno de tus turnos que una unidad tuya se mueve y acaba junto a un obstáculo o en el borde del tablero, gana escudo 1 y +1 Ataque hasta el final del turno.',
    flavor: 'Todo muro tiene una grieta. Ella las lleva apuntadas.',
    alt: 'Ardea, minotaura de melena blanca, sigue con hilo rojo el trazado de un laberinto',
    power: { name: 'El Atajo', description: 'Hasta el final del turno, tus unidades tienen +1 Movimiento y atraviesan obstáculos y piezas, también cuando cargan.',
      effects: [own('leader-shortcut')], effectId: 'fury-power' },
  }),
  leader({
    id: 'kirr-vigia-del-risco', name: 'Kirr', title: 'Vigía del Risco', faction: 'colosos', impact: 'heavy-impact',
    rules: 'Tus Crías, tus Superdepredadores y tus unidades con Volador tienen +1 Movimiento. Al comienzo de tu turno, si controlas un Nido, escrutas 1.',
    flavor: 'Quien duerme en lo alto ve venir el agua.',
    alt: 'Kirr, reptil alado de cresta roja, guarda su nido en lo alto de un risco sobre la inundación',
    power: { name: 'Al Risco Más Alto', description: 'Tus Nidos eclosionan ahora mismo y todas tus Crías ganan +1/+1 permanente.',
      effects: [own('leader-hatch', 1)], effectId: 'nature-power' },
  }),
  leader({
    id: 'beltran-custodio-de-los-nombres', name: 'Beltrán', title: 'Custodio de los Nombres', faction: 'alba', impact: 'order-hit',
    rules: 'La primera vez en cada turno que cae un Campeón tuyo, robas 1 carta y otro Campeón aliado gana 1 Gesta.',
    flavor: 'Volvió sin espada y con todos los escudos.',
    alt: 'Beltrán, caballero de barba cana, graba a cincel un nombre en un escudo',
    power: { name: 'Los Nombres en Voz Alta', description: 'Un Campeón aliado que aún no sea Leyenda gana 2 Gestas y escudo 3.',
      effects: [own('leader-names', 2)], effectId: 'order-power' },
  }),
  leader({
    id: 'nara-cerrajera-del-motin', name: 'Nara', title: 'Cerrajera del Motín', faction: 'grillete', nexusHealth: 30, powerCost: 3, impact: 'shadow-hit',
    rules: 'El primer Secuaz que juegas en cada uno de tus turnos entra con Impulso.',
    flavor: 'Hizo los candados. Sabe dónde se rinden.',
    alt: 'Nara, colgada boca abajo, fuerza el candado de una celda mientras se acerca la guardia',
    power: { name: 'La Celda Abierta', description: 'Pon en juego desde tu mano una unidad Proscrita de coste 3 o menos junto a una unidad enemiga. Puede moverse y atacar este turno.',
      effects: [own('leader-open-cell')], effectId: 'shadow-power' },
  }),
];
