import type { CardDefinition, FactionId } from '../game'

/**
 * De qué está hecho lo que lanza cada carta. El propietario pidió (1 ene.) que
 * un rayo sea un rayo y el fuego, fuego: antes se decidía por el tipo de
 * criatura y la Médica de la Peste disparaba flechas y el Dragón de Escarcha
 * escupía llamas. El nombre no se puede adivinar con reglas, así que el reparto
 * está hecho carta a carta. Solo es presentación: el motor no lo lee.
 */
export type StrikeEffect =
  // De metal, hueso o piedra: se ve el objeto.
  | 'slash' | 'claw' | 'arrow' | 'spear' | 'barbs' | 'net' | 'shot' | 'bomb' | 'rock'
  // Elementos: se ve la materia (ver ElementStrike.tsx).
  | ElementKind

export const ELEMENTS = ['lightning', 'fire', 'frost', 'water', 'poison', 'light', 'shadow', 'arcane', 'sand', 'wind', 'nature', 'song', 'spore', 'smoke'] as const
export type ElementKind = (typeof ELEMENTS)[number]
/** Golpes cuerpo a cuerpo: no viajan, se ven sobre quien los recibe. */
export const BLOWS = ['slash', 'claw', 'bite', 'gore', 'peck', 'sting', 'crush'] as const
export type BlowKind = (typeof BLOWS)[number]
/** Marcas que dejan (ver blowShaders.ts). Cuernos, picos, aguijones y flechas dejan todos un agujero; una garra de ave, cuatro. */
export const BLOW_MARKS = ['slash', 'claw', 'talon', 'bite', 'pierce', 'crush', 'spirit'] as const
export type BlowMark = (typeof BLOW_MARKS)[number]
/** Todo lo que se dibuja con sus propios programas: elementos y marcas de golpe. */
export type StrikeMatter = ElementKind | BlowMark
export const isElement = (effect: StrikeEffect | StrikeMatter): effect is ElementKind => (ELEMENTS as readonly string[]).includes(effect)

