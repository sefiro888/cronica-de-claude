import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { alreadyChosen, usePlayers } from '../../store/players'
import { withBase } from '../../utils/assets'
import { PlayerRoster } from './PlayerRoster'
import styles from './PlayerGate.module.css'

/** Con varios jugadores en el ordenador, al abrir el juego se pregunta quién va a jugar. */
export function PlayerGate() {
  const [asking, setAsking] = useState(() => usePlayers.getState().roster.players.length > 1 && !alreadyChosen())
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (asking) box.current?.querySelector<HTMLElement>('[aria-current]')?.focus() }, [asking])
  if (!asking) return null
  return (
    <div ref={box} className={styles.gate} role="dialog" aria-modal="true" aria-labelledby="quien-juega" data-testid="quien-juega"
      style={{ '--painting': `url("${withBase('/assets/interface/nexo-convergencia-v1.webp')}")` } as CSSProperties}>
      <h1 id="quien-juega">¿Quién juega?</h1>
      <PlayerRoster canAdd={false} onStay={() => setAsking(false)} />
    </div>
  )
}
