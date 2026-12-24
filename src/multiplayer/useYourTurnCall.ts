import { useEffect, useRef } from 'react'
import type { MatchState, PlayerId } from '../game'
import { playSynthCue } from '../services/audio'

/** Uno por segundo: es también el ritmo al que el navegador deja correr una pestaña de fondo. */
export const BLINK_MS = 1000

/** ¿Está la partida esperando a este jugador? La elección a medias manda sobre el turno. */
export const waitsFor = (match: MatchState | undefined, me: PlayerId): boolean => {
  if (!match || match.winner) return false
  if (!match.players[me].mulliganTaken) return true
  const pending = match.pendingDecisions?.[0]?.owner ?? match.pendingSpark?.owner
  return (pending ?? match.activePlayer) === me
}

const isAway = (): boolean => document.hidden || !document.hasFocus()

/**
 * G7 · «Te toca». Jugando con un amigo se cambia de ventana mientras el otro
 * piensa, y el turno se quedaba esperando sin que nadie lo supiera. Al llegar
 * tu turno con el juego fuera de la vista, suena una llamada suave y el título
 * de la pestaña parpadea hasta que vuelves. Con el juego delante no hace nada.
 */
export const useYourTurnCall = (online: boolean, waiting: boolean): void => {
  const wasWaiting = useRef(waiting)
  useEffect(() => {
    const arrived = waiting && !wasWaiting.current
    wasWaiting.current = waiting
    if (!online || !arrived || !isAway()) return undefined

    const title = document.title
    let lit = false
    const blink = () => {
      lit = !lit
      document.title = lit ? '● ¡Te toca!' : title
    }
    blink()
    const timer = window.setInterval(blink, BLINK_MS)
    const stop = () => {
      window.clearInterval(timer)
      document.title = title
      window.removeEventListener('focus', back)
      document.removeEventListener('visibilitychange', back)
    }
    const back = () => { if (!isAway()) stop() }
    window.addEventListener('focus', back)
    document.addEventListener('visibilitychange', back)
    playSynthCue('your-call')
    return stop
  }, [online, waiting])
}
