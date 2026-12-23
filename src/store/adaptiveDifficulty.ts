import type { AiDifficulty } from './preferences'
import type { MatchRecord } from './records'

const LADDER: readonly AiDifficulty[] = ['easy', 'normal', 'hard', 'master']
const WINDOW = 5
const MINIMUM = 3

/**
 * Dificultad adaptable (2.6, opcional): sube un peldaño sobre la elegida si
 * ganas casi siempre y baja uno si no ganas nunca. Solo un peldaño: el nivel
 * que eliges sigue siendo la referencia.
 */
export const adaptiveDifficulty = (chosen: AiDifficulty, records: readonly Pick<MatchRecord, 'won' | 'mode' | 'finishedAt'>[]): AiDifficulty => {
  const recent = records.filter((record) => record.mode !== 'pvp').sort((a, b) => b.finishedAt - a.finishedAt).slice(0, WINDOW)
  if (recent.length < MINIMUM) return chosen
  const rate = recent.filter((record) => record.won).length / recent.length
  const step = rate >= 0.8 ? 1 : rate <= 0.2 ? -1 : 0
  return LADDER[Math.max(0, Math.min(LADDER.length - 1, LADDER.indexOf(chosen) + step))]!
}
