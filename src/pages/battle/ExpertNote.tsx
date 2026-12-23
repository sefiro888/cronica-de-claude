import type { ExpertAdvice } from '../../game/expertAdvice'
import styles from './OrdersDock.module.css'

/** F24 · el consejo del experto: la jugada y, sobre todo, por qué. */
export function ExpertNote({ advice, portrait, onClose }: { advice: ExpertAdvice; portrait?: string; onClose: () => void }) {
  return (
    <aside className={styles.advice} role="status" aria-label="Consejo del experto">
      {portrait ? <img src={portrait} alt="" /> : <span aria-hidden="true">💡</span>}
      <p><strong>{advice.play}</strong>Por qué: {advice.reason}.</p>
      <button type="button" onClick={onClose} aria-label="Cerrar el consejo">✕</button>
    </aside>
  )
}
