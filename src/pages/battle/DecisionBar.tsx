import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react'
import { BOARD_SIZE, BATTLE_CARD_BY_ID as CARD_BY_ID, type Position } from '../../game'
import { cellName } from '../../battle/hooks/useBoardCursor'
import type { DecisionAxis, DecisionView } from '../../battle/decisionPicker'
import { Card } from '../../components'
import { miniArt, withBase } from '../../utils/assets'
import styles from './DecisionBar.module.css'

/** Con más casillas que estas, la lista sobra: se señala en el tablero. */
const MAX_CELL_BUTTONS = 12

export interface DecisionBarProps {
  readonly view: DecisionView
  /** Lo que haría la elección señalada, ya ensayado. */
  readonly forecast?: string
  readonly aimed?: string
  readonly onPiece: (id: string) => void
  readonly onCell: (cell: Position) => void
  readonly onAxis: (axis: DecisionAxis) => void
  /** Pasar por una opción la ilumina en el tablero. */
  readonly onAim: (aim?: { readonly id?: string; readonly cell?: Position }) => void
  readonly onSkip: () => void
  readonly onBack: () => void
  /** Lo escrutado, ya repartido: lo de arriba en su orden, y lo del fondo. */
  readonly onScry: (order: readonly string[], bottom: readonly string[]) => void
}

const typeName = { unit: 'Unidad', structure: 'Estructura', instant: 'Hechizo', mana: 'Fuente' } as const

/**
 * Elección pendiente de una carta. Ocupa el sitio de la mano —que mientras
 * tanto no se usa— para no tapar ni una casilla: se responde pulsando la pieza
 * o la casilla iluminada, o su ficha aquí abajo, que es también el camino para
 * el teclado y los lectores de pantalla.
 */
