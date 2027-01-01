import { Suspense, lazy, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, MouseEvent, ReactNode } from 'react';

import type { CardDefinition, ManaCost } from '../game/types';
import { CARD_BY_ID } from '../game/cards';
import { lycanDefinition } from '../game/geniosLicantropos';
import { Card, CARD_TYPE_LABELS, formatManaCost } from './Card';
import type { CardStatus, CardStatValues } from './Card';
import { FactionSigil, FACTION_LABELS } from './FactionSigil';
import { CARD_GLOSSARY, GlossaryText } from './GlossaryText';
import { ArtVariantPanel } from './inspector/ArtVariantPanel';
import { CardShowcase } from './inspector/CardShowcase';
import { InspectorWorld } from './inspector/InspectorWorld';
import { GlossaryAnimation, hasGlossaryAnimation } from './GlossaryAnimation';
import { saveWallpaper } from '../utils/wallpaper';
import { KeywordGlyph, keywordIdentity, keywordStyle } from './keywordIdentity';
import { RarityGem, RARITY_LABELS } from './RarityGem';
import { KEYWORD_LABELS, totalCost } from '../utils/cardLabels';
import { withBase } from '../utils/assets';
import { FACTION_BY_ID } from '../game/factions';
import { legendEpithet } from '../game/legends';
import { FullArtwork } from './FullArtwork';
import type { CardStoryState } from '../game/cardStories';
import { abilitiesIn } from '../game/namedAbilities';
import { useCollection } from '../store/collection';
import { usePreferences } from '../store/preferences';
import styles from './CardInspector.module.css';

// Aparte: ensaya jugadas con el motor y solo hace falta si se pide la explicación.
const CardDemo = lazy(() => import('../learning/CardDemoReel'));

export interface CardInspectorProps {
  readonly cost?: ManaCost;
  readonly costExplanation?: string;
  /** Mejora 121: resumen de tus partidas con esta carta. */
  readonly playRecord?: string;
  /** Mejora 111: historia de la carta, abierta o con las partidas que faltan. */
  readonly story?: CardStoryState;
  readonly combatStats?: CardStatValues;
  readonly card: CardDefinition | null;
  readonly open?: boolean;
  readonly isOpen?: boolean;
  readonly playable?: boolean;
  readonly statusEffects?: readonly CardStatus[];
  readonly className?: string;
  /** Recorrido de la lista de la que viene la carta, si viene de una. */
  readonly navigation?: CardInspectorNavigation;
  /** Fuera de la partida se puede conseguir y elegir la lámina alternativa. */
  readonly customizable?: boolean;
  /** Lo que añada la pantalla que abre la ficha (en la batalla, marcar la carta en el cuaderno). */
  readonly extra?: ReactNode;
  readonly onClose: () => void;
}

const focusableSelector = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/** Trazos de la botonera: propios y monocromos, como los de GameIcon. */
const TOOL_ICONS = {
  art: 'M3 4h18v16H3ZM3 16l5-5 4 4 3-3 6 6M15.5 8.5a1.5 1.5 0 1 0 .01 0Z',
  card: 'M6 2h12v20H6ZM8.5 5h7v7h-7ZM8.5 15h7M8.5 18h5',
  demo: 'M7 4v16l13-8Z',
  clean: 'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6',
  back: 'M5 9a8 8 0 0 1 14-1M19 3v5h-5M19 15a8 8 0 0 1-14 1M5 21v-5h5',
  favorite: 'm12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7Z',
  save: 'M12 3v12M7 10l5 5 5-5M4 19h16',
  wallpaper: 'M3 4h18v12H3ZM9 20h6M12 16v4M3 13l5-4 4 3 3-2 6 4',
  previous: 'M15 4 7 12l8 8',
  next: 'm9 4 8 8-8 8',
  close: 'M5 5l14 14M19 5 5 19',
} as const;

function ToolIcon({ name, filled = false }: { readonly name: keyof typeof TOOL_ICONS; readonly filled?: boolean }) {
  return (
    <span className={styles.toolIcon} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d={TOOL_ICONS[name]} /></svg>
    </span>
  );
}

function Medallion({ label, value, tone, detail }: { readonly label: string; readonly value: string | number; readonly tone: string; readonly detail?: string }) {
  return (
    <li className={styles.medallion} data-tone={tone} title={detail}>
      <strong>{value}</strong>
      <span>{label}</span>
    </li>
  );
}

