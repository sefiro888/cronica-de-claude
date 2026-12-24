import type { CardDefinition } from '../../game'
import { miniArt } from '../../utils/assets'
import type { DeckAdvice, DeckOdds } from './deckMath'
import styles from './DeckInsight.module.css'

interface Props {
  readonly odds: DeckOdds | undefined
  readonly advice: readonly DeckAdvice[]
  /** Cartas de acción que faltan para llegar a treinta. */
  readonly missing: number
  readonly canFinish: boolean
  readonly onFinish: () => void
  readonly onAdd: (card: CardDefinition) => void
  readonly onInspect: (cardId: string) => void
}

/** Lo que el mazo va a hacer en la mesa: con qué empieza, en qué flojea y el botón de terminarlo. */
export function DeckInsight({ odds, advice, missing, canFinish, onFinish, onAdd, onInspect }: Props) {
  const quiet = !odds && missing <= 0 && advice.length === 0
  if (quiet) return null
  return (
    <section className={styles.insight} aria-label="Cómo va a jugar este mazo" data-testid="cuentas-mazo">
      {missing > 0 && (
        <div className={styles.finish}>
          <p><strong>{missing === 1 ? 'Falta 1 carta' : `Faltan ${missing} cartas`} de acción.</strong> Deja las que te gusten y el resto se elige con lo que mejor les va de tu colección.</p>
          <button type="button" disabled={!canFinish} onClick={onFinish}>Termínamelo</button>
        </div>
      )}
      {odds && missing <= 0 && (
        <p className={styles.odds}>
          Empiezas con <b>{odds.sources.toLocaleString('es')} fuentes</b> de media en la mano
          {odds.steady < 100 && <>, y de tres a seis el <b>{odds.steady} %</b> de las veces</>}.
          {odds.both !== undefined && <> En tu tercer turno tienes fuentes de los dos pueblos el <b data-low={odds.both < 75 || undefined}>{odds.both} %</b> de las veces.</>}
          {' '}Junto a cada carta está la probabilidad de haberla visto antes de tu quinto turno.
        </p>
      )}
      {advice.map((tip) => (
        <div key={tip.id} className={styles.tip} data-testid="punto-flaco">
          <p>{tip.text}</p>
          {tip.fixes.length > 0 && (
            <ul>
              {tip.fixes.map((card) => (
                <li key={card.id}>
                  <button type="button" className={styles.card} onClick={() => onInspect(card.id)} aria-label={`Ver la ficha de ${card.name}`}>
                    <img src={miniArt(card.art.webp)} alt="" loading="lazy" decoding="async" />{card.name}
                  </button>
                  <button type="button" className={styles.plus} onClick={() => onAdd(card)} aria-label={`Añadir ${card.name} al mazo`}>+</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  )
}
