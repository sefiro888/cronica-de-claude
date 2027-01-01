import { z } from 'zod'
import { ASCENSIONS, type AscensionId } from '../game/optionalRules'

// Los mensajes llegan de la red, por lo que los tipos de TypeScript no los validan.
const id = z.string().min(1).max(200)
const position = z.object({ x: z.number().int().min(0).max(7), y: z.number().int().min(0).max(7) }).strict()
const target = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('piece'), pieceId: id }).strict(),
  z.object({ kind: z.literal('nexus'), playerId: z.enum(['player', 'ai']) }).strict(),
  z.object({ kind: z.literal('none') }).strict(),
])
const guest = z.literal('ai')
const action = z.discriminatedUnion('type', [
  z.object({ type: z.literal('deploy-commander'), playerId: guest, position }).strict(),
  z.object({ type: z.literal('return-commander'), playerId: guest }).strict(),
  z.object({ type: z.literal('resolve-choice'), playerId: guest, decisionId: id, pieceId: id.optional(), to: position.optional(), axis: z.enum(['row', 'column']).optional(), index: z.number().int().min(0).max(7).optional(), skip: z.boolean().optional(),
    order: z.array(id).max(50).optional(), bottom: z.array(id).max(50).optional() }).strict(),
  z.object({ type: z.literal('choose-spark'), playerId: guest, face: z.enum(['cara', 'cruz']), target: target.optional() }).strict(),
  z.object({ type: z.literal('draw'), playerId: guest }).strict(),
  z.object({ type: z.literal('play-resource'), playerId: guest, cardInstanceId: id }).strict(),
  z.object({ type: z.literal('play-card'), playerId: guest, cardInstanceId: id, position: position.optional(), target: target.optional(), offering: z.boolean().optional(), sacrificeId: id.optional() }).strict(),
  z.object({ type: z.literal('move'), playerId: guest, pieceId: id, to: position }).strict(),
  z.object({ type: z.literal('attack-piece'), playerId: guest, attackerId: id, defenderId: id }).strict(),
  z.object({ type: z.literal('break-obstacle'), playerId: guest, attackerId: id, position }).strict(),
  z.object({ type: z.literal('toggle-gate'), playerId: guest, gateId: id }).strict(),
  z.object({ type: z.literal('devour-ally'), playerId: guest, attackerId: id, targetId: id }).strict(),
  z.object({ type: z.literal('attack-nexus'), playerId: guest, attackerId: id }).strict(),
  z.object({ type: z.literal('commander-power'), playerId: guest, target: target.optional() }).strict(),
  // Reglas opcionales pactadas en la sala: sin esto el invitado no podía usarlas.
  z.object({ type: z.literal('prepare-reaction'), playerId: guest, cardInstanceId: id }).strict(),
  z.object({ type: z.literal('build-terrain'), playerId: guest, kind: z.enum(['cover', 'rubble']), position }).strict(),
  z.object({ type: z.literal('ascend'), playerId: guest, ascension: z.custom<AscensionId>((value) => ASCENSIONS.some((entry) => entry.id === value)) }).strict(),
  z.object({ type: z.literal('end-turn'), playerId: guest }).strict(),
])

/**
 * Las jugadas que se le admiten al invitado salen del esquema, no de una lista
 * aparte: con dos listas, sacar y guardar al comandante se quedó fuera de una y
 * quien entraba en la sala no podía usarlo.
 */
export const GUEST_ACTION_TYPES: ReadonlySet<string> = new Set(action.options.map((option) => option.shape.type.value))

export const guestIntentSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('action'), action }).strict(),
  z.object({ kind: z.literal('mulligan'), ids: z.array(id).max(50) }).strict(),
])
