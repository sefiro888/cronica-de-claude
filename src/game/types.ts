import type { AmbientId, AscensionId, OptionalRuleId } from './optionalRules';
export const FACTION_IDS = ['fury', 'arcane', 'nature', 'order', 'shadow', 'void', 'duna', 'fimbul', 'samsara', 'jade', 'olimpo', 'sol', 'bestiario', 'plaga', 'marea', 'forja', 'goblins', 'tercios', 'kalevala', 'orcos', 'corsarios', 'hongos', 'enanos', 'centauros', 'minotauros', 'colosos', 'alba', 'grillete', 'genios', 'licantropos'] as const;
export type FactionId = (typeof FACTION_IDS)[number];

export const CARD_TYPES = [
  'mana',
  'unit',
  'instant',
  'structure',
] as const;
export type CardType = (typeof CARD_TYPES)[number];

export const RARITIES = ['common', 'uncommon', 'rare', 'mythic'] as const;
export type Rarity = (typeof RARITIES)[number];

export const KEYWORDS = [
  'impulse',
  'swift-strike',
  'guard',
  'flying',
  /** Perforar: el daño que sobra al destruir a la defensora golpea el Nexo enemigo. */
  'pierce',
  /** Vínculo vital: el daño de combate que reparte cura tu Nexo en la misma cantidad. */
  'lifelink',
  /** Aturdir: la unidad golpeada no puede atacar en su próximo turno. */
  'stun',
] as const;
export type Keyword = (typeof KEYWORDS)[number];

export interface FactionDefinition {
  readonly id: FactionId;
  readonly name: string;
  readonly description: string;
  readonly color: string;
  readonly accentColor: string;
  readonly icon: string;
  readonly unlocked: boolean;
  readonly themes: readonly string[];
}

export interface ManaCost {
  readonly generic: number;
  readonly colored: Readonly<Partial<Record<FactionId, number>>>;
}

export interface CardArt {
  readonly webp: string;
  readonly fallback: string;
  readonly alt: string;
}

export interface CardVfx {
  readonly summonEffect?: string;
  readonly attackEffect?: string;
  readonly impactEffect?: string;
  readonly deathEffect?: string;
  readonly persistentEffect?: string;
}

export interface CardSfx {
  readonly play?: string;
  readonly attack?: string;
  readonly impact?: string;
  readonly death?: string;
}

