import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { COMMANDERS, FACTION_BY_ID, STARTER_DECKS, commanderForDeck } from '../game'
import { inviteLink, invitedTo } from '../multiplayer/invite'
import { onlineDeck } from '../multiplayer/onlineDeck'
import { createRoom, joinRoom, type Room, type RoomStatus } from '../multiplayer/room'
import { saveTicket } from '../multiplayer/ticket'
import { useMatchStore } from '../store/match'
import { useNetworkStore } from '../store/network'
import { usePreferences } from '../store/preferences'
import { agree, agreeTrio, MAX_DUELIST_NAME, trioStep, type DuelTerms } from '../multiplayer/lobby'
import { reopenTrio, trioAvailable } from '../series/trio'
import { useLobbyWish, useRivalWish } from '../multiplayer/useLobbyWish'
import { useDecks } from '../store/decks'
import { openDuel, seriesLine, tallyLine, useDuel } from '../store/duel'
import { withBase } from '../utils/assets'
import { FactionSigil } from '../components/FactionSigil'
import { DuelTermsPanel } from './multiplayer/DuelTermsPanel'
import { duelistName, FaceOff } from './multiplayer/FaceOff'
import { TrioRoom } from './multiplayer/TrioRoom'
import styles from './MultiplayerPage.module.css'
import { callCommander } from '../services/commanderCalls'

type Mode = 'idle' | 'hosting' | 'joining'