/** Unidades a distancia, hechizos, estructuras y comandantes (por su poder) que dañan o frenan a alguien. */
const ASSIGNED: Readonly<Record<StrikeEffect, string>> = {
  slash: `
    golpe-al-caido sangre-en-la-tierra minotauros-desafio-de-honor hilo-de-las-moiras desguace estocada-justa cuchillo-en-la-espalda
    marca-de-la-presa sin-honor corte-del-juramento emboscada-del-paso-de-carbon el-hombre-de-las-mil-marcas guadana-espectral`,
  claw: `
    la-caza-en-manada la-ley-del-mas-grande presa-debilitada garra-que-abre-la-senda cazadores-tras-la-niebla
    vaelith-la-guardabestias licantropos-el-cazador-mordido`,
  arrow: `
    centauros-vigia-del-horizonte centauros-arquero-de-la-colina centauros-arquero-de-la-luna centauros-senor-de-las-grandes-llanuras
    tirsa-arquera-del-vado arquera-de-colmillo enanos-vigia-de-las-murallas centauro-cazador elfo-ancestral guardabosques-tenaz
    arquera-del-nilo arquera-de-hielo arquero-del-arco-de-cuerno arquero-de-la-muralla arquera-de-creta centauro-del-pelion
    vigia-del-tejado-purpura arquero-de-chinampa torak-rastreador-de-huellas cazador-de-lapones centauros-flecha-en-movimiento
    centauros-lluvia-de-flechas flecha-de-brahma flecha-desde-el-ocaso saira-flecha-del-ocaso`,
  spear: `
    centauros-veterano-del-alba minotauros-vigia-de-la-arena minotauros-lancero-del-corredor ragh-el-maestro-de-picas
    enanos-lancero-del-pasadizo lancero-de-arena arponera-de-la-fosa lancero-voluntario lanza-de-obsidiana lanza-que-no-falla
    jabalina-del-ocaso-egeo jabalina-de-la-segunda-carga pasillo-de-picas picas-a-traves-de-la-niebla`,
  barbs: `
    matriarca-del-hueso`,
  net: `
    lanzarredes aracnido-del-anzuelo-negro`,
  shot: `
    corsarios-cazador-de-recompensas corsarios-vigia-de-la-niebla ingeniera-de-campo zapo-vigia-del-tejado arcabucero-bisono
    mosquetero-veterano jinete-herreruelo andres-el-maestro-de-la-mecha gaspar-el-vigia-de-la-almena don-rodrigo-alferez-sin-bandera
    el-sargento-que-huyo artillera-de-riel corsarios-emboscada-del-faro descarga-cerrada cuerda-encendida salva-desde-el-baluarte
    rocroi maestranza-de-artilleria torreta-de-chatarra garita-del-vado-silencioso tablon-de-recompensas`,
  bomb: `
    corsarios-artillero-de-la-bruma artillero-chapucero lanzabombas corsarios-navio-de-la-quilla-negra canon-bajo-la-lona
    descarga-de-barriles mecha-corta sabotaje invento-sin-probar fiesta-de-la-polvora barril-de-polvora mina-bajo-la-muralla
    el-brulote bomba-que-vuelve-al-dueno torre-del-ingenio-torcido pizca-jefa-de-evacuacion`,
  rock: `
    varra-la-jueza-de-arenisca medusa-de-mirada-fija brakka-jefe-de-la-catapulta enanos-atalaya-de-piedra estampida-del-rebano
    la-estrella-que-cae temblor-rojo martillo-que-vuelve embate-del-buey-almizclero lluvia-de-obsidiana juego-de-pelota estampida
    martillo-de-precision pulso-del-corazon-de-piedra urna-de-los-votos-rotos campanas-del-derrumbe el-cielo-antes-del-silencio
    laberinto piedra-que-recuerda-el-muro`,
  lightning: `
    corsarios-corsario-de-las-mil-tormentas elemental-tormenta licantropos-heraldo-de-la-tormenta ingeniera-jefa rayo-del-olimpo
    tempestad-del-egeo sobrecarga chispazo chispa-en-la-ultima-tuerca chispazo-del-ultimo-segundo chispazo-por-la-puerta-de-atras
    genios-corte-del-relampago robo-de-la-ultima-chispa`,
  fire: `
    dragon-caldera chamana-de-la-ceniza enana-guardiana-del-farol-rojo fenix-pavesa draco-magma quimera-caos sacerdote-del-templo-mayor
    lluvia-ceniza erupcion-volcanica pira-de-los-caidos ocaso-de-los-dioses ofrenda-de-fuego fuegos-de-artificio templo-mayor
    horno-a-plena-carga aliento-de-la-montana-despierta cicatriz-de-fuego-vivo lluvia-de-vidrio-volcanico
    ultimo-giro-del-renacimiento ceniza-del-cuarto-sol caldera-de-presion-vigilada grieta-de-la-forja kaela-corazon-caldera
    borran-yunque-vivo itzpapalotl-mariposa-obsidiana`,
  frost: `
    vigia-de-la-ventisca tejedora-escarcha dragon-escarcha merek-el-lector-del-deshielo louhi-senora-de-pohjola
    licantropos-aullido-del-iceberg prision-glacial congelacion-rapida invierno-de-fimbul niebla-de-niflheim canto-de-la-helada
    oriel-custodio-septima-runa sialu-lengua-de-hielo eldrik-herrero-de-la-escarcha`,
  water: `
    elasmosaurio-del-estrecho dragon-del-rio-amarillo senora-de-la-falda-de-jade bakunawa kraken-del-abismo oraculo-de-las-mareas
    vieja-madre-del-agua genios-marid-de-las-cisternas genios-nayade-de-la-cisterna licantropos-vigia-del-estuario
    corsarios-la-ultima-travesia monzon inundacion-del-rio resaca-subita corriente-de-fondo abrazo-del-abismo marea-viva
    sal-en-la-herida naufragio voragine altar-de-la-resaca campana-del-arrecife-sumergido la-ola-que-devuelve-el-juramento
    pleamar-entre-dos-pasos hundirlo-en-la-cienaga genios-marea-de-espejos lluvia-sobre-las-huellas marea-de-regreso
    reversa-de-la-marea-negra nerith-voz-de-la-resaca`,
  poison: `
    viborno-alado basilisco-caos serpiente-del-mundo naga-del-pozo alquimista-del-cinabrio medica-de-la-peste el-boticario-de-la-fosa
    envenenador-a-sueldo ultima-savia-robada veneno-que-sigue-la-sombra mordisco-infeccioso cuarentena ultimo-aliento
    avalancha-podrida campana-de-cuarentena eco-del-pulso-contagiado patio-de-los-pasos-ausentes el-banquete-tras-la-traicion
    veneno-del-banquete kessra-paciente-cero morbel-sepulturero-del-pantano`,
  light: `
    lina-la-vigia-de-los-faroles restauradora-de-memorias angel-celestial clerigo-luz centinela-solar custodio-del-solsticio
    elian-el-tallador-de-prismas sacerdote-solar doncella-del-arcoiris lente-de-la-templadora genios-acechador-de-espejos
    destello-runico juicio-divino columna-luz silencio-prismatico lluvia-de-prismas-mudos sentencia-solar plegaria-al-sol obelisco
    columna-del-edicto decreto-de-jade faro-del-puerto cuenta-de-los-dias cinco-rayos-un-solo-ocaso puerta-del-amanecer-prestado
    faro-de-hueso licantropos-plata-fria amanecer-en-la-herida-del-cielo asterin-protector-luz`,
  shadow: `
    tejedor-del-vacio-entre-puentes nigromante-oscuro horror-abisal tejedor-entropia cisne-de-tuonela genios-sultana-sin-sombra
    licantropos-tejedora-de-capas licantropos-monje-del-umbral-negro aniquilacion-vacio colapso-dimensional singularidad
    mausoleo-hambriento invernadero-del-eclipse eclipse eclipse-de-la-plaza-vacia la-sombra-que-colma-la-balanza
    sombras-cambiantes-de-tronos-vacios caja-de-pandora noche-de-los-yelmos-caidos el-gran-tumulo el-tribunal-de-las-cadenas-vacias
    peaje-del-abismo hambre-del-subsuelo corona-de-la-falsa-salida nyxaris-heraldo-vacio oren-el-tercer-luto`,
  arcane: `
    hongos-anciano-de-las-geodas oraculo-de-las-geodas archivera-de-las-puertas-selladas archivo-viviente mago-celestial
    arquitecta-del-vacio heraldo-con-cabeza-de-ibis lysandre-la-del-ultimo-indice ilyan-el-que-cierra-portales
    tarek-el-cartografo-del-abismo oszar-el-que-abrio-sin-permiso genios-escriba-de-clausulas genios-genio-de-las-nueve-puertas
    cometa-arcano laberinto-cubico-del-abismo piedra-runica portal-inestable saber-el-nombre genios-letra-pequena
    genios-clausula-de-silencio genios-precio-del-deseo`,
  sand: `
    esfinge-del-umbral nefru-la-escriba-justa hetep-el-juez-comprado tormenta-de-arena balanza-de-maat maldicion-del-sello
    galeria-de-las-balanzas-vacias sentencia-de-luz-y-arena veredicto-del-pozo-seco genios-deseo-de-arena fractura-del-sello`,
  wind: `
    ave-de-la-ruta-perdida maela-la-tejedora-de-rutas solana-la-que-escucha-el-viento pterosaurio-sobre-el-sumidero aguila-celestial
    pegaso-celestial grifo-orden aguila-coronada-sobre-el-precipicio-de-marmol serpiente-emplumada genios-esquirla-del-vendaval
    genios-halcon-de-mercurio aliento-feroz nido-en-lo-alto viento-que-ata-los-versos`,
  nature: `
    niala-la-herbolaria-de-tienda sacerdotisa-de-eleusis tejedora-de-algas licantropos-curandera-de-raices
    licantropos-oraculo-de-las-raices muralla-zarzas resina-de-la-era-antigua`,
  song: `
    reina-de-las-campanas-coral bram-el-trompetero-del-umbral guardian-del-cuerno-roto skald-de-las-sagas nino-de-la-flauta
    sirena-de-las-rocas cantor-de-aldea vaino-el-cantor-del-pantano genios-oraculo-de-las-siete-voces
    licantropos-vigia-del-campanario torre-del-tambor aullido-que-paraliza canto-de-la-sirena el-robo-del-sampo
    rugido-entre-las-montanas rugido-que-abre-la-senda voz-de-las-campanas-libres campanas-del-olvido vainamoinen-el-cantor-eterno
    cementerio-de-ecos`,
  spore: `
    hongos-portador-de-luz-esporada hongos-vigia-del-puente-vivo hongos-tejedor-de-filamentos cartografa-de-hilos manada-de-linternas
    hongos-luz-entre-sombras nube-de-las-tres-esporas fractura-de-la-red`,
  smoke: `
    oraculo-de-delfos cronista-de-laton dario-el-arcabucero-sin-bala genios-bailarina-de-humo genios-reina-del-humo-negro
    licantropos-acechador-de-ceniza maya-el-espejismo espejo-humeante torre-de-vapor vapor-bajo-la-boveda-de-hierro
    genios-de-vuelta-a-la-lampara`,
}