export type CardEffect =
  | { readonly kind: 'spend-wish' }
  | { readonly kind: 'restore-wish'; readonly amount: number }
  | { readonly kind: 'damage-own-nexus'; readonly amount: number }
  | { readonly kind: 'lycan-form-all'; readonly beast: boolean }
  | { readonly kind: 'lycan-form-target'; readonly beast: boolean }
  | { readonly kind: 'spark'; readonly face: 'cara' | 'cruz' }
  /** En una unidad, `trigger` dice cuándo: al entrar en juego (por defecto) o en cada ataque. */
  | { readonly kind: 'damage'; readonly amount: number; readonly target: 'enemy-piece' | 'any-piece'; readonly unitsOnly?: boolean; readonly trigger?: 'entry' | 'attack' }
  | { readonly kind: 'sink' }
  | { readonly kind: 'gain-runo'; readonly amount: number }
  | { readonly kind: 'damage-enemy-nexus'; readonly amount: number }
  | { readonly kind: 'sink-low-health'; readonly maximumHealth: number }
  | { readonly kind: 'choose-formation'; readonly count: number }
  | { readonly kind: 'choose-moves'; readonly count: number; readonly distance: number; /** Escudo que gana cada una al llegar. */ readonly shield?: number }
  | { readonly kind: 'choose-sinks'; readonly count: number; readonly adjacent: boolean }
  | { readonly kind: 'choose-line'; readonly amount: number; readonly enemiesOnly: boolean; readonly unitsOnly: boolean; readonly rowsOnly: boolean }
  /** `repeatHealth`: Vida permanente si la unidad ya tenía Formación (A la Pica). */
  | { readonly kind: 'grant-formation'; readonly repeatHealth?: number }
  | { readonly kind: 'formation-march' }
  | { readonly kind: 'boost-discharge'; readonly amount: number }
  | { readonly kind: 'forbid-own-attacks' }
  | { readonly kind: 'formation-protection'; readonly amount: number }
  | { readonly kind: 'rocroi' }
  | { readonly kind: 'mine-structure'; readonly splash: number }
  | { readonly kind: 'silence-unit' }
  | { readonly kind: 'heal-unit'; readonly amount: number; readonly nexusRunoThreshold?: number }
  | { readonly kind: 'grant-petardazo-all' }
  | { readonly kind: 'damage-all-enemies'; readonly amount: number; readonly scorch?: boolean; readonly includeAllies?: boolean }
  | { readonly kind: 'freeze'; readonly duration: number; readonly target?: 'enemy-piece'; readonly trigger?: 'entry' | 'attack'; readonly aim?: 'choose' }
  /** Aturde a la unidad señalada: no podrá atacar en su próximo turno, pero sí moverse. */
  /** Al entrar en juego va a la enemiga con más Ataque, salvo que `aim` deje elegirla. */
  | { readonly kind: 'stun'; readonly aim?: 'choose' }
  /** Presta una palabra clave a una unidad aliada hasta el final del turno. */
  /** `permanent` solo cuenta para Guardia: el resto de préstamos caduca con el turno. */
  | { readonly kind: 'grant-keyword'; readonly keyword: Keyword; readonly permanent?: true }
  | { readonly kind: 'draw'; readonly amount: number }
  | { readonly kind: 'discard'; readonly amount: number; readonly target?: 'own-hand' | 'enemy-hand' }
  | { readonly kind: 'heal-nexus'; readonly amount: number }
  | {
      readonly kind: 'adjacent-damage';
      readonly amount: number;
      readonly includeAllies: boolean;
      /** Cuándo se dispara: al entrar en juego (por defecto) o al atacar. */
      readonly trigger?: 'entry' | 'attack';
    }
  | { readonly kind: 'buff-self-on-attack'; readonly attack: number }
  | { readonly kind: 'scry'; readonly amount: number }
  | { readonly kind: 'scorch'; readonly duration: number }
  | { readonly kind: 'refresh-move' }
  /** Devuelve el ataque a una unidad aliada que ya hubiera atacado este turno. */
  | { readonly kind: 'refresh-attack' }
  /** Escudo a TODAS las unidades propias, del mismo valor cada una. */
  | { readonly kind: 'shield-all-allies'; readonly amount: number }
  /** Poder de Hildr: +N de Ataque hasta el final del turno a TODAS las unidades propias. */
  | { readonly kind: 'buff-all-allies-attack'; readonly amount: number }
  /** Poder de Hildr: devuelve el ataque a TODAS las unidades propias que ya hubieran atacado. */
  | { readonly kind: 'refresh-attack-all' }
  /** Todas las unidades propias pueden volver a moverse (Dar cuerda, de Torvald). */
  | { readonly kind: 'refresh-move-all' }
  | { readonly kind: 'splash-weakest-enemy'; readonly amount: number }
  | { readonly kind: 'destroy-all-enemy-structures'; readonly gainEssencePerResistance: boolean }
  /**
   * Duna — Ofrenda N: coste opcional en Vida del propio Nexo. Los efectos que
   * vienen DESPUÉS en la lista solo se resuelven si se ha pagado.
   */
  | { readonly kind: 'offering'; readonly cost: number }
  /**
   * Duna — Juicio: los efectos que vienen después solo se resuelven si tu Nexo
   * tiene menos Vida que el del rival. Es la contrapartida de Ofrenda: cuanto
   * más has pagado, más cerca estás de que el Tribunal falle a tu favor.
   */
  | { readonly kind: 'judgement' }
  /** Rama alternativa: se resuelve cuando la condición anterior NO se cumplió. */
  | { readonly kind: 'otherwise' }
  /** Marca de fin de las ramas condicionales: lo que sigue se resuelve siempre. */
  | { readonly kind: 'always' }
  /** Resta Movimiento a todas las unidades enemigas hasta que termine su turno. */
  | { readonly kind: 'slow-all-enemies'; readonly amount: number }
  /** Destruye la unidad enemiga con más Ataque. */
  | { readonly kind: 'destroy-strongest-enemy' }
  /** Danzante de la Destrucción: destruye TODAS las unidades (de los dos bandos) con poca Vida. */
  | { readonly kind: 'destroy-low-health-all'; readonly threshold: number }
  /** Ofrenda de Fuego: más daño si ya ha muerto una unidad propia este turno (Samsara). */
  | { readonly kind: 'conditional-damage-all-enemies'; readonly baseAmount: number; readonly deathAmount: number }
  /** Karma: devuelve a la mano todas las unidades propias destruidas este turno, con bono. */
  | { readonly kind: 'return-fallen-allies'; readonly bonus: number }
  /** Poder de Indrayani: devuelve del cementerio toda unidad con Renacer que aún no lo gastó. */
  | { readonly kind: 'return-graveyard-renacer' }
  /** Jade — abre una rama que solo cuenta si el jugador tiene el Mandato Celestial. */
  | { readonly kind: 'mandate' }
  /**
   * Jade: reclama el Mandato Celestial para quien juega o despliega la carta.
   * Mandato Revocado: si se lo arrebata al rival, además roba `bonusDrawIfRivalHeld`.
   */
  | { readonly kind: 'claim-mandate'; readonly bonusDrawIfRivalHeld?: number }
  /** Hybris (Olimpo): +N/+N permanentes a TODAS las unidades propias a la vez. */
  | { readonly kind: 'buff-all-allies-permanent'; readonly amount: number }
  /** Poder de Némesis: pone la Hybris propia a cero y cura al Nexo lo que borró. */
  | { readonly kind: 'reset-hybris-and-heal' }
  /**
   * Quinto Sol — Sacrificio: coste adicional OBLIGATORIO de destruir una
   * unidad propia para poder jugar esta carta. Si no tienes ninguna, no se
   * puede jugar — a diferencia de la Ofrenda de Duna, que es opcional.
   */
  | { readonly kind: 'sacrifice' }
  /**
   * Inflige a cada unidad enemiga daño igual a la Cuenta del Sol propia
   * (poder de Itzpapálotl, sin tope) o hasta el tope que diga `cap` (Cuenta
   * de los Días).
   */
  | { readonly kind: 'damage-all-enemies-by-sun-count'; readonly cap?: number }
  /**
   * Marea — el ciclo: abre una rama que solo cuenta si estamos en esa fase.
   * Pleamar en las rondas pares, bajamar en las impares. Mismo patrón de rama
   * que la Ofrenda de Duna o el Mandato de Jade.
   */
  | { readonly kind: 'tide'; readonly phase: 'high' | 'low' }
  /**
   * Marea — mueve la unidad señalada `amount` casillas: hacia atrás por
   * defecto, o hacia quien lanza con `toward: 'pusher'` (el Canto de la
   * Sirena, que atrae en vez de rechazar).
   */
  | { readonly kind: 'push-target'; readonly amount: number; readonly toward?: 'away' | 'pusher' }
  /**
   * Marea — empuja a TODAS las unidades enemigas. `toward` decide si retroceden
   * ('away') o si las arrastra hacia quien lanza ('pusher', la Vorágine).
   * Con `stunIfBlocked`, las que no tienen hueco donde ir quedan aturdidas: es
   * lo que convierte un tablero saturado en una trampa en vez de en un efecto
   * desperdiciado.
   */
  | {
      readonly kind: 'push-all-enemies';
      readonly amount: number;
      readonly toward: 'away' | 'pusher';
      readonly stunIfBlocked?: boolean;
    }
  /**
   * Forja — abre una rama que solo cuenta si controlas al menos `count`
   * estructuras (una por defecto). Mismo patrón que el Juicio de Duna.
   */
  | { readonly kind: 'has-structure'; readonly count?: number }
  /** Forja — da cuerda: +N de Ataque (y opcionalmente Vida) permanente a tus autómatas. */
  | { readonly kind: 'buff-automata'; readonly attack: number; readonly health?: number }
  /** Forja — el Plano Maestro: tus estructuras recuperan toda su Resistencia. */
  | { readonly kind: 'restore-structures' }
  | { readonly kind: 'alba-gesta'; readonly amount: number }
  | { readonly kind: 'alba-oath' }
  | { readonly kind: 'alba-swap-guard' }
  | { readonly kind: 'alba-bounce-draw' }
  | { readonly kind: 'alba-gesta-strike' }
  | { readonly kind: 'alba-heal-all'; readonly amount: number; readonly nexusHeal: number }
  | { readonly kind: 'alba-consejo' }
  | { readonly kind: 'alba-march'; readonly amount: number }
  | { readonly kind: 'grillete-execute'; readonly maxHealth: number }
  | { readonly kind: 'grillete-bribe'; readonly maxCost: number }
  | { readonly kind: 'grillete-backstab'; readonly amount: number }
  | { readonly kind: 'grillete-rumor' }
  | { readonly kind: 'grillete-ambush' }
  | { readonly kind: 'grillete-mark' }
  | { readonly kind: 'grillete-no-honor' }
  | { readonly kind: 'grillete-prison-break' }
  | { readonly kind: 'commander-ysolde-call' }
  | { readonly kind: 'commander-ilvane-offer' }
  | { readonly kind: 'commander-corvan-reckoning' }
  | { readonly kind: 'passive'; readonly id: string; readonly value?: number };

