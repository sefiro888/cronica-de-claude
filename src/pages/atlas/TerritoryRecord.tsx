import { FACTION_BY_ID, type FactionId } from '../../game'
import type { SceneId } from '../../battle/scenarioEnvironments'
import { MEDAL_LABELS, medalFor, nextMedalHint } from '../../progress/medals'
import { useProgress } from '../../progress/store'
import styles from './TerritoryRecord.module.css'

const date = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

/** Lo que tú has hecho en un territorio: su medalla y tu primera victoria con su pueblo. */
export function TerritoryRecord({ scene, faction }: { scene: SceneId; faction: FactionId }) {
  const mastery = useProgress((state) => state.scenarios[scene])
  const conquest = useProgress((state) => state.conquests[faction])
  const medal = medalFor(mastery)
  const hint = nextMedalHint(mastery)
  const name = FACTION_BY_ID[faction].name
  return <section className={styles.record} aria-label="Tu historia aquí" data-testid="historia-territorio">
    <span className={styles.medal} data-medal={medal ?? 'ninguna'} aria-hidden="true"><i /></span>
    <div>
      <strong>{medal ? MEDAL_LABELS[medal] : 'Sin medalla todavía'}</strong>
      {hint && <p>{hint}</p>}
      {conquest
        ? <p>{conquest.at
          ? `Tu primera victoria con ${name} fue el ${date.format(conquest.at)}, con ${conquest.commander ?? 'su comandante'} y en ${conquest.turns} turnos, frente a ${conquest.rival}.`
          : `Ya has ganado con ${name}: su camino al Nexo está encendido.`}</p>
        : <p>Aún no has ganado con {name}.</p>}
    </div>
  </section>
}
