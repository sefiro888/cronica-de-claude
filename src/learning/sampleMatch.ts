import {
  CARD_BY_ID, COMMANDER_BY_ID, STARTER_DECKS, applyAction, chooseNextAiAction, createMatch,
  type FactionId, type GameAction, type MatchState, type PlayerId,
} from '../game'
import { nexusRow } from '../game/board'
import { CARD_GLOSSARY } from '../components/GlossaryText'
import { actionDescription } from '../battle/actionDescription'
import { castImpact } from '../battle/castImpact'
import { miniNexus, miniPieces, type MiniFrame } from './miniFrame'
import { SAMPLE_SEEDS } from './sampleSeeds'
import { playTape, type MatchTape } from '../game/tape'

export interface SampleFrame extends MiniFrame {
  readonly turn: number
  readonly by: PlayerId
  /** Término que aparece por primera vez, con su explicación. */
  readonly lesson?: { readonly term: string; readonly text: string }
}

const TERMS = CARD_GLOSSARY.map((entry) => ({
  entry, pattern: new RegExp(`(?<!\\p{L})(${entry.terms.join('|')})(?!\\p{L})`, 'iu'),
})).filter(({ entry }) => !['nexo', 'esencia', 'adyacencia', 'robar'].includes(entry.id))

const SAMPLE_NEXUS = 12

const cardOf = (state: MatchState, action: GameAction, me: PlayerId) => {
  if (action.type !== 'play-card' && action.type !== 'play-resource') return undefined
  const id = state.players[me].hand.find(({ instanceId }) => instanceId === action.cardInstanceId)?.cardId
  return id ? CARD_BY_ID[id] : undefined
}

const focusOf = (action: GameAction): string | undefined =>
  action.type === 'attack-piece' || action.type === 'attack-nexus' ? action.attackerId
    : action.type === 'move' ? action.pieceId
      : action.type === 'play-card' && action.target?.kind === 'piece' ? action.target.pieceId : undefined

/** Qué se buscaba con la jugada, leído de lo que consiguió: es lo que hay que aprender de verla. */
const purpose = (before: MatchState, action: GameAction, after: MatchState, me: PlayerId): string => {
  if (action.type === 'move') {
    const from = before.board.find(({ instanceId }) => instanceId === action.pieceId)?.position
    if (!from) return ''
    const goal = nexusRow(me === 'player' ? 'ai' : 'player')
    const steps = Math.abs(goal - from.y) - Math.abs(goal - action.to.y)
    if (Math.abs(goal - action.to.y) <= 1) return 'Llega a las puertas del Nexo: el próximo golpe puede ser contra él.'
    return steps > 0 ? 'Gana terreno hacia el Nexo contrario.' : steps < 0 ? 'Retrocede para cubrirse.' : 'Se coloca mejor sin perder terreno.'
  }
  if (action.type !== 'attack-piece') return ''
  const alive = (id: string) => after.board.some(({ instanceId }) => instanceId === id)
  if (!alive(action.defenderId)) return alive(action.attackerId) ? 'La destruye y sigue en pie: un cambio redondo.' : 'Caen las dos: un cambio parejo.'
  return alive(action.attackerId) ? 'La deja tocada para rematarla después.' : 'El contragolpe la destruye: atacar cuerpo a cuerpo tiene su riesgo.'
}

/** Fuentes, pases y manos iniciales no se paran a enseñar: ralentizan sin contar nada. */
const QUIET: ReadonlySet<GameAction['type']> = new Set<GameAction['type']>(['play-resource', 'end-turn', 'draw', 'resolve-choice'])

export const frameOf = (before: MatchState, played: GameAction, state: MatchState, names: Readonly<Record<PlayerId, string>>, taught?: Set<string>): SampleFrame => {
  // Una elección o una reacción puede ser de quien no tiene el turno.
  const me = played.playerId ?? before.activePlayer
  const impact = castImpact(before, state)
  const changes = new Map(impact.pieces.map((piece) => [piece.instanceId, piece.changes]))
  const pieces = miniPieces(state).map((piece) => ({ ...piece, changes: changes.get(piece.id) }))
  const fallen = miniPieces(before).filter(({ id }) => !pieces.some((piece) => piece.id === id)).map((piece) => ({ ...piece, health: 0, changes: changes.get(piece.id) }))
  const card = cardOf(before, played, me)
  const term = card && taught && TERMS.find(({ entry, pattern }) => !taught?.has(entry.id) && pattern.test(card.rules))?.entry
  if (term) taught?.add(term.id)
  const text = actionDescription(before, played, state.animations)
  return {
    title: state.winner ? `Gana ${names[state.winner]}` : `Turno ${before.turn} · ${names[me]}`,
    caption: [text, card?.rules, purpose(before, played, state, me)].filter(Boolean).join(' '),
    pieces: [...pieces, ...fallen], nexus: miniNexus(state), turn: before.turn, by: me,
    focus: focusOf(played) ?? state.board.find(({ instanceId }) => !before.board.some((piece) => piece.instanceId === instanceId))?.instanceId,
    ...(term ? { lesson: { term: term.label, text: term.definition } } : {}),
  }
}

