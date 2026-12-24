import { useEffect, useState } from 'react'
import { useMatchStore } from '../store/match'
import { useNetworkStore } from '../store/network'
import type { PadButton } from './padReader'
import { buttonName, usePad } from './padStore'
import styles from './PadLegend.module.css'

type Line = readonly [readonly PadButton[] | 'cruceta' | 'derecho', string]
export const MENU_KEYS: readonly Line[] = [['cruceta', 'Moverte'], [['a'], 'Elegir'], [['b'], 'Volver'], [['lb', 'rb'], 'Cambiar de sección'], ['derecho', 'Subir y bajar la página']]
export const BATTLE_KEYS: readonly Line[] = [
  [['lb', 'rb'], 'Recorrer tu mano'], ['cruceta', 'Moverte por el tablero'], [['a'], 'Elegir, mover o atacar'], [['y'], 'Atacar al Nexo'], [['x'], 'Ver la carta'],
  [['lt'], 'Siguiente unidad lista'], [['rt'], 'Todas tus jugadas'], ['derecho', 'Ir a los botones'], [['start'], 'Terminar el turno'], [['back'], 'Pausa'], [['b'], 'Soltar'],
]

export function PadKeys({ lines }: { readonly lines: readonly Line[] }) {
  const family = usePad((state) => state.family)
  return (
    <ul className={styles.keys}>
      {lines.map(([keys, action]) => (
        <li key={action}>
          {keys === 'cruceta' ? <kbd aria-label="Cruceta o joystick izquierdo">✥</kbd> : keys === 'derecho' ? <kbd aria-label="Joystick derecho">◉ der.</kbd>
            : keys.map((key) => <kbd key={key} data-key={key}>{buttonName(family, key)}</kbd>)}
          <span>{action}</span>
        </li>
      ))}
    </ul>
  )
}

const SHOWN_MS = 9000
/** En la mesa, lo justo para empezar: el resto está en Ajustes y no debe tapar el campo. */
const BATTLE_BASICS = BATTLE_KEYS.filter(([, action]) => ['Recorrer tu mano', 'Moverte por el tablero', 'Elegir, mover o atacar', 'Terminar el turno'].includes(action))

/** La chuleta del mando: sale unos segundos al empezar a usarlo y al entrar en una batalla. */
export function PadLegend({ isBattle }: { readonly isBattle: boolean }) {
  const inUse = usePad((state) => state.inUse)
  // En la batalla espera a que se cierre la mano inicial: encima, taparía sus botones.
  const me = useNetworkStore((state) => (state.role === 'guest' ? 'ai' : 'player'))
  const playing = useMatchStore(({ match }) => Boolean(match && !match.winner && match.players[me].mulliganTaken))
  const [shown, setShown] = useState<'menu' | 'batalla'>()
  const place = isBattle ? 'batalla' : 'menu'
  const ready = inUse && (!isBattle || playing)
  useEffect(() => {
    if (!ready) return undefined
    const timer = window.setTimeout(() => setShown(place), SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [ready, place])
  if (!ready || shown === place) return null
  return <aside className={styles.legend} data-battle={isBattle || undefined} data-testid="chuleta-mando"><PadKeys lines={isBattle ? BATTLE_BASICS : MENU_KEYS} /></aside>
}
