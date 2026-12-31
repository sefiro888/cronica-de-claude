import { useEffect, useRef } from 'react'
import styles from './HowToPlay.module.css'
import { usePreferences } from '../../store/preferences'

/** Clave de localStorage que recuerda si ya se mostró la guía automáticamente. */
export const HOWTO_SEEN_KEY = 'cronicas-nexo-howto-visto'

export const hasSeenHowTo = (): boolean => {
  try {
    return localStorage.getItem(HOWTO_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export const markHowToSeen = (): void => {
  try {
    localStorage.setItem(HOWTO_SEEN_KEY, '1')
  } catch {
    /* almacenamiento no disponible: la guía volverá a aparecer, no es grave */
  }
}

interface Step {
  readonly n: string
  readonly title: string
  readonly body: string
}

const stepsFor = (commanderTrial: boolean): readonly Step[] => [
  { n: '1', title: 'Cartas y Esencia', body: 'En una partida normal empiezas con 10 cartas y robas una al comenzar tu turno. Puedes jugar una fuente de Esencia por turno; las fuentes pagan tus cartas y se recargan al volver tu turno. Quien juega segundo recibe 1 de Esencia temporal extra en sus cuatro primeros turnos.' },
  { n: '2', title: 'Repón la mano al cerrar', body: 'Si terminas tu turno sin cartas, recibes cinco, como máximo dos veces por bando. No llegan en mitad del turno. Después sigues robando una por turno. El robo sigue el orden del mazo: tener solo Esencia no garantiza una criatura. Si se agota, se baraja el descarte para seguir, salvo que actives Fatiga.' },
  { n: '3', title: 'Despliega y avanza', body: `Coloca tus criaturas en tu fila inicial o junto a un aliado asentado: de un turno anterior o que ya haya actuado. Puedes entrar en campo contrario salvo sus dos últimas filas. ${commanderTrial ? 'Máximo seis criaturas por bando, más el comandante aparte. Las estructuras no gastan plaza de criatura. ' : ''}Cada criatura suele mover y atacar una vez por turno; al entrar espera, salvo Impulso para mover o Golpe Veloz para atacar.` },
  { n: '4', title: 'Ataque y defensa frontal', body: 'Mira la previsión antes de atacar. El frente apunta siempre al rival: no se gira. Cuerpo a cuerpo, la defensora devuelve el golpe si la atacan por delante o por las diagonales delanteras, aunque el golpe la mate, salvo habilidades que lo impidan. De lado o por detrás no hay contragolpe normal; a distancia tampoco. Las habilidades defensivas pueden causar daño aparte.' },
  ...(commanderTrial ? [
    { n: '5', title: 'Saca al comandante', body: 'Pulsa «Sacar comandante» y elige una casilla libre de tu fila inicial. Sale gratis, con Ataque 2, alcance 1 y movimiento 1. Salir consume su movimiento de ese turno. Comparte exactamente la Vida del Nexo y mantiene su pasiva y su poder único. Puede volver desde tu fila inicial gastando su movimiento, sin curarse ni recuperar usos.' },
    { n: '6', title: 'Estandarte y victoria', body: 'Con el comandante fuera, el Nexo vacío es inmune: ataca su figura. Estandarte da +1 de Ataque al primer ataque propio por turno de una criatura aliada pegada por un lado; no al comandante ni al contragolpe. Las curas y heridas usan la misma Vida; a cero pierdes. Los costes propios y la Fatiga siguen quitando Vida compartida.' },
  ] : [
    { n: '5', title: 'Quiebra el Nexo', body: 'En este ejercicio o partida anterior, el comandante permanece en el Nexo. Conserva su pasiva y su poder, que cuesta Esencia y se usa una vez por partida. La Vida inicial depende del comandante. Lleva tus criaturas hasta el borde rival: gana quien deje la Vida del Nexo enemigo a cero.' },
  ]),
]

interface HowToPlayProps {
  readonly commanderTrial?: boolean
  readonly onClose: () => void
}

export function HowToPlay({ onClose, commanderTrial = false }: HowToPlayProps) {
  const steps = stepsFor(commanderTrial)
  const keys = usePreferences((state) => state.keyBindings)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="howto-title">
        <header className={styles.head}>
          <small>Cómo jugar</small>
          <h2 id="howto-title">Tu primera crónica</h2>
          <p>Las reglas de esta partida, paso a paso.</p>
        </header>
        <ol className={styles.steps}>
          {steps.map((step) => (
            <li key={step.n} className={styles.step}>
              <span className={styles.num} aria-hidden="true">{step.n}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <section className={styles.shortcuts}>
          <h3>También se juega con el teclado</h3>
          <ul>
            <li><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> mueven el cursor por el tablero</li>
            <li><kbd>Enter</kbd> actúa en la casilla enfocada (elegir, mover, atacar o desplegar)</li>
            <li><kbd>N</kbd> ataca al Nexo rival con la unidad elegida</li>
            <li><kbd>1</kbd>…<kbd>9</kbd> eligen la carta de la mano en esa posición</li>
            <li><kbd>{keys.endTurn.toUpperCase()}</kbd> cede el turno · <kbd>{keys.inspect.toUpperCase()}</kbd> ficha de la carta · <kbd>{keys.tuckHand.toUpperCase()}</kbd> esconde la mano · <kbd>{keys.overview.toUpperCase()}</kbd> muestra todas tus jugadas · clic derecho marca una casilla · <kbd>Esc</kbd> cancela (se cambian en Ajustes)</li>
            <li><kbd>C</kbd> abre la crónica de batalla; las flechas recorren las jugadas</li>
            <li><kbd>Z</kbd> acerca la cámara a la ficha elegida · <kbd>V</kbd> vista desde arriba · <kbd>F1</kbd>…<kbd>F3</kbd> vistas guardadas (<kbd>Mayús</kbd> + <kbd>F1</kbd>…<kbd>F3</kbd> guarda la actual)</li>
          </ul>
        </section>
        <button ref={closeRef} className={styles.confirm} type="button" onClick={onClose}>
          Entendido, a jugar
        </button>
      </section>
    </div>
  )
}
