import { SCENARIO_ATLAS } from '../../battle/scenarioEnvironments'
import type { ArenaId } from '../../multiplayer/lobby'
import { seriesDone, seriesLine, tallyLine, useDuel } from '../../store/duel'
import styles from './DuelAftermath.module.css'

/** ¿Queda serie por jugar? El botón de revancha pasa a ser «Siguiente partida». */
export const useSeriesPending = (): boolean =>
  useDuel((state) => Boolean(state.duel?.terms.series && !seriesDone(state.duel.wins)))

/** Tras un duelo con otra persona: cómo va la serie, cómo vais entre vosotros y, si has perdido, qué campo quieres. */
export function DuelAftermath({ arena, onArena, locked }: { arena?: ArenaId; onArena: (arena: ArenaId | undefined) => void; locked: boolean }) {
  const duel = useDuel((state) => state.duel)
  const tally = useDuel((state) => state.duel && state.rivals[state.duel.rival.id])
  if (!duel) return null
  const rival = duel.rival.name || 'tu rival'
  return (
    <div className={styles.aftermath} data-testid="marcador-duelo">
      {duel.terms.series && <strong>{seriesLine(duel.wins, duel.rival.name || 'Tu rival')}</strong>}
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
    </div>
  )
}
