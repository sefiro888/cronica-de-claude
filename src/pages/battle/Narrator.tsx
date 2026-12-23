import { useEffect, useMemo, useRef, useState } from 'react'
import { COMMANDER_BY_ID, type MatchState, type PlayerId } from '../../game'
import { SCENARIO_ATLAS, type SceneId } from '../../battle/scenarioEnvironments'
import { narrationFor, narrationLine, openingLine } from '../../progress/narrator'
import styles from './Narrator.module.css'

const STAY_MS = 5600
const fullHealth = (match: MatchState, id: PlayerId) => COMMANDER_BY_ID[match.players[id].commanderId]?.nexusHealth ?? 35

/**
 * El narrador: una frase sobre el campo, sin caja, que entra y se va sola.
 * `waiting` la retiene mientras hay animaciones o diálogos: nunca compite con
 * lo que está pasando en la mesa.
 */
export function Narrator({ match, me, scenario, waiting }: { match: MatchState; me: PlayerId; scenario: SceneId; waiting: boolean }) {
  const [line, setLine] = useState<{ readonly key: string; readonly text: string; readonly place?: string }>()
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
    if (!moment) return undefined
    const timer = window.setTimeout(() => { told.add(moment); setLine({ key: `${seed}-${moment}`, text: narrationLine(moment, seed) }) }, 700)
    return () => window.clearTimeout(timer)
  }, [match, me, scene, waiting])

  useEffect(() => {
    if (!line) return undefined
    const timer = window.setTimeout(() => setLine(undefined), STAY_MS)
    return () => window.clearTimeout(timer)
  }, [line])

  if (!line) return null
  return <p key={line.key} className={styles.narrator} role="status" data-testid="narrador">
    {line.place && <small>{line.place}</small>}
    <span>{line.text}</span>
  </p>
}
