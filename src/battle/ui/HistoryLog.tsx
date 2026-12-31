import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { ChronicleEntry } from '../../store/match'
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../../game'
import { miniArt, withBase } from '../../utils/assets'
import styles from './HistoryLog.module.css'
import { TurnBoardView } from './TurnBoardView'
import type { TurnBoard } from './turnBoards'

type Filter = 'all' | 'player' | 'ai'

interface HistoryLogProps {
  /** Crónica con turno y bando. Vacía en partidas guardadas antes de existir. */
  readonly chronicle: readonly ChronicleEntry[]
  /** Frases sueltas de siempre: respaldo para esas partidas antiguas. */
  readonly entries: readonly string[]
  /** Mejora 78: tablero al final de cada turno; pulsar «Turno N» lo despliega. */
  readonly turnBoards?: Readonly<Record<number, TurnBoard>>
  /** Mejora 141: semilla de la partida, para repetirla con «?seed=». */
  readonly seed?: number
}

const FILTERS: readonly { id: Filter; label: string }[] = [
  { id: 'all', label: 'Todo' },
  { id: 'player', label: 'Tú' },
  { id: 'ai', label: 'Rival' },
]

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/**
 * Crónica de batalla plegable y navegable. Cerrada muestra solo la última
 * línea para ceder el panel al contexto de juego; abierta agrupa las jugadas
 * por turno, distingue las tuyas de las del rival y se recorre con las
 * flechas. La tecla C la abre desde cualquier parte para repasar qué hizo la
 * IA sin buscar el panel con el ratón.
 */
export const HistoryLog = memo(function HistoryLog({ chronicle, entries, turnBoards, seed }: HistoryLogProps) {
  const [copied, setCopied] = useState(false)
  const [open, setOpen] = useState(false)
  const [shownTurn, setShownTurn] = useState<number>()
  const [filter, setFilter] = useState<Filter>('all')
  const listRef = useRef<HTMLOListElement>(null)
  const focusOnOpen = useRef(false)

  const lines = useMemo<readonly ChronicleEntry[]>(
    () => chronicle.length > 0 ? chronicle : entries.map((text) => ({ turn: 0, text })),
    [chronicle, entries],
  )
  const latest = lines[lines.length - 1]

  // Más reciente arriba, agrupado por turno: es lo que se busca al repasar.
  const groups = useMemo(() => {
    const visible = lines.filter((line) => filter === 'all' || line.by === filter)
    const byTurn: { turn: number; lines: ChronicleEntry[] }[] = []
    for (const line of visible.slice().reverse()) {
      const last = byTurn[byTurn.length - 1]
      if (last && last.turn === line.turn) last.lines.push(line)
      else byTurn.push({ turn: line.turn, lines: [line] })
    }
    return byTurn
  }, [lines, filter])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || isTyping(event.target)) return
      if (event.key.toLowerCase() !== 'c') return
      event.preventDefault()
      setOpen((value) => {
        focusOnOpen.current = !value
        return !value
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!open || !focusOnOpen.current) return
    focusOnOpen.current = false
    listRef.current?.querySelector<HTMLElement>('li[tabindex]')?.focus()
  }, [open])

  // Flechas, Inicio y Fin recorren las jugadas; Esc cierra y devuelve el teclado al tablero.
  const onListKey = (event: ReactKeyboardEvent<HTMLOListElement>) => {
    const items = [...(listRef.current?.querySelectorAll<HTMLElement>('li[tabindex]') ?? [])]
    const index = items.indexOf(document.activeElement as HTMLElement)
    const go = (next: number) => {
      event.preventDefault()
      event.stopPropagation()
      items[Math.max(0, Math.min(items.length - 1, next))]?.focus()
    }
    if (event.key === 'ArrowDown') go(index + 1)
    else if (event.key === 'ArrowUp') go(index - 1)
    else if (event.key === 'Home') go(0)
    else if (event.key === 'End') go(items.length - 1)
    else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      ;(document.activeElement as HTMLElement | null)?.blur()
    }
  }

  return (
    <section className={styles.log} data-open={open}>
      <button className={styles.toggle} onClick={() => setOpen((value) => !value)} aria-expanded={open} title="Crónica de batalla (C)">
        <span>Crónica de batalla</span>
        <span className={styles.chevron} aria-hidden="true">{open ? '▾' : '▸'}</span>
      </button>
      {open ? (
        <>
          {chronicle.length > 0 && (
            <div className={styles.filters} role="group" aria-label="Filtrar crónica">
              {FILTERS.map((option) => (
                <button key={option.id} type="button" aria-pressed={filter === option.id} onClick={() => setFilter(option.id)}>
                  {option.label}
                </button>
              ))}
              <button
                type="button"
                title="Descargar toda la crónica como archivo de texto"
                onClick={() => {
                  const text = lines.map((l) => `${l.turn > 0 ? `[T${l.turn}] ` : ''}${l.text}`).join('\n')
                  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `cronica-nexo-${seed ?? 'partida'}.txt`
                  a.click()
                  URL.revokeObjectURL(url)
                }}
              >
                ⬇ Exportar
              </button>
            </div>
          )}
          <ol className={styles.list} ref={listRef} onKeyDown={onListKey} aria-label="Jugadas, de la más reciente a la más antigua">
            {groups.length === 0 && <li className={styles.empty}>Aún no hay jugadas de este bando.</li>}
            {groups.map((group, groupIndex) => (
              <li key={`${group.turn}-${groupIndex}`} className={styles.turn}>
                {group.turn > 0 && (turnBoards?.[group.turn] ? (
                  <button
                    type="button"
                    className={`${styles.turnLabel} ${styles.turnLabelButton}`}
                    aria-expanded={shownTurn === group.turn}
                    title="Ver el tablero al final de este turno"
                    onClick={() => setShownTurn((current) => current === group.turn ? undefined : group.turn)}
                  >
                    Turno {group.turn} {shownTurn === group.turn ? '▾' : '▸'} tablero
                  </button>
                ) : <span className={styles.turnLabel}>Turno {group.turn}</span>)}
                {shownTurn === group.turn && turnBoards?.[group.turn] && <TurnBoardView turn={group.turn} board={turnBoards[group.turn]!} />}
                <ol>
                  {group.lines.map((line, index) => (
                    <li key={`${line.text}-${index}`} tabIndex={-1} data-by={line.by ?? 'info'}>
                      {line.cardId && CARD_BY_ID[line.cardId]?.art.webp && (
                        <img className={styles.thumb} src={miniArt(CARD_BY_ID[line.cardId]!.art.webp)} alt="" loading="lazy" />
                      )}
                      <span>{line.text}</span>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
          {seed !== undefined && (
            <p className={styles.seed} data-testid="match-seed">
              Semilla <code>{seed}</code>
              <button type="button" onClick={() => {
                const link = `${window.location.origin}${withBase('/battle')}?seed=${seed}`
                void navigator.clipboard?.writeText(link).then(() => setCopied(true), () => setCopied(false))
              }}>{copied ? 'Enlace copiado' : 'Copiar enlace'}</button>
            </p>
          )}
        </>
      ) : (
        latest && <p className={styles.latest}>{latest.text}</p>
      )}
    </section>
  )
})
