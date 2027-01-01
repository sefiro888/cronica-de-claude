import { useId, useMemo } from 'react';

import styles from './GlossaryText.module.css';
import { FAMILY_LABELS, KeywordGlyph, keywordIdentity, keywordStyle } from './keywordIdentity';
import { NAMED_ABILITIES } from '../game/namedAbilities';

export interface GlossaryEntry {
  readonly id: string;
  readonly terms: readonly string[];
  readonly label: string;
  readonly definition: string;
}

export const CARD_GLOSSARY: readonly GlossaryEntry[] = [
  { id: 'deseo', terms: ['Deseos', 'Deseo'], label: 'Deseo', definition: 'Genios dispone de tres Deseos por partida. Gastan uno las cartas que lo dicen expresamente, además de su coste de Esencia. Algunos contratos y poderes recuperan los gastados, sin superar tres; cambiar de turno no los repone.' },
  { id: 'transformacion', terms: ['Transformación', 'forma bestial'], label: 'Transformación', definition: 'Al comienzo de tu turno, una unidad con esta habilidad adopta su forma bestial si su Vida actual es la mitad de su Vida máxima o menos; por encima vuelve humana. Cambia su perfil y su ilustración, conservando heridas, bonos y acciones gastadas. Algunos hechizos adelantan el cambio hasta la siguiente comprobación. Los lobos permanentes nunca cambian.' },
  {
    id: 'esencia',
    terms: ['Esencia Carmesí', 'Esencia Celeste', 'Esencia'],
    label: 'Esencia',
    definition: 'La energía de las runas quebradas. Cada fuente produce 1 de Esencia de su variante por turno; los costes de color solo se pagan con su variante.',
  },
  {
    id: 'ofrenda',
    terms: ['Ofrenda'],
    label: 'Ofrenda',
    definition: 'Duna. Al jugar la carta puedes pagar esa cantidad de Vida de tu propio Nexo para obtener el efecto mejorado. Es opcional: si no te queda Vida suficiente, la carta se juega sin ella.',
  },
  {
    id: 'juicio',
    terms: ['Juicio'],
    label: 'Juicio',
    definition: 'Duna. Si tu Nexo tiene MENOS Vida que el del rival, la carta hace además lo que dice tras «Juicio». Ir empatado no basta: hay que ir por detrás.',
  },
  {
    id: 'desafio',
    terms: ['Desafío'],
    label: 'Desafío',
    definition: 'Fimbul. Se activa en combate cuerpo a cuerpo cuando la defensora iguala o supera el Ataque de la atacante: la atacante gana el efecto extra que diga la carta.',
  },
  {
    id: 'furor',
    terms: ['Furor'],
    label: 'Furor',
    definition: 'Fimbul. Se activa mientras a la unidad le falte la mitad o más de su Vida máxima: cuanto peor está, más fuerte pega o más efecto extra gana.',
  },
  {
    id: 'renacer',
    terms: ['Renacer'],
    label: 'Renacer',
    definition: 'Samsara. Al ser destruida, la unidad vuelve a la mano de su dueño con una mejora permanente de Ataque/Vida. Solo ocurre una vez por copia.',
  },
  {
    id: 'avatar',
    terms: ['Avatar'],
    label: 'Avatar',
    definition: 'Samsara. Se activa al entrar en juego si ya murió alguna unidad tuya ese mismo turno: la carta entra con un efecto extra.',
  },
  {
    id: 'mandato',
    terms: ['Mandato Celestial', 'Mandato'],
    label: 'Mandato Celestial',
    definition: 'Jade. Un favor único que solo tiene un dueño a la vez, en cualquiera de los dos bandos. Mientras lo conserves, tus cartas con «Mandato» dan su efecto extra; el rival puede arrebatártelo.',
  },
  {
    id: 'hybris',
    terms: ['Hybris'],
    label: 'Hybris',
    definition: 'Olimpo. Contador propio que sube cada vez que dañas al Nexo enemigo. A partir de cierto umbral desbloquea efectos más fuertes en tus cartas — y también te hace más frágil.',
  },
  {
    id: 'metamorfosis',
    terms: ['Metamorfosis'],
    label: 'Metamorfosis',
    definition: 'Olimpo. Transformación permanente que la carta gana al cumplir su condición (sobrevivir herida, tu Hybris llega a un umbral…). No se puede deshacer.',
  },
  {
    id: 'sacrificio-sol',
    terms: ['Sacrificio', 'Sacrificios'],
    label: 'Sacrificio',
    definition: 'Quinto Sol. Además de Esencia, la carta pide una unidad tuya, y eliges tú cuál: púlsala en el tablero antes de jugarla. Sin unidades no se puede jugar. Cada Sacrificio suma a tu Cuenta del Sol.',
  },
  {
    id: 'cuenta-del-sol',
    terms: ['Cuenta del Sol'],
    label: 'Cuenta del Sol',
    definition: 'Quinto Sol. Contador propio que sube con cada Sacrificio y no baja. Varias cartas de la facción rinden más cuanto más alta esté.',
  },
  {
    id: 'contagio',
    terms: ['Contagio', 'Infectada', 'Infectadas', 'Infecta'],
    label: 'Contagio / Infectada',
    definition: 'Plaga. Marca a una pieza enemiga como Infectada: pierde 1 de Vida al final de CADA turno, y si muere estando así no va al cementerio de su dueño — se convierte en un Zombi Contagiado bajo quien la infectó.',
  },
  {
    id: 'horda',
    terms: ['Horda'],
    label: 'Horda',
    definition: 'Plaga. Se hace más fuerte cuantas más unidades propias con Horda tengas en el tablero (incluidos los Zombis Contagiados) — en combate o de forma permanente al entrar, según la carta.',
  },
  {
    id: 'ruinas',
    terms: ['Ruinas', 'Escombros'],
    label: 'Ruinas',
    definition: 'Casillas cubiertas de escombros. No se pueden pisar ni sobrevolar, y cortan la línea de tiro de los ataques a distancia.',
  },
  {
    id: 'cobertura',
    terms: ['Cobertura'],
    label: 'Cobertura',
    definition: 'Casillas con parapeto. La unidad que está encima recibe 1 punto menos de daño de los ataques a distancia (el cuerpo a cuerpo la ignora).',
  },
  {
    id: 'agotar',
    terms: ['Agota', 'Agotar', 'Agotada', 'Agotado', 'Agotadas', 'Agotados'],
    label: 'Agotar',
    definition: 'Gira o marca una fuente como usada. No volverá a generar Esencia hasta que se restaure.',
  },
  {
    id: 'impulso',
    terms: ['Impulso'],
    label: 'Impulso',
    definition: 'Esta unidad puede moverse durante el mismo turno en que entra en juego.',
  },
  {
    id: 'congelar',
    terms: ['Congela', 'Congelada', 'Congelado', 'Congeladas', 'Congelados'],
    label: 'Congelar',
    definition: 'Una carta congelada no puede moverse ni atacar mientras dure el efecto.',
  },
  {
    id: 'perforar',
    terms: ['Perforar', 'Perfora'],
    label: 'Perforar',
    definition: 'Si esta unidad destruye a la defensora, el daño que sobra golpea directamente al Nexo enemigo.',
  },
  {
    id: 'drenar',
    terms: ['Drenar', 'drena', 'drenan', 'drenado'],
    label: 'Drenar',
    definition: 'Quita esa Vida al Nexo rival y se la suma al tuyo. Para quien la pierde cuenta como daño a su Nexo.',
  },
  {
    id: 'vinculo-vital',
    terms: ['Vínculo vital'],
    label: 'Vínculo vital',
    definition: 'Cada vez que esta unidad reparte daño en combate, tu Nexo recupera esa misma cantidad de Vida (sin pasar de su máximo).',
  },
  {
    id: 'aturdir',
    terms: ['Aturdir', 'Aturde', 'Aturdida', 'Aturdido'],
    label: 'Aturdir',
    definition: 'La unidad golpeada no podrá atacar en su próximo turno, aunque sí moverse. A diferencia de Congelar, no le impide desplazarse.',
  },
  {
    id: 'abrasar',
    terms: ['Abrasa', 'Abrasada', 'Abrasado', 'Abrasadas', 'Abrasados'],
    label: 'Abrasada',
    definition: 'La casilla conserva un efecto de fuego temporal que puede dañar o alterar lo que la ocupa.',
  },
  {
    id: 'adyacencia',
    terms: ['Adyacente', 'Adyacentes'],
    label: 'Adyacente',
    definition: 'Una casilla situada inmediatamente arriba, abajo, a la izquierda o a la derecha.',
  },
  {
    id: 'alcance',
    terms: ['Alcance'],
    label: 'Alcance',
    definition: 'Distancia máxima, medida en casillas, desde la que una unidad puede atacar.',
  },
  {
    id: 'guardia',
    terms: ['Guardia'],
    label: 'Guardia',
    definition: 'Si una unidad enemiga está junto a uno o más Guardias, solo puede atacar a uno de ellos. Las unidades incorpóreas pueden ignorar esta restricción.',
  },
  {
    id: 'volador',
    terms: ['Volador', 'Voladora', 'Vuelo'],
    label: 'Volador',
    definition: 'Al moverse pasa por encima de unidades, estructuras y puertas: solo cuenta la distancia. No puede posarse en una casilla ocupada ni sobre Ruinas.',
  },
  {
    id: 'escudo',
    terms: ['Escudo', 'Escudos'],
    label: 'Escudo',
    definition: 'Protección temporal que absorbe daño antes de afectar a la vida o resistencia.',
  },
  {
    id: 'unica',
    terms: ['Única', 'Único'],
    label: 'Única',
    definition: 'Solo puede incluirse una copia de esta carta en un mazo.',
  },
  {
    id: 'robar',
    terms: ['Roba', 'Robar', 'Robes'],
    label: 'Robar',
    definition: 'Mueve la primera carta del mazo a la mano de su propietario.',
  },
  {
    id: 'descartar',
    terms: ['Descarta', 'Descartar', 'Descartes'],
    label: 'Descartar',
    definition: 'Mueve una carta de la mano al descarte sin jugarla. Si descartas tú, eliges cuál; si te obliga el rival, cae la que lleva más tiempo en tu mano.',
  },
  {
    id: 'golpe-veloz',
    terms: ['Golpe veloz', 'Golpe Veloz'],
    label: 'Golpe veloz',
    definition: 'Puede atacar el mismo turno en que entra en juego, sin esperar a tu siguiente turno.',
  },
  {
    id: 'petardazo',
    terms: ['Petardazo'],
    label: 'Petardazo',
    definition: 'Goblins. Cuando la unidad es destruida, inflige 2 de daño a todas las unidades adyacentes, incluidas las tuyas. Si la carta indica otra cifra, usa esa.',
  },
  {
    id: 'chispa',
    terms: ['Chispa', 'Chispas'],
    label: 'Chispa',
    definition: 'Goblins. Al jugar la carta se lanza una moneda: a cara obtienes un efecto y a cruz el otro. Las dos caras sirven para algo.',
  },
  {
    id: 'formacion',
    terms: ['Formación'],
    label: 'Formación',
    definition: 'Tercios. Mientras la unidad tenga dos o más unidades aliadas adyacentes, gana +1 de Ataque y +2 de Vida.',
  },
  {
    id: 'descarga',
    terms: ['Descarga'],
    label: 'Descarga',
    definition: 'Tercios. Si hay una unidad aliada entre esta unidad y su objetivo, el ataque inflige 2 de daño adicional.',
  },
  {
    id: 'canto',
    terms: ['Canto', 'Hunde', 'Hundir', 'Hundida', 'Hundido'],
    label: 'Canto',
    definition: 'Kalevala. No destruye: hunde. La unidad sale del tablero y vuelve al final del siguiente turno de su dueño, en la misma casilla si está libre y con sus estadísticas base.',
  },
  {
    id: 'gesta',
    terms: ['Gesta', 'Gestas'],
    label: 'Gesta',
    definition: 'Alba. Un Campeón gana 1 Gesta al destruir una unidad enemiga si sale vivo del choque, al dañar el Nexo rival o al aguantar un golpe por Juramento: como mucho una por turno. Cada Gesta le cura 1 de Vida, y con 3 se convierte en Leyenda.',
  },
  {
    id: 'leyenda',
    terms: ['Leyenda'],
    label: 'Leyenda',
    definition: 'Alba. Lo que llega a ser un Campeón al reunir 3 Gestas: gana +2/+2 para siempre y despierta el texto que sigue a esa palabra en su carta.',
  },
  {
    id: 'juramento',
    terms: ['Juramento', 'jure proteger', 'jura proteger', 'jurada'],
    label: 'Juramento',
    definition: 'Alba. Al entrar, un Campeón puede jurar proteger a una aliada adyacente. Mientras sigan juntas, los golpes contra ella los recibe él; si se separan, se rompe. Quien está bajo protección no puede cambiar de bando.',
  },
  {
    id: 'infamia',
    terms: ['Infamia'],
    label: 'Infamia',
    definition: 'Grillete. Contador de 0 a 9. Sube 1 al destruir a una enemiga que ya estaba herida y 1 (una vez por turno) al dañar el Nexo rival con una Proscrita. Desde 6 tu cabeza tiene precio: el rival roba 1 carta por la primera unidad tuya que cae cada turno.',
  },
  {
    id: 'desercion',
    terms: ['Deserción', 'deserta'],
    label: 'Deserción',
    definition: 'Grillete. Al final de tu turno, una unidad enemiga herida, de coste 4 o menos y rodeada por dos Proscritas tuyas se pasa a tu bando. Conserva sus heridas, pierde su texto y no actúa hasta tu próximo turno.',
  },
  {
    id: 'niebla',
    terms: ['Niebla'],
    label: 'Niebla',
    definition: 'Corsarios. Marca una casilla hasta el comienzo del siguiente turno de quien la creó. La unidad que está dentro, sea de quien sea, recibe 1 menos de daño de los ataques hechos desde dos o más casillas.',
  },
  {
    id: 'saqueo',
    terms: ['Saqueo'],
    label: 'Saqueo',
    definition: 'Corsarios. El efecto que sigue a la palabra se activa cuando, en tu turno, una de tus cartas destruye a una unidad enemiga. Cada carta lo hace una vez por turno.',
  },
  {
    id: 'red',
    terms: ['red'],
    label: 'Red',
    definition: 'Hongos. Tus unidades y estructuras de Hongos que se tocan por un lado forman un mismo grupo, por largo que sea. Se rehace cada vez que una pieza entra, se mueve o cae.',
  },
  {
    id: 'puerta',
    terms: ['puerta', 'puertas'],
    label: 'Puerta',
    definition: 'Enanos. Obstáculo que cierra el paso y el tiro a los dos bandos. Su dueño puede abrirla o cerrarla una vez en su turno; una unidad pegada a ella puede gastar su ataque en derribarla. Cada jugador tiene tres como máximo.',
  },
  {
    id: 'en-marcha',
    terms: ['En marcha', 'en marcha'],
    label: 'En marcha',
    definition: 'Centauros. La unidad cumple la condición si se ha movido por sí misma este turno. Que la empujen no cuenta.',
  },
  {
    id: 'retirada',
    terms: ['Retirada'],
    label: 'Retirada',
    definition: 'Centauros. Después de atacar, si sigue viva, puede moverse 1 casilla más, una vez por turno. No recupera el ataque.',
  },
  {
    id: 'carga',
    terms: ['Carga'],
    label: 'Carga',
    definition: 'Minotauros y Bestiario. El efecto vale para el primer ataque del turno si antes la unidad ha avanzado dos o más casillas en línea recta.',
  },
  {
    id: 'rebano',
    terms: ['Rebaño'],
    label: 'Rebaño',
    definition: 'Colosos. +1 de Vida por cada otro Herbívoro aliado adyacente, hasta +2. Se pierde al separarse.',
  },
  {
    id: 'manada',
    terms: ['Manada'],
    label: 'Manada',
    definition: 'Colosos. +1 de Ataque contra una unidad que ya tenga al lado a otro Cazador aliado.',
  },
  {
    id: 'depredar',
    terms: ['Depredar', 'Superdepredador'],
    label: 'Depredar / Superdepredador',
    definition: 'Colosos. Al destruir a una unidad atacando, si sale viva del choque, gana +1/+1 para siempre, hasta tres veces. En lugar de atacar puede devorar a un Herbívoro o una Cría aliados adyacentes y recuperar toda su Vida. Y pasa Hambre: si no ataca en su turno, pierde 1 de Vida.',
  },
  {
    id: 'hambre',
    terms: ['Hambre'],
    label: 'Hambre',
    definition: 'Colosos. Si la unidad no ha atacado este turno, al terminarlo pierde 1 de Vida.',
  },
  {
    id: 'nido',
    terms: ['Nido', 'Nidos', 'Eclosión', 'eclosiona', 'eclosionan'],
    label: 'Nido / Eclosión',
    definition: 'Colosos. Estructura con tantos huevos como diga el número. Al comienzo de cada turno de su dueño se quita uno; con el último nace una Cría en una casilla libre adyacente y vuelta a empezar.',
  },
  {
    id: 'extincion',
    terms: ['La Extinción', 'Extinción'],
    label: 'Extinción',
    definition: 'Colosos. Cuenta atrás a la vista de los dos. Al llegar a cero destruye todas las unidades con 5 o más de Vida, de ambos bandos, y nacen a la vez las Crías de quien la empezó.',
  },
  {
    id: 'despojos',
    terms: ['Despojos'],
    label: 'Despojos',
    definition: 'Orcos. Restos que deja una unidad al caer si hay un comandante de la Horda en la partida. El primer Orco que llega a la casilla los devora y gana +1/+1 para siempre.',
  },
  {
    id: 'trofeos',
    terms: ['Trofeos', 'Trofeo'],
    label: 'Trofeos',
    definition: 'Orcos. Con un comandante de la Horda al frente, ganas 1 por cada unidad destruida, de cualquier bando. Las cartas de la Horda mejoran al llegar a 3, 6 y 10.',
  },
  {
    id: 'ensamblaje',
    terms: ['Ensamblaje'],
    label: 'Ensamblaje',
    definition: 'Forja. Al entrar gana +1/+1 por cada estructura aliada, hasta el número indicado.',
  },
  {
    id: 'marea-fase',
    terms: ['Pleamar', 'Bajamar'],
    label: 'Pleamar / Bajamar',
    definition: 'Marea. Las dos fases del ciclo, que se alternan por rondas: un turno de cada jugador con el agua baja (Bajamar) y el siguiente con el agua alta (Pleamar). Cada texto funciona solo en la suya.',
  },
  {
    id: 'empujar',
    terms: ['Empuja', 'empujar', 'empujado', 'empujada', 'empujadas', 'empujados'],
    label: 'Empujar',
    definition: 'Mueve a una pieza hacia atrás, en dirección a su propio lado. Se detiene ante otra pieza, un obstáculo o el borde del tablero.',
  },
  {
    id: 'runo',
    terms: ['Runo'],
    label: 'Runo',
    definition: 'Kalevala. Contador que sube con cada hechizo lanzado. Cada 3 puntos, todas las unidades de su dueño ganan +1 de Ataque.',
  },
  {
    id: 'silencio',
    terms: ['Silencia', 'Silencio', 'silenciada', 'silenciado', 'silenciadas'],
    label: 'Silencio',
    definition: 'La pieza pierde su texto y sus palabras clave mientras dura el efecto. Conserva su Ataque y su Vida.',
  },
  {
    id: 'escrutar',
    terms: ['Escruta', 'Escrutar'],
    label: 'Escrutar',
    definition: 'Miras ese número de cartas de lo alto de tu mazo. Cada una la dejas arriba, en el orden en que quieras robarlas, o la mandas al fondo.',
  },
  {
    id: 'nexo',
    terms: ['Nexo'],
    label: 'Nexo',
    definition: 'Fuente vital protegida por el comandante. Si su vida llega a cero, su propietario pierde la partida.',
  },
  // Las que se repiten en cartas de varios pueblos: su nombre y su explicación salen de la misma tabla que escribe las cartas.
  ...NAMED_ABILITIES.map(({ id, name, definition }) => ({ id, terms: [name], label: name, definition })),
];

