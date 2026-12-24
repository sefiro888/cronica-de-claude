import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { FACTION_BY_ID, type FactionId, type MatchState, type PlayerId } from '../../game'
import { FactionBattleArt } from './FactionBattleArt'
import { factionReadouts, powerAlerts, type PowerReadout } from './factionPowerHints'
import { ruleReadouts } from './ruleReadouts'
import { groupOngoing, ongoingEffects } from '../../battle/ongoing'
import styles from './FactionPowers.module.css'

const ALERT_MS = 3400
const ONGOING_KEY = 'en-marcha'

const sealOf = (faction: PowerReadout['faction']) => faction === 'horda' ? '#e39562' : faction === 'regla' ? '#b9c4d6' : FACTION_BY_ID[faction].accentColor

function Seal({ faction }: { readonly faction: PowerReadout['faction'] }) {
  return faction === 'horda' || faction === 'regla'
    ? <span aria-hidden="true" className={faction === 'regla' ? styles.ruleMark : styles.hordeMark}>◆</span>
    : <FactionBattleArt faction={faction} kind="seal" />
}

export function FactionPowers({ match, me, ownFaction, rivalFaction, hold = false }: {
  readonly match: MatchState
  /** Mientras se reproduce una animación grande, los avisos esperan su turno. */
  readonly hold?: boolean
  readonly me: PlayerId
  readonly ownFaction?: FactionId
  readonly rivalFaction?: FactionId
}) {
  const readouts = useMemo(() => [...factionReadouts(match, me, ownFaction, rivalFaction), ...ruleReadouts(match, me)], [match, me, ownFaction, rivalFaction])
  const ongoing = useMemo(() => groupOngoing(ongoingEffects(match, me)), [match, me])
  const [openKey, setOpenKey] = useState<string>()
  const [alert, setAlert] = useState<PowerReadout>()
  const stages = useRef<Map<string, string | undefined>>(new Map())

  const [queued, setQueued] = useState<PowerReadout>()

  useEffect(() => {
    const fresh = powerAlerts(stages.current, readouts)
    stages.current = new Map(readouts.map((readout) => [readout.key, readout.stage]))
    if (!fresh.length) return
    const queue = setTimeout(() => setQueued(fresh[fresh.length - 1]), 0)
    return () => clearTimeout(queue)
  }, [readouts])

  useEffect(() => {
    if (!queued || hold) return
    const show = setTimeout(() => { setAlert(queued); setQueued(undefined) }, 250)
    return () => clearTimeout(show)
  }, [queued, hold])

  useEffect(() => {
    if (!alert) return
    const hide = setTimeout(() => setAlert(undefined), ALERT_MS)
    return () => clearTimeout(hide)
  }, [alert])

  useEffect(() => {
    if (!openKey) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpenKey(undefined) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [openKey])

  if (!readouts.length && !ongoing.length) return null
  const open = readouts.find((readout) => readout.key === openKey)
  return (
    <div className={styles.powers} aria-label="Poderes de facción" role="region">
      <div className={styles.row}>
        {readouts.map((readout) => (
          <button
            key={readout.key}
            type="button"
            className={styles.power}
            title={`${readout.label}: ${readout.now}`}
            aria-expanded={openKey === readout.key}
            aria-label={`${readout.label}${readout.side ? ` (${readout.side})` : ''}: ${readout.value}. Pulsa para ver qué hace.`}
            data-tone={readout.tone}
            data-mandate={readout.owner ? readout.owner === me ? 'own' : 'rival' : undefined}
            style={{ '--seal': sealOf(readout.faction) } as CSSProperties}
            onClick={() => setOpenKey((current) => current === readout.key ? undefined : readout.key)}
          >
            <Seal faction={readout.faction} />
            {readout.side && <small>{readout.side}</small>}
            <span>{readout.label}</span>
            <strong key={readout.value}>{readout.value}</strong>
          </button>
        ))}
        {ongoing.length > 0 && (
          <button
            type="button"
            className={styles.power}
            title="Lo que está activo ahora y cuándo se acaba"
            aria-expanded={openKey === ONGOING_KEY}
            aria-label={`En marcha: ${ongoing.length} ${ongoing.length === 1 ? 'efecto' : 'efectos'}. Pulsa para ver cuáles y cuándo se acaban.`}
            data-testid="en-marcha"
            onClick={() => setOpenKey((current) => current === ONGOING_KEY ? undefined : ONGOING_KEY)}
            style={{ '--seal': '#b9c4d6' } as CSSProperties}
          >
            <span aria-hidden="true" className={styles.hourglass}>⧗</span>
            <span>En marcha</span>
            <strong key={ongoing.length}>{ongoing.length}</strong>
          </button>
        )}
      </div>
      {openKey === ONGOING_KEY && ongoing.length > 0 && (
        <div className={styles.detail} data-testid="ongoing-detail" style={{ '--seal': '#b9c4d6' } as CSSProperties}>
          <header>
            <span aria-hidden="true" className={styles.hourglass}>⧗</span>
            <b>Efectos en marcha</b>
            <button type="button" className={styles.close} onClick={() => setOpenKey(undefined)} aria-label="Cerrar los efectos en marcha">×</button>
          </header>
          <ul className={styles.ongoing}>
            {ongoing.map((effect) => (
              <li key={effect.key} data-tone={effect.tone}>
                <b>{effect.what}</b>
                <small>{effect.until}</small>
                <span>{effect.where.join(', ')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {open && (
        <div className={styles.detail} data-testid="faction-power-detail" data-tone={open.tone} style={{ '--seal': sealOf(open.faction) } as CSSProperties}>
          <header>
            <Seal faction={open.faction} />
            <b>{open.label}{open.side ? ` · ${open.side}` : ''}</b>
            <strong>{open.value}</strong>
            <button type="button" className={styles.close} onClick={() => setOpenKey(undefined)} aria-label="Cerrar explicación">×</button>
          </header>
          <p className={styles.now}>{open.now}</p>
          {open.next && <p className={styles.next}>{open.next}</p>}
          <p className={styles.what}>{open.what}</p>
        </div>
      )}
      {alert && (
        <div className={styles.alert} role="status" data-testid="faction-power-alert" data-tone={alert.tone} key={`${alert.key}-${alert.stage}`} style={{ '--seal': sealOf(alert.faction) } as CSSProperties}>
          <Seal faction={alert.faction} />
          <span>
            <b>{alert.alert}</b>
            <small>{alert.now}</small>
          </span>
        </div>
      )}
    </div>
  )
}