/**
 * Partida de ejemplo de una facción (F25), jugada por la IA en los dos lados.
 *
 * No se guarda la grabación, sino la semilla: el motor la vuelve a jugar
 * igual, viñeta a viñeta, conforme se mira. Así nunca se queda anticuada
 * cuando cambia una carta, y no pesa nada.
 */
export function* sampleMatch(faction: FactionId, seed = SAMPLE_SEEDS[faction][0], rivalFaction = SAMPLE_SEEDS[faction][1]): Generator<SampleFrame, void> {
  const mine = STARTER_DECKS.find((deck) => deck.faction === faction)
  const theirs = STARTER_DECKS.find((deck) => deck.faction === rivalFaction)
  if (!mine || !theirs) return
  // Nexos a 12 en vez de 35: la misma partida, pero que se ve entera en un par de minutos.
  let state = createMatch(mine, theirs, seed, { playerNexusHealth: SAMPLE_NEXUS, aiNexusHealth: SAMPLE_NEXUS })
  const taught = new Set<string>()
  let skipped = new Set<string>()
  const names = { player: COMMANDER_BY_ID[mine.commanderId]?.name ?? 'Tú', ai: COMMANDER_BY_ID[theirs.commanderId]?.name ?? 'Rival' }
  /** Los pasos seguidos de un mismo turno se cuentan en una sola viñeta: uno a uno aburren y no enseñan nada. */
  let march: { readonly from: MatchState; readonly steps: readonly GameAction[]; readonly last: SampleFrame } | undefined
  yield { title: 'La mesa', caption: `${names.player} (abajo) contra ${names.ai} (arriba). Gana quien deje sin Vida el Nexo contrario.`, pieces: miniPieces(state), nexus: miniNexus(state), turn: state.turn, by: state.activePlayer }

  for (let step = 0; step < 700 && !state.winner && state.turn < 60; step += 1) {
    const me = state.activePlayer
    const action = chooseNextAiAction(state, skipped, 'hard', me, { maxSimulations: 24 })
    let played = action
    let result = applyAction({ ...state, animations: [] }, action)
    if (!result.ok) {
      if (action.type === 'play-card' || action.type === 'play-resource') { skipped.add(action.cardInstanceId); continue }
      played = { type: 'end-turn', playerId: me }
      result = applyAction({ ...state, animations: [] }, played)
      if (!result.ok) return
    }
    const before = state
    state = result.state
    if (state.activePlayer !== me) skipped = new Set()
    if (played.type === 'move' && !state.winner) {
      march = { from: march?.from ?? before, steps: [...(march?.steps ?? []), played], last: frameOf(before, played, state, names, taught) }
      continue
    }
    if (march) {
      yield marchFrame(march.from, march.steps, march.last)
      march = undefined
    }
    if (QUIET.has(played.type) && !state.winner) continue
    yield frameOf(before, played, state, names, taught)
  }
}

/** La viñeta de una marcha: el tablero de llegada y quiénes se han movido. */
const marchFrame = (from: MatchState, steps: readonly GameAction[], last: SampleFrame): SampleFrame => {
  const movers = [...new Set(steps.flatMap((step) => (step.type === 'move' ? [step.pieceId] : [])))]
  if (movers.length < 2) return last
  const names = movers.flatMap((id) => CARD_BY_ID[from.board.find(({ instanceId }) => instanceId === id)?.cardId ?? '']?.name.split(' · ')[0] ?? [])
  return { ...last, caption: `Se recolocan ${names.slice(0, -1).join(', ')} y ${names.at(-1)}. ${last.caption}` }
}

/** Una partida propia vuelta a jugar desde su cinta (F97), con las mismas viñetas. */
export function* tapeFrames(tape: MatchTape): Generator<SampleFrame, void> {
  const { opening } = tape
  const names = { player: COMMANDER_BY_ID[opening.players.player.commanderId]?.name ?? 'Tú', ai: COMMANDER_BY_ID[opening.players.ai.commanderId]?.name ?? 'Rival' }
  yield { title: 'La mesa', caption: `${names.player} (abajo) contra ${names.ai} (arriba).`, pieces: miniPieces(opening), nexus: miniNexus(opening), turn: opening.turn, by: opening.activePlayer }
  for (const { before, move, after } of playTape(tape)) {
    if (move.type === 'mulligan' || (QUIET.has(move.type) && !after.winner)) continue
    yield frameOf(before, move, after, names)
  }
}