/** Jade — los cinco elementos: cada uno genera al siguiente en el ciclo fijo. */
export const ELEMENTS = ['madera', 'fuego', 'tierra', 'metal', 'agua'] as const;
export type Element = (typeof ELEMENTS)[number];

export interface CardDefinition {
  /** Dos ilustraciones y dos perfiles de la misma carta, no otra copia en el mazo. */
  readonly beastForm?: {
    readonly attack: number;
    readonly health: number;
    readonly range: number;
    readonly movement: number;
    readonly art: CardArt;
  };
  readonly id: string;
  readonly name: string;
  readonly faction: FactionId;
  readonly color: string;
  readonly type: CardType;
  readonly subtype?: string;
  readonly rarity: Rarity;
  readonly cost: ManaCost;
  readonly rules: string;
  readonly flavor: string;
  /** Jade — Generación: qué elemento lleva esta carta, si es que lleva alguno. */
  readonly element?: Element;
  readonly attack?: number;
  readonly health?: number;
  readonly resistance?: number;
  readonly range?: number;
  readonly movement?: number;
  readonly keywords: readonly Keyword[];
  readonly set: string;
  readonly collectorNumber: number;
  readonly artist: string;
  readonly aiTags: readonly string[];
  readonly art: CardArt;
  readonly vfx: CardVfx;
  readonly sfx: CardSfx;
  readonly unlocked: boolean;
  readonly unique: boolean;
  readonly effects: readonly CardEffect[];
}

/**
 * Poder de comandante: una jugada grande que se paga con Esencia y se usa UNA
 * vez por partida. Las pasivas de comandante siempre han sido automáticas, así
 * que no daban ninguna decisión; esto añade un momento de «¿ahora o luego?»
 * sin necesidad de cartas nuevas.
 */
export interface CommanderPower {
  readonly name: string;
  readonly description: string;
  readonly cost: ManaCost;
  /** Necesita señalar una unidad enemiga (p. ej. congelarla). */
  readonly needsEnemyTarget?: boolean;
  readonly effects: readonly CardEffect[];
  readonly effectId: string;
}

export interface CommanderDefinition {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly faction: FactionId;
  readonly nexusHealth: number;
  readonly rules: string;
  readonly flavor: string;
  readonly art: CardArt;
  readonly vfx: CardVfx;
  readonly power: CommanderPower;
}

export interface DeckEntry {
  readonly cardId: string;
  readonly count: number;
}

export interface DeckDefinition {
  readonly id: string;
  readonly name: string;
  readonly faction: FactionId;
  readonly commanderId: string;
  readonly cards: readonly DeckEntry[];
}

export type PlayerId = 'player' | 'ai';

export interface Position {
  readonly x: number;
  readonly y: number;
}

export interface ResourceState {
  readonly temporary?: boolean;
  readonly instanceId: string;
  readonly cardId: string;
  readonly faction: FactionId;
  readonly exhausted: boolean;
}

export interface CardInstance {
  readonly instanceId: string;
  readonly cardId: string;
  /**
   * Samsara — Renacer/Karma: bonos permanentes que trae de vuelta una unidad
   * que ha muerto y regresado a la mano, para aplicarlos cuando se despliegue
   * de nuevo (una copia de mazo normal nunca los lleva).
   */
  readonly bonusAttack?: number;
  readonly bonusHealth?: number;
  /** Samsara — Renacer: ya se gastó su única revivificación, no puede volver a activarse. */
  readonly renacerSpent?: boolean;
  /** Samsara — Pira del Ghat: coste genérico reducido para su próximo despliegue. */
  readonly costDiscount?: number;
}

export type PieceStatus =
  | { readonly kind: 'silenced'; readonly expiresOnTurn: number }
  | { readonly kind: 'anchored'; readonly expiresOnTurn: number }
  | { readonly kind: 'frozen'; readonly expiresOnTurn: number }
  | { readonly kind: 'hidden'; readonly expiresOnTurn: number }
  | { readonly kind: 'ambered'; readonly expiresOnTurn: number }
  | { readonly kind: 'shielded'; readonly amount: number }
  /** Maldición Sombra: pierde 1 Vida al final de cada turno hasta que muere. */
  | { readonly kind: 'cursed'; readonly amount: number }
  /**
   * Aturdir: no puede atacar, pero sí moverse — a diferencia de Congelado, que
   * bloquea ambas cosas. Se mide con el contador de turno compartido, igual que
   * Congelado: aturdir en el turno N pone `expiresOnTurn` en N+2, de modo que
   * cubre exactamente el siguiente turno de su dueño.
   */
  | { readonly kind: 'stunned'; readonly expiresOnTurn: number }
  /**
   * Plaga — Contagio: pierde 1 de Vida al final de CADA turno (de cualquiera
   * de los dos jugadores, no solo su dueño). Si muere estando así, se
   * convierte en un Zombi Contagiado bajo `infectorId` en vez de irse al
   * cementerio de su dueño original.
   */
  | { readonly kind: 'infected'; readonly infectorId: PlayerId };

