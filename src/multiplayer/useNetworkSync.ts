import { useEffect, useRef, useState } from 'react'
import { COMMANDER_BY_ID, createMatch, mulliganOpeningHand, type GameAction, type MatchState, type PlayerId } from '../game'
import { deriveSeed } from '../game/random'
import { useDuel } from '../store/duel'
import { useMatchStore } from '../store/match'
import { adoptTape, currentTape } from '../store/matchTape'
import { reopenTrio, trioAvailable, type TrioSide } from '../series/trio'
import { checkTape } from '../learning/readTape'
import { useNetworkStore } from '../store/network'
import { usePreferences, type ScenarioId } from '../store/preferences'
import { SCENARIO_OPTIONS } from '../battle/scenarioCatalog'
import { boardLayoutForScenario, factionForScenario, resolveScenario } from '../battle/scenarioForFaction'
import type { Room, RoomRole } from './room'
import { guestIntentSchema } from './guestIntent'
import { commanderOfDuelist, deckOfDuelist, drawArena, drawStarter, isArena, type ArenaId } from './lobby'
import { ownPeerDeck, readPeerDeck, type PeerDeck } from './peerDeck'

type NetworkIntent =
  | { kind: 'action'; action: GameAction }
  | { kind: 'mulligan'; ids: readonly string[] }

interface StatePayload {
  match: MatchState
  message?: string
  scenario?: ScenarioId
  /** ¿Se juega al mejor de tres? Lo decide el anfitrión al sembrar, con lo que marcaron los dos. */
  series?: boolean
  presentation?: Pick<ReturnType<typeof useMatchStore.getState>, 'lastPlay' | 'castImpacts' | 'bestPlay' | 'matchLog' | 'history'>
}

/**
 * El anfitrión (engine seat 'player') es la única autoridad: crea la partida,
 * aplica cualquier jugada —propia o del invitado— con el motor de siempre y
 * retransmite el MatchState resultante. El invitado (engine seat 'ai') nunca
 * muta su copia local: solo la reemplaza con lo que llega del anfitrión, y
 * envía sus jugadas como "intenciones" para que el anfitrión las aplique.
 */
export type LinkStatus = 'ok' | 'reconnecting' | 'lost'

export const OFFLINE_INTENT_MESSAGE = 'Sin conexión con el anfitrión: la jugada no se ha enviado. Repítela cuando vuelva la conexión.'

/**
 * Cuánto se aguanta con el rival ausente antes de dar la partida por perdida.
 * Un F5, un túnel o un móvil que bloquea la pantalla tardan segundos en
 * volver; con el corte anterior (5 s y a la calle) cualquiera de esas cosas
 * mataba la partida de los dos.
 */
const RECONNECT_WINDOW_MS = 60_000
const GUEST_ACTION_TYPES = new Set<GameAction['type']>([
  'resolve-choice', 'choose-spark', 'draw', 'play-resource', 'play-card', 'move',
  'break-obstacle', 'toggle-gate', 'devour-ally', 'attack-piece', 'attack-nexus', 'commander-power', 'end-turn',
  'prepare-reaction', 'build-terrain', 'ascend',
])

/** Qué revancha pide cada lado: con su mazo o con el del otro (H11). */
export type RematchAsk = 'same' | 'swap'

/**
 * H12 · en la serie de tres mazos solo se sienta uno que quede libre. Quien pida
 * otro (recargó a medias y trae el de siempre) juega con el primero que le queda.
 */
const seatDeck = (side: TrioSide, asked: PeerDeck): PeerDeck => {
  const trio = useDuel.getState().duel?.trio
  const free = trio && trioAvailable(reopenTrio(trio), side)
  return !free || free.includes(asked.deckId) ? asked : { deckId: free[0]! }
}

/**
 * Siembra una partida con lo pactado en la sala: campo sorteado (o el que elige
 * quien perdió la anterior), reglas que quieren los dos y quién abre.
 */
