import { BATTLE_CARD_BY_ID as CARD_BY_ID, type BoardPiece, type MatchState, type PlayerId } from '../game'
import { cellName } from './hooks/useBoardCursor'

/**
 * Efectos en marcha (G18): lo que está activo ahora mismo y no va a durar
 * siempre. Se lee del propio estado, sin guardar nada aparte, para que la
 * lista no pueda decir una cosa y la partida hacer otra. Fuera quedan los
 * contadores de facción (Mandato, Hybris…), que ya tienen su propia lectura.
 */
export interface OngoingEffect {
  readonly key: string
  /** A quién le conviene: decide el color y en qué grupo sale. */
  readonly tone: 'good' | 'warn' | 'neutral'
  readonly what: string
  readonly where: string
  /** Cuándo se acaba, dicho como se diría en la mesa. */
  readonly until: string
  /** Turnos que faltan; los que no caducan solos van al final. */
  readonly left: number
}

const FOREVER = 99

/** `last` es el último turno en el que todavía cuenta. */
export const untilTurn = (match: MatchState, me: PlayerId, last: number): string => {
  const left = last - match.turn
  if (left <= 0) return 'hasta acabar este turno'
  const mine = (match.activePlayer === me) === (left % 2 === 0)
  if (left === 1) return mine ? 'hasta acabar tu próximo turno' : 'hasta acabar el turno del rival'
  if (left === 2) return mine ? 'hasta acabar tu próximo turno' : 'hasta acabar el próximo turno del rival'
  return `durante ${left + 1} turnos más`
}

const nameOf = (piece: BoardPiece, me: PlayerId) => `${CARD_BY_ID[piece.cardId]?.name ?? 'Unidad'}${piece.owner === me ? '' : ' (rival)'} · ${cellName(piece.position)}`

const TIMED = {
  frozen: { what: 'Congelada: no se mueve ni ataca', harm: true },
  stunned: { what: 'Aturdida: no puede atacar', harm: true },
  silenced: { what: 'Silenciada: su texto no cuenta', harm: true },
  ambered: { what: 'En ámbar: ni actúa ni se la puede tocar', harm: true },
  anchored: { what: 'Inamovible: nadie la empuja', harm: false },
  hidden: { what: 'Oculta: no se la puede elegir', harm: false },
} as const

