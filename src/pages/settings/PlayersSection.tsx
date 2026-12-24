import { useEffect, useState } from 'react'
import { PlayerRoster } from '../../components/players/PlayerRoster'
import { MAX_PLAYER_NAME, playerName, removePlayer, renamePlayer, usePlayers, type Player } from '../../store/players'
import { browserVault } from '../../store/playerVault'
import { downloadJson } from '../../utils/downloadJson'
import styles from '../SettingsPage.module.css'
import own from './PlayersSection.module.css'

/** Ajustes → Quién juega en este ordenador (G48). */
export function PlayersSection() {
  const { roster, refresh } = usePlayers()
  const [leaving, setLeaving] = useState<Player>()
  useEffect(refresh, [refresh])
  const alone = roster.players.length === 1
  const rename = (player: Player, name: string) => {
    if (name.trim() === player.name) return
    renamePlayer(player.id, name)
    refresh()
  }
  const keepCopy = async (player: Player) => {
    const backup = await browserVault.get(player.id)
    if (backup) downloadJson(`cronicas-del-nexo-${player.name || 'jugador'}.json`, backup)
  }
  return (
    <section id="jugadores" className={styles.section} aria-labelledby="jugadores-titulo" data-testid="jugadores">
      <h2 id="jugadores-titulo">Quién juega en este ordenador</h2>
      <p>{alone ? 'Si aquí juega alguien más, añádelo: tendrá su colección, sus mazos y su progreso, sin tocar los tuyos.'
        : 'Cada uno tiene su colección, sus mazos y su progreso. Pulsa un estandarte para cambiar de jugador.'}</p>
      <div className={own.roster}><PlayerRoster /></div>
      <ul className={own.names}>
        {roster.players.map((player, index) => (
          <li key={player.id}>
            <label><span className={own.hidden}>Nombre de {playerName(player, index)}</span>
              <input key={player.name} defaultValue={player.name} placeholder={playerName(player, index)} maxLength={MAX_PLAYER_NAME} autoComplete="off"
                onBlur={(event) => rename(player, event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }} />
            </label>
            {player.id === roster.active ? <span>Jugando ahora</span> : <button type="button" onClick={() => setLeaving(player)}>Quitar</button>}
          </li>
        ))}
      </ul>
      {leaving && (
        <div className={own.confirm} role="group" aria-label={`Quitar a ${leaving.name || 'este jugador'}`}>
          <strong>{`¿Quitar a ${leaving.name || 'este jugador'} de este ordenador?`}</strong>
          <span>Se borran para siempre sus cartas, sus mazos y sus partidas. Si quieres poder recuperarlos, guarda antes una copia.</span>
          <div>
            <button type="button" onClick={() => void keepCopy(leaving)}>Guardar una copia</button>
            <button type="button" onClick={() => setLeaving(undefined)}>Dejarlo como está</button>
            <button type="button" className={own.danger} onClick={() => { void removePlayer(leaving.id).then(refresh); setLeaving(undefined) }}>Quitar para siempre</button>
          </div>
        </div>
      )}
    </section>
  )
}
