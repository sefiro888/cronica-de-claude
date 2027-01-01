import type { BrowserContext, WebSocketRoute } from '@playwright/test'

interface Seat { readonly socket: WebSocketRoute; readonly key: string; meta?: object }

/**
 * Salas de mentira: habla lo justo del protocolo de Supabase Realtime para que
 * dos navegadores se encuentren sin salir del ordenador. Hasta ahora la sala
 * solo se probaba a mano contra el servidor real, así que nadie la vigilaba.
 */
export const localRooms = () => {
  const rooms = new Map<string, Set<Seat>>()
  const tell = (socket: WebSocketRoute, frame: readonly unknown[]) => socket.send(JSON.stringify(frame))
  const presence = (seat: Seat) => ({ [seat.key]: { metas: [{ phx_ref: seat.key, ...seat.meta }] } })

  const accept = (socket: WebSocketRoute) => {
    const own = new Map<string, Seat>()
    const leave = (topic: string) => {
      const seat = own.get(topic)
      if (!seat) return
      own.delete(topic)
      const others = rooms.get(topic)
      others?.delete(seat)
      if (seat.meta) others?.forEach((other) => tell(other.socket, [null, null, topic, 'presence_diff', { joins: {}, leaves: presence(seat) }]))
    }
    socket.onMessage((raw) => {
      if (typeof raw !== 'string') {
        // Los avisos de la partida viajan en binario: seis longitudes, los textos en ese orden y el contenido en JSON.
        const [, join = 0, ref = 0, topicSize = 0, eventSize = 0, meta = 0] = raw
        let at = 7 + join + ref
        const topic = raw.subarray(at, at += topicSize).toString('utf8')
        const event = raw.subarray(at, at += eventSize).toString('utf8')
        const payload = JSON.parse(raw.subarray(at + meta).toString('utf8')) as unknown
        rooms.get(topic)?.forEach((seat) => { if (seat.socket !== socket) tell(seat.socket, [null, null, topic, 'broadcast', { type: 'broadcast', event, payload }]) })
        return
      }
      const [joinRef, ref, topic, event, payload] = JSON.parse(raw) as [string, string, string, string, { config?: { presence?: { key?: string } }; event?: string; payload?: object }]
      const ok = () => tell(socket, [joinRef, ref, topic, 'phx_reply', { status: 'ok', response: {} }])
      if (event === 'phx_join') {
        const seat: Seat = { socket, key: payload.config?.presence?.key ?? ref }
        const room = rooms.get(topic) ?? new Set<Seat>()
        rooms.set(topic, room)
        room.add(seat); own.set(topic, seat)
        ok()
        tell(socket, [null, null, topic, 'presence_state', Object.assign({}, ...[...room].filter((entry) => entry.meta).map(presence))])
      } else if (event === 'presence' && payload.event === 'track') {
        const seat = own.get(topic)
        ok()
        if (!seat) return
        seat.meta = payload.payload ?? {}
        rooms.get(topic)?.forEach((other) => tell(other.socket, [null, null, topic, 'presence_diff', { joins: presence(seat), leaves: {} }]))
      } else {
        if (event === 'phx_leave') leave(topic)
        ok()
      }
    })
    socket.onClose(() => [...own.keys()].forEach(leave))
  }

  return {
    attach: async (context: BrowserContext) => {
      await context.routeWebSocket(/\/realtime\/v1\/websocket/, accept)
      // Nada de lo que pida el cliente por otro lado sale del ordenador.
      await context.route(/supabase\.co\//, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }))
    },
  }
}
