import { useState, type CSSProperties, type ReactNode } from 'react';
import { FACTION_BY_ID } from '../game/factions';
import type { FactionId } from '../game/types';
import { withBase } from '../utils/assets';
import styles from './FactionSigil.module.css';

export const FACTION_LABELS: Readonly<Record<FactionId, string>> = {
  fury: 'Furia',
  arcane: 'Arcano',
  nature: 'Naturaleza',
  order: 'Orden',
  shadow: 'Sombra',
  void: 'Vacío',
  duna: 'Duna',
  fimbul: 'Fimbul',
  samsara: 'Samsara',
  jade: 'Jade',
  olimpo: 'Olimpo',
  sol: 'Quinto Sol',
  bestiario: 'Bestiario',
  plaga: 'Plaga',
  marea: 'Marea',
  forja: 'Forja',
  corsarios: 'Corsarios de la Niebla',
  hongos: 'Pueblo de los Hongos',
  enanos: 'Enanos de las Puertas',
  centauros: 'Centauros de las Llanuras',
  minotauros: 'Reyes Minotauro',
  colosos: 'La Era de los Colosos',
  orcos: 'Horda de Ceniza',
  goblins: 'Goblins', tercios: 'Tercios', kalevala: 'Kalevala',
  alba: 'Campeones del Alba', grillete: 'Proscritos del Grillete',
};

/**
 * Respaldo vectorial si falla la carga de un sigilo ilustrado.
 */
const CUSTOM_GLYPHS: Partial<Record<FactionId, (color: string) => ReactNode>> = {
  colosos: (color) => <g stroke={color} strokeWidth="4" fill="none"><path d="M32 5 C8 8 8 47 32 57 C56 47 56 8 32 5Z"/><path d="M21 39 Q31 25 43 39 M24 18 L40 18 M32 9 V19"/></g>,
  orcos: (color) => <g fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"><path d="M10 15 L23 21 L32 10 L41 21 L54 15 L49 45 L32 57 L15 45 Z"/><path d="M17 33 L28 39 M47 33 L36 39 M25 49 L32 45 L39 49"/></g>,
  corsarios: (color) => <g fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"><path d="M32 7 V55 M13 24 Q32 10 51 24 M17 24 L20 43 Q32 52 44 43 L47 24 M8 54 Q20 47 32 54 Q44 47 56 54"/><circle cx="32" cy="26" r="5"/></g>,
  hongos: (color) => <g fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"><path d="M7 31 Q10 8 32 8 Q54 8 57 31 Q46 39 32 31 Q18 39 7 31 Z M27 33 V53 M37 33 V53 M19 55 Q32 48 45 55"/><circle cx="21" cy="22" r="2" fill={color}/><circle cx="42" cy="20" r="2" fill={color}/></g>,
  enanos: (color) => <g fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"><path d="M8 54 V19 L32 7 L56 19 V54 H8 Z M22 54 V30 H42 V54 M18 23 L32 16 L46 23"/><path d="M32 33 V50"/></g>,
  centauros: (color) => <g fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"><path d="M12 51 Q24 36 43 37 L54 28 M17 41 L13 27 L23 32 M28 39 L30 20 M30 20 L24 10 M30 20 L40 12 M40 12 L36 10 M40 12 L37 17"/><path d="M8 56 H56"/></g>,
  minotauros: (color) => <g fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"><path d="M14 14 Q9 31 23 28 L23 45 L32 56 L41 45 L41 28 Q55 31 50 14 M23 28 L32 22 L41 28 M27 39 H37"/><path d="M32 22 V8"/></g>,
  goblins: (color) => <><path d="M20 26 H44 L49 49 Q32 61 15 49 Z" fill="none" stroke={color} strokeWidth="4" /><path d="M31 26 Q24 10 42 11 M44 5 L46 12 L54 14 L46 17 L44 24 L41 17 L34 14 L41 12 Z" fill="none" stroke={color} strokeWidth="3" /></>,
  tercios: (color) => <g stroke={color} strokeWidth="4" fill="none"><path d="M15 55 L44 10 M49 55 L20 10 M32 55 V8" /><path d="M39 12 L48 6 L47 18 M16 18 L16 6 L25 12 M26 14 L32 5 L38 14" /></g>,
  kalevala: (color) => <g stroke={color} strokeWidth="4" fill="none"><path d="M16 52 V13 Q32 25 48 13 V52 M16 27 Q32 40 48 27 M16 40 Q32 53 48 40" /><path d="M32 10 V56" /></g>,
  alba: (color) => <g stroke={color} strokeWidth="3.5" fill="none"><circle cx="32" cy="32" r="14" /><path d="M32 8 V56 M10 38 Q22 30 32 42 Q42 30 54 38" /></g>,
  grillete: (color) => <g stroke={color} strokeWidth="4" fill="none" strokeLinecap="round"><path d="M22 22 C12 22 12 42 22 42 H30 M42 22 C52 22 52 42 42 42 H34" /><path d="M16 50 L48 14" /></g>,
  // Fimbul: el hacha del Desafío.
  fimbul: (color) => (
    <>
      <line x1="24" y1="9" x2="24" y2="55" stroke={color} strokeWidth="4" strokeLinecap="round" />
      <path d="M24 11 C41 6 56 15 51 28 C46 39 31 37 24 27 Z" fill={color} />
    </>
  ),
  // Samsara: la rueda que gira, ocho radios.
  samsara: (color) => (
    <>
      <circle cx="32" cy="32" r="22" fill="none" stroke={color} strokeWidth="4" />
      <circle cx="32" cy="32" r="6" fill={color} />
      <g stroke={color} strokeWidth="3" strokeLinecap="round">
        <line x1="32" y1="6" x2="32" y2="18" />
        <line x1="32" y1="46" x2="32" y2="58" />
        <line x1="6" y1="32" x2="18" y2="32" />
        <line x1="46" y1="32" x2="58" y2="32" />
        <line x1="14.3" y1="14.3" x2="22.4" y2="22.4" />
        <line x1="41.6" y1="41.6" x2="49.7" y2="49.7" />
        <line x1="49.7" y1="14.3" x2="41.6" y2="22.4" />
        <line x1="22.4" y1="41.6" x2="14.3" y2="49.7" />
      </g>
    </>
  ),
  // Jade: el disco bi, jade tallado con un vacío circular en el centro.
  jade: (color) => (
    <circle cx="32" cy="32" r="21" fill="none" stroke={color} strokeWidth="11" />
  ),
  // Olimpo: el rayo.
  olimpo: (color) => <path d="M35 4 L14 36 H28 L23 60 L52 26 H36 Z" fill={color} />,
  // Quinto Sol: el disco solar con sus rayos.
  sol: (color) => (
    <>
      <circle cx="32" cy="32" r="14" fill={color} />
      <g stroke={color} strokeWidth="4" strokeLinecap="round">
        <line x1="32" y1="4" x2="32" y2="14" />
        <line x1="32" y1="50" x2="32" y2="60" />
        <line x1="4" y1="32" x2="14" y2="32" />
        <line x1="50" y1="32" x2="60" y2="32" />
        <line x1="11.5" y1="11.5" x2="18.6" y2="18.6" />
        <line x1="45.4" y1="45.4" x2="52.5" y2="52.5" />
        <line x1="52.5" y1="11.5" x2="45.4" y2="18.6" />
        <line x1="18.6" y1="45.4" x2="11.5" y2="52.5" />
      </g>
    </>
  ),
  // Bestiario: tres zarpazos.
  bestiario: (color) => (
    <g stroke={color} strokeWidth="6" strokeLinecap="round" fill="none">
      <path d="M14 10 L22 54" />
      <path d="M28 8 L34 56" />
      <path d="M42 10 L50 54" />
    </g>
  ),
  // Plaga: la máscara de pico de peste.
  plaga: (color) => (
    <>
      <path d="M32 8 C19 12 12 26 19 39 C23 47 29 51 32 55 C35 51 41 47 45 39 C52 26 45 12 32 8 Z" fill={color} />
      <circle cx="32" cy="27" r="4.5" fill="#1a1710" />
    </>
  ),
  // Marea: tres olas encajadas, la de arriba rompiendo. Sin relleno, porque el
  // agua se lee por la línea del oleaje y no por la silueta.
  marea: (color) => (
    <g fill="none" stroke={color} strokeWidth="4.5" strokeLinecap="round">
      <path d="M10 22 C18 14 24 30 32 22 C40 14 46 30 54 22" />
      <path d="M10 34 C18 26 24 42 32 34 C40 26 46 42 54 34" />
      <path d="M10 46 C18 38 24 54 32 46 C40 38 46 54 54 46" />
    </g>
  ),
  // Forja: un engranaje. Los ocho dientes van como rectángulos girados desde
  // el centro, que es más barato y más limpio que dibujar el perfil dentado.
  forja: (color) => (
    <>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
        <rect
          key={index}
          x="29"
          y="6"
          width="6"
          height="11"
          fill={color}
          transform={`rotate(${index * 45} 32 32)`}
        />
      ))}
      <circle cx="32" cy="32" r="17" fill={color} />
      <circle cx="32" cy="32" r="7" fill="#1a1512" />
    </>
  ),
};

