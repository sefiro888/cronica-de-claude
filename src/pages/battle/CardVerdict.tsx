import { usePlayNotes, VERDICTS } from '../../store/playNotes'
import styles from './Notebook.module.css'

/** Marcar la carta que se está leyendo (G47): un toque y queda en el cuaderno. */
export function CardVerdict({ cardId }: { readonly cardId: string }) {
  const marked = usePlayNotes((state) => state.cards[cardId])
  const toggle = usePlayNotes((state) => state.toggleVerdict)
  return (
    <div className={styles.verdict} role="group" aria-label="Tu opinión de esta carta" data-testid="opinion-carta">
      <span>¿Qué te parece?</span>
      {VERDICTS.map(({ id, label, hint }) => (
        <button key={id} type="button" title={hint} aria-pressed={marked?.includes(id) ?? false} onClick={() => toggle(cardId, id)}>{label}</button>
      ))}
    </div>
  )
}