/**
 * Marca temporal que deja un efecto sobre una casilla (hoy solo el fuego).
 * Caduca sola en el turno indicado.
 */
export interface TileEffect {
  readonly kind: 'scorched';
  readonly position: Position;
  readonly sourceOwner: PlayerId;
  readonly expiresOnTurn: number;
}

/**
 * Terreno del campo de batalla: parte del mapa, no un efecto pasajero.
 *
 * Hasta ahora las 64 casillas eran idénticas y la posición solo importaba por
 * las distancias. Con terreno, el tablero tiene sitios que valen más que otros:
 * hay que rodear, disputar y elegir dónde plantarse.
 *
 * - `rubble` (ruinas): nadie puede entrar ni desplegar ahí, y corta la línea de
 *   los ataques a distancia. Son los muros del mapa.
 * - `cover` (cobertura): quien esté encima recibe 1 de daño menos de los
 *   ataques a distancia. Premia adelantar y quedarse.
 */
export type TerrainKind = 'rubble' | 'cover' | 'water';

export interface TerrainTile {
  readonly kind: TerrainKind;
  readonly position: Position;
}

export interface GateState {
  readonly id: string;
  readonly owner: PlayerId;
  readonly position: Position;
  readonly open: boolean;
  readonly toggledOnTurn?: number;
}

export type Facing = 'north' | 'east' | 'south' | 'west';

export interface BoardPiece {
  /** Forma elegida por la comprobación de comienzo de turno o por un hechizo. */
  readonly lycanBeast?: boolean;
  readonly commander?: true;
  /** Dato heredado de la prueba de giro; el frente actual depende solo del bando. */
  readonly facing?: Facing;
  readonly damagedOnTurn?: number;
  readonly colososTriggeredOnTurn?: number;
  readonly colososAfterAttackMove?: boolean;
  readonly colososMigrationTurn?: number;
  /** Huevos restantes antes de la próxima eclosión del Nido. */
  readonly nestEggs?: number;
  /** Turno en el que empezó junto a una Senda propia: vale +1 de Movimiento mientras dure. */
  readonly tracksOnTurn?: number;
  /** Turno de su último movimiento propio, incluidos movimientos por efecto. */
  readonly ownMoveOnTurn?: number;
  readonly chargeOnTurn?: number;
  readonly chargedOnTurn?: number;
  readonly chargeUsedOnTurn?: number;
  /** Los obstáculos y alimentarse gastan ataque, pero no cuentan como atacar. */
  readonly attackedOnTurn?: number;
  readonly marekAttackTurn?: number;
  readonly hordeExecutionUsedTurn?: number;
  readonly minotaurArenaUsedTurn?: number;
  readonly centaurBannerUsedTurn?: number;
  readonly centaurRetreatUsedTurn?: number;
  /** Retirada Fingida: turno en que la pieza tiene Retirada prestada. */
  readonly grantedRetreatTurn?: number;
  /** Heredero del Asta Rota: turno en que ya creció por sobrevivir a un golpe. */
  readonly growUsedTurn?: number;
  readonly dwarfExtraGateUsedTurn?: number;
  readonly dwarfMoveShieldUsedTurn?: number;
  /** Turno en que esta copia resolvió su habilidad de Saqueo. */
  readonly corsairLootUsedTurn?: number;
  /** Cazador de recompensas: turno en que ya robó por destruir una unidad. */
  readonly killDrawUsedTurn?: number;
  /** Navegante del Faro Roto: turno en que ya dejó Niebla al moverse. */
  readonly leaveMistUsedTurn?: number;
  /** Estructuras con un favor por turno (Muelle, Astillero, Corral, Tumba de los Campeones): turno en que ya lo concedieron. */
  readonly firstEntryUsedTurn?: number;
  readonly sparkFace?: 'cara' | 'cruz';
  readonly instanceId: string;
  readonly cardId: string;
  readonly owner: PlayerId;
  readonly position: Position;
  readonly currentHealth: number;
  readonly attackModifier: number;
  /** Casillas de Movimiento restadas hasta que su dueño termine su turno (p. ej. Horror Abisal). */
  readonly movementModifier?: number;
  readonly movedThisTurn: boolean;
  readonly attackedThisTurn: boolean;
  readonly enteredOnTurn: number;
  /** Nació de un efecto (zombi del Contagio, cría de un nido, voluntario del campamento) y no de una carta de la baraja: al morir no va al descarte. */
  readonly created?: true;
  /** Turno en el que la pieza ya consumió su reducción de primer daño (pasiva del Gólem Azur). */
  readonly reductionUsedOnTurn?: number;
  /** Pegaso Celestial: si ya curó en su primer ataque (solo ocurre una vez por pieza). */
  readonly firstAttackHealUsed?: boolean;
  /**
   * Palabras clave prestadas hasta que su dueño termine el turno (Salto de
   * Umbral). Van aparte de las de la carta porque son temporales: la
   * definición de la carta es inmutable y compartida por todas sus copias.
   */
  readonly grantedKeywords?: readonly Keyword[];
  /**
   * Parte de `attackModifier` que NO caduca al terminar el turno (Necrópolis).
   * Va aparte porque el modificador normal se pone a cero cada turno, y sin
   * esta marca un +1 «permanente» duraría exactamente un turno.
   */
  readonly permanentAttackBonus?: number;
  /** Samsara — Renacer: si esta unidad ya gastó su única revivificación. */
  readonly renacerSpent?: boolean;
  /** Olimpo — Metamorfosis: si esta unidad ya se transformó (Pegaso de Corinto, una vez). */
  readonly metamorphosed?: boolean;
  /** Petardazo prestado; el temporal caduca al finalizar el turno del dueño. */
  readonly grantedPetardazo?: 'turn' | 'permanent';
  /** Guardia prestada: `round` llega hasta el próximo turno de su dueño, porque protege en el del rival. */
  readonly grantedGuard?: 'round' | 'permanent';
  readonly grantedFormation?: boolean;
  /** Vida temporal de Formación ya incorporada a currentHealth. */
  readonly formationHealthApplied?: number;
  /** Vida continua de Rebaño ya incorporada a currentHealth. */
  readonly herdHealthApplied?: number;
  /** Vida continua añadida por la red de Micelio. */
  readonly myceliumHealthApplied?: number;
  readonly hordeHealthApplied?: number;
  /** Vida que le presta la aliada adyacente que la cobija (Guardiana del Faro, Arrecife Vivo). */
  readonly shelterHealthApplied?: number;
  readonly myceliumEntryUsedTurn?: number;
  /** Bonificaciones permanentes obtenidas específicamente mediante Depredar. */
  readonly predationGrowth?: number;
  /** Diferencia el ataque real de gastar la acción de ataque para alimentarse. */
  readonly predatorAttackedOnTurn?: number;
  readonly predatorAteOnTurn?: number;
  readonly grantedDischarge?: boolean;
  readonly formationMarch?: boolean;
  readonly permanentHealthPenalty?: number;
  readonly permanentHealthBonus?: number;
  /** Campeones del Alba: cuenta de Gestas (0..3; en 3 se vuelve Leyenda) y último turno en que ganó una. */
  readonly gestaCount?: number;
  readonly gestaTurn?: number;
  /** Campeones del Alba: instanceId de la unidad aliada jurada a proteger. */
  readonly oathTo?: string;
  /** Proscritos del Grillete: si desertó de su dueño original, cuenta como Proscrita y pierde su texto previo. */
  readonly desertedFrom?: PlayerId;
  /** Aprendiz de Héroe: cuántas veces ha crecido ya por Gestas ajenas (como mucho 2). */
  readonly apprenticeGrowth?: number;
  /** Marca de la Presa: turno hasta el que recibe +1 de daño de tus unidades. */
  readonly huntedOnTurn?: number;
  readonly statuses: readonly PieceStatus[];
}

