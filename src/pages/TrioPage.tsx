import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FactionFaces } from '../components/FactionFaces'
import { ModeHero } from '../components/ModeHero'
import { TrioSeats, trioDeckName as nameOf } from '../components/TrioSeats'
import { TRIO_SIZE, trioAvailable, trioWinner, trioWins } from '../series/trio'
import { PACKS_PER_TRIO, useTrio } from '../store/trio'
import styles from './TrioPage.module.css'

/** H12 · Serie de tres mazos contra la IA: elegir tres, prohibir uno y ganar con los dos que quedan. */
export function TrioPage() {
  const navigate = useNavigate()
  const { series, start, ban, choose, leave } = useTrio()
  const [picked, setPicked] = useState<readonly string[]>([])
  const toggle = (id: string) => setPicked((current) => current.includes(id) ? current.filter((deck) => deck !== id) : current.length < TRIO_SIZE ? [...current, id] : current)
  const winner = series && trioWinner(series)
  const [mine, theirs] = series ? trioWins(series) : [0, 0]

  return (
    <>
      <ModeHero compact={Boolean(series)} painting="territorios-imperios-v1" focus={[0.5, 0.56]} emblem="liga" light="#ffcf5e" eyebrow="Contra la IA" title="Serie de tres mazos">
        <p>Cada uno lleva tres mazos y prohíbe uno del otro. Con el que ya has ganado no puedes repetir: gana quien vence con los dos que le quedan.</p>
      </ModeHero>
      <div className={styles.page}>
        {!series && (
          <section className={styles.panel} aria-labelledby="elige-tres">
            <h2 id="elige-tres">Elige tus tres mazos</h2>
            <p className={styles.picked} role="status" data-testid="trio-elegidos">{picked.length ? picked.map(nameOf).join(' · ') : 'Pulsa tres pueblos. Vuelve a pulsar uno para quitarlo.'} <b>{picked.length} de {TRIO_SIZE}</b></p>
            <button type="button" className={styles.primary} disabled={picked.length !== TRIO_SIZE} onClick={() => { start(picked); setPicked([]); window.scrollTo(0, 0) }}>Empezar la serie</button>
            <FactionFaces selected="" picked={picked} verb="Llevar" onChoose={toggle} />
          </section>
        )}
        {series && (
          <section className={styles.panel} aria-labelledby="serie-estado" data-testid="serie">
            <header className={styles.score}>
              <h2 id="serie-estado">{winner ? winner === 'mine' ? '¡La serie es tuya!' : 'La serie es del rival' : !series.banned ? 'Prohíbe un mazo del rival' : series.next ? `Partida ${series.games.length + 1}: ${nameOf(series.next.mine)} contra ${nameOf(series.next.theirs)}` : `Elige mazo para la partida ${series.games.length + 1}`}</h2>
              <b aria-label={`Vas ${mine} a ${theirs}`}>{mine} – {theirs}</b>
            </header>
            {winner && <p className={styles.note}>{winner === 'mine' ? `Has ganado con tus dos mazos: ${PACKS_PER_TRIO} sobres de premio, además de los de cada partida.` : 'Ha ganado con sus dos mazos antes que tú.'}</p>}
            <div className={styles.sides}>
              <div><h3>Tus mazos</h3><TrioSeats own label="Tus tres mazos" decks={series.mine} free={trioAvailable(series, 'mine')} banned={series.banned?.mine} action="Jugar con este" onPick={series.banned && !series.next && !winner ? choose : undefined} /></div>
              <div><h3>Los del rival</h3><TrioSeats label="Los tres mazos del rival" decks={series.theirs} free={trioAvailable(series, 'theirs')} banned={series.banned?.theirs} action="Prohibir" onPick={series.banned ? undefined : ban} /></div>
            </div>
            {series.banned && series.games.length === 0 && !series.next && <p className={styles.note}>El rival te ha prohibido {nameOf(series.banned.mine)}. Él también elige ahora, sin ver lo que sacas.</p>}
            <div className={styles.actions}>
              {series.next && <button type="button" className={styles.primary} data-testid="jugar-serie" onClick={() => navigate('/battle?serie=1')}>Jugar la partida</button>}
              <button type="button" className={winner ? styles.primary : styles.quiet} onClick={leave}>{winner ? 'Otra serie' : 'Dejar la serie'}</button>
            </div>
            {series.games.length > 0 && <ol className={styles.games}>{series.games.map((game, index) => <li key={index}><b>{game.won ? 'Victoria' : 'Derrota'}</b> {nameOf(game.mine)} contra {nameOf(game.theirs)}</li>)}</ol>}
          </section>
        )}
      </div>
    </>
  )
}