const sowDuel = (room: Room, hostAsked: PeerDeck, guestAsked: PeerDeck, choice: { readonly arena?: ArenaId; readonly starter?: PlayerId } = {}): void => {
  const hostDeck = seatDeck('mine', hostAsked)
  const guestDeck = seatDeck('theirs', guestAsked)
  const host = deckOfDuelist(hostDeck)
  const guest = deckOfDuelist(guestDeck)
  if (!host || !guest) return
  const seed = Date.now() >>> 0
  const terms = useDuel.getState().duel?.terms
  const network = useNetworkStore.getState()
  const arena = choice.arena ?? (terms && drawArena(terms.arenas, seed)) ?? resolveScenario(network.scenario ?? 'auto', host.deck.faction)
  network.setScenario(arena)
  useDuel.getState().setArena(arena)
  useMatchStore.getState().startFromMatch(createMatch(host.deck, guest.deck, seed, {
    commanderTrial: true,
    boardLayout: boardLayoutForScenario(arena),
    playerCommanderId: hostDeck.commanderId,
    aiCommanderId: guestDeck.commanderId,
    rules: terms?.rules,
    homeFaction: factionForScenario(arena),
    startingPlayer: choice.starter ?? drawStarter(seed),
  }))
  // Después de sembrar: la partida nueva borra el aviso anterior.
  if (guest.replaced) room.send('error', 'Tu mazo propio no encaja en las reglas de esta sala: juegas con la baraja de tu facción.')
  else if (guestDeck !== guestAsked) room.send('error', 'Ese mazo no entra en la serie: juegas con el primero que te queda.')
}

const presentationFor = (state: ReturnType<typeof useMatchStore.getState>) => ({
  lastPlay: state.lastPlay,
  castImpacts: state.castImpacts,
  bestPlay: state.bestPlay,
  matchLog: state.matchLog,
  history: state.history,
})

/** La vista del invitado conserva los tamaños públicos, no los identificadores
 * ni modificadores de las cartas ocultas del anfitrión. La autoridad conserva
 * el estado real.
 *
 * Mejora 136: además se ocultan (1) la semilla real, que junto a la lista
 * pública del mazo permitía reconstruir el orden de robo del anfitrión; se
 * envía una derivada, estable durante la partida; (2) los estados del azar de
 * combate y de Chispa, que adelantaban tiradas; y (3) el identificador y la
 * carta de los robos del anfitrión: los ids son la posición en la lista del
 * mazo (`player-card-17`) y delataban qué carta se robaba. */
export const GUEST_SEED_SALT = 0x5eed
export const guestMatchView = (match: MatchState): MatchState => {
  const host = match.players.player
  const hidden = (size: number, zone: string) => Array.from({ length: size }, (_, index) => ({
    instanceId: `hidden-host-${zone}-${index}`, cardId: 'hidden-card',
  }))
  const secret = new Set([...host.hand, ...host.deck].map((card) => card.instanceId))
  // La reacción preparada se ve, porque el rival te ha visto dejarla; qué carta es, no.
  const preparedReaction = host.preparedReaction && hidden(1, 'reaction')[0]
  const animations = match.animations?.map((event) => event.type === 'draw' && (event.actorId === 'player' || (event.targetId && secret.has(event.targetId)))
    ? { ...event, targetId: undefined, cardId: undefined }
    : event)
  return {
    ...match,
    seed: deriveSeed(match.seed, GUEST_SEED_SALT),
    combatRandomState: undefined,
    sparkRandomState: undefined,
    ...(animations ? { animations } : {}),
    players: { ...match.players, player: {
      ...host, hand: hidden(host.hand.length, 'hand'), deck: hidden(host.deck.length, 'deck'),
      ...(preparedReaction ? { preparedReaction } : {}),
    } },
  }
}

const playingSeries = (): boolean => useDuel.getState().duel?.terms.series ?? false

