import type { CardDefinition } from '../game'
import { assignedEffect, isElement, strikeEffectFor, type BlowKind, type ElementKind, type StrikeEffect } from './elements'
import type { JawKind } from './jawModels'

/**
 * Cómo se ve un ataque según quién lo lanza.
 *
 * Antes todos los ataques eran el mismo arco con una bola de color (o un
 * aro en cuerpo a cuerpo) y solo cambiaba el tono: el propietario decía que
 * «todos los ataques se ven igual». Cuerpo a cuerpo manda el cuerpo de la
 * criatura: un soldado tajea, un lobo muerde, un toro cornea, un cuervo pica y
 * un gólem aplasta. A distancia manda lo que de verdad lanza esa carta, que
 * está puesto una a una en elements.ts. Solo es presentación: el motor no lo lee.
 */
export type AttackKind =
  | StrikeEffect
  | BlowKind
  | 'spectral'   // espíritus que atraviesan al objetivo
  | 'breath'     // chorro de dragón, del elemento que le toque
  | 'orb'        // sin carta conocida: la estela de su pueblo

const plain = (value: string | undefined) => (value ?? '').toLocaleLowerCase('es-ES').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

type Attacker = Pick<CardDefinition, 'id' | 'subtype' | 'range' | 'attack' | 'faction'>

/**
 * Las palabras se buscan enteras y por orden: la primera que encaja manda.
 * «Oso» suelto aparece en «coloso» y «ola» en «caracola», y sin el límite un
 * coloso arañaba y una caracola salpicaba.
 */
const word = (list: string) => new RegExp(`(?:^|[^a-z])(?:${list})(?:s|es)?(?![a-z])`)

type Blow = BlowKind | 'spectral'
/** Lo que dice el nombre pesa más que el tipo: un halcón es «Ave», pero ataca con las garras. */
const NAMED: readonly (readonly [Blow, RegExp])[] = [
  // Se llama devorador, pero en su ilustración todo son garras.
  ['claw', word('devorador-de-ecos')],
  ['slash', word('mantis|caminante-umbral|heraldo-fractura|guerrer[oa]|verdugo|arcangel|general|danzante|duelista|kullervo|driada')],
  ['spectral', word('espectro|fantasma|anima|alma|senor-osario|ahogado|draugr|genios-custodio|genios-aprendiz')],
  ['peck', word('cuervo|gaviota|garza|grulla|cisne|colibri|cormoran|pelecanimimo|iberomesornis|europejara|hatzegopteryx|lechuza|buho')],
  ['sting', word('abeja|avispa|avispon|mosca|mariposa|polilla|libelula|cicada|medusa|escorpion')],
  ['bite', word('lob[oa]|perro|sabueso|mastin|coyote|chacal|hiena|zorr[oa]|cancerbero|serpiente|anguila|cocodrilo|tiburon|orca|ballena|leviatan|lucio|pez|carpa|salmo|remora|rana|sapo|salamandra|lagarto|raptor|tirano|tiranosaurio|smilodon|mordedor|zombi|vampiro|murcielago|rata|arana|ciempies|hidra|tarasca|devorador|devoradora|comedor|carronero|viborno|horda-sin-fin|fosa|nino-infectado|gusano|castor|nutria|foca|aracnido')],
  ['gore', word('ciervo|alce|toro|buey|bisonte|jabali|jabalina|carnero|cabra|rinoceronte|mamut|elefante|gacela|minotauro|qilin|vaca|iguanodon|demandasaurio|proa-de-teruel|unicornio|caballito|delfin')],
  ['crush', word('golem|coloso|titan|gigante|ariete|automata|martillo|tortuga|caracol|armadillo|anquilosaurio|estegosaurio|saurio|sauropoda|lohuecotitan|behemot|aspidoquelone|arquelon|crustaceo|nautilo|escarabajo|herrero|cantero|canteria|minero|gastador|gran-escudo|monolito|maquina|petardo|rompemuros|rompe-puertas|barril|hongo|babosa|pulpo|mantarraya|monje|luchador|enterrador|sepulturero|caballo|yegua|corcel|pegaso|mulo|pesadilla')],
  ['claw', word('oso|leon|tigre|tigresa|jaguar|pantera|leopardo|ocelote|gato|tejon|topo|yeti|aguila|halcon|buitre|condor|roc|grifo|garuda|anzu|manticora|quimera|chupacabras|rakshasa|licantropo|cangrejo|simurgh|mono|liebre')],
]
const TYPED: readonly (readonly [Blow, RegExp])[] = [
  ['spectral', word('espiritu|espectro|fantasma')],
  ['bite', word('cazador|lobo|serpiente|mamifero|no muerto')],
  ['peck', word('ave')],
  ['sting', word('insecto')],
  ['gore', word('minotauro')],
  ['crush', word('constructo|gigante|treant|artefacto|automata|arbol viviente|herbivoro|reptil|cefalopodo|micelio|micelial')],
  ['claw', word('bestia|horror|criatura|licantropo|felino')],
]

