import { useEffect, useRef } from 'react'
import { COMMANDER_BY_ID, type MatchState, type PlayerId } from '../../game'
import { playSample } from '../../services/audio'
import { CALL_GAIN, commanderCallFile } from '../../services/commanderCalls'

/** G40: al gastar su poder único, el comandante vuelve a llamar. Reanudar una partida con el poder ya usado no suena. */
export const usePowerCall = (match: MatchState | undefined, me: PlayerId): void => {
  const seen = useRef<{ seed: number; player: boolean; ai: boolean } | undefined>(undefined)
  useEffect(() => {
    if (!match) return
    const now = { seed: match.seed, player: Boolean(match.players.player.commanderPowerUsed), ai: Boolean(match.players.ai.commanderPowerUsed) }
    const before = seen.current
    seen.current = now
    if (!before || before.seed !== now.seed) return
    for (const side of ['player', 'ai'] as const) {
      if (!now[side] || before[side]) continue
      const commander = COMMANDER_BY_ID[match.players[side].commanderId]
      if (commander) playSample(commanderCallFile(commander), CALL_GAIN.power, 0, side === me ? -0.2 : 0.2)
    }
  }, [match, me])
}