const BY_ID: ReadonlyMap<string, StrikeEffect> = new Map(
  (Object.entries(ASSIGNED) as [StrikeEffect, string][]).flatMap(([effect, ids]) => ids.trim().split(/\s+/).map((id) => [id, effect] as const)),
)

/** El efecto puesto a mano, si la carta ya tiene el suyo. */
export const assignedEffect = (sourceId: string | undefined): StrikeEffect | undefined => (sourceId ? BY_ID.get(sourceId) : undefined)

/** Carta nueva todavía sin repartir: lo que más se parece a su pueblo. La prueba avisa de que falta. */
const FACTION_ELEMENT: Readonly<Record<FactionId, StrikeEffect>> = {
  fury: 'fire', arcane: 'arcane', nature: 'nature', order: 'light', shadow: 'shadow', void: 'shadow', duna: 'sand', fimbul: 'frost',
  samsara: 'fire', jade: 'water', olimpo: 'lightning', sol: 'light', bestiario: 'wind', plaga: 'poison', marea: 'water', forja: 'smoke',
  goblins: 'bomb', tercios: 'shot', corsarios: 'shot', hongos: 'spore', enanos: 'rock', centauros: 'arrow', minotauros: 'spear',
  orcos: 'spear', kalevala: 'song', colosos: 'rock', alba: 'light', grillete: 'shadow', genios: 'arcane', licantropos: 'shadow',
}
export const strikeEffectFor = (card: Pick<CardDefinition, 'id' | 'faction'>): StrikeEffect => BY_ID.get(card.id) ?? FACTION_ELEMENT[card.faction]

/** Elementos que bajan del cielo al golpear a varios; los demás salen de quien los lanza y se reparten. */
const FROM_SKY: ReadonlySet<StrikeEffect> = new Set<StrikeEffect>(['lightning', 'light', 'fire', 'frost', 'arcane'])
/** Un rayo y una columna de luz caen siempre de arriba, también sobre uno solo. */
const ALWAYS_SKY: ReadonlySet<StrikeEffect> = new Set<StrikeEffect>(['lightning', 'light'])
export const fallsFromSky = (effect: StrikeEffect, targets: number): boolean => ALWAYS_SKY.has(effect) || (targets > 1 && FROM_SKY.has(effect))
