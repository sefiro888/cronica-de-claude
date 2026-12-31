import { useEffect, useMemo, useRef, useState } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, type MatchState, type PlayerId } from '../../game'
import { reunionOn, type Encounter } from '../../battle/reunions'
import { SCENARIO_ATLAS, type SceneId } from '../../battle/scenarioEnvironments'
import { miniArt } from '../../utils/assets'
import { narrationFor, narrationLine, openingLine } from '../../progress/narrator'
import styles from './Narrator.module.css'

const STAY_MS = 5600
/** Dos frases y dos caras piden un poco más. */
const MEETING_MS = 7600
const fullHealth = (match: MatchState, id: PlayerId) => COMMANDER_BY_ID[match.players[id].commanderId]?.nexusHealth ?? 35

/**
 * El narrador: una frase sobre el campo, sin caja, que entra y se va sola.
 * `waiting` la retiene mientras hay animaciones o diálogos: nunca compite con
 * lo que está pasando en la mesa.
 */
export function Narrator({ match, me, scenario, waiting }: { match: MatchState; me: PlayerId; scenario: SceneId; waiting: boolean }) {
  const [line, setLine] = useState<{ readonly key: string; readonly text: string; readonly place?: string; readonly meeting?: Encounter }>()
  const story = useRef<{ seed: number; told: Set<string>; full: Record<PlayerId, number> }>(undefined)
  const scene = useMemo(() => SCENARIO_ATLAS.find((entry) => entry.id === scenario), [scenario])

  useEffect(() => {
    if (waiting) return undefined
    let current = story.current
    if (!current || current.seed !== match.seed) {
      current = { seed: match.seed, told: new Set(), full: { player: fullHealth(match, 'player'), ai: fullHealth(match, 'ai') } }
      story.current = current
      // Una partida retomada a medias no vuelve a presentarse.
      if (match.turn > 2) current.told.add('apertura')
    }
    const { told, full, seed } = current
    if (!told.has('apertura') && scene) {
      // Se apunta al salir y no antes: si la mesa cambia entretanto, se vuelve a intentar.
      const timer = window.setTimeout(() => { told.add('apertura'); setLine({ key: `${seed}-apertura`, text: openingLine(scene.lore), place: scene.name }) }, 500)
      return () => window.clearTimeout(timer)
    }
    const moment = narrationFor(match, me, full, told)
    const meeting = moment || match.winner ? undefined : reunionOn(match, told)
    if (meeting) {
      const timer = window.setTimeout(() => { told.add(meeting.id); setLine({ key: `${seed}-${meeting.id}`, text: '', meeting }) }, 500)
      return () => window.clearTimeout(timer)
    }
    if (!moment) return undefined
    const timer = window.setTimeout(() => { told.add(moment); setLine({ key: `${seed}-${moment}`, text: narrationLine(moment, seed) }) }, 700)
    return () => window.clearTimeout(timer)
  }, [match, me, scene, waiting])

  useEffect(() => {
    if (!line) return undefined
    const timer = window.setTimeout(() => setLine(undefined), line.meeting ? MEETING_MS : STAY_MS)
    return () => window.clearTimeout(timer)
  }, [line])

  if (!line) return null
  if (line.meeting) return <div key={line.key} className={styles.meeting} role="status" data-testid="se-conocen">
    {line.meeting.speakers.map(({ name, line: words, cardId }) => <p key={cardId}>
      <img src={miniArt(CARD_BY_ID[cardId]!.art.webp)} alt="" /><span><b>{name}</b>{words}</span>
    </p>)}
  </div>
  return <p key={line.key} className={styles.narrator} role="status" data-testid="narrador">
    {line.place && <small>{line.place}</small>}
    <span>{line.text}</span>
  </p>
}