export interface PlayerStats {
  readonly cardsPlayed: number;
  readonly damageDealt: number;
}

export interface PlayerState {
  /** Deseos gastados: persisten entre turnos; recuperar no puede bajar de cero. */
  readonly wishesUsed?: number;
  readonly lycanTransformDrawTurn?: number;
  readonly shelteredCommander?: BoardPiece;
  readonly commanderMovedOnTurn?: number;
  readonly commanderAttackedOnTurn?: number;
  readonly bannerUsedOnTurn?: number;
  /** Reposiciones de fin de turno ya gastadas; ausente en guardados anteriores equivale a cero. */
  readonly handRefillsUsed?: number;
  readonly id: PlayerId;
  /** Regla opcional «Fatiga»: robos con el mazo vacío. */
  readonly fatigue?: number;
  /** Regla opcional «Esencia guardada»: la que se lleva al turno siguiente. */
  readonly savedEssence?: { readonly cardId: string; readonly faction: FactionId };
  /** Regla opcional «Cartas de reacción»: hechizo ya pagado, a la espera. */
  readonly preparedReaction?: CardInstance;
  /** Regla opcional «Obras de campo»: cuántas van y en qué turno fue la última. */
  readonly worksBuilt?: number;
  readonly worksTurn?: number;
  readonly ascension?: AscensionId;
  readonly saironMoveTurn?: number;
  readonly sairaMoveTurn?: number;
  /** Grillete: último turno en que el rival cobró el precio por su cabeza. */
  readonly bountyTurn?: number;
  /** Turno propio en que Maera cobró su primera presa. */
  readonly maeraPreyTurn?: number;
  readonly dhorakChargeTurn?: number;
  readonly luminoNetworkTurn?: number;
  readonly brottorGateTurn?: number;
  /** Segundos comandantes: turno en que ya dieron su favor de una vez por turno. */
  readonly leaderTurn?: number;
  /** El Atajo de Ardea: turno en que los suyos atraviesan obstáculos y piezas. */
  readonly shortcutTurn?: number;
  /** El Vuelo de las Esporas de Velo: último turno en que todos sus Hongos son una sola red. */
  readonly networkUnitedUntil?: number;
  /** Turno propio en que se activó Saqueo, para efectos condicionales. */
  readonly corsairLootActivatedTurn?: number;
  /** La Horda: los trofeos son una reserva gastable, independiente de los umbrales virtuales. */
  readonly trophies?: number;
  /** Turno compartido en que Ghorak cobró su primera baja enemiga. */
  readonly ghorakEnemyDeathTurn?: number;
  /** Se conserva aunque la Matriarca entre más tarde ese turno. */
  readonly firstEnemyUnitDeathTurn?: number;
  readonly marekMistEntryTurn?: number;
  readonly hordeWarCryTurn?: number;
  readonly hordeWarCryBonus?: number;
  readonly hordeDoubleTrophiesTurn?: number;
  readonly commanderId: string;
  readonly nexusHealth: number;
  readonly deck: readonly CardInstance[];
  readonly hand: readonly CardInstance[];
  readonly discard: readonly CardInstance[];
  readonly resources: readonly ResourceState[];
  readonly resourcePlayedThisTurn: boolean;
  /**
   * Turnos que le quedan a quien juega segundo con una Esencia de más. Empezar
   * valía seis partidas de cada diez; con esta ayuda, los dos asientos quedan parejos.
   */
  readonly headStart?: number;
  readonly spellsCastThisTurn: number;
  readonly towerLootUsedThisTurn: boolean;
  readonly forgeBuffUsedThisTurn: boolean;
  /** Marca de la pasiva de Kaela: el Nexo ya recibió su primer daño este turno. */
  readonly nexusDamagedThisTurn: boolean;
  /** Pasiva de Kaela armada: la siguiente unidad cuesta 1 genérico menos. */
  readonly unitDiscountPending: boolean;
  /** Pasiva de Nyxaris y de Zeph: la primera unidad del turno ya entró en juego. */
  readonly firstUnitDeployedThisTurn: boolean;
  /** Pasiva de Borrán: la primera unidad destruida este turno ya curó al Nexo. */
  readonly commanderKillHealUsedThisTurn?: boolean;
  /** Pasiva de Síalu: ya se robó por el primer congelar/aturdir del turno. */
  readonly commanderControlDrawUsedThisTurn?: boolean;
  /** Pasiva de Orén: cuántas veces ha drenado ya este turno (tope de 2). */
  readonly commanderDrainCountThisTurn?: number;
  /** Duna: cuántas Ofrendas se han pagado ya este turno (Khaeris y la Mesa miran esto). */
  readonly offeringsPaidThisTurn?: number;
  /** Fimbul: si alguna unidad propia ganó un Desafío este turno (lo mira el Skald). */
  readonly challengedThisTurn?: boolean;
  /** Fimbul: si alguna unidad propia murió este turno (lo mira el Salón de los Caídos). */
  readonly unitDiedThisTurn?: boolean;
  /** Samsara: cuántas unidades propias han muerto este turno (Asceta de la Ceniza, Avatar). */
  readonly unitsDiedThisTurn?: number;
  /** Samsara — Karma: `instanceId` de las unidades propias destruidas este turno, para devolverlas a la mano. */
  readonly unitsDiedThisTurnLog?: readonly string[];
  /** Pasiva de Indrayani: ya se robó por la primera muerte propia de este turno. */
  readonly firstUnitDeathDrawUsedThisTurn?: boolean;
  /** Pasiva de Xiwangmu: ya se aplicó el descuento a la primera carta de este turno. */
  readonly firstCardDiscountUsedThisTurn?: boolean;
  /** Olimpo — Hybris: contador de desmesura por jugador. NO se reinicia con el turno. */
  readonly hybris?: number;
  /** Quinto Sol — la Cuenta del Sol: sube con cada Sacrificio. NO se reinicia con el turno. */
  readonly sunCount?: number;
  /** Kalevala — acumulado de Runo; no se gasta ni se reinicia al cambiar de turno. */
  readonly runo?: number;
  /** La primera Chispa del turno de Bromuro ya consumió su doble tirada. */
  readonly sparkRolledThisTurn?: boolean;
  readonly dischargeDamageBonusThisTurn?: number;
  readonly attacksForbiddenThisTurn?: boolean;
  readonly formationInvulnerableTurn?: number;
  readonly rocroiEndDamage?: number;
  /** Quinto Sol: cuántas unidades propias se han sacrificado este turno (Señora de la Falda de Jade, Templo Mayor). */
  readonly sacrificesThisTurn?: number;
  /** Pasiva de Itzpapálotl: ya se aplicó el daño al Nexo enemigo por el primer Sacrificio de este turno. */
  readonly firstSacrificeDamageUsedThisTurn?: boolean;
  /** Pasiva de Kessra: enemigas que ha infectado este turno; la segunda le da una carta. */
  readonly infectionsThisTurn?: number;
  /** Plaga — Monumento a la Plaga: si una Infectada enemiga suya murió así este turno. */
  readonly infectedEnemyDiedThisTurn?: boolean;
  /** Proscritos del Grillete: Infamia acumulada (0..9). */
  readonly infamia?: number;
  /** Turno en que ya sumó Infamia por dañar al Nexo rival. */
  readonly grilleteNexusDamageTurn?: number;
  /** Turno en que Rumor de motín reduce a 1 Proscrita el requisito de Deserción. */
  readonly rumorMotinTurn?: number;
  readonly mulliganTaken: boolean;
  /** El poder del comandante solo se puede usar una vez por partida. */
  readonly commanderPowerUsed: boolean;
  readonly stats: PlayerStats;
}

