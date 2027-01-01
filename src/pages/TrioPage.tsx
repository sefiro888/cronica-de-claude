import { useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { FACTION_BY_ID, STARTER_DECKS, commanderForDeck } from '../game'
import { FactionFaces } from '../components/FactionFaces'
import { ModeHero } from '../components/ModeHero'
import { TRIO_SIZE, trioAvailable, trioWinner, trioWins, type TrioSeries, type TrioSide } from '../series/trio'
import { usePreferences } from '../store/preferences'
import { PACKS_PER_TRIO, useTrio } from '../store/trio'
import { commanderPortrait } from '../utils/commanderArt'
import styles from './TrioPage.module.css'

const deckOf = (id: string) => STARTER_DECKS.find((deck) => deck.id === id)!
const nameOf = (id: string) => FACTION_BY_ID[deckOf(id).faction].name

function Seats({ series, side, action, onPick }: { series: TrioSeries; side: TrioSide; action?: string; onPick?: (deck: string) => void }) {
  const commanderByDeck = usePreferences((state) => state.commanderByDeck)
  const free = trioAvailable(series, side)
  return (
    <ul className={styles.seats} data-side={side} aria-label={side === 'mine' ? 'Tus tres mazos' : 'Los tres mazos del rival'}>
      {series[side].map((id) => {
        const deck = deckOf(id)
        const out = series.banned?.[side] === id
        const used = !out && !free.includes(id)
        const label = out ? 'Prohibido' : used ? 'Ya ha ganado' : undefined
        const body = <>
          <img src={commanderPortrait(commanderForDeck(deck, side === 'mine' ? commanderByDeck[id] : undefined))} alt="" />
          <span><strong>{nameOf(id)}</strong>{(label ?? action) && <small>{label ?? action}</small>}</span>
        </>
        return (
          <li key={id} data-out={out || undefined} data-used={used || undefined} style={{ '--accent': FACTION_BY_ID[deck.faction].accentColor } as CSSProperties}>
            {onPick && !label ? <button type="button" onClick={() => onPick(id)}>{body}</button> : <div>{body}</div>}
          </li>
        )
      })}
    </ul>
  )
}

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
              <div><h3>Tus mazos</h3><Seats series={series} side="mine" action={series.banned && !series.next && !winner ? 'Jugar con este' : undefined} onPick={series.banned && !series.next && !winner ? choose : undefined} /></div>
              <div><h3>Los del rival</h3><Seats series={series} side="theirs" action={series.banned ? undefined : 'Prohibir'} onPick={series.banned ? undefined : ban} /></div>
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
