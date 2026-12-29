import { useEffect, useRef, useState } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, type MatchState, type PlayerId } from '../../game'
import { currentTape } from '../../store/matchTape'
import { downloadNotebook, REPORT_LIMIT, usePlayNotes, VERDICTS } from '../../store/playNotes'
import styles from './Notebook.module.css'

/**
 * Cuaderno de juego: «Esto está mal» (G46) guarda la mesa exacta con un
 * comentario, y debajo quedan las cartas marcadas mientras se jugaba (G47).
 */
export function Notebook({ match, me, recent, onClose, onInspect }: {
  readonly match: MatchState
  readonly me: PlayerId
  readonly recent: readonly string[]
  readonly onClose: () => void
  readonly onInspect: (cardId: string) => void
}) {
  const { cards, reports, addReport, removeReport, toggleVerdict } = usePlayNotes()
  const [text, setText] = useState('')
  const [saved, setSaved] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { box.current?.focus() }, [])
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', close, true)
    return () => window.removeEventListener('keydown', close, true)
  }, [onClose])

  const save = () => {
    addReport({ text, turn: match.turn, me, state: match, recent, tape: currentTape() })
    setText('')
    setSaved(true)
  }
  const marked = Object.entries(cards).filter(([id]) => CARD_BY_ID[id])
  const empty = reports.length === 0 && marked.length === 0

  return (
    // Escribir aquí no puede pulsar los atajos de la batalla (la «e» cedería el turno).
    <aside className={styles.panel} role="dialog" aria-label="Cuaderno de juego" data-testid="cuaderno" onKeyDown={(event) => event.stopPropagation()}>
      <header><b>Cuaderno de juego</b><button type="button" onClick={onClose} aria-label="Cerrar el cuaderno">×</button></header>
      <div className={styles.body}>
        <section>
          <h3>Esto está mal</h3>
          <p>Cuenta qué ves raro. Se guarda la mesa exactamente como está ahora, para poder abrirla tal cual y arreglarlo.</p>
          <textarea ref={box} rows={3} maxLength={600} value={text} placeholder="Por ejemplo: el Coselete debía tener 2 de escudo y no lo tiene" onChange={(event) => { setText(event.target.value); setSaved(false) }} />
          <button type="button" className={styles.save} disabled={!text.trim()} onClick={save}>Guardar esta posición</button>
          {saved && <p role="status" className={styles.saved}>Guardada en el turno {match.turn}. Puedes seguir jugando.</p>}
          {reports.length > 0 && (
            <ul className={styles.reports}>
              {reports.map((report) => (
                <li key={report.id}>
                  <span><b>Turno {report.turn}</b> {report.text}</span>
                  <button type="button" onClick={() => removeReport(report.id)} aria-label={`Borrar el aviso del turno ${report.turn}`}>×</button>
                </li>
              ))}
            </ul>
          )}
          {reports.length >= REPORT_LIMIT && <p className={styles.hint}>Caben {REPORT_LIMIT}: el siguiente sustituye al más antiguo. Descárgalos antes si te interesan.</p>}
        </section>
        <section>
          <h3>Cartas marcadas</h3>
          {marked.length === 0
            ? <p>Abre la ficha de cualquier carta y dile si es demasiado fuerte, floja, cara o no se entiende. Aparecerá aquí.</p>
            : <ul className={styles.cards}>
              {marked.map(([id, verdicts]) => (
                <li key={id}>
                  <button type="button" className={styles.name} onClick={() => onInspect(id)}>{CARD_BY_ID[id]!.name}</button>
                  {verdicts.map((verdict) => (
                    <button key={verdict} type="button" className={styles.tag} title="Quitar esta marca" onClick={() => toggleVerdict(id, verdict)}>{VERDICTS.find((entry) => entry.id === verdict)?.label} ×</button>
                  ))}
                </li>
              ))}
            </ul>}
        </section>
      </div>
      <footer>
        <button type="button" disabled={empty} onClick={downloadNotebook}>⬇ Descargar el cuaderno</button>
        <small>Un archivo para repasarlo juntos. No sale nada de tu equipo hasta que tú lo mandes.</small>
      </footer>
    </aside>
  )
}