export type TurnPhase = 'start' | 'draw' | 'main' | 'combat' | 'end' | 'finished';

export type AnimationEventType =
  | 'draw'
  | 'resource'
  | 'mana-flow'
  | 'summon'
  | 'spell'
  | 'move'
  | 'attack'
  | 'damage'
  | 'shield'
  | 'destroy'
  | 'obstacle-break'
  | 'freeze'
  | 'reveal'
  | 'nexus-damage'
  /** Daño a un Nexo vacío, que es inmune: no baja nada, pero hay que decirlo. `amount` es lo que se pierde. */
  | 'nexus-immune'
  | 'turn'
  | 'victory';

export interface AnimationEvent {
  readonly id: string;
  readonly type: AnimationEventType;
  readonly actorId?: string;
  readonly targetId?: string;
  readonly from?: Position;
  readonly to?: Position;
  /** Rutas simultáneas de un empuje en área; viajan con la repetición online. */
  readonly pushedRoutes?: readonly { readonly from: Position; readonly to: Position }[];
  readonly amount?: number;
  readonly effectId?: string;
  /** Carta asociada: origen del ataque/hechizo, o víctima al destruirse. */
  readonly cardId?: string;
  /** Conserva el material de la víctima aunque ya no esté en el tablero. */
  readonly targetCardId?: string;
  /** Vida al abrir el duelo, antes de reproducir sus impactos. */
  readonly statusTurns?: number;
  readonly piercing?: true;
  readonly openingHealth?: { readonly attacker: number; readonly defender: number };
  /** Ataque de cada bando al abrir el choque, con todo lo que daba la mesa en ese momento. */
  readonly openingAttack?: { readonly attacker: number; readonly defender?: number };
  readonly renacerBonus?: number;
  readonly retaliation?: true;
  readonly attackAbility?: 'desafio';
  readonly spellPayment?: { readonly offering: number; readonly judged: boolean };
  readonly sparkFace?: 'cara' | 'cruz';
  readonly spellTide?: 'high' | 'low';
  /** Vida de la pieza inmediatamente antes y después del impacto. */
  readonly pieceHealth?: { readonly before: number; readonly after: number };
  /**
   * La presentación no debe adivinar la facción por palabras inglesas del
   * effectId: los impactos genéricos se comparten entre cartas muy distintas.
   */
  readonly faction?: FactionId;
  /**
   * Marca el evento que abre la jugada de una carta o poder que merece
   * presentarse en grande. La interfaz no puede deducirlo: hay muchos 'spell'
   * secundarios (escrutinio, Canto, botín) que no son una carta lanzada.
   */
  readonly cast?: { readonly kind: 'spell' | 'structure' | 'power'; readonly sourceId: string };
  readonly durationMs: number;
}

export type BoardLayoutId = 'standard' | 'corsair-harbor' | 'dwarven-gate' | 'mycelium-crossroads'
  | 'centaur-steppe' | 'minotaur-maze' | 'orc-bastion' | 'colossus-valley';

