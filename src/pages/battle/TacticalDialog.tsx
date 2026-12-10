import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CARD_BY_ID, COMMANDER_BY_ID, decisionOptions, type GameAction, type MatchState } from '../../game';
import { withBase } from '../../utils/assets';
import styles from '../BattlePage.module.css';

/** Lo que hace cada elección de la red de Hongos: el título genérico no decía qué gana la elegida. */
const reasonTitles: Readonly<Record<string, string>> = {
  'centaur-retreat': 'Elige dónde retirarte',
  'mycelium-heal': 'Elige a quién curar en tu red',
  'mycelium-buff': 'Elige quién gana +1/+1 permanente',
  'mycelium-attack': 'Elige quién gana +1 de Ataque este turno',
  'mycelium-move': 'Elige quién gana +1 de Movimiento este turno',
  'mycelium-repair': 'Elige qué estructura de tu red reparar',
  'mycelium-link': 'Elige a qué casilla se mueve',
  'ally-attack': 'Elige quién gana Ataque este turno',
  'ally-heal': 'Elige a qué unidad aliada curar',
  'ally-mist': 'Elige qué casilla propia cubre la Niebla',
  'ally-shift': 'Elige qué aliada adyacente se desplaza',
  'ally-shield': 'Elige quién gana escudo',
  'ally-move': 'Elige quién gana Movimiento este turno',
  'ally-buff': 'Elige quién gana +1/+1 permanente',
  'orc-buff': 'Elige qué Orco gana +2/+2 permanente',
  'tower-strike': 'Empate: elige a qué enemiga dispara la atalaya',
  'dwarf-safe-path': 'Elige la casilla del camino seguro',
  'corsair-boarding': 'Puedes mover una casilla a la unidad',
  'corsair-escape': 'Elige el destino de la huida',
  'corsair-leave-mist': 'Dejar Niebla en la casilla abandonada',
};

const descriptions = { formation: 'Concede Formación', move: 'Elige una unidad y su destino', sink: 'Elige una unidad para Canto', line: 'Elige la fila o columna', gate: 'Elige dónde construir la puerta', mist: 'Elige dónde extender la Niebla', mycelium: 'Elige una unidad de tu red', 'mycelium-power': 'Elige la red que florecerá', ally: 'Elige una unidad aliada', enemy: 'Elige una unidad enemiga', spoils: 'Elige qué Despojos quemar' };

export function TacticalDialog({ match, onChoose }: { readonly match: MatchState; readonly onChoose: (action: GameAction) => void }) {
  const [selectedPiece, setSelectedPiece] = useState('');
  const [selectedDestination, setSelectedDestination] = useState('');
  const [selectedLine, setSelectedLine] = useState('');
  const dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.current?.querySelector<HTMLElement>('select,button')?.focus({ preventScroll: true });
    return () => previous?.focus({ preventScroll: true });
  }, []);
  const decision = match.pendingDecisions?.[0];
  if (!decision) return null;
  const options = decisionOptions(match, decision);
  const pieceIds = [...new Set(options.flatMap((option) => option.pieceId ? [option.pieceId] : []))];
  const pieceId = pieceIds.includes(selectedPiece) ? selectedPiece : pieceIds[0];
  const destinations = options.filter((option) => option.pieceId === pieceId && option.to);
  const destination = destinations.find((option) => `${option.to!.x},${option.to!.y}` === selectedDestination) ?? destinations[0];
  const line = options.find((option) => `${option.axis}-${option.index}` === selectedLine) ?? options[0];
  const sourceName = CARD_BY_ID[decision.sourceCardId]?.name ?? COMMANDER_BY_ID[decision.sourceCardId]?.name ?? 'Elección táctica';
  const sourceArt = CARD_BY_ID[decision.sourceCardId]?.art.webp ?? COMMANDER_BY_ID[decision.sourceCardId]?.art.webp;
  const trapFocus = (event: KeyboardEvent<HTMLElement>) => {
    event.stopPropagation();
    if (event.key !== 'Tab') return;
    const items = Array.from(dialog.current?.querySelectorAll<HTMLElement>('select,button:not(:disabled)') ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    if ((event.shiftKey && index <= 0) || (!event.shiftKey && index === items.length - 1)) {
      event.preventDefault(); items[event.shiftKey ? items.length - 1 : 0]?.focus();
    }
  };
  return <div className={styles.resultBackdrop}>
    <section ref={dialog} className={`${styles.scry} ${styles.decisionDialog}`} role="dialog" aria-modal="true" aria-label="Elección táctica" onKeyDown={trapFocus}>
      <header className={styles.decisionHeader}>
        {sourceArt && <img src={withBase(sourceArt)} alt="" />}
        <div><small>{sourceName}</small><h2>{(decision.reason && reasonTitles[decision.reason]) ?? descriptions[decision.kind]}</h2></div>
      </header>
      {decision.remaining > 1 && <p className={styles.decisionRules}>{decision.kind === 'mist' ? `Puedes cubrir hasta ${decision.remaining} casillas.` : decision.kind === 'gate' ? `Puedes construir hasta ${decision.remaining} puertas.` : `Puedes seleccionar hasta ${decision.remaining} unidades distintas.`}</p>}
      {decision.kind === 'line' ? <label className={styles.decisionField}>Zona <select aria-label="Fila o columna" value={`${line?.axis}-${line?.index}`} onChange={(event) => setSelectedLine(event.target.value)}>
        {options.map((option) => <option key={`${option.axis}-${option.index}`} value={`${option.axis}-${option.index}`}>{option.axis === 'row' ? 'Fila' : 'Columna'} {(option.index ?? 0) + 1}</option>)}
      </select></label> : decision.kind === 'gate' || decision.kind === 'mist' || decision.kind === 'spoils' ? null : <label className={styles.decisionField}>{decision.reason === 'mycelium-repair' ? 'Estructura' : decision.reason === 'ally-mist' ? 'Pieza' : 'Unidad'} <select aria-label="Unidad de la elección" value={pieceId ?? ''} onChange={(event) => setSelectedPiece(event.target.value)}>
        {pieceIds.map((id) => { const piece = match.board.find((unit) => unit.instanceId === id)!; return <option key={id} value={id}>{CARD_BY_ID[piece.cardId]?.name} · casilla {piece.position.x + 1}, {piece.position.y + 1}</option>; })}
      </select></label>}
      {(decision.kind === 'move' || decision.kind === 'gate' || decision.kind === 'mist' || decision.kind === 'spoils') && <label className={styles.decisionField}>Destino <select aria-label={decision.kind === 'gate' ? 'Casilla de la puerta' : 'Destino de la unidad'} value={destination?.to ? `${destination.to.x},${destination.to.y}` : ''} onChange={(event) => setSelectedDestination(event.target.value)}>
        {destinations.map((option) => <option key={`${option.to!.x},${option.to!.y}`} value={`${option.to!.x},${option.to!.y}`}>Casilla {option.to!.x + 1}, {option.to!.y + 1}</option>)}
      </select></label>}
      <div className={styles.decisionActions}><button className={styles.confirmMulligan} disabled={!options.length} onClick={() => onChoose({ type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id,
        ...(decision.kind === 'line' ? line : decision.kind === 'move' || decision.kind === 'gate' || decision.kind === 'mist' || decision.kind === 'spoils' ? destination : { pieceId }),
      })}>Confirmar selección</button>
      {(decision.optional || !options.length) && <button className={styles.decisionSkip} onClick={() => onChoose({ type: 'resolve-choice', playerId: decision.owner, decisionId: decision.id, skip: true })}>Continuar sin otra selección</button>}</div>
    </section>
  </div>;
}
