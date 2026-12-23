import { Suspense, lazy, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, MouseEvent } from 'react';

import type { CardDefinition, ManaCost } from '../game/types';
import { Card, CARD_TYPE_LABELS, formatManaCost } from './Card';
import type { CardStatus, CardStatValues } from './Card';
import { FactionSigil, FACTION_LABELS } from './FactionSigil';
import { GlossaryText } from './GlossaryText';
import { RarityGem, RARITY_LABELS } from './RarityGem';
import { KEYWORD_LABELS } from '../utils/cardLabels';
import { withBase } from '../utils/assets';
import { FACTION_BY_ID } from '../game/factions';
import { FullArtwork } from './FullArtwork';
import type { CardStoryState } from '../game/cardStories';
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

function MetaItem({ label, value }: { readonly label: string; readonly value: string | number }) {
  return (
    <div className={styles.metaItem}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function CardInspector({
  card,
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
  onClose,
}: CardInspectorProps) {
  const visible = (open ?? isOpen ?? true) && card !== null;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [view, setView] = useState<'art' | 'card' | 'clean' | 'back' | 'demo'>('art');
  const favoriteCards = usePreferences((s) => s.favoriteCards);
  const toggleFavoriteCard = usePreferences((s) => s.toggleFavoriteCard);
  const isFavorite = card ? favoriteCards.includes(card.id) : false;

  useEffect(() => {
    if (!visible) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusFrame = window.requestAnimationFrame(() => closeRef.current?.focus());

    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleDocumentKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleDocumentKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [onClose, visible]);

  if (!visible || card === null) return null;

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

  const closeFromBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <div className={styles.backdrop} onMouseDown={closeFromBackdrop}
      style={{ '--inspection-accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties}>
      <div
        className={styles.artHaze}
        data-faction={card.faction}
        style={{ backgroundImage: `url(${withBase(card.art.webp)})` }}
        aria-hidden="true"
      />
      <div
        className={[styles.dialog, className].filter(Boolean).join(' ')}
        data-clean={view === 'clean' || undefined}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onKeyDown={trapFocus}
      >
        <span className={styles.ambientGlow} data-faction={card.faction} aria-hidden="true" />
        <button className={styles.close} ref={closeRef} type="button" onClick={onClose} aria-label="Cerrar inspección">
          <span aria-hidden="true">×</span>
        </button>

        <div className={styles.cardStage}>
          <div className={styles.viewControls} role="group" aria-label="Vista de la carta">
            <button type="button" aria-pressed={view === 'art'} onClick={() => setView('art')}>Ilustración</button>
            <button type="button" aria-pressed={view === 'card'} onClick={() => setView('card')}>Carta completa</button>
            {card.type !== 'mana' && <button type="button" aria-pressed={view === 'demo'} onClick={() => setView(view === 'demo' ? 'art' : 'demo')}>▶ Cómo funciona</button>}
            <button type="button" aria-pressed={view === 'clean'} onClick={() => setView(view === 'clean' ? 'art' : 'clean')}>Solo arte</button>
            <button type="button" aria-pressed={view === 'back'} onClick={() => setView(view === 'back' ? 'art' : 'back')}>↻ Dorso</button>
            <button type="button" aria-pressed={isFavorite} onClick={() => toggleFavoriteCard(card.id)} title={isFavorite ? 'Quitar de favoritas' : 'Marcar como favorita'}>
              {isFavorite ? '★ Favorita' : '☆ Favorita'}
            </button>
            <a
              href={withBase(card.art.webp)}
              download={`${card.id}.webp`}
              style={{ textDecoration: 'none', color: 'inherit', padding: '5px 10px', borderRadius: 8, border: '1px solid rgba(239,202,119,0.28)', fontSize: 12 }}
              title="Descargar ilustración"
            >
              ⬇ Fondo
            </a>
          </div>
          <div className={styles.exhibit} data-view={view}>
            {view === 'card' ? (
              <Card card={card} size="inspect" playable={playable} statusEffects={statusEffects} combatStats={combatStats} cost={cost} />
            ) : view === 'demo' ? (
              <Suspense fallback={<p>Preparando la mesa…</p>}><CardDemo card={card} /></Suspense>
            ) : view === 'back' ? (
              <div
                style={{
                  width: 280,
                  height: 392,
                  borderRadius: 18,
                  padding: 24,
                  display: 'grid',
                  placeItems: 'center',
                  textAlign: 'center',
                  background: `radial-gradient(circle at 50% 35%, ${FACTION_BY_ID[card.faction].accentColor}33, rgba(10,12,20,0.96) 72%)`,
                  border: `2px solid ${FACTION_BY_ID[card.faction].accentColor}`,
                  boxShadow: '0 22px 48px rgba(0,0,0,0.65)',
                }}
              >
                <div style={{ display: 'grid', gap: 12, placeItems: 'center' }}>
                  <FactionSigil faction={card.faction} size="large" decorative />
                  <strong style={{ fontFamily: 'var(--epic)', color: 'var(--gold)', letterSpacing: '0.1em' }}>{FACTION_LABELS[card.faction]}</strong>
                  <small style={{ color: 'var(--muted)', fontStyle: 'italic' }}>{FACTION_BY_ID[card.faction].description}</small>
                  <span style={{ fontSize: 11, opacity: 0.7 }}>Crónicas del Nexo</span>
                </div>
              </div>
            ) : (
              <FullArtwork key={card.id} card={card} className={styles.fullArtwork} />
            )}
          </div>
          <p className={styles.shortcutHint}>Pulsa <kbd>Esc</kbd> para cerrar</p>
        </div>

        {view !== 'clean' && (
          <section className={styles.details}>
          <header className={styles.heading}>
            <div className={styles.identity}>
              <FactionSigil faction={card.faction} size="large" />
              <div>
                <p className={styles.eyebrow}>{FACTION_LABELS[card.faction]} · {typeLabel}</p>
                <h2 id={titleId}>{card.name}</h2>
              </div>
            </div>
            <div className={styles.rarity}>
              <RarityGem rarity={card.rarity} />
              <span>{RARITY_LABELS[card.rarity]}</span>
            </div>
          </header>

          <p className={styles.srDescription} id={descriptionId}>
            Vista detallada de {card.name}. Los términos subrayados incluyen una definición contextual.
          </p>

          <div className={styles.rulesPanel}>
            <span className={styles.sectionLabel}>Texto de reglas</span>
            <p><GlossaryText text={card.rules} /></p>
          </div>

          <blockquote className={styles.flavor}>«{card.flavor}»</blockquote>

          {story && (
            <section className={styles.story} data-testid="historia-carta" data-status={story.status}>
              <span className={styles.sectionLabel}>Historia</span>
              {story.status === 'unlocked'
                ? <p>{story.text}</p>
                : <p className={styles.storyLocked}>Juégala {story.remaining} {story.remaining === 1 ? 'partida más' : 'partidas más'} para desbloquear su historia.</p>}
            </section>
          )}

          <dl className={styles.metadata}>
            <MetaItem label="Coste" value={formatManaCost(cost ?? card.cost)} />
            {cost && <MetaItem label="Coste impreso" value={formatManaCost(card.cost)} />}
            {costExplanation && <MetaItem label="Modificadores de coste" value={costExplanation} />}
            {playRecord && <MetaItem label="Tus partidas" value={playRecord} />}
            {card.attack !== undefined && <MetaItem label="Ataque" value={combatStats?.attack ?? card.attack} />}
            {card.health !== undefined && <MetaItem label="Vida" value={combatStats?.health ?? card.health} />}
            {combatStats?.maxHealth !== undefined && <MetaItem label="Vida máxima actual" value={combatStats.maxHealth} />}
            {card.resistance !== undefined && <MetaItem label="Resistencia" value={combatStats?.resistance ?? card.resistance} />}
            {card.range !== undefined && <MetaItem label="Alcance" value={card.range} />}
            {card.movement !== undefined && <MetaItem label="Movimiento" value={card.movement} />}
            <MetaItem label="Colección" value={`${card.set} · ${String(card.collectorNumber).padStart(3, '0')}`} />
            <MetaItem label="Artista" value={card.artist} />
          </dl>

          {(card.unique || card.keywords.length > 0) && (
            <div className={styles.tags} aria-label="Palabras clave">
              {card.unique && <span className={styles.uniqueTag}>✦ Única</span>}
              {card.keywords.map((keyword) => <span key={keyword}>{KEYWORD_LABELS[keyword]}</span>)}
            </div>
          )}

          {statusEffects.length > 0 && (
            <p className={styles.stateNote}>
              Esta copia tiene {statusEffects.length} {statusEffects.length === 1 ? 'estado activo' : 'estados activos'}.
              {view === 'art' ? ' Abre «Carta completa» para consultarlos.' : ' Se muestran sobre la carta.'}
            </p>
          )}
        </section>
        )}
      </div>
    </div>
  );
}
