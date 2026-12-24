import { useState, type CSSProperties, type FormEvent } from 'react'
import { FACTION_BY_ID, PLAYABLE_FACTIONS, type FactionId } from '../../game'
import { addPlayer, MAX_PLAYER_NAME, MAX_PLAYERS, playerName, rememberChoice, switchPlayer, usePlayers, type Player } from '../../store/players'
import { usePreferences } from '../../store/preferences'
import { daysAgo } from '../../store/whatsNew'
import { withBase } from '../../utils/assets'
import { essenceArt } from '../../utils/essences'
import { StandardCloth } from '../standard/StandardCloth'
import styles from './PlayerRoster.module.css'

const TROUBLE = {
  'sin-sitio': 'No queda sitio en el navegador para guardar a quien está jugando. No se ha cambiado nada.',
  perdido: 'No encuentro lo guardado de ese jugador. No se ha cambiado nada.',
} as const

const describe = ({ summary: { cards, matches }, lastAt }: Player, active: boolean, now: number): string => {
  if (!lastAt && !active) return 'Aún no ha jugado'
  const parts = [matches ? `${matches} ${matches === 1 ? 'partida' : 'partidas'}` : '', cards ? `${cards} ${cards === 1 ? 'carta conseguida' : 'cartas conseguidas'}` : ''].filter(Boolean)
  return parts.join(', ') || (active ? 'Acaba de empezar' : `Entró ${daysAgo(lastAt, now)}`)
}

/** Los jugadores de este ordenador, cada uno bajo su estandarte. Pulsar uno es ponerse a jugar con él. */
export function PlayerRoster({ onStay, canAdd = true }: { readonly onStay?: () => void; readonly canAdd?: boolean }) {
  const { active, players } = usePlayers((state) => state.roster)
  const reducedMotion = usePreferences((state) => state.reducedMotion)
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<string>()
  const [adding, setAdding] = useState(false)
  const [now] = useState(() => Date.now())

  const enter = async (id: string) => {
    if (id === active) { rememberChoice(); onStay?.(); return }
    setBusy(true)
    setTrouble(undefined)
    const result = await switchPlayer(id)
    if (result === 'listo') {
      rememberChoice()
      // Los almacenes en memoria son todavía de quien se va: se recarga antes de que escriban nada.
      window.location.assign(import.meta.env.BASE_URL)
      return
    }
    setBusy(false)
    setTrouble(TROUBLE[result])
  }

  return (
    <div className={styles.roster} aria-busy={busy || undefined}>
      <ul>
        {players.map((player, index) => (
          <li key={player.id}>
            <button type="button" className={styles.player} disabled={busy} aria-current={player.id === active || undefined} onClick={() => void enter(player.id)}
              style={{ '--accent': FACTION_BY_ID[player.faction].accentColor } as CSSProperties}>
              <StandardCloth faction={player.faction} standard={player.standard} wave={!reducedMotion && player.id === active} />
              <strong>{playerName(player, index)}</strong>
              <span>{describe(player, player.id === active, now)}</span>
              {player.id === active && <small>Jugando ahora</small>}
            </button>
          </li>
        ))}
        {canAdd && !adding && players.length < MAX_PLAYERS && (
          <li><button type="button" className={styles.add} disabled={busy} onClick={() => setAdding(true)}><i aria-hidden="true">+</i>Añadir jugador</button></li>
        )}
      </ul>
      {trouble && <p role="alert" className={styles.trouble}>{trouble}</p>}
      {adding && <NewPlayer busy={busy} onCancel={() => setAdding(false)} onTrouble={setTrouble} onReady={(id) => void enter(id)} />}
    </div>
  )
}

function NewPlayer({ busy, onCancel, onReady, onTrouble }: {
  readonly busy: boolean
  readonly onCancel: () => void
  readonly onReady: (id: string) => void
  readonly onTrouble: (text: string) => void
}) {
  const [name, setName] = useState('')
  const [faction, setFaction] = useState<FactionId>('fury')
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const id = await addPlayer(name, faction)
    usePlayers.getState().refresh()
    if (id) onReady(id)
    else onTrouble(TROUBLE['sin-sitio'])
  }
  return (
    <form className={styles.form} onSubmit={(event) => void submit(event)}>
      <label><span>Su nombre</span><input autoFocus required maxLength={MAX_PLAYER_NAME} value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" /></label>
      <fieldset>
        <legend>Pueblo para empezar: {FACTION_BY_ID[faction].name}</legend>
        <div className={styles.peoples}>
          {PLAYABLE_FACTIONS.map(({ id, name: label }) => (
            <button key={id} type="button" aria-pressed={faction === id} aria-label={label} title={label} onClick={() => setFaction(id)}>
              <img src={withBase(essenceArt(id))} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      </fieldset>
      <p>Empieza con las cartas de su mazo inicial. Lo tuyo se queda guardado tal como está.</p>
      <div className={styles.actions}>
        <button type="button" onClick={onCancel} disabled={busy}>Cancelar</button>
        <button type="submit" className={styles.go} disabled={busy || !name.trim()}>Crear y jugar</button>
      </div>
    </form>
  )
}
