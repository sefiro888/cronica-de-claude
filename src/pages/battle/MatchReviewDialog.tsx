import { useEffect, useMemo, useRef, useState } from 'react'
import { CARD_BY_ID, COMMANDER_BY_ID, type MatchState, type PlayerId } from '../../game'
import type { MatchTape } from '../../game/tape'
import { alternativeFor, nextDraws, reviewMatch, type Alternative, type MatchReview, type ReviewMoment, type ReviewTurn } from '../../battle/matchReview'
import { MiniBoard } from '../../learning/MiniReel'
import { miniNexus, miniPieces } from '../../learning/miniFrame'
import { frameOf } from '../../learning/sampleMatch'
import { miniArt } from '../../utils/assets'
import styles from './MatchReviewDialog.module.css'

const SLICE_MS = 10

/** Trabaja a ratos cortos: repasar una partida larga no puede dejar la pantalla congelada. */
const inSlices = <T,>(work: Generator<void, T>, done: (value: T) => void): (() => void) => {
  let timer = 0
  const go = () => {
    const started = performance.now()
    let step = work.next()
    while (!step.done && performance.now() - started < SLICE_MS) step = work.next()
    if (step.done) done(step.value)
    else timer = window.setTimeout(go, 8)
  }
  timer = window.setTimeout(go, 0)
  return () => window.clearTimeout(timer)
}

type Hint = Alternative | 'ninguna'

export interface MatchReviewDialogProps {
  readonly tape: MatchTape
  readonly me: PlayerId
  readonly onClose: () => void
  /** Vuelve a jugar desde ese turno. Sin ella (partidas con otra persona) solo se mira. */
  readonly onRetry?: (state: MatchState) => void
}

/**
 * Repaso al terminar (G20, G21 y G22): qué decidió la partida, qué otra cosa se
 * podía hacer, qué cartas venían después y volver a jugar desde un turno.
 */
