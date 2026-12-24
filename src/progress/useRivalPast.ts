import { useMemo } from 'react'
import type { FactionId } from '../game'
import { useAiMemory } from '../store/aiMemory'
import { useKeepsakes, versusTally } from '../store/keepsakes'
import { useRecords } from '../store/records'
import { knownHabit, nemesisOf, rivalGreeting } from './rivalMemory'

/** Lo que un pueblo de la IA recuerda de ti y si es tu némesis. */
export const useRivalPast = (faction: FactionId | undefined): { greeting?: string; nemesis: boolean; habit?: ReturnType<typeof knownHabit> } => {
  const kept = useKeepsakes((state) => state.versus)
  const records = useRecords((state) => state.records)
  const lost = useAiMemory((state) => state.lost)
  return useMemo(() => {
    if (!faction) return { nemesis: false }
    const versus = versusTally({ versus: kept }, records)
    return { greeting: rivalGreeting(faction, { versus, records, lost }), nemesis: nemesisOf(versus) === faction, habit: knownHabit(faction, versus) }
  }, [faction, kept, records, lost])
}