export interface GlossaryTextProps {
  readonly text: string;
  readonly entries?: readonly GlossaryEntry[];
  readonly interactive?: boolean;
  readonly className?: string;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalize = (value: string) => value.toLocaleLowerCase('es-ES');

function buildGlossary(entries: readonly GlossaryEntry[]) {
  const termMap = new Map<string, GlossaryEntry>();
  const terms: string[] = [];
  for (const entry of entries) {
    for (const term of entry.terms) {
      termMap.set(normalize(term), entry);
      terms.push(term);
    }
  }
  terms.sort((left, right) => right.length - left.length);
  const alternatives = terms.map(escapeRegExp).join('|');
  const pattern = alternatives.length > 0
    ? new RegExp(`(?<![\\p{L}\\p{N}])(${alternatives})(?![\\p{L}\\p{N}])`, 'giu')
    : null;
  return { termMap, pattern };
}

export function GlossaryText({
  text,
  entries = CARD_GLOSSARY,
  interactive = true,
  className,
}: GlossaryTextProps) {
  const idPrefix = useId().replace(/:/g, '');
  const glossary = useMemo(() => buildGlossary(entries), [entries]);
  const chunks = glossary.pattern ? text.split(glossary.pattern) : [text];

  if (!interactive) return <span className={className}>{text}</span>;

  return (
    <span className={[styles.glossaryText, className].filter(Boolean).join(' ')}>
      {chunks.map((chunk, index) => {
        const entry = glossary.termMap.get(normalize(chunk));
        if (!entry) return <span key={`${index}-${chunk}`}>{chunk}</span>;
        const tooltipId = `${idPrefix}-${entry.id}-${index}`;
        const identity = keywordIdentity(entry.id);
        return (
          <span
            className={styles.term}
            style={keywordStyle(entry.id)}
            data-family={identity.family}
            role="term"
            tabIndex={0}
            aria-label={`${chunk}: ${entry.definition}`}
            aria-describedby={tooltipId}
            key={`${index}-${chunk}`}
          >
            {chunk}
            <span className={styles.tooltip} id={tooltipId} role="tooltip">
              <strong className={styles.tooltipHead}>
                <KeywordGlyph glyph={identity.glyph} className={styles.tooltipGlyph} />
                {entry.label}
                <em>{FAMILY_LABELS[identity.family]}</em>
              </strong>
              <span>{entry.definition}</span>
            </span>
          </span>
        );
      })}
    </span>
  );
}