export function DecisionBar({ view, forecast, aimed, onPiece, onCell, onAxis, onAim, onSkip, onBack, onScry }: DecisionBarProps) {
  const bar = useRef<HTMLElement>(null)
  // Reparto de lo escrutado. La barra se monta de nuevo con cada elección, así que empieza siempre como está el mazo.
  const [order, setOrder] = useState<readonly string[]>(() => view.candidates.map(({ id }) => id))
  const [sunk, setSunk] = useState<ReadonlySet<string>>(new Set())
  // Una carta que no está en la mesa hay que poder leerla entera antes de decidir.
  const [shownId, setShownId] = useState(view.step === 'scry' ? view.candidates[0]?.id : undefined)
  useEffect(() => { bar.current?.focus({ preventScroll: true }) }, [view.decision.id])
  const aim = (target: { id?: string; cell?: Position }) => ({
    onPointerEnter: (event: PointerEvent) => { if (event.pointerType === 'mouse') { onAim(target); setShownId(target.id) } },
    onPointerLeave: () => { onAim(undefined); if (view.step !== 'scry') setShownId(undefined) },
    onFocus: (event: FocusEvent<HTMLElement>) => { if (event.currentTarget.matches(':focus-visible')) { onAim(target); setShownId(target.id) } },
    onBlur: () => { onAim(undefined); if (view.step !== 'scry') setShownId(undefined) },
  })
  const { step, candidates, cells, decision } = view
  const canGoBack = step === 'cell' && candidates.length > 1
  const stuck = !candidates.length && !cells.length && step !== 'line'
  const shown = candidates.find(({ id, position }) => id === shownId && !position)
  const shownCard = shown && CARD_BY_ID[shown.cardId]
  const kept = order.filter((id) => !sunk.has(id))
  const swap = (id: string, step: -1 | 1) => {
    const other = kept[kept.indexOf(id) + step]
    if (other) setOrder(order.map((entry) => entry === id ? other : entry === other ? id : entry))
  }
  const sink = (id: string) => setSunk((current) => { const next = new Set(current); if (!next.delete(id)) next.add(id); return next })
  const lineCell = (index: number): Position => view.axis === 'row' ? { x: 0, y: index } : { x: index, y: 0 }
  return (
    <section ref={bar} tabIndex={-1} className={styles.bar} role="group" aria-label="Elección táctica" data-testid="decision-bar" data-step={step}>
      {shownCard && <div className={styles.preview} aria-hidden="true"><Card card={shownCard} size="gallery" /></div>}
      <header className={styles.ask}>
        {view.sourceArt && <img src={withBase(view.sourceArt)} alt="" />}
        <div>
          <small>{view.sourceName}</small>
          <h2>{view.title}</h2>
          <p aria-live="polite" data-forecast={forecast ? true : undefined}>
            {forecast ?? view.note ?? (step === 'cell' ? 'Pulsa una casilla iluminada del tablero.' : step === 'line' ? 'Pasa por el tablero para verla y pulsa para elegirla.' : 'Pulsa la pieza en el tablero o su ficha aquí.')}
          </p>
        </div>
      </header>

      <div className={styles.options} onWheel={(event) => { event.currentTarget.scrollLeft += event.deltaY }}>
        {step === 'piece' && candidates.map(({ id, cardId, position, health, owner }) => {
          const card = CARD_BY_ID[cardId]
          return (
            <button key={id} type="button" className={styles.option} data-side={owner === decision.owner ? 'mine' : 'rival'} data-aimed={aimed === id || undefined}
              onClick={() => onPiece(id)} {...aim({ id })}>
              {card && <img src={miniArt(card.art.webp)} alt="" />}
              <strong>{card?.name.split(',')[0] ?? 'Carta'}</strong>
              <span>{position ? `${cellName(position)} · ${health} de ${card?.type === 'structure' ? 'Resistencia' : 'Vida'}`
                : card?.type === 'unit' ? `Unidad ${card.attack ?? 0}/${card.health ?? 0}` : card ? typeName[card.type] : ''}</span>
            </button>
          )
        })}
        {step === 'scry' && [...kept, ...order.filter((id) => sunk.has(id))].map((id) => {
          const card = CARD_BY_ID[candidates.find((entry) => entry.id === id)?.cardId ?? '']
          const place = kept.indexOf(id)
          const name = card?.name.split(',')[0] ?? 'Carta'
          return (
            <div key={id} className={styles.scried} data-sunk={place < 0 || undefined} data-shown={shownId === id || undefined} {...aim({ id })}>
              <button type="button" className={styles.face} aria-pressed={place < 0} aria-label={`${name}: ${place < 0 ? 'va al fondo, dejarla arriba' : 'se queda arriba, mandarla al fondo'}`} onClick={() => sink(id)}>
                {card && <img src={miniArt(card.art.webp)} alt="" />}
                <em>{place < 0 ? 'Al fondo' : `${place + 1}.ª`}</em>
                <strong>{name}</strong>
              </button>
              <div>
                {kept.length > 1 && place >= 0 && <button type="button" disabled={place === 0} aria-label={`${name}: robarla antes`} onClick={() => swap(id, -1)}>◀</button>}
                <button type="button" onClick={() => sink(id)}>{place < 0 ? 'Arriba' : 'Al fondo'}</button>
                {kept.length > 1 && place >= 0 && <button type="button" disabled={place === kept.length - 1} aria-label={`${name}: robarla después`} onClick={() => swap(id, 1)}>▶</button>}
              </div>
            </div>
          )
        })}
        {step === 'cell' && (cells.length <= MAX_CELL_BUTTONS
          ? cells.map((cell) => <button key={cellName(cell)} type="button" className={styles.cell} onClick={() => onCell(cell)} {...aim({ cell })}>{cellName(cell)}</button>)
          : <p className={styles.many}>{cells.length} casillas posibles. Con el teclado: flechas y Entrar.</p>)}
        {step === 'line' && Array.from({ length: BOARD_SIZE }, (_, index) => (
          <button key={index} type="button" className={styles.cell} onClick={() => onCell(lineCell(index))} {...aim({ cell: lineCell(index) })}>
            {view.axis === 'row' ? `Fila ${index + 1}` : `Columna ${String.fromCharCode(65 + index)}`}
          </button>
        ))}
        {stuck && <p className={styles.many}>Ya no queda nada que elegir.</p>}
      </div>

      <div className={styles.actions}>
        {step === 'line' && view.axes.length > 1 && <button type="button" onClick={() => onAxis(view.axis === 'row' ? 'column' : 'row')}>{view.axis === 'row' ? 'Elegir columna' : 'Elegir fila'}</button>}
        {canGoBack && <button type="button" onClick={onBack}>Elegir otra</button>}
        {step === 'scry' && !stuck && <button type="button" data-main="true" onClick={() => onScry(kept, order.filter((id) => sunk.has(id)))}>Listo</button>}
        {(decision.optional && step !== 'scry' || stuck) && <button type="button" onClick={onSkip}>{decision.chosenIds.length ? 'Ya está' : 'No, gracias'}</button>}
      </div>
    </section>
  )
}
