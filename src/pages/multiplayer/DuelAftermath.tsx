import { SCENARIO_ATLAS } from '../../battle/scenarioEnvironments'
import type { ArenaId } from '../../multiplayer/lobby'
import { TrioSeats } from '../../components/TrioSeats'
import { reopenTrio, trioAvailable } from '../../series/trio'
import { seriesDone, seriesLine, tallyLine, useDuel } from '../../store/duel'
import styles from './DuelAftermath.module.css'

/** ¿Queda serie por jugar? El botón de revancha pasa a ser «Siguiente partida». */
export const useSeriesPending = (): boolean =>
  useDuel((state) => Boolean(state.duel?.terms.series && !seriesDone(state.duel.wins)))

/** H12 · en la serie de tres mazos hay que decir con cuál sigues; si solo queda uno, ya está dicho. */
export const useNextDeck = (picked: string | undefined): { readonly picking: boolean; readonly deck?: string } => {
  const trio = useDuel((state) => state.duel?.trio)
  if (!trio) return { picking: false }
  const free = trioAvailable(reopenTrio(trio), 'mine')
  return { picking: true, deck: picked && free.includes(picked) ? picked : free.length === 1 ? free[0] : undefined }
}

/** Tras un duelo con otra persona: cómo va la serie, cómo vais entre vosotros y, si has perdido, qué campo quieres. */
export function DuelAftermath({ arena, onArena, deck, onDeck, locked }: {
  arena?: ArenaId
  onArena: (arena: ArenaId | undefined) => void
  deck?: string
  onDeck: (deck: string) => void
  locked: boolean
}) {
  const duel = useDuel((state) => state.duel)
  const tally = useDuel((state) => state.duel && state.rivals[state.duel.rival.id])
  if (!duel) return null
  const rival = duel.rival.name || 'tu rival'
  const trio = duel.trio && reopenTrio(duel.trio)
  return (
    <div className={styles.aftermath} data-testid="marcador-duelo">
      {duel.terms.series && <strong>{seriesLine(duel.wins, duel.rival.name || 'Tu rival', Boolean(trio))}</strong>}
      <span>Contra {rival}: {tallyLine(tally).replace(/^V/, 'v')}</span>
      {duel.lostLast ? (
        <label>
          Has perdido, así que empiezas la siguiente y eliges campo:
          <select value={arena ?? ''} disabled={locked} onChange={(event) => onArena(SCENARIO_ATLAS.find((scene) => scene.id === event.target.value)?.id as ArenaId | undefined)}>
            <option value="">Que salga por sorteo</option>
            {SCENARIO_ATLAS.map((scene) => <option key={scene.id} value={scene.id}>{scene.name}</option>)}
          </select>
        </label>
      ) : <span>En la siguiente, {rival} elige el campo y empieza.</span>}
      {trio && (
        <div className={styles.decks}>
          <h3>{seriesDone(duel.wins) ? 'Si queréis otra serie, ¿con cuál empiezas?' : 'Tu mazo para la siguiente'}</h3>
          <TrioSeats compact own label="Tus tres mazos" decks={trio.mine} free={trioAvailable(trio, 'mine')} banned={trio.banned?.mine} chosen={deck} action="Elegir" onPick={locked ? undefined : onDeck} />
          <h3>Los de {rival}</h3>
          <TrioSeats compact label={`Los tres mazos de ${rival}`} decks={trio.theirs} free={trioAvailable(trio, 'theirs')} banned={trio.banned?.theirs} />
        </div>
      )}
    </div>
  )
}