function MetaItem({ label, value }: { readonly label: string; readonly value: string | number }) {
  return (
    <div className={styles.metaItem}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Una carta dentro de una lista: permite pasar a la anterior y a la siguiente. */
export interface CardInspectorNavigation {
  readonly index: number;
  readonly total: number;
  readonly onPrevious?: () => void;
  readonly onNext?: () => void;
}

export function CardInspector({
  card: inputCard,
  open,
  isOpen,
  playable,
  statusEffects = [],
  combatStats,
  cost,
  costExplanation,
  playRecord,
  story,
  className,
  navigation,
  customizable = false,
  extra,
  onClose,
}: CardInspectorProps) {
  const [formChoice, setFormChoice] = useState<{ readonly id: string; readonly beast: boolean }>();
  const showBeast = formChoice?.id === inputCard?.id ? formChoice?.beast
    : Boolean(inputCard?.beastForm && inputCard.art.webp === inputCard.beastForm.art.webp);
  const baseCard = inputCard?.beastForm ? CARD_BY_ID[inputCard.id] ?? inputCard : inputCard;
  const card = baseCard ? lycanDefinition({ lycanBeast: showBeast }, baseCard) : baseCard;
  const visible = (open ?? isOpen ?? true) && card !== null;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [view, setView] = useState<'art' | 'card' | 'clean' | 'back' | 'demo'>('art');
  // Lo último que se vio de frente: ahí se vuelve al apagar «Dorso» o «Solo arte».
  const [mount, setMount] = useState<'art' | 'card'>('art');
  const [ratio, setRatio] = useState(2 / 3);
  const [saving, setSaving] = useState<'busy' | 'failed'>();
  const { onPrevious, onNext } = navigation ?? {};
  const favoriteCards = usePreferences((s) => s.favoriteCards);
  const toggleFavoriteCard = usePreferences((s) => s.toggleFavoriteCard);
  const reducedMotion = usePreferences((s) => s.reducedMotion);
  // El mundo de fondo y la descarga también llevan la lámina elegida.
  useCollection((s) => (card ? s.artVariants[card.id] : undefined));
  const isFavorite = card ? favoriteCards.includes(card.id) : false;

  useEffect(() => {
    if (!visible) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusFrame = window.requestAnimationFrame(() => closeRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || (event.target instanceof HTMLElement && event.target.matches('input, select, textarea'))) return;
      const step = event.key === 'ArrowLeft' ? onPrevious : event.key === 'ArrowRight' ? onNext : undefined;
      if (step) {
        event.preventDefault();
        step();
      }
    };
    document.addEventListener('keydown', handleDocumentKeyDown);

    return () => document.removeEventListener('keydown', handleDocumentKeyDown);
  }, [onClose, onPrevious, onNext, visible]);

  if (!visible || card === null) return null;

  const epithet = legendEpithet(card);
  const typeLabel = card.subtype
    ? `${CARD_TYPE_LABELS[card.type]} — ${card.subtype}`
    : CARD_TYPE_LABELS[card.type];

  const trapFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) return;
    const elements = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(focusableSelector));
    if (elements.length === 0) {
      event.preventDefault();
      return;
    }
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  // Fuera de la pieza, del panel y de los botones, un clic en el escenario cierra.
  const closeFromBackdrop = (event: MouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) onClose();
  };
  const show = (next: typeof view) => {
    if (next === 'art' || next === 'card') setMount(next);
    setView(next);
  };
  const toggle = (next: 'clean' | 'back' | 'demo') => show(view === next ? mount : next);
  const effectiveCost = cost ?? card.cost;
  const wallpaper = async () => {
    setSaving('busy');
    setSaving(await saveWallpaper(card).catch(() => false) ? undefined : 'failed');
  };
  const keywordTags = card.keywords.map((keyword) => {
    const label = KEYWORD_LABELS[keyword];
    const entry = CARD_GLOSSARY.find((candidate) => candidate.terms.includes(label));
    return { keyword, label, term: entry?.id, definition: entry?.definition, identity: keywordIdentity(entry?.id ?? keyword), style: keywordStyle(entry?.id ?? keyword) };
  });
  // Las habilidades con nombre se explican igual que las palabras clave: para quien juega son lo mismo.
  const identities = [...keywordTags, ...abilitiesIn(card.rules).map(({ id, name, definition }) => ({ keyword: id, label: name, term: id, definition, identity: keywordIdentity(id), style: keywordStyle(id) }))];

  return (
    <div className={styles.backdrop} data-reduced-motion={reducedMotion || undefined} style={{ '--inspection-accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties}>
      <InspectorWorld key={card.faction} card={card} />
      <div
        className={[styles.dialog, className].filter(Boolean).join(' ')}
        data-clean={view === 'clean' || undefined}
        data-rarity={card.rarity}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onKeyDown={trapFocus}
        onMouseDown={closeFromBackdrop}
      >
        <div className={styles.corner}>
          {navigation && (
            <div className={styles.navigation}>
              <button type="button" onClick={onPrevious} disabled={!onPrevious} aria-label="Carta anterior" title="Carta anterior (←)"><ToolIcon name="previous" /></button>
              <span aria-live="polite"><b>{navigation.index + 1}</b> de {navigation.total}</span>
              <button type="button" onClick={onNext} disabled={!onNext} aria-label="Carta siguiente" title="Carta siguiente (→)"><ToolIcon name="next" /></button>
            </div>
          )}
          <button className={styles.close} ref={closeRef} type="button" onClick={onClose} aria-label="Cerrar inspección" title="Cerrar (Esc)"><ToolIcon name="close" /></button>
        </div>

        <div className={styles.viewControls} role="group" aria-label="Vista de la carta">
          {card.beastForm && <div className={styles.formRow}><button type="button" aria-pressed={showBeast} onClick={() => setFormChoice({ id: card.id, beast: !showBeast })}>{showBeast ? 'Ver forma humana' : 'Ver forma bestial'}</button></div>}
          <button type="button" aria-pressed={view === 'art'} onClick={() => show('art')}><ToolIcon name="art" />Ilustración</button>
          <button type="button" aria-pressed={view === 'card'} onClick={() => show('card')}><ToolIcon name="card" />Carta completa</button>
          {card.type !== 'mana' && <button type="button" aria-pressed={view === 'demo'} onClick={() => toggle('demo')}><ToolIcon name="demo" filled />Cómo funciona</button>}
          <button type="button" aria-pressed={view === 'clean'} onClick={() => toggle('clean')}><ToolIcon name="clean" />Solo arte</button>
          <button type="button" aria-pressed={view === 'back'} onClick={() => toggle('back')}><ToolIcon name="back" />Dorso</button>
          <button type="button" aria-pressed={isFavorite} data-gold={isFavorite || undefined} onClick={() => toggleFavoriteCard(card.id)} title={isFavorite ? 'Quitar de favoritas' : 'Marcar como favorita'}>
            <ToolIcon name="favorite" filled={isFavorite} />Favorita
          </button>
          <a href={withBase(card.art.webp)} download={`${card.id}.webp`} title="Descargar ilustración"><ToolIcon name="save" />Guardar</a>
          <button type="button" disabled={saving === 'busy'} onClick={wallpaper} title="Fondo de escritorio de 2560 × 1440 con esta ilustración" data-testid="fondo-escritorio">
            <ToolIcon name="wallpaper" /><span aria-live="polite">{saving === 'busy' ? 'Pintando…' : saving === 'failed' ? 'No se pudo' : 'Fondo'}</span>
          </button>
        </div>

        <div className={styles.exhibit} data-view={view} style={{ '--art-ratio': ratio } as CSSProperties} onMouseDown={closeFromBackdrop}>
          {view === 'demo' ? (
            <div className={styles.demo}><Suspense fallback={<p>Preparando la mesa…</p>}><CardDemo card={card} /></Suspense></div>
          ) : view === 'clean' ? (
            <FullArtwork key={card.id} card={card} className={styles.fullArtwork!} onRatio={setRatio} />
          ) : (
            <CardShowcase card={card} mount={view === 'back' ? 'card' : mount} flipped={view === 'back'}>
              {(mount === 'card' || view === 'back') && <Card card={card} size="inspect" playable={playable} statusEffects={statusEffects} combatStats={combatStats} cost={cost} />}
            </CardShowcase>
          )}
        </div>

        {view === 'clean' ? <h2 className={styles.srDescription} id={titleId}>{card.name}</h2> : (
          <section className={styles.details}>
            <div className={styles.scroll} key={card.id}>
              <header className={styles.heading}>
                <FactionSigil faction={card.faction} size="large" className={styles.sigil!} />
                <div>
                  <p className={styles.eyebrow}>{FACTION_LABELS[card.faction]} · {typeLabel}</p>
                  <h2 id={titleId}>{card.name}</h2>
                  <p className={styles.rarity} data-rarity={card.rarity}>
                    <RarityGem rarity={card.rarity} compact decorative />
                    <span>{RARITY_LABELS[card.rarity]}</span>
                    {card.unique && <span className={styles.uniqueTag}>✦ Única</span>}
                  </p>
                  {epithet && <p className={styles.legendTag}><strong>Leyenda de su pueblo</strong> {epithet}</p>}
                </div>
              </header>

              <p className={styles.srDescription} id={descriptionId}>
                Vista detallada de {card.name}. Los términos subrayados incluyen una definición contextual.
              </p>

              <ul className={styles.medallions} aria-label="Características">
                <Medallion label="Coste" tone="coste" value={totalCost(effectiveCost.generic, effectiveCost.colored)} detail={formatManaCost(effectiveCost)} />
                {card.attack !== undefined && <Medallion label="Ataque" tone="ataque" value={combatStats?.attack ?? card.attack} />}
                {card.health !== undefined && <Medallion label="Vida" tone="vida" value={combatStats?.maxHealth !== undefined ? `${combatStats.health ?? card.health}/${combatStats.maxHealth}` : combatStats?.health ?? card.health} />}
                {card.resistance !== undefined && <Medallion label="Resistencia" tone="escudo" value={combatStats?.resistance ?? card.resistance} />}
                {card.range !== undefined && <Medallion label="Alcance" tone="alcance" value={card.range} />}
                {card.movement !== undefined && <Medallion label="Movimiento" tone="paso" value={card.movement} />}
              </ul>

              <div className={styles.rulesPanel}>
                <h3>Texto de reglas</h3>
                <p><GlossaryText text={card.rules} /></p>
              </div>

              {identities.length > 0 && (
                <ul className={styles.tags} aria-label="Palabras clave">
                  {identities.map(({ keyword, label, term, definition, identity, style }) => (
                    <li key={keyword} style={style} data-animated={(term && hasGlossaryAnimation(term)) || undefined}>
                      <KeywordGlyph glyph={identity.glyph} />
                      <p><strong>{label}</strong>{definition && <span>{definition}</span>}</p>
                      {/* F37: la palabra clave en acción, para quien aún no la conoce. */}
                      {term && <GlossaryAnimation id={term} />}
                    </li>
                  ))}
                </ul>
              )}

              {statusEffects.length > 0 && (
                <p className={styles.stateNote}>
                  Esta copia tiene {statusEffects.length} {statusEffects.length === 1 ? 'estado activo' : 'estados activos'}.
                  {view === 'art' ? ' Abre «Carta completa» para consultarlos.' : ' Se muestran sobre la carta.'}
                </p>
              )}

              {customizable && <ArtVariantPanel card={card} />}

              <blockquote className={styles.flavor}>«{card.flavor}»</blockquote>

              {extra}

              {story && (
                <section className={styles.story} data-testid="historia-carta" data-status={story.status}>
                  <h3>Historia</h3>
                  {story.status === 'unlocked'
                    ? <p>{story.text}</p>
                    : <p className={styles.storyLocked}>Juégala {story.remaining} {story.remaining === 1 ? 'partida más' : 'partidas más'} para desbloquear su historia.</p>}
                </section>
              )}

              <dl className={styles.metadata}>
                <MetaItem label="Coste exacto" value={formatManaCost(effectiveCost)} />
                {cost && <MetaItem label="Coste impreso" value={formatManaCost(card.cost)} />}
                {costExplanation && <MetaItem label="Modificadores de coste" value={costExplanation} />}
                {playRecord && <MetaItem label="Tus partidas" value={playRecord} />}
                <MetaItem label="Colección" value={`${card.set} · ${String(card.collectorNumber).padStart(3, '0')}`} />
                <MetaItem label="Artista" value={card.artist} />
              </dl>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