export interface FactionSigilProps {
  readonly faction: FactionId;
  readonly size?: 'small' | 'medium' | 'large';
  readonly decorative?: boolean;
  readonly className?: string;
  readonly title?: string;
}

function SigilArtwork({ faction }: { readonly faction: FactionId }) {
  const [imageFailed, setImageFailed] = useState(false);
  const glyph = CUSTOM_GLYPHS[faction];
  return imageFailed && glyph ? (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      {glyph(FACTION_BY_ID[faction].accentColor)}
    </svg>
  ) : (
    <img src={withBase(`/assets/factions/sigil-${faction}.webp`)} alt="" aria-hidden="true"
      onError={() => setImageFailed(true)} />
  );
}

export function FactionSigil({
  faction,
  size = 'medium',
  decorative = false,
  className,
  title,
}: FactionSigilProps) {
  const label = title ?? `Símbolo de ${FACTION_LABELS[faction]}`;
  const classes = [styles.sigil, styles[size], styles[faction], className].filter(Boolean).join(' ');
  const relief = ['forja', 'marea', 'bestiario', 'plaga', 'sol', 'goblins', 'tercios', 'kalevala',
    'orcos', 'corsarios', 'hongos', 'enanos', 'centauros', 'minotauros', 'colosos'].includes(faction);
  return (
    <span
      className={classes}
      data-relief={relief || undefined}
      style={{ '--sigil-color': FACTION_BY_ID[faction].accentColor } as CSSProperties}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : label}
    >
      {/* Un fallo pertenece a la imagen, no al hueco de interfaz: al cambiar
          de facción debe intentarse su ilustración en lugar de heredar el SVG. */}
      <SigilArtwork key={faction} faction={faction} />
    </span>
  );
}