/** A quién se le ve el elemento en las manos: lo dice el nombre y, si calla, su pueblo. */
const TEMPER: readonly (readonly [ElementKind, RegExp])[] = [
  ['frost', word('escarcha|escarchado|hielo|nieve|helad[oa]|ventisca|rompehielos|quebrantahielos|iceberg|boreal|fria|frio|deshielo|fiordo|lago-quebrado')],
  ['fire', word('brasa|ascua|fuego|igne[oa]|ignivoro|magma|volcanico|caldera|horno|llama|colada|crater|fumarola|pira|ardiente|escoria|ifrit|fundicion|fogonero|prendio|salamandra|cohete|coheteador|petardo|polvora|explosiones|fragua|quimera|bermeja')],
  ['lightning', word('tormenta|trueno|rayo|relampago|anzu-tormenta')],
  ['poison', word('veneno|envenena|toxica|infectado|contagiado|podrid[oa]|febril|enferm[oa]|serpiente|escorpion|arana|medusa|ciempies|viborno|sapo')],
  ['water', word('marea|ola|arrecife|coral|rio|lago|estanque|manantial|espuma|corriente|agua|canal|mar|ahogado|estuario|cascada|cisterna')],
  ['light', word('alba|sol|solar|celestial|arcangel|angel|amanecer|paladin|glorioso|juicio|veredicto|aurora|valquiria')],
  ['wind', word('brisa|viento|roc|nube|aire|vuelo')],
  ['song', word('campana|campanas|campanera|campanero|tambor|tamborilero')],
  ['sand', word('arena|duna|desierto|sal')],
  ['arcane', word('prisma|runa|cristal|fractal|lente|conjuro|sello')],
  ['shadow', word('sombra|noche|eclipse|osario|mortaja|abismo|abismal|portal|espectro|pesadilla|vampiro|bruma')],
  ['nature', word('raiz|raices|bosque|forestal|robledal|musgo|hierba|polen|laurel|driada|hojas')],
  ['smoke', word('ceniza|humo|vapor')],
]
/** Pueblos hechos de su elemento. Un tercio o un orco golpean con hierro y ya está. */
const PEOPLE: Readonly<Partial<Record<CardDefinition['faction'], ElementKind>>> = {
  fury: 'fire', arcane: 'arcane', void: 'shadow', shadow: 'shadow', duna: 'sand', hongos: 'spore', marea: 'water', plaga: 'poison',
  fimbul: 'frost', nature: 'nature',
}

/** Golpe cuerpo a cuerpo: con qué parte del cuerpo y, si lo lleva encima, con qué elemento. */
export const blowFor = (card: Attacker | undefined): { readonly kind: Blow; readonly temper?: ElementKind } => {
  if (!card) return { kind: 'slash' }
  const id = plain(card.id)
  const subtype = plain(card.subtype)
  const known = assignedEffect(card.id)
  const temper = known && isElement(known) ? known : TEMPER.find(([, words]) => words.test(id))?.[0] ?? PEOPLE[card.faction]
  const kind = NAMED.find(([, words]) => words.test(id))?.[0] ?? TYPED.find(([, words]) => words.test(subtype))?.[0]
  // Un golpe de 5 o más se siente como un mazazo aunque lo dé un humano.
  return { kind: kind ?? ((card.attack ?? 0) >= 5 ? 'crush' : 'slash'), temper }
}

/** No muerde igual un lobo que una víbora, una araña o un tiburón. Por orden: un lobo zombi sigue siendo un lobo. */
const JAWS: readonly (readonly [JawKind, RegExp])[] = [
  ['saurian', word('raptor|tirano|tiranosaurio|cria-de-cazador|cazador-emplumado|pastor-de-los-huevos-verdes|concavenator|dimetrodon|lohuecosuco|cocodrilo|tarasca|lagarto|salamandra|devoradora-del-inframundo|basilisco')],
  ['toad', word('rana|sapo')],
  ['maw', word('devorador-entropico|fosa-comun-andante|gusano')],
  ['spider', word('arana|aracnido|ciempies')],
  ['snake', word('serpiente|vibora|viborno|naga|hidra|sanajeh')],
  ['shark', word('tiburon|cretoxyrhina|megalodon|xiphactinus|orca|ballena|leviatan|lucio|pez|carpa|salmo|remora|anguila|fosa|abismo')],
  ['beast', word('lob[oa]|perro|sabueso|mastin|zorr[oa]|hiena|murcielago|cancerbero')],
  ['undead', word('zombi|vampiro|mordedor|momia|infectado|reanimado|turba|horda|carronero|comedor|alcalde')],
]
export const jawFor = (card: Attacker | undefined): JawKind => {
  const id = plain(card?.id)
  const subtype = plain(card?.subtype)
  return JAWS.find(([, words]) => words.test(id))?.[0] ?? (word('serpiente').test(subtype) ? 'snake' : word('insecto|aracnido').test(subtype) ? 'spider' : word('no muerto').test(subtype) ? 'undead' : 'beast')
}

/** Con qué araña: la zarpa de un oso no es la garra de un águila ni la pinza de un cangrejo. */
export type GripKind = 'paw' | 'talon' | 'pincer'
const GRIPS: readonly (readonly [GripKind, RegExp])[] = [
  ['talon', word('aguila|halcon|buitre|condor|roc|grifo|garuda|anzu|simurgh')],
  ['pincer', word('cangrejo')],
]
export const gripFor = (card: Pick<CardDefinition, 'id'> | undefined): GripKind => GRIPS.find(([, words]) => words.test(plain(card?.id)))?.[0] ?? 'paw'

export const attackKindFor = (card: Attacker | undefined, melee: boolean): AttackKind => {
  if (!card) return melee ? 'slash' : 'orb'
  if (/drag[oó]n/i.test(card.subtype ?? '')) return 'breath'
  return melee ? blowFor(card).kind : strikeEffectFor(card)
}

/** De qué es el aliento de un dragón: el de Escarcha echa hielo y el del Río Amarillo, agua. */
export const breathElementFor = (card: Attacker | undefined): ElementKind => {
  const effect = card && strikeEffectFor(card)
  return effect && isElement(effect) ? effect : 'fire'
}

/** Cuánto pesa el golpe (0–1): más flechas, más cascotes, más onda. */
export const attackWeight = (attack: number | undefined): number => Math.max(0, Math.min(1, ((attack ?? 1) - 1) / 5))
