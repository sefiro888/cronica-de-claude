import styles from '../BattlePage.module.css'

interface DevourChoicesProps {
  readonly targets: readonly { readonly id: string; readonly name: string }[]
  readonly onSelect: (targetId: string) => void
}

/** La acción destruye una ficha propia: el objetivo se elige expresamente en el panel. */
export function DevourChoices({ targets, onSelect }: DevourChoicesProps) {
  if (targets.length === 0) return null
  return (
    <section className={styles.devourChoices} aria-label="Alimentarse de un aliado">
      <strong>Alimentarse</strong>
      <p>Destruye una Cría o Herbívoro aliado para recuperar toda tu Vida. Gasta el ataque y no activa Depredar. Si no atacas este turno, Hambre te hará perder 1 de Vida.</p>
      {targets.map((target) => (
        <button key={target.id} onClick={() => onSelect(target.id)}>Alimentarse de {target.name}</button>
      ))}
    </section>
  )
}
