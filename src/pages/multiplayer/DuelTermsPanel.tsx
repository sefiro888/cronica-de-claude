import type { ReactNode } from 'react'
import { OPTIONAL_RULES, type OptionalRuleId } from '../../game'
import { SCENARIO_ATLAS } from '../../battle/scenarioEnvironments'
import { MAX_ARENAS, SERIES_GOAL, arenaPool, type ArenaId, type LobbyWish } from '../../multiplayer/lobby'
import { withBase } from '../../utils/assets'
import styles from './DuelTermsPanel.module.css'

interface DuelTermsPanelProps {
  mine: LobbyWish
  /** Sin rival en la sala todavía se pueden dejar hechas las propuestas. */
  theirs?: LobbyWish
  rivalName: string
  onArena: (id: ArenaId) => void
  onVeto: (id: ArenaId) => void
  onRule: (id: OptionalRuleId) => void
  onSeries: () => void
  onTrio: () => void
  /** Los mazos de la serie de tres, mientras no los quieran los dos. */
  children?: ReactNode
}

const SCENES = SCENARIO_ATLAS.map((scene) => ({ ...scene, id: scene.id as ArenaId }))
const sceneName = (id: ArenaId): string => SCENES.find((scene) => scene.id === id)?.name ?? id

/** «Los dos», «solo tú», «solo tu amigo»: qué falta para que algo entre en la partida. */
const standing = (mine: boolean, theirs: boolean | undefined, rivalName: string): { readonly state: 'both' | 'mine' | 'theirs' | 'none'; readonly text: string } =>
  mine && theirs ? { state: 'both', text: 'Acordado' }
    : mine ? { state: 'mine', text: theirs === undefined ? 'La propones' : `Falta ${rivalName}` }
      : theirs ? { state: 'theirs', text: `${rivalName} la propone` } : { state: 'none', text: '' }

export function DuelTermsPanel({ mine, theirs, rivalName, onArena, onVeto, onRule, onSeries, onTrio, children }: DuelTermsPanelProps) {
  const pool = theirs ? arenaPool(mine, theirs) : mine.arenas
  const series = standing(mine.series, theirs?.series, rivalName)
  const trio = standing(Boolean(mine.trio), theirs && Boolean(theirs.trio), rivalName)
  return (
    <section className={styles.terms} aria-label="Lo que se juega">
      <div className={styles.block}>
        <h2>Campo de batalla</h2>
        <p>
          Propón hasta {MAX_ARENAS === 2 ? 'dos' : MAX_ARENAS} y veta uno de los de {theirs ? rivalName : 'tu rival'}. Al empezar se sortea entre los que queden
          {pool.length > 0 ? <>: <strong data-testid="campos-en-juego">{pool.map(sceneName).join(' o ')}</strong>.</> : ' y, si nadie propone, se juega en casa de uno de los dos.'}
        </p>
        <div className={styles.arenas}>
          {SCENES.map((scene) => {
            const wanted = mine.arenas.includes(scene.id)
            const theirsWants = theirs?.arenas.includes(scene.id) ?? false
            const vetoed = mine.veto === scene.id || (wanted && theirs?.veto === scene.id)
            return (
              <div key={scene.id} className={styles.arena} data-wanted={wanted || undefined} data-rival={theirsWants || undefined} data-vetoed={vetoed || undefined}>
                <button type="button" aria-pressed={wanted} onClick={() => onArena(scene.id)}>
                  <img src={withBase(scene.panorama)} alt="" loading="lazy" />
                  <strong>{scene.name}</strong>
                  <span>{vetoed ? 'Vetado' : wanted && theirsWants ? 'Lo queréis los dos' : wanted ? 'Lo propones tú' : theirsWants ? `Lo propone ${rivalName}` : scene.setting}</span>
                </button>
                {theirsWants && !wanted && (
                  <button type="button" className={styles.veto} aria-pressed={mine.veto === scene.id} onClick={() => onVeto(scene.id)}>
                    {mine.veto === scene.id ? 'Quitar veto' : 'Vetar'}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className={styles.block}>
        <h2>Reglas de la partida</h2>
        <p>Entra lo que marquéis los dos. Lo que marque solo uno se queda fuera.</p>
        <div className={styles.rules}>
          <button type="button" className={styles.rule} aria-pressed={mine.series} data-state={series.state} onClick={onSeries}>
            <strong>Serie al mejor de tres</strong>
            <span>Gana quien llegue a {SERIES_GOAL}. Quien pierde una elige el campo de la siguiente y empieza.</span>
            <em>{series.text}</em>
          </button>
          <button type="button" className={styles.rule} aria-pressed={Boolean(mine.trio)} data-state={trio.state} onClick={onTrio}>
            <strong>Serie de tres mazos</strong>
            <span>Cada uno lleva tres y prohíbe uno del otro. Con el que ganas no repites: vence quien gana con los dos que le quedan.</span>
            <em>{trio.text}</em>
          </button>
          {OPTIONAL_RULES.map(({ id, name, text }) => {
            const { state, text: label } = standing(mine.rules.includes(id), theirs?.rules.includes(id), rivalName)
            return (
              <button type="button" key={id} className={styles.rule} aria-pressed={mine.rules.includes(id)} data-state={state} onClick={() => onRule(id)}>
                <strong>{name}</strong><span>{text}</span><em>{label}</em>
              </button>
            )
          })}
        </div>
        {children}
      </div>
    </section>
  )
}
