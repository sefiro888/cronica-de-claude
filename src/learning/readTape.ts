import { z } from 'zod'
import type { MatchTape } from '../game/tape'
import { isRestorableMatch } from '../store/match'

/** Sirven el registro de una partida y el informe de error: los dos llevan la cinta en `tape`. */
const fileSchema = z.object({
  tape: z.object({
    opening: z.unknown(),
    moves: z.array(z.looseObject({ type: z.string(), playerId: z.enum(['player', 'ai']) })).min(1).max(2000),
  }),
})

/** Lee la cinta de un archivo elegido por el jugador; `undefined` si no la lleva o está rota. */
export const readTape = (text: string): MatchTape | undefined => {
  try {
    const parsed = fileSchema.safeParse(JSON.parse(text))
    if (!parsed.success || !isRestorableMatch(parsed.data.tape.opening)) return undefined
    return { opening: parsed.data.tape.opening, moves: parsed.data.tape.moves as unknown as MatchTape['moves'] }
  } catch {
    return undefined
  }
}
