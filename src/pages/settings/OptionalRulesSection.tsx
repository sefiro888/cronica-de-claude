import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { OPTIONAL_RULES } from '../../game'
import { usePreferences } from '../../store/preferences'
import styles from '../SettingsPage.module.css'
import { Toggle } from './Toggle'

const GROUPS = [...new Set(OPTIONAL_RULES.map(({ group }) => group))]

/** Ajustes → Reglas opcionales: todas apagadas de serie y solo para la escaramuza. */
export function OptionalRulesSection() {
  const active = usePreferences((state) => state.optionalRules)
  const setRule = usePreferences((state) => state.setOptionalRule)
  const clear = usePreferences((state) => state.clearOptionalRules)
  const section = useRef<HTMLElement>(null)
  const { hash } = useLocation()
  // «Jugar» enlaza aquí directamente.
  useEffect(() => { if (hash === '#reglas') section.current?.scrollIntoView({ block: 'start' }) }, [hash])
  return (
    <section ref={section} id="reglas" className={styles.section}>
      <h2>Reglas opcionales</h2>
      <p>Cambian cómo se juega la escaramuza contra la IA, que también sabe usarlas. La Liga, la Torre y las lecciones siguen con las reglas de siempre. Se aplican al empezar la siguiente partida.</p>
      {GROUPS.map((group) => (
        <div key={group} role="group" aria-label={group} className={styles.ruleGroup}>
          <h3>{group}</h3>
          {OPTIONAL_RULES.filter((rule) => rule.group === group).map(({ id, name, text }) => (
            <Toggle key={id} label={name} hint={text} pressed={active.includes(id)} onChange={(on) => setRule(id, on)} />
          ))}
        </div>
      ))}
      {active.length > 0 && <button type="button" className={styles.reset} style={{ marginTop: 18 }} onClick={clear}>Volver a las reglas de siempre</button>}
    </section>
  )
}
