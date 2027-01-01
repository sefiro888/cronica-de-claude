import type { ReactNode } from 'react'
import { FactionFaces } from '../../components/FactionFaces'
import { TrioSeats, trioDeckName } from '../../components/TrioSeats'
import type { TrioStep, TrioWish } from '../../multiplayer/lobby'
import { TRIO_SIZE, trioAvailable, type TrioDecks } from '../../series/trio'
import styles from './TrioRoom.module.css'

interface TrioRoomProps {
  mine: TrioWish
  /** Lo que trae el otro; falta si aún no hay nadie o no ha marcado la serie. */
  theirs?: TrioWish
  step?: TrioStep
  /** La serie ya pactada, con las partidas que lleve. */
  trio?: TrioDecks
  rivalName: string
  /** El mazo con el que entro en la próxima partida. */
  opening?: string
  onDeck: (deck: string) => void
  onClear: () => void
  onBan: (deck: string) => void
  onOpening: (deck: string) => void
}

/** H12 · la serie de tres mazos en la sala: elegir los tuyos, prohibir uno del otro y decidir con cuál sales. */
export function TrioRoom({ mine, theirs, step, trio, rivalName, opening, onDeck, onClear, onBan, onOpening }: TrioRoomProps) {
  const Rival = rivalName.charAt(0).toUpperCase() + rivalName.slice(1)
  const sides = (own: ReactNode, other: ReactNode) => (
    <div className={styles.sides}>
      <div><h4>Tus mazos</h4>{own}</div>
      <div><h4>Los de {rivalName}</h4>{other}</div>
    </div>
  )
  const mineLabel = 'Tus tres mazos'
  const theirsLabel = `Los tres mazos de ${rivalName}`

  if (step === 'ready' && trio) return (
    <div className={styles.trio} data-testid="serie-sala">
      <h3>Elige con cuál {trio.games.length ? `juegas la partida ${trio.games.length + 1}` : 'empiezas'}</h3>
      <p>{Rival} te ha prohibido {trioDeckName(trio.banned!.mine)}. También elige ahora, sin ver lo que sacas.</p>
      {sides(
        <TrioSeats own label={mineLabel} decks={trio.mine} free={trioAvailable(trio, 'mine')} banned={trio.banned?.mine} chosen={opening} chosenLabel="Sales con este" action="Salir con este" onPick={onOpening} />,
        <TrioSeats label={theirsLabel} decks={trio.theirs} free={trioAvailable(trio, 'theirs')} banned={trio.banned?.theirs} />,
      )}
    </div>
  )

  if (step === 'ban' && theirs) {
    const done = mine.ban !== undefined && theirs.decks.includes(mine.ban)
    return (
      <div className={styles.trio} data-testid="serie-sala">
        <h3>{done ? `Falta que ${rivalName} prohíba uno de los tuyos` : `Prohíbe un mazo de ${rivalName}`}</h3>
        <p role="status">{done ? 'Hasta entonces puedes cambiar de idea.' : theirs.ban ? `${Rival} ya ha prohibido uno de los tuyos. Lo verás en cuanto prohíbas tú.` : 'Ninguno ve lo que prohíbe el otro hasta que los dos habéis elegido.'}</p>
        {sides(
          <TrioSeats own label={mineLabel} decks={mine.decks} />,
          <TrioSeats label={theirsLabel} decks={theirs.decks} banned={mine.ban} bannedLabel="Lo prohíbes tú" action="Prohibir" onPick={onBan} />,
        )}
        <button type="button" className={styles.again} onClick={onClear}>Cambiar mis mazos</button>
      </div>
    )
  }

  const count = mine.decks.length
  return (
    <div className={styles.trio} data-testid="serie-sala">
      <h3>Elige tus tres mazos</h3>
      <p className={styles.picked} role="status"><span>{count ? mine.decks.map(trioDeckName).join(' · ') : 'Pulsa tres pueblos. Vuelve a pulsar uno para quitarlo.'}</span><b>{count} de {TRIO_SIZE}</b></p>
      {theirs && <p>{theirs.decks.length === TRIO_SIZE ? `${Rival} ya tiene los suyos.` : `${Rival} está eligiendo: lleva ${theirs.decks.length} de ${TRIO_SIZE}.`}</p>}
      <FactionFaces selected="" picked={mine.decks} verb="Llevar" onChoose={onDeck} />
    </div>
  )
}