export function MultiplayerPage() {
  const navigate = useNavigate()
  const invitation = invitedTo(useLocation().search)
  const preferences = usePreferences()
  const ownDeck = onlineDeck(preferences.selectedDeckId)
  const ownCommander = commanderForDeck(ownDeck, preferences.commanderByDeck[ownDeck.id])
  const [mode, setMode] = useState<Mode>('idle')
  const [room, setRoom] = useState<Room>()
  const [status, setStatus] = useState<RoomStatus>('waiting')
  const [joinCode, setJoinCode] = useState(invitation ?? '')
  const [error, setError] = useState<string>()
  const [copied, setCopied] = useState<'code' | 'link'>()
  const roomRef = useRef<Room>(undefined)
  const { wish, ...lobby } = useLobbyWish()
  const rival = useRivalWish(room, wish)
  const rivalName = rival ? duelistName(rival.duelist, 'tu rival') : 'tu rival'
  const name = useDuel((state) => state.name)
  const rivals = useDuel((state) => state.rivals)
  const duel = useDuel((state) => state.duel)
  const lists = useDecks((state) => state.lists)
  const activeList = useDecks((state) => state.active[ownDeck.id])
  /** El rival ya ha entrado en el campo: lo pactado no se toca y solo falta seguirle. */
  const [rivalInside, setRivalInside] = useState<Room>()
  // H12 · serie de tres mazos: si la quieren los dos, no se entra hasta tenerla pactada y el mazo elegido.
  const step = trioStep(wish, rival)
  const pact = agreeTrio(wish, rival)
  const trio = pact && reopenTrio((room && rival && openDuel(duel, room.code, rival.duelist.id, pact)?.trio) ?? pact)
  const [pick, setPick] = useState<string>()
  const opening = trio && pick && trioAvailable(trio, 'mine').includes(pick) ? pick : undefined

  useEffect(() => () => roomRef.current?.leave(), [])

  const attach = useCallback((next: Room) => {
    roomRef.current?.leave()
    roomRef.current = next
    setRoom(next)
    setStatus(next.getStatus())
    next.onStatusChange(setStatus)
  }, [])

  useEffect(() => {
    if (!room) return undefined
    return room.onMessage('lobby-go', () => setRivalInside(room))
  }, [room])

  const handleCreate = () => {
    setError(undefined)
    setMode('hosting')
    attach(createRoom())
  }

  const handleJoin = () => {
    const code = joinCode.trim()
    if (code.length < 4) {
      setError('El código de sala tiene al menos 4 caracteres.')
      return
    }
    setError(undefined)
    setMode('joining')
    attach(joinRoom(code))
  }

  const handleLeave = () => {
    roomRef.current?.leave()
    roomRef.current = undefined
    setRoom(undefined)
    setMode('idle')
    setJoinCode('')
    setError(undefined)
  }

  const enterBattle = () => {
    if (!room) return
    // Sin este reset, una partida en solitario que quedara persistida de una
    // sesión anterior parecería ya en marcha (con su propio mulligan resuelto)
    // en vez de esperar a la partida en red recién sembrada por el anfitrión.
    useMatchStore.getState().reset()
    // Billete de vuelta: si la pestaña se recarga en mitad de la batalla,
    // BattlePage sabrá a qué sala y con qué papel tiene que reengancharse.
    saveTicket({ code: room.code, role: room.role })
    // Lo pactado se congela aquí. Quien lo aplica es el anfitrión, al sembrar la partida.
    if (rival) {
      const terms: DuelTerms = agree(wish, rival)
      useDuel.getState().begin(room.code, rival.duelist, terms, pact, opening)
    } else useDuel.getState().leave()
    room.send('lobby-go', {})
    useNetworkStore.getState().setRoom(room, room.role)
    // La sala ya no es responsabilidad de esta pantalla: BattlePage se encarga
    // de salir de ella cuando la partida termine o se abandone.
    roomRef.current = undefined
    navigate('/battle')
  }

  const copy = async (what: 'code' | 'link') => {
    if (!room) return
    try {
      await navigator.clipboard.writeText(what === 'link' ? inviteLink(room.code) : room.code)
      setCopied(what)
      setTimeout(() => setCopied(undefined), 1500)
    } catch {
      setError('No se pudo copiar. Copia el código a mano.')
    }
  }

  const tally = rival && (duel?.code === room?.code && duel?.terms.series && duel.wins.some(Boolean)
    ? seriesLine(duel.wins, rivalName, Boolean(duel.trio))
    : tallyLine(rivals[rival.duelist.id]))
  const trioRoom = wish.trio && (
    <TrioRoom mine={wish.trio} theirs={rival?.trio} step={step} trio={trio} rivalName={rivalName} opening={opening}
      onDeck={lobby.toggleTrioDeck} onClear={lobby.clearTrioDecks} onBan={lobby.banTrioDeck} onOpening={setPick} />
  )

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <small>Multijugador · en pruebas</small>
        <h1>Juega contra un amigo</h1>
        <p>Crea una sala y pásale el enlace a tu amigo, o entra con el código que te han dado.</p>
      </header>

      {invitation && mode === 'idle' && (
        <section className={styles.invitation} aria-label="Invitación a una sala">
          <div><strong>Te han invitado a la sala {invitation}</strong><span>Elige tu mazo aquí abajo y entra cuando quieras: tu rival te está esperando.</span></div>
          <button className={styles.joinButton} onClick={handleJoin}>Entrar en la sala</button>
        </section>
      )}

      {error && <p className={styles.error}>{error}</p>}

      {mode !== 'idle' && room && (
        <div className={styles.lobby}>
          <div className={styles.codeDisplay}>
            <small>Código de la sala</small>
            <div className={styles.codeRow}>
              <strong>{room.code}</strong>
              {mode === 'hosting' && (
                <button className={styles.copyButton} onClick={() => void copy('code')}>{copied === 'code' ? '¡Copiado!' : 'Copiar'}</button>
              )}
            </div>
            {mode === 'hosting' && (
              <button className={styles.inviteButton} onClick={() => void copy('link')}>{copied === 'link' ? '¡Enlace copiado! Pásaselo a tu amigo' : 'Copiar enlace de invitación'}</button>
            )}
          </div>
          <div className={styles.status} data-connected={status === 'connected'} data-failed={status === 'error'}>
            {status === 'connected'
              ? '● Rival conectado'
              : status === 'error'
                ? '⚠ Sin conexión con el servidor de partidas'
                : '○ Esperando al rival…'}
          </div>
          {/* Un fallo del servidor se parecía exactamente a «el otro aún no ha
              entrado»: los dos jugadores esperaban indefinidamente sin saber
              que el problema no era el rival. */}
          {status === 'error' && (
            <div className={styles.connectionError} role="alert">
              <strong>No se ha podido conectar con el servidor de partidas.</strong>
              <span>{room.getError()}</span>
              {/* El servidor gratuito se pausa solo tras una semana sin uso: ver ESTADO. */}
              <span>Comprueba tu conexión, sal de la sala y vuelve a intentarlo. Si sigue igual, el servidor puede estar en pausa; mientras tanto puedes jugar contra la IA con normalidad.</span>
            </div>
          )}
          {status === 'connected' && room.hasVersionGap() && (
            <div className={styles.connectionError} role="alert">
              <strong>Tu rival y tú tenéis versiones distintas del juego.</strong>
              <span>Las reglas podrían no coincidir y la partida fallar a medias. Salid los dos de la sala, recargad la página con F5 y volved a entrar.</span>
            </div>
          )}
          {rival && step ? <>{trioRoom}<p className={styles.note}>{tally}</p></> : rival ? (
            <FaceOff mine={wish.duelist} theirs={rival.duelist} tally={tally!} />
          ) : <p className={styles.note}>Juegas con <strong>{ownCommander.name}</strong> ({FACTION_BY_ID[ownDeck.faction].name}).</p>}
          {rivalInside === room && <p className={styles.note} role="status"><strong>{rival?.duelist.name || 'Tu rival'} ya está en el campo de batalla.</strong> Te está esperando.</p>}
          {status === 'connected' && <button className={styles.enterButton} onClick={enterBattle} disabled={Boolean(step) && !opening}>{room.hasVersionGap() ? 'Entrar de todos modos' : 'Entrar a la batalla'}</button>}
          <button className={styles.leaveButton} onClick={handleLeave}>Salir de la sala</button>
        </div>
      )}

      {mode === 'idle' && (
        <div className={styles.choices}>
          <button className={styles.choice} onClick={handleCreate}>
            <strong>Crear sala</strong>
            <span>Te da un enlace para tu amigo. Juegas con {ownCommander.name}{wish.duelist.deckName ? ` y tu mazo «${wish.duelist.deckName}»` : ''}: puedes cambiarlo más abajo.</span>
          </button>
          <div className={styles.choice}>
            <strong>Unirse a sala</strong>
            <span>Escribe el código que te ha dado tu rival.</span>
            <div className={styles.joinRow}>
              <input
                className={styles.codeInput}
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                placeholder="CÓDIGO"
                maxLength={8}
                aria-label="Código de sala"
              />
              <button className={styles.joinButton} onClick={handleJoin}>Unirse</button>
            </div>
          </div>
        </div>
      )}

      {mode === 'idle' && (
        <label className={styles.nameField}>
          <span className={styles.deckPickerLabel}>Tu nombre en la sala</span>
          <input value={name} maxLength={MAX_DUELIST_NAME} placeholder="Cómo te verá tu rival" autoComplete="off"
            onChange={(event) => useDuel.getState().setName(event.target.value)} />
          <small>Se guarda en este navegador y solo lo ve quien juega contigo.</small>
        </label>
      )}

      {mode === 'idle' && <section className={styles.deckPicker} aria-label="Elige tu mazo para esta escaramuza">
        <span className={styles.deckPickerLabel}>Tu mazo para esta partida</span>
        <div className={styles.deckOptions}>
          {STARTER_DECKS.map((deck) => {
            // El líder ELEGIDO, no el de la baraja: cada facción tiene dos y
            // es con el elegido con quien se juega también aquí.
            const commander = commanderForDeck(deck, preferences.commanderByDeck[deck.id])
            const selected = deck.id === ownDeck.id
            return (
              <button
                key={deck.id}
                className={`${styles.deckOption} ${styles.factionCard} ${styles[deck.faction]}`}
                data-selected={selected}
                aria-pressed={selected}
                onClick={() => preferences.setSelectedDeck(deck.id)}
                title={deck.name}
              >
                {commander && <img src={withBase(commander.art.webp ?? commander.art.fallback)} alt="" loading="lazy" />}
                <span className={styles.factionTitle}><FactionSigil faction={deck.faction} size="small" decorative />{FACTION_BY_ID[deck.faction].name}</span>
                <strong>{commander?.name ?? deck.name}</strong>
                <span className={styles.factionDescription}>{FACTION_BY_ID[deck.faction].description}</span>
              </button>
            )
          })}
        </div>
      </section>}

      {/* Elegir líder también aquí: en multijugador se juega con el comandante
          elegido, y sin este control habría que salir a «Jugar» para cambiarlo. */}
      {mode === 'idle' && (() => {
        const deck = ownDeck
        const leaders = COMMANDERS.filter((option) => option.faction === deck.faction)
        const chosen = commanderForDeck(deck, preferences.commanderByDeck[deck.id])
        return (
          <section className={styles.leaderPicker} aria-label={`Comandante de ${deck.name}`}>
            <span className={styles.deckPickerLabel}>Al mando</span>
            <div className={styles.deckOptions}>
              {leaders.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={styles.deckOption}
                  data-selected={option.id === chosen.id}
                  aria-pressed={option.id === chosen.id}
                  onClick={() => { preferences.setCommander(deck.id, option.id); callCommander(option) }}
                  title={option.rules}
                >
                  {option.name}
                </button>
              ))}
            </div>
            <small className={styles.leaderRules}>{chosen.rules}</small>
            <p className={styles.leaderRules}><strong>{chosen.power.name}</strong> · {chosen.power.description}</p>
            {lists.some((list) => list.deckId === deck.id) && (
              <label className={styles.listPicker}>
                <span className={styles.deckPickerLabel}>Con qué lista</span>
                <select value={activeList ?? ''} onChange={(event) => useDecks.getState().setActive(deck.id, event.target.value || undefined)}>
                  <option value="">{deck.name} (baraja del juego)</option>
                  {lists.filter((list) => list.deckId === deck.id).map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}
                </select>
                {activeList && !wish.duelist.deckName && <small className={styles.leaderRules}>Esa lista no está completa: jugarás con la baraja del juego hasta que la termines en Mazos.</small>}
              </label>
            )}
          </section>
        )
      })()}

      {rivalInside !== room || !room ? (
        <DuelTermsPanel mine={wish} theirs={rival} rivalName={rivalName}
          onArena={lobby.toggleArena} onVeto={lobby.toggleVeto} onRule={lobby.toggleRule} onSeries={lobby.toggleSeries} onTrio={lobby.toggleTrio}>
          {!step && trioRoom}
        </DuelTermsPanel>
      ) : null}
    </div>
  )
}