/** Recuerdo local de la IA; nunca contiene cartas de la mano ni del mazo. */
export interface AiMemory {
  /** Veces que cada carta del jugador fue decisiva en una derrota de la IA. */
  readonly feared?: Readonly<Record<string, number>>;
  /** Parte de sus ataques que el jugador dirige al Nexo, de 0 a 1. */
  readonly rush?: number;
}

export interface MatchState {
  /** Variante local: seis criaturas y comandante con Vida compartida. */
  readonly commanderTrial?: true;
  /** Reglas opcionales con las que se creó la partida; sin ellas, el juego de siempre. */
  readonly rules?: readonly OptionalRuleId[];
  readonly ambient?: AmbientId;
  readonly highGround?: readonly Position[];
  /** Dominio del centro: puntos de cada bando. */
  readonly centerPoints?: Readonly<Record<PlayerId, number>>;
  /** Partida de prueba retomada desde este turno (G20): no se anota ni da premios. */
  readonly practiceTurn?: number;
  /**
   * Partida pactada fuera de los ajustes: la revancha con los mazos cambiados o
   * una de la serie. Sin esta marca, «Jugar» la vería distinta de lo elegido y la tiraría.
   */
  readonly arranged?: string;
  /** Quién se rindió con honor; sin él, la partida acabó jugándose. */
  readonly concededBy?: PlayerId;
  /** Forma del campo: se conserva en guardados y en la partida compartida. */
  readonly boardLayout?: BoardLayoutId;
  /** Aportación acumulada de cada ejemplar de carta. Viaja con el estado en partidas online. */
  readonly contributions?: Readonly<Record<string, CardContribution>>;
  /** Presagio compartido; el dueño determina qué Nidos eclosionan al caer. */
  readonly extinction?: { readonly owner: PlayerId; readonly remaining: number; readonly sourceId?: string };
  readonly gates?: readonly GateState[];
  /** Marcas temporales: cada una caduca al comenzar el siguiente turno de su creador. */
  readonly mist?: readonly { readonly position: Position; readonly creator: PlayerId }[];
  /** Mejora 24: carácter elegido para la IA en «Jugar»; sin él, el de su facción. */
  readonly aiPersonality?: 'aggressive' | 'guarded' | 'opportunist';
  /** Lo que la IA recuerda de partidas anteriores contra este jugador (solo en su equipo). */
  readonly aiMemory?: AiMemory;
  /** Restos de unidades destruidas; no bloquean la casilla. */
  readonly spoils?: readonly Position[];
  readonly pendingDecisions?: readonly BoardDecision[];
  /** Fin de turno ya cobrado, a la espera de una elección suya (escrutar, descartar): al resolverla, el turno pasa solo. */
  readonly endingTurn?: true;
  readonly pendingSpark?: { readonly owner: PlayerId; readonly cardInstanceId: string; readonly position?: Position; readonly offering: boolean; readonly faces: readonly ('cara' | 'cruz')[] };
  readonly seed: number;
  /** Estado aleatorio de Chispa; la semilla original sigue identificando la partida. */
  readonly sparkRandomState?: number;
  readonly combatRandomState?: number;
  readonly nextId: number;
  readonly activePlayer: PlayerId;
  readonly turn: number;
  readonly phase: TurnPhase;
  readonly players: Readonly<Record<PlayerId, PlayerState>>;
  readonly board: readonly BoardPiece[];
  readonly tileEffects: readonly TileEffect[];
  /** Terreno fijo de la partida: se reparte al crearla y no cambia. */
  readonly terrain: readonly TerrainTile[];
  readonly animations: readonly AnimationEvent[];
  readonly winner?: PlayerId;
  readonly startedAtTurn: number;
  /** Jade — el Mandato Celestial: un único favor que está en poder de un jugador, o de ninguno. */
  readonly mandate?: PlayerId;
  /** Contracorriente de Brum: el ciclo de las mareas va una ronda adelantado. */
  readonly tideShift?: 1;
  /** Canto: piezas retiradas sin morir, pendientes del final del turno indicado. */
  readonly sunkenUnits?: readonly SunkenUnit[];
}

export interface CardContribution {
  readonly instanceId: string;
  readonly cardId: string;
  readonly owner: PlayerId;
  readonly damage: number;
  readonly kills: number;
  /** Vida efectiva ganada por el Nexo o por piezas propias ya desplegadas. */
  readonly lifeGained: number;
  /** Ataque y Escudo concedidos a otras piezas propias. */
  readonly support: number;
}

export interface SunkenUnit {
  readonly permanentHealthPenalty?: number;
  readonly instanceId: string;
  readonly cardId: string;
  readonly owner: PlayerId;
  readonly origin: Position;
  readonly returnTurn: number;
  readonly cantoDelayApplied?: boolean;
  readonly renacerSpent?: boolean;
  readonly metamorphosed?: boolean;
  readonly firstAttackHealUsed?: boolean;
}

export type SpellTarget =
  | { readonly kind: 'piece'; readonly pieceId: string }
  | { readonly kind: 'nexus'; readonly playerId: PlayerId }
  | { readonly kind: 'none' };