export const ongoingEffects = (match: MatchState, me: PlayerId): readonly OngoingEffect[] => {
  const out: OngoingEffect[] = []
  const rival: PlayerId = me === 'player' ? 'ai' : 'player'
  const add = (key: string, forWhom: PlayerId | undefined, what: string, where: string, last: number | undefined, until?: string) => out.push({
    key, what, where, tone: forWhom === undefined ? 'neutral' : forWhom === me ? 'good' : 'warn',
    left: last === undefined ? FOREVER : last - match.turn, until: until ?? untilTurn(match, me, last ?? match.turn),
  })
  const against = (owner: PlayerId): PlayerId => owner === 'player' ? 'ai' : 'player'

  for (const piece of match.board) {
    const where = nameOf(piece, me)
    for (const status of piece.statuses) {
      const key = `${piece.instanceId}-${status.kind}`
      if (status.kind === 'cursed') add(key, against(piece.owner), `Maldita: pierde ${status.amount} de Vida cada turno`, where, undefined, 'hasta que muera')
      else if (status.kind === 'infected') add(key, status.infectorId, 'Infectada: pierde 1 de Vida cada turno y, si muere así, cambia de bando', where, undefined, 'hasta que muera')
      else if (status.kind !== 'shielded' && status.expiresOnTurn > match.turn) {
        const { what, harm } = TIMED[status.kind]
        add(key, harm ? against(piece.owner) : piece.owner, what, where, status.expiresOnTurn - 1)
      }
    }
    if (piece.huntedOnTurn === match.turn) add(`${piece.instanceId}-presa`, against(piece.owner), 'Marcada como presa: recibe 1 de daño más', where, match.turn)
    // Lo prestado vuelve a su sitio cuando acaba el turno de su dueño.
    const back = match.activePlayer === piece.owner ? match.turn : match.turn + 1
    const slowed = piece.movementModifier ?? 0
    if (slowed) add(`${piece.instanceId}-paso`, slowed > 0 ? piece.owner : against(piece.owner), `${slowed > 0 ? '+' : '−'}${Math.abs(slowed)} de Movimiento`, where, back)
    const lent = piece.attackModifier - (piece.permanentAttackBonus ?? 0)
    // Esta es al revés que lo demás: su gracia está en el turno del rival, así que dura hasta que lo acaba.
    if (piece.grantedGuard === 'round') add(`${piece.instanceId}-guardia`, piece.owner, 'Guardia prestada: hay que atacarla a ella primero', where, match.activePlayer === piece.owner ? match.turn + 1 : match.turn)
    if (lent) add(`${piece.instanceId}-ataque`, lent > 0 ? piece.owner : against(piece.owner), `${lent > 0 ? '+' : '−'}${Math.abs(lent)} de Ataque prestado`, where, back)
  }

  for (const [index, mist] of (match.mist ?? []).entries()) {
    // La niebla de cada cual se levanta al empezar su siguiente turno.
    add(`niebla-${index}`, undefined, 'Niebla: los ataques a distancia hacen 1 menos a quien esté dentro', cellName(mist.position),
      match.activePlayer === mist.creator ? match.turn + 1 : match.turn)
  }
  for (const sunken of match.sunkenUnits ?? []) {
    add(`${sunken.instanceId}-canto`, against(sunken.owner), 'Bajo el agua: volverá a la mesa', `${CARD_BY_ID[sunken.cardId]?.name ?? 'Unidad'}${sunken.owner === me ? '' : ' (rival)'} · ${cellName(sunken.origin)}`, Math.max(match.turn, sunken.returnTurn))
  }

  for (const owner of [me, rival] as const) {
    const player = match.players[owner]
    const side = owner === me ? 'Tu bando' : 'El rival'
    if (player.attacksForbiddenThisTurn) add(`${owner}-sin-ataque`, against(owner), 'No puede atacar', side, match.turn)
    if (player.formationInvulnerableTurn === match.turn) add(`${owner}-cuadro`, owner, 'Las unidades en Formación no reciben daño', side, match.turn)
    if (player.rocroiEndDamage) add(`${owner}-rocroi`, owner, `Al cerrar el turno, ${player.rocroiEndDamage} de daño a los enemigos pegados`, side, match.turn)
    if (player.dischargeDamageBonusThisTurn) add(`${owner}-descarga`, owner, `Las Descargas hacen ${player.dischargeDamageBonusThisTurn} de daño más`, side, match.turn)
    if (player.rumorMotinTurn === match.turn) add(`${owner}-motin`, owner, 'Rumor de motín: basta una Proscrita para la Deserción', side, match.turn)
    if (player.hordeWarCryTurn === match.turn && player.hordeWarCryBonus) add(`${owner}-grito`, owner, `Grito de guerra: +${player.hordeWarCryBonus} de Ataque a la Horda`, side, match.turn)
    if (player.hordeDoubleTrophiesTurn === match.turn) add(`${owner}-trofeos`, owner, 'Los Trofeos cuentan el doble', side, match.turn)
    if (player.shortcutTurn === match.turn) add(`${owner}-atajo`, owner, 'El Atajo: +1 de Movimiento y se atraviesan obstáculos y piezas', side, match.turn)
    if ((player.networkUnitedUntil ?? 0) >= match.turn) add(`${owner}-red`, owner, 'El Vuelo de las Esporas: todas las piezas de Hongos forman una sola red', side, player.networkUnitedUntil)
    if (player.unitDiscountPending) add(`${owner}-descuento`, owner, 'La próxima unidad cuesta 1 menos', side, undefined, 'hasta usarlo')
  }
  return out.sort((a, b) => a.left - b.left)
}

export interface OngoingGroup extends Omit<OngoingEffect, 'where'> {
  readonly where: readonly string[]
}

/** El mismo efecto sobre ocho unidades es una sola línea con ocho nombres, no ocho líneas iguales. */
export const groupOngoing = (effects: readonly OngoingEffect[]): readonly OngoingGroup[] => {
  const groups = new Map<string, OngoingGroup>()
  for (const effect of effects) {
    const key = `${effect.tone}|${effect.what}|${effect.until}`
    const known = groups.get(key)
    groups.set(key, known ? { ...known, where: [...known.where, effect.where] } : { ...effect, key, where: [effect.where] })
  }
  return [...groups.values()]
}
