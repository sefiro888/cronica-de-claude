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

/** Comprueba una cinta que viene de fuera, sea de un archivo o de la otra punta de la sala. */
export const checkTape = (data: unknown): MatchTape | undefined => {
  const parsed = fileSchema.safeParse(data)
  if (!parsed.success || !isRestorableMatch(parsed.data.tape.opening)) return undefined
  return { opening: parsed.data.tape.opening, moves: parsed.data.tape.moves as unknown as MatchTape['moves'] }
}

/** Lee la cinta de un archivo elegido por el jugador; `undefined` si no la lleva o está rota. */
export const readTape = (text: string): MatchTape | undefined => {
  try {
    return checkTape(JSON.parse(text))
  } catch {
    return undefined
  }
}