export type GameAction =
  | { readonly type: 'deploy-commander'; readonly playerId: PlayerId; readonly position: Position }
  | { readonly type: 'return-commander'; readonly playerId: PlayerId }
  | { readonly type: 'resolve-choice'; readonly playerId: PlayerId; readonly decisionId: string; readonly pieceId?: string; readonly to?: Position; readonly axis?: 'row' | 'column'; readonly index?: number; readonly skip?: boolean;
    /** Escrutar: las que se quedan arriba, en el orden en que se robarán, y las que van al fondo. */
    readonly order?: readonly string[]; readonly bottom?: readonly string[] }
  | { readonly type: 'choose-spark'; readonly playerId: PlayerId; readonly face: 'cara' | 'cruz'; readonly target?: SpellTarget }
  | { readonly type: 'draw'; readonly playerId?: PlayerId }
  | { readonly type: 'play-resource'; readonly playerId: PlayerId; readonly cardInstanceId: string }
  | {
      readonly type: 'play-card';
      readonly playerId: PlayerId;
      readonly cardInstanceId: string;
      readonly position?: Position;
      readonly target?: SpellTarget;
      /**
       * Duna — Ofrenda: pagar Vida del propio Nexo para obtener el efecto
       * mejorado de la carta. Es una decisión del jugador, así que viaja en la
       * acción y no en la definición de la carta.
       */
      readonly offering?: boolean;
      /** Quinto Sol — Sacrificio: a quién se entrega para pagarlo. Sin elegir, la unidad propia con menos Vida. */
      readonly sacrificeId?: string;
    }
  | { readonly type: 'move'; readonly playerId: PlayerId; readonly pieceId: string; readonly to: Position }
  | {
      readonly type: 'attack-piece';
      readonly playerId: PlayerId;
      readonly attackerId: string;
      readonly defenderId: string;
    }
  | { readonly type: 'break-obstacle'; readonly playerId: PlayerId; readonly attackerId: string; readonly position: Position }
  | { readonly type: 'toggle-gate'; readonly playerId: PlayerId; readonly gateId: string }
  | { readonly type: 'devour-ally'; readonly playerId: PlayerId; readonly attackerId: string; readonly targetId: string }
  | { readonly type: 'attack-nexus'; readonly playerId: PlayerId; readonly attackerId: string }
  | {
      readonly type: 'commander-power';
      readonly playerId: PlayerId;
      /** Unidad señalada, si el poder la pide. */
      readonly target?: SpellTarget;
    }
  | { readonly type: 'prepare-reaction'; readonly playerId: PlayerId; readonly cardInstanceId: string }
  | { readonly type: 'build-terrain'; readonly playerId: PlayerId; readonly kind: 'cover' | 'rubble'; readonly position: Position }
  | { readonly type: 'ascend'; readonly playerId: PlayerId; readonly ascension: AscensionId }
  | { readonly type: 'end-turn'; readonly playerId: PlayerId };

export interface ActionResult {
  readonly ok: boolean;
  readonly state: MatchState;
  readonly error?: GameError;
}

export interface BoardDecision {
  readonly id: string;
  readonly owner: PlayerId;
  readonly sourceCardId: string;
  readonly kind: 'formation' | 'move' | 'sink' | 'line' | 'gate' | 'mycelium' | 'mycelium-power' | 'mist' | 'ally' | 'enemy' | 'spoils' | 'deploy' | 'scry' | 'discard';
  readonly remaining: number;
  readonly chosenIds: readonly string[];
  readonly optional: boolean;
  readonly distance?: number;
  readonly anchor?: Position;
  readonly adjacent?: boolean;
  readonly amount?: number;
  readonly enemiesOnly?: boolean;
  readonly unitsOnly?: boolean;
  readonly rowsOnly?: boolean;
  readonly onlyPieceId?: string;
  readonly reason?: 'centaur-retreat' | 'mycelium-heal' | 'mycelium-buff' | 'mycelium-attack' | 'mycelium-move' | 'mycelium-repair' | 'mycelium-link' | 'ally-attack' | 'ally-heal' | 'ally-mist' | 'ally-shift' | 'ally-shield' | 'ally-move' | 'ally-buff' | 'orc-buff' | 'tower-strike' | 'dwarf-safe-path' | 'corsair-escape' | 'corsair-boarding' | 'corsair-leave-mist' | 'colosos-migration' | 'colosos-stampede'
    | 'oath' | 'solemn-oath' | 'guard-swap' | 'enemy-destroy' | 'enemy-silence' | 'enemy-pick-lock' | 'enemy-stun' | 'enemy-freeze' | 'enemy-damage' | 'ambush' | 'champion-call' | 'hatchling-health' | 'law-prey' | 'ally-cleanse' | 'ally-petardazo' | 'pile-return'
    // Segundos comandantes (`secondCommanders.ts`).
    | 'escorted-move' | 'gate-exit' | 'frost-anchor' | 'swap-first' | 'swap-second' | 'clay-bull' | 'eclipse' | 'evacuate' | 'names' | 'beast-call' | 'open-cell' | 'shoreless' | 'deep-root';
  /** Pieza propia que actúa en la elección: la que jura o la que cambia de sitio. */
  readonly actorPieceId?: string;
  /** Pieza que no puede elegirse (la que provoca la elección, cuando dice «otra»). */
  readonly excludePieceId?: string;
  /** Piezas entre las que se elige (decisión `enemy`) o cartas que pueden salir a la mesa (`deploy`; con `pile-return`, del descarte). */
  readonly candidateIds?: readonly string[];
  readonly networkSourceId?: string;
  /** Escrutar: cartas que se roban después de ordenar («escruta 2 y roba 1»). */
  readonly thenDraw?: number;
}

export type GameErrorCode =
  | 'game-finished'
  | 'wrong-turn'
  | 'wrong-phase'
  | 'card-not-found'
  | 'invalid-card-type'
  | 'resource-already-played'
  | 'insufficient-mana'
  | 'position-required'
  | 'target-required'
  | 'out-of-bounds'
  | 'occupied'
  | 'piece-not-found'
  | 'not-owner'
  | 'cannot-move'
  | 'cannot-attack'
  | 'out-of-range'
  | 'blocked-line';

export interface GameError {
  readonly code: GameErrorCode;
  readonly message: string;
}

export interface DeckValidationIssue {
  readonly code:
    | 'wrong-size'
    | 'wrong-mana-count'
    | 'unknown-card'
    | 'wrong-faction'
    | 'too-many-allies'
    | 'too-many-copies'
    | 'too-many-unique'
    | 'unknown-commander'
    | 'wrong-commander-faction';
  readonly message: string;
  readonly cardId?: string;
}

export interface DeckValidationResult {
  readonly valid: boolean;
  readonly issues: readonly DeckValidationIssue[];
  readonly totalCards: number;
  readonly manaCards: number;
  readonly nonManaCards: number;
}

export interface PaymentPlan {
  readonly payable: boolean;
  readonly resourceIds: readonly string[];
  readonly missingGeneric: number;
  readonly missingColored: Readonly<Partial<Record<FactionId, number>>>;
}
