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

const STEPS: readonly Step[] = [
  {
    n: '1',
    title: 'Canaliza Esencia',
    body: 'Empiezas con 10 cartas y robas una al comenzar tu turno. Si te quedas sin cartas que usar, o solo te quedan fuentes, robas una mano nueva de 10 al momento; y si empiezas tu turno con una o dos, las conservas y robas hasta tener 10. Si el mazo se agota, se baraja tu cementerio para seguir robando. Cada turno puedes jugar una fuente de Esencia: es el maná que paga tus cartas. Quien juega segundo tiene 1 de Esencia más en cada uno de sus cuatro primeros turnos, para que empezar no sea una ventaja.',
  },
  {
    n: '2',
    title: 'Despliega tus cartas',
    body: 'Selecciona una unidad de la mano y colócala en tu fila inicial, o junto a una tuya que ya haya actuado, sin pasar de la mitad del tablero. Cuesta Esencia; el número del círculo es su precio. Las unidades luchan; los hechizos resuelven un efecto y se descartan.',
  },
  {
    n: '3',
    title: 'Mueve y ataca',
    body: 'Selecciona una unidad del tablero para ver a dónde puede moverse y a quién puede atacar. Las unidades recién invocadas suelen esperar un turno, salvo que tengan Impulso o Golpe Veloz.',
  },
  {
    n: '4',
    title: 'Quiebra el Nexo',
    body: 'Cada bando tiene un Nexo con 35 de Vida. Lleva tus unidades hasta el borde rival y golpea su Nexo. El primero en reducir el Nexo enemigo a cero gana la crónica.',
  },
]

interface HowToPlayProps {
  readonly onClose: () => void
}

export function HowToPlay({ onClose }: HowToPlayProps) {
  const keys = usePreferences((state) => state.keyBindings)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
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
          <p>Cuatro pasos y estás listo para quebrar el Nexo rival.</p>
        </header>
        <ol className={styles.steps}>
          {STEPS.map((step) => (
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
