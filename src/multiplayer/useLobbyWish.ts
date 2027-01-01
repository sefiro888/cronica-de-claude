import { useEffect, useMemo, useState } from 'react'
import { type OptionalRuleId } from '../game'
import { useProfile } from '../components/useProfile'
import { useDecks } from '../store/decks'
import { useDuel } from '../store/duel'
import { useKeepsakes } from '../store/keepsakes'
import { rankFromWins } from '../store/factionRank'
import { usePreferences } from '../store/preferences'
import { useProgress } from '../progress/store'
import { TRIO_SIZE } from '../series/trio'
import { MAX_ARENAS, readWish, type ArenaId, type LobbyWish, type TrioWish } from './lobby'
import { onlineDeck } from './onlineDeck'
import type { Room } from './room'
import { ownPeerDeck } from './peerDeck'

/** Lo que yo pongo sobre la mesa, y cómo cambiarlo. */
export const useLobbyWish = () => {
  const preferences = usePreferences()
  const deck = onlineDeck(preferences.selectedDeckId)
  const commanderId = preferences.commanderByDeck[deck.id]
  const selfId = useDuel((state) => state.selfId)
  const name = useDuel((state) => state.name)
  const { title } = useProfile()
  const wins = useProgress((state) => state.factionWins[deck.faction] ?? 0)
  const backId = useProgress((state) => state.backId)
  const standard = useKeepsakes((state) => state.standard)
  // Tu rival ve que traes mazo propio y cómo se llama, no qué cartas lleva.
  const deckName = useDecks(() => ownPeerDeck(deck.id).deckName)
  // El campo que ya tenías elegido para tus partidas es tu primera propuesta.
  const [arenas, setArenas] = useState<readonly ArenaId[]>(() => (preferences.scenario === 'auto' ? [] : [preferences.scenario]))
  const [veto, setVeto] = useState<ArenaId>()
  const [rules, setRules] = useState<readonly OptionalRuleId[]>([])
  const [series, setSeries] = useState(false)
  const [trio, setTrio] = useState<TrioWish>()

  const wish = useMemo((): LobbyWish => ({
    duelist: { id: selfId, name: name.trim(), title: title.label, rank: rankFromWins(wins).name, back: backId, standard, deckId: deck.id, commanderId, deckName },
    arenas, veto, rules, series, trio,
  }), [selfId, name, title.label, wins, backId, standard, deck.id, commanderId, deckName, arenas, veto, rules, series, trio])

  return {
    wish,
    /** Proponer o retirar un campo. La tercera propuesta sustituye a la más antigua. */
    toggleArena: (id: ArenaId) => setArenas((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id].slice(-MAX_ARENAS))),
    toggleVeto: (id: ArenaId) => setVeto((current) => (current === id ? undefined : id)),
    toggleRule: (id: OptionalRuleId) => setRules((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id])),
    // Son dos maneras de jugar una serie: marcar una quita la otra.
    toggleSeries: () => { setSeries((current) => !current); setTrio(undefined) },
    toggleTrio: () => { setTrio((current) => (current ? undefined : { decks: [] })); setSeries(false) },
    /** Llevar o dejar un mazo. Con tres ya elegidos hay que quitar uno antes. */
    toggleTrioDeck: (id: string) => setTrio((current) => current && { ...current, decks: current.decks.includes(id)
      ? current.decks.filter((entry) => entry !== id)
      : current.decks.length < TRIO_SIZE ? [...current.decks, id] : current.decks }),
    clearTrioDecks: () => setTrio((current) => current && { decks: [] }),
    banTrioDeck: (id: string) => setTrio((current) => current && { ...current, ban: id }),
  }
}

/**
 * Cruza las dos propuestas por la sala. El canal no guarda mensajes, así que
 * cada lado manda la suya al cambiarla y cuando el otro la pide al entrar.
 */
export const useRivalWish = (room: Room | undefined, mine: LobbyWish): LobbyWish | undefined => {
  const [heard, setHeard] = useState<{ readonly room: Room; readonly wish: LobbyWish }>()

  useEffect(() => {
    if (!room) return undefined
    const tell = () => room.send('lobby', mine)
    const offWish = room.onMessage('lobby', (payload) => {
      const wish = readWish(payload)
      if (wish) setHeard({ room, wish })
    })
    const offAsk = room.onMessage('lobby-ask', tell)
    const offStatus = room.onStatusChange((status) => {
      if (status !== 'connected') return
      tell()
      room.send('lobby-ask', {})
    })
    if (room.getStatus() === 'connected') tell()
    return () => { offWish(); offAsk(); offStatus() }
  }, [room, mine])

  return heard && heard.room === room ? heard.wish : undefined
}