export function MatchReviewDialog({ tape, me, onClose, onRetry }: MatchReviewDialogProps) {
  const [review, setReview] = useState<MatchReview>()
  const [hints, setHints] = useState<Readonly<Record<number, Hint>>>({})
  const [picked, setPicked] = useState<number>()
  const panel = useRef<HTMLElement>(null)

  useEffect(() => { panel.current?.focus() }, [])
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', close, true)
    return () => window.removeEventListener('keydown', close, true)
  }, [onClose])

  useEffect(() => inSlices(reviewMatch(tape, me), setReview), [tape, me])

  // Las alternativas se piensan de una en una, cuando ya se está mirando el repaso.
  const pending = review?.moments.find(({ turn }) => !hints[turn])
  useEffect(() => {
    if (!pending) return
    return inSlices(alternativeFor(pending, me), (found) => setHints((known) => ({ ...known, [pending.turn]: found ?? 'ninguna' })))
  }, [pending, me])

  const names: Readonly<Record<PlayerId, string>> = useMemo(() => ({
    player: COMMANDER_BY_ID[tape.opening.players.player.commanderId]?.name ?? 'Tú',
    ai: COMMANDER_BY_ID[tape.opening.players.ai.commanderId]?.name ?? 'Rival',
  }), [tape])
  const turns = review?.turns ?? []
  const chosen = turns[Math.min(picked ?? Math.floor(turns.length / 2), turns.length - 1)]

  return (
    <div className={styles.backdrop} role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section ref={panel} tabIndex={-1} className={styles.panel} role="dialog" aria-modal="true" aria-label="Repaso de la partida" data-testid="repaso">
        <header>
          <div><small>La partida, por dentro</small><h2>Repaso</h2></div>
          <button type="button" onClick={onClose} aria-label="Cerrar el repaso">×</button>
        </header>
        {!review ? <p className={styles.waiting} role="status">Volviendo a jugar la partida para mirarla despacio…</p> : (
          <div className={styles.body}>
            <section aria-labelledby="momentos">
              <h3 id="momentos">{review.moments.length === 1 ? 'El momento que la decidió' : 'Los momentos que la decidieron'}</h3>
              {review.moments.length === 0 && <p className={styles.quiet}>Nada dio un vuelco de golpe: se decidió poco a poco.</p>}
              <div className={styles.moments}>
                {review.moments.map((moment) => <Moment key={moment.turn} moment={moment} me={me} names={names} hint={hints[moment.turn]} onRetry={onRetry} />)}
              </div>
            </section>
            {onRetry && chosen && (
              <section aria-labelledby="volver" className={styles.retry}>
                <div className={styles.retryBoard}><MiniBoard frame={stillFrame(chosen)} /></div>
                <div>
                  <h3 id="volver">Volver a intentarlo</h3>
                  <p>Elige un turno tuyo y juega desde ahí contra la IA, con la mesa y la mano que tenías. Es para probar: no cuenta en tu historial ni da premios.</p>
                  <label className={styles.slider}>
                    <span>Turno <b>{chosen.turn}</b></span>
                    <input type="range" min={0} max={turns.length - 1} value={turns.indexOf(chosen)} aria-valuetext={`Turno ${chosen.turn}`} onChange={(event) => setPicked(Number(event.target.value))} />
                  </label>
                  <ul className={styles.hand} aria-label="Tu mano en ese turno">
                    {chosen.state.players[me].hand.map(({ instanceId, cardId }) => CARD_BY_ID[cardId] && (
                      <li key={instanceId} title={CARD_BY_ID[cardId]!.name}><img src={miniArt(CARD_BY_ID[cardId]!.art.webp)} alt={CARD_BY_ID[cardId]!.name} /></li>
                    ))}
                  </ul>
                  <button type="button" className={styles.main} onClick={() => onRetry(chosen.state)} data-testid="jugar-desde">Jugar desde el turno {chosen.turn}</button>
                </div>
              </section>
            )}
            {review.end.winner && (
              <section aria-labelledby="venian">
                <h3 id="venian">Qué venía después</h3>
                <p className={styles.quiet}>Las cinco cartas siguientes de cada mazo, en el orden en que se habrían robado.</p>
                <div className={styles.draws}>
                  {([me, me === 'player' ? 'ai' : 'player'] as const).map((owner) => (
                    <div key={owner}>
                      <b>{owner === me ? 'Tu mazo' : 'Mazo rival'}</b>
                      <ul>
                        {nextDraws(review.end, owner).map(({ instanceId, card }) => (
                          <li key={instanceId}><img src={miniArt(card.art.webp)} alt="" /><span>{card.name}</span></li>
                        ))}
                        {nextDraws(review.end, owner).length === 0 && <li className={styles.none}>No quedaba ninguna.</li>}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

const stillFrame = ({ turn, state }: ReviewTurn) => ({
  title: `Turno ${turn}`, caption: 'La mesa al empezar ese turno.', pieces: miniPieces(state), nexus: miniNexus(state),
})

function Moment({ moment, me, names, hint, onRetry }: {
  readonly moment: ReviewMoment
  readonly me: PlayerId
  readonly names: Readonly<Record<PlayerId, string>>
  readonly hint?: Hint
  readonly onRetry?: (state: MatchState) => void
}) {
  const frame = useMemo(() => frameOf(moment.before, moment.move, moment.after, names), [moment, names])
  const good = moment.swing > 0
  return (
    <article className={styles.moment} data-tone={good ? 'good' : 'bad'}>
      <header><b>Turno {moment.turn} · {moment.by === me ? 'tú' : 'el rival'}</b><span>{good ? 'Te dio ventaja' : 'Te costó caro'}</span></header>
      <MiniBoard frame={frame} />
      <p>{moment.text}</p>
      <div className={styles.other} aria-live="polite">
        {!hint ? <em>Pensando qué más se podía hacer…</em>
          : hint === 'ninguna' ? <em>No había una jugada claramente mejor.</em>
            : <>
              <strong>También se podía{moment.answer && moment.answer.turn !== moment.turn ? ` (turno ${moment.answer.turn})` : ''}:</strong>
              <ol>{hint.steps.slice(0, 5).map((step, index) => <li key={index}>{step}</li>)}</ol>
              {hint.steps.length > 5 && <em>…y {hint.steps.length - 5} jugadas más.</em>}
            </>}
      </div>
      {onRetry && moment.answer && <button type="button" onClick={() => onRetry(moment.answer!.state)}>Probar desde el turno {moment.answer.turn}</button>}
    </article>
  )
}