/** El campo que comparten los dos, ya resuelto. Tras recargar, el anfitrión solo
 * conserva «según tu facción», y cada lado lo entendía con la suya. */
const sharedScene = (match: MatchState) => resolveScenario(
  useNetworkStore.getState().scenario ?? usePreferences.getState().scenario,
  COMMANDER_BY_ID[match.players.player.commanderId]?.faction,
)

/** El canal corta los mensajes grandes. Una partida normal ronda los 60 KB; si se pasa, el invitado se queda sin repetición y nada más. */
const TAPE_LIMIT = 200_000
/** Con la partida acabada ya no hay secretos: el invitado recibe la cinta para poder verla y guardarla. */
const shareTape = (room: Room): void => {
  const tape = currentTape()
  if (tape && useMatchStore.getState().match?.winner && JSON.stringify(tape).length < TAPE_LIMIT) room.send('tape', { tape })
}

export const useNetworkSync = (
  room: Room | undefined,
  role: RoomRole | undefined,
  usualDeckId: string,
  usualCommanderId?: string,
) => {
  // En la serie de tres mazos se juega con el elegido para esta partida, no con el de siempre.
  const picked = useDuel((state) => (state.duel?.trio && state.duel.code === room?.code ? state.duel.deckId : undefined))
  const pickedCommander = usePreferences((state) => (picked ? state.commanderByDeck[picked] : undefined))
  const localDeckId = picked ?? usualDeckId
  const localCommanderId = picked ? pickedCommander : usualCommanderId
  const peerDeck = useRef<PeerDeck>(undefined)
  const [link, setLink] = useState<LinkStatus>('ok')
  /** Acuerdo de revancha: cada lado marca que la quiere; solo cuando ambos
      lo han pedido el anfitrión siembra una partida nueva. */
  const [rematchSelf, setRematchSelf] = useState<RematchAsk>()
  const [rematchPeer, setRematchPeer] = useState<RematchAsk>()
  /** Campo que pide para la siguiente quien perdió la anterior. */
  const nextArena = useRef<ArenaId>(undefined)

  // Detecta cuando el rival se desconecta a mitad de partida (cierra la
  // pestaña, pierde la red…): antes de esto, un corte dejaba la pantalla
  // congelada sin ninguna pista de qué había pasado.
  useEffect(() => {
    if (!room) return undefined
    // Diferido: evita anidar el setState de reinicio dentro del cuerpo
    // síncrono del efecto (mismo patrón que el resto de canales laterales).
    const reset = window.setTimeout(() => setLink('ok'), 0)
    const wasConnected = { current: room.getStatus() === 'connected' }
    // El rival ausente no se anuncia como perdido de golpe: primero se pasa a
    // 'reconnecting' (la pantalla avisa de que se está reintentando) y solo
    // al agotarse la ventana se da la partida por rota. La presencia del
    // canal parpadea con normalidad —pestaña en segundo plano, red que salta
    // de wifi a datos, el propio servidor resincronizando— y antes cualquiera
    // de esos parpadeos se convertía en un final irreversible.
    let graceTimer: number | undefined
    const off = room.onStatusChange((status) => {
      if (status === 'connected') {
        wasConnected.current = true
        if (graceTimer !== undefined) window.clearTimeout(graceTimer)
        graceTimer = undefined
        setLink('ok')
        // Al reengancharse hay que ponerse al día: mientras no había canal,
        // las retransmisiones del anfitrión se perdieron sin dejar rastro
        // (el broadcast no guarda historial), así que la copia local puede
        // llevar varios turnos de retraso.
        if (role === 'guest') room.send('resync', {})
      } else if ((status === 'waiting' || status === 'error') && wasConnected.current) {
        setLink('reconnecting')
        if (graceTimer === undefined) {
          graceTimer = window.setTimeout(() => setLink('lost'), RECONNECT_WINDOW_MS)
        }
      }
    })
    return () => {
      window.clearTimeout(reset)
      if (graceTimer !== undefined) window.clearTimeout(graceTimer)
      off()
    }
  }, [room, role])

  // En cuanto llega una partida nueva sin ganador tras una ya terminada
  // (justo lo que produce una revancha aceptada), el acuerdo local se
  // reinicia: si no, un tercer «Jugar otra vez» quedaría ya medio marcado.
  useEffect(() => {
    if (!room) return undefined
    return useMatchStore.subscribe((state, previous) => {
      if (state.match && state.match !== previous.match && !state.match.winner && previous.match?.winner) {
        setRematchSelf(undefined)
        setRematchPeer(undefined)
      }
    })
  }, [room])

  useEffect(() => {
    if (!room || !role) return undefined
    // Tras un F5 el campo sorteado solo queda en el duelo guardado.
    const { duel } = useDuel.getState()
    if (duel?.arena && duel.code === room.code && !useNetworkStore.getState().scenario) useNetworkStore.getState().setScenario(duel.arena)

    // Aviso de "ya estoy listo": si el mazo propio se envía antes de que el
    // otro lado haya montado esta pantalla (y por tanto antes de que esté
    // escuchando), ese mensaje se pierde sin más — el canal no guarda
    // mensajes pasados. Este segundo aviso, más el reenvío del mazo al
    // recibirlo, cierra esa carrera sin importar quién llegue primero.
    const presentacion = ownPeerDeck(localDeckId, localCommanderId)
    // El invitado no monta la partida: del anfitrión solo le hace falta la facción, no qué cartas lleva.
    const visible: PeerDeck = role === 'host' ? { deckId: localDeckId, commanderId: localCommanderId } : presentacion
    room.send('deck', visible)
    room.send('ready', {})
    // Un invitado que acaba de entrar puede estar reenganchándose a una
    // partida ya empezada: pedir el estado no cuesta nada y evita quedarse
    // mirando un tablero de hace tres turnos.
    if (role === 'guest') room.send('resync', {})

    const offDeck = room.onMessage('deck', (payload) => {
      const recibido = readPeerDeck(payload)
      if (!recibido) return
      peerDeck.current = recibido
      if (role !== 'host') return
      if (useMatchStore.getState().match) return
      sowDuel(room, presentacion, recibido)
    })

    const offReady = room.onMessage('ready', () => room.send('deck', visible))

    const receivedEvents = new Set<string>()
    let receivedSeed = useMatchStore.getState().match?.seed
    const offState = room.onMessage('state', (payload) => {
      if (role !== 'guest') return
      const { match, message, scenario, presentation, series } = payload as StatePayload
      if (typeof series === 'boolean') useDuel.getState().setSeries(series)
      if (SCENARIO_OPTIONS.some((option) => option.value === scenario)) useNetworkStore.getState().setScenario(scenario!)
      const store = useMatchStore.getState()
      if (receivedSeed !== match.seed) {
        receivedEvents.clear()
        receivedSeed = match.seed
      }
      const events = match.animations.filter((event) => !receivedEvents.has(event.id))
      events.forEach((event) => receivedEvents.add(event.id))
      if (!store.match || store.match.seed !== match.seed) store.startFromMatch(match)
      else store.replaceMatch({ ...match, animations: events }, message)
      if (presentation) useMatchStore.setState(presentation)
    })

    const offTape = room.onMessage('tape', (payload) => {
      if (role !== 'guest') return
      const tape = checkTape(payload)
      if (tape) adoptTape(tape)
    })

    const offRematch = room.onMessage('rematch', (payload) => {
      const { arena, swap, deck } = (payload ?? {}) as { arena?: unknown; swap?: unknown; deck?: unknown }
      // Solo elige quien perdió: si gané yo, la elección del otro vale.
      if (role === 'host' && isArena(arena) && useDuel.getState().duel?.lostLast === false) nextArena.current = arena
      // El mazo viaja con la petición: por su canal podría llegar después y se sembraría con el anterior.
      if (role === 'host') peerDeck.current = readPeerDeck(deck) ?? peerDeck.current
      setRematchPeer(swap === true ? 'swap' : 'same')
    })

    // El anfitrión es la autoridad: cuando el invitado vuelve de un corte (o
    // de recargar la página) pide el estado y aquí se le manda el actual, sin
    // reconstruir nada. También reenvía el mazo, por si el que vuelve es un
    // invitado recién arrancado que aún no sabe contra quién juega.
    const offResync = room.onMessage('resync', () => {
      if (role !== 'host') return
      const store = useMatchStore.getState()
      room.send('deck', visible)
      if (store.match) room.send('state', { match: guestMatchView(store.match), presentation: presentationFor(store), scenario: sharedScene(store.match), series: playingSeries() })
      shareTape(room)
    })

    // Si el anfitrión rechaza la jugada del invitado (turno equivocado, ya
    // jugó su Esencia este turno…), la retransmisión normal de `state` no se
    // dispara — el motor no cambió nada, así que no hay nada que reenviar —
    // y sin este aviso el invitado no se entera de por qué "no pasó nada".
    const offError = room.onMessage('error', (payload) => {
      if (role !== 'guest') return
      useMatchStore.getState().setMessage(payload as string)
    })

    const offIntent = room.onMessage('intent', (payload) => {
      if (role !== 'host') return
      const store = useMatchStore.getState()
      const match = store.match
      if (!match) return
      const intent = payload as NetworkIntent
      if (!intent || typeof intent !== 'object') {
        room.send('error', 'La petición recibida no es válida.')
        return
      }
      // Mantener mensajes específicos de compatibilidad sin confiar todavía en
      // el resto del contenido: faltan campos y posiciones por comprobar.
      if (intent.kind === 'action') {
        // El asiento del invitado es siempre «ai»: aceptar el asiento enviado
        // sin comprobarlo le permitiría actuar durante el turno del anfitrión.
        if (!intent.action || intent.action.playerId !== 'ai') {
          room.send('error', 'La acción no corresponde al asiento del invitado.')
          return
        }
        if (!GUEST_ACTION_TYPES.has(intent.action.type)) {
          room.send('error', 'El tipo de acción recibido no es válido.')
          return
        }
      }
      const validated = guestIntentSchema.safeParse(payload)
      if (!validated.success) {
        room.send('error', 'La petición recibida no es válida.')
        return
      }
      const safeIntent = validated.data
      if (safeIntent.kind === 'action') {
        if (!store.dispatch(safeIntent.action)) {
          room.send('error', useMatchStore.getState().message ?? 'La acción no es válida.')
        }
        return
      }
      if (safeIntent.kind === 'mulligan') {
        const result = mulliganOpeningHand(match, 'ai', safeIntent.ids)
        if (result.ok) {
          store.replaceMatch(result.state, safeIntent.ids.length > 0 ? 'Se ajusta la mano inicial.' : 'Se conserva la mano inicial.', { type: 'mulligan', playerId: 'ai', ids: safeIntent.ids })
        } else {
          // Sin este aviso, un mulligan rechazado (p. ej. por una petición
          // duplicada tras un reintento) dejaba al invitado con el modal
          // abierto para siempre y sin ninguna pista de qué había pasado —
          // la única rama de las tres que no avisaba del rechazo.
          room.send('error', result.error?.message ?? 'No se pudo completar el mulligan.')
        }
        return
      }
    })

    // Solo el anfitrión retransmite: cada cambio de `match` (propio o ya
    // aplicado a partir de una intención del invitado) se reenvía tal cual.
    const offBroadcast = role === 'host'
      ? useMatchStore.subscribe((state, previous) => {
          if (state.match && state.match !== previous.match) {
            const previousIds = new Set(previous.pendingAnimations.map((event) => event.id))
            // dispatch ya extrajo los eventos del motor para la presentación local.
            // Transportamos únicamente los nuevos para que el invitado los presente también.
            const events = state.pendingAnimations.filter((event) => !previousIds.has(event.id))
            room.send('state', { match: guestMatchView({ ...state.match, animations: events }), presentation: presentationFor(state), message: state.history[state.history.length - 1], scenario: sharedScene(state.match), series: playingSeries() })
            if (state.match.winner && !previous.match?.winner) shareTape(room)
          }
        })
      : undefined

    return () => {
      offDeck()
      offReady()
      offState()
      offTape()
      offRematch()
      offResync()
      offError()
      offIntent()
      offBroadcast?.()
    }
  }, [room, role, localDeckId, localCommanderId])

  // Solo el anfitrión tiene autoridad para sembrar la partida: en cuanto
  // los dos lados han pedido revancha, crea un MatchState nuevo con los
  // mismos mazos; la retransmisión habitual (offBroadcast) se lo envía al invitado.
  useEffect(() => {
    if (!room || !rematchSelf || !rematchPeer || role !== 'host') return
    if (!peerDeck.current) return
    // La revancha conserva mazos y comandantes: cambiarlos sin avisar sería otra
    // partida distinta de la que se acaba de aceptar. Abre quien perdió.
    const lost = useDuel.getState().duel?.lostLast
    const arena = nextArena.current
    nextArena.current = undefined
    const own = ownPeerDeck(localDeckId, localCommanderId)
    // En la serie de tres, cada uno acaba de elegir mazo: no hay nada que cruzar.
    const picking = Boolean(useDuel.getState().duel?.trio)
    // ¿Se acaba de jugar ya con los mazos cruzados? Se lee en la mesa y no en
    // una marca aparte: así sobrevive a un F5 del anfitrión.
    const leader = useMatchStore.getState().match?.players.player.commanderId
    const crossed = leader !== undefined && leader !== commanderOfDuelist(own)?.id && leader === commanderOfDuelist(peerDeck.current)?.id
    // Cambian solo si lo han pedido los dos: aceptar una revancha normal no cuela un cambio.
    const swap = !picking && (rematchSelf === 'swap' && rematchPeer === 'swap') !== crossed
    sowDuel(room, swap ? peerDeck.current : own, swap ? own : peerDeck.current, {
      arena, starter: lost === undefined ? undefined : lost ? 'player' : 'ai',
    })
  }, [room, rematchSelf, rematchPeer, role, localDeckId, localCommanderId])

  // Mejora 137: con el canal caído el broadcast se pierde sin rastro y el
  // invitado veía que «no pasaba nada». Ahora la jugada no se envía y se
  // avisa; al reconectar, `resync` trae el estado del anfitrión, que habrá
  // resuelto (o no) cualquier jugada anterior de forma completa.
  const sendIntent = (intent: NetworkIntent): boolean => {
    if (!room || room.getStatus() !== 'connected') {
      useMatchStore.getState().setMessage(OFFLINE_INTENT_MESSAGE)
      return false
    }
    room.send('intent', intent)
    return true
  }
  const requestRematch = (arena?: ArenaId, swap = false, deckId?: string) => {
    // Aquí solo vale si perdí yo: si gané, el campo lo dice el otro lado.
    if (role === 'host' && arena && useDuel.getState().duel?.lostLast) nextArena.current = arena
    if (deckId) useDuel.getState().takeDeck(deckId)
    // Solo lo manda el invitado: quien siembra es el anfitrión, y su elección no se cuenta antes de tiempo.
    const deck = deckId && role === 'guest' ? ownPeerDeck(deckId, usePreferences.getState().commanderByDeck[deckId]) : undefined
    room?.send('rematch', { ...(arena ? { arena } : {}), ...(swap ? { swap } : {}), ...(deck ? { deck } : {}) })
    setRematchSelf(swap ? 'swap' : 'same')
  }
  return { sendIntent, link, peerLeft: link === 'lost', requestRematch, rematchSelf, rematchPeer }
}
