import { spellNeedsPiece, type AttackNexusPreview, type AttackPiecePreview, type BoardPiece, type CardDefinition, type LostNexusDamage, type MatchState } from '../../game'
import { currentAttack } from '../../game/attack'

/** El Ataque que enseña la ficha: con la mesa delante, el de ahora; sin ella, el que lleva puesto. */
const attackShown = (piece: BoardPiece, card: CardDefinition | undefined, match?: MatchState): number =>
  match ? currentAttack(match, piece) : Math.max(0, (card?.attack ?? 0) + piece.attackModifier)

/**
 * Hechizos que exigen señalar una ficha concreta del tablero antes de
 * resolverse. Reexporta la lista del motor en vez de mantener aquí una copia
 * propia: una copia separada (sin Maldición Sombra) llevaba a que el botón
 * «Resolver carta» apareciera para un hechizo que el motor iba a rechazar
 * igualmente por falta de objetivo.
 */
export const requiresPieceTarget = spellNeedsPiece

/** Lo que se lee cuando un golpe a un Nexo vacío no hace nada: igual en la mano, al apuntar y sobre el propio Nexo. */
export const EMPTY_NEXUS_LABEL = 'Nexo vacío: 0'

/** Aviso, antes de jugarla, de que el daño de una carta al Nexo rival se perdería. */
export const lostNexusHint = (lost: LostNexusDamage | undefined): string | undefined => {
  if (!lost) return undefined
  if (lost.now === 0) return 'Su comandante está en la mesa: mientras siga fuera, el daño de esta carta a su Nexo no hará nada.'
  const damage = lost.now === 1 ? 'el punto de daño al Nexo se perdería' : `los ${lost.now} de daño al Nexo se perderían`
  return `${EMPTY_NEXUS_LABEL}. Su comandante está en la mesa y ${damage}. ${lost.rest ? 'Lo demás de la carta sí funciona.' : 'Guárdala para cuando vuelva a su Nexo.'}`
}

/** Cartas que ocupan casilla al jugarse (frente a hechizos y fuentes). */
export const isBoardCard = (card: CardDefinition): boolean => card.type === 'unit' || card.type === 'structure'

/**
 * Línea compacta de estadísticas de una ficha ya desplegada. Usa la vida y el
 * ataque reales (con modificadores aplicados), no los impresos en la carta.
 */
export const pieceStatLine = (piece: BoardPiece, card: CardDefinition, match?: MatchState): string => {
  const parts: string[] = []
  if (card.attack !== undefined) parts.push(`ATQ ${attackShown(piece, card, match)}`)
  parts.push(`VID ${piece.currentHealth}`)
  if (card.range !== undefined) parts.push(`ALC ${card.range}`)
  if (card.movement !== undefined) parts.push(`MOV ${card.movement}`)
  return parts.join(' · ')
}

/** Línea compacta de estadísticas de una carta en la mano: valores impresos. */
export const cardStatLine = (card: CardDefinition): string => {
  const parts: string[] = []
  if (card.attack !== undefined) parts.push(`ATQ ${card.attack}`)
  if (card.health !== undefined) parts.push(`VID ${card.health}`)
  if (card.resistance !== undefined) parts.push(`RES ${card.resistance}`)
  if (card.range !== undefined) parts.push(`ALC ${card.range}`)
  if (card.movement !== undefined) parts.push(`MOV ${card.movement}`)
  return parts.join(' · ')
}

export interface ActionHintContext {
  readonly finished: boolean
  readonly isMyTurn: boolean
  /** Una carta ha dejado una elección pendiente y le toca responder. */
  /** Con 'cards' se decide sobre cartas (escrutar, descartar), no sobre la mesa. */
  readonly choosing?: boolean | 'cards'
  /** Ficha consultada con un clic normal: solo información, sin acción asociada. */
  readonly viewedPiece?: BoardPiece
  readonly viewingForeign: boolean
  readonly selectedCard?: CardDefinition
  /** False solo cuando hay carta seleccionada y no alcanza la Esencia para pagarla. */
  readonly canPaySelectedCard: boolean
  /** Incluye objetivos, espacio de despliegue y costes de sacrificio. */
  readonly canPlaySelectedCard?: boolean
  readonly selectedBlockReason?: string
  readonly selectedPiece?: BoardPiece
  readonly moveCount: number
  readonly canAttackPiece: boolean
  readonly canAttackNexus: boolean
  readonly canBreakObstacle?: boolean
}

/**
 * Guía inmediata: qué puede hacer el jugador con la selección actual.
 *
 * El orden de las comprobaciones importa: consultar una ficha es válido en
 * cualquier turno y nunca desencadena una acción, así que se resuelve antes
 * incluso que el aviso de «turno rival» — así se pueden seguir mirando
 * unidades mientras el rival juega.
 */
export const actionHintFor = (context: ActionHintContext): string | undefined => {
  if (context.finished) return undefined
  if (context.viewedPiece) {
    return context.viewingForeign
      ? 'Consultando una unidad rival: solo información, no puedes actuar sobre ella.'
      : 'Consultando esta unidad.'
  }
  if (context.choosing) return context.choosing === 'cards' ? 'Te toca elegir: tus cartas están en la barra de abajo.' : 'Te toca elegir: pulsa en el tablero o en la barra de abajo.'
  if (!context.isMyTurn) return 'Turno rival: observa sus movimientos.'
  if (context.selectedCard) {
      if (context.selectedBlockReason) return context.selectedBlockReason
    if (!context.canPaySelectedCard) return 'No tienes Esencia suficiente para esta carta.'
    if (context.canPlaySelectedCard === false) return 'Esta carta no tiene una jugada válida ahora mismo.'
    if (isBoardCard(context.selectedCard)) return 'Elige una casilla iluminada en azul para desplegar.'
    if (requiresPieceTarget(context.selectedCard)) return 'Selecciona un objetivo resaltado en dorado.'
    return 'Pulsa «Resolver carta» para lanzarla.'
  }
  if (context.selectedPiece) {
    const frozen = context.selectedPiece.statuses.some((status) => status.kind === 'frozen')
    if (frozen) return 'Unidad congelada: no puede actuar este turno.'
    const canMove = context.moveCount > 0
    const canAttack = context.canAttackPiece || context.canAttackNexus
    if (context.canBreakObstacle) {
      const actions = [canMove && 'Azul: mover', canAttack && 'Dorado: atacar', 'Ámbar: romper obstáculo']
      return actions.filter(Boolean).join(' · ') + '.'
    }
    if (canMove && canAttack) return 'Casillas azules: mover · Objetivos dorados: atacar.'
    if (canMove) return 'Elige una casilla azul para mover.'
    if (canAttack) return 'Elige un objetivo dorado para atacar.'
    if (context.selectedPiece.movedThisTurn || context.selectedPiece.attackedThisTurn) {
      return 'Esta unidad ya ha agotado sus acciones este turno.'
    }
    return 'Esta unidad no tiene acciones disponibles ahora mismo.'
  }
  return 'Selecciona una carta de tu mano o una unidad aliada.'
}

/** Líneas de la vista previa de daño al pasar el cursor sobre una ficha objetivo. */
export const attackPiecePreviewLines = (preview: AttackPiecePreview): readonly string[] => {
  if (preview.sinksDefender) return ['Canto: hunde la unidad temporalmente', 'Sin daño ni contragolpe'];
  if (preview.evades) return ['Esquiva: salta a otra casilla', 'El golpe se pierde']
  const lines: string[] = []
  lines.push(preview.defenderDies ? `💀 Destruye (−${preview.damageToDefender})` : `−${preview.damageToDefender} → ${preview.defenderHealthAfter} Vida`)
  if (preview.retaliationToAttacker > 0) {
    const response = preview.exposedSide ? 'Efecto defensivo' : 'Contragolpe'
      lines.push(preview.attackerDies ? `${response}: mueres (−${preview.retaliationToAttacker})` : `${response}: −${preview.retaliationToAttacker}`)
  } else if (preview.attackerDies) lines.push('Mueres en el choque')
  if (preview.pierceOverkill > 0) lines.push(`Perfora +${preview.pierceOverkill} al Nexo`)
  if (preview.pierceLost) lines.push(`${EMPTY_NEXUS_LABEL} (sobran ${preview.pierceLost})`)
  return lines
}

/** Líneas de la vista previa de daño al pasar el cursor sobre el Nexo rival. */
export const attackNexusPreviewLines = (preview: AttackNexusPreview): readonly string[] =>
  preview.lethal ? [`−${preview.damage} · ¡Golpe letal!`] : [`−${preview.damage} → ${preview.nexusHealthAfter} Vida`]

/**
 * Veredicto de la previsión al apuntar, para cada una de las dos fichas.
 * Sustituye a unas líneas de texto sueltas sobre el objetivo: ahora cada
 * ficha dice lo que le va a pasar con un sello de color propio, y la
 * atacante también avisa del contragolpe sin tener que leer la otra.
 */
export type VerdictTone = 'freeze' | 'kill' | 'hurt' | 'counterKill' | 'counter' | 'safe' | 'sink' | 'pierce' | 'nexus' | 'lethal'

export interface PreviewVerdict {
  readonly tone: VerdictTone
  readonly title: string
  readonly detail?: string
}

export const attackPieceVerdicts = (preview: AttackPiecePreview): { readonly target: readonly PreviewVerdict[]; readonly attacker: readonly PreviewVerdict[] } => {
  if (preview.sinksDefender) {
    return { target: [{ tone: 'sink', title: 'Hundida', detail: 'Vuelve en su próximo turno' }], attacker: [{ tone: 'safe', title: 'Sin contragolpe' }] }
  }
  const target: PreviewVerdict[] = [preview.evades ? { tone: 'freeze', title: 'Esquiva', detail: 'Salta a otra casilla' } : preview.defenderDies
    ? { tone: 'kill', title: 'Muere', detail: `−${preview.damageToDefender}` }
    : { tone: 'hurt', title: `Sobrevive con ${preview.defenderHealthAfter}`, detail: `−${preview.damageToDefender}` }]
  if (preview.pierceOverkill > 0) target.push({ tone: 'pierce', title: `+${preview.pierceOverkill} al Nexo`, detail: 'Perforar' })
  if (preview.pierceLost) target.push({ tone: 'nexus', title: EMPTY_NEXUS_LABEL, detail: `Sobran ${preview.pierceLost} y se pierden` })
  const attacker: PreviewVerdict[] = preview.retaliationToAttacker > 0
    ? [preview.attackerDies
      ? { tone: 'counterKill', title: 'Muere en el contragolpe', detail: `−${preview.retaliationToAttacker}` }
      : { tone: 'counter', title: `Devuelve ${preview.retaliationToAttacker}`, detail: `Te quedas con ${preview.attackerHealthAfter}` }]
    // Sin respuesta también se puede caer: una explosión de la presa o la bomba propia.
    : preview.attackerDies ? [{ tone: 'counterKill', title: 'Muere en el choque' }]
    : [{ tone: 'safe', title: 'Sin contragolpe' }]
  return { target, attacker }
}

export const attackNexusVerdicts = (preview: AttackNexusPreview): readonly PreviewVerdict[] =>
  preview.lethal
    ? [{ tone: 'lethal', title: '¡Golpe letal!', detail: `−${preview.damage}` }]
    : [{ tone: 'nexus', title: `Queda con ${preview.nexusHealthAfter}`, detail: `−${preview.damage}` }]

/** Una nota del parte de choque: qué regla actúa en este golpe y qué hace. */
export interface ClashNote {
  readonly label: string
  readonly detail: string
  readonly tone: 'good' | 'bad' | 'info'
}

/**
 * Notas del parte de choque: explican POR QUÉ sale la cuenta de la previsión
 * (contragolpe o no, Perforar, escudos, habilidades del atacante). Solo
 * describen reglas que el motor ya aplica en `previewAttackPiece`.
 */
export const clashNotes = (input: {
  readonly match?: MatchState
  readonly attacker: BoardPiece
  readonly attackerCard: CardDefinition
  readonly defender?: BoardPiece
  readonly defenderCard?: CardDefinition
  readonly preview?: AttackPiecePreview
  /** El objetivo es un Nexo: no hay contragolpe ni escudos de unidad. */
  readonly nexus?: boolean
}): readonly ClashNote[] => {
  const notes: ClashNote[] = []
  const keywords = [...input.attackerCard.keywords, ...(input.attacker.grantedKeywords ?? [])]
  const { preview, defender } = input
  if (preview?.evades) notes.push({ label: 'Esquiva', detail: 'El primer golpe del turno no la alcanza; el segundo, sí', tone: 'bad' })
  if (input.nexus) {
    notes.push({ label: 'Sin contragolpe', detail: 'El Nexo no devuelve los golpes', tone: 'good' })
  } else if (preview && !preview.sinksDefender && !preview.evades && preview.retaliationToAttacker === 0 && defender) {
    const distance = Math.max(Math.abs(defender.position.x - input.attacker.position.x), Math.abs(defender.position.y - input.attacker.position.y))
    const defenderAttack = attackShown(defender, input.defenderCard, input.match)
    const detail = distance > 1 ? 'Ataca a distancia: solo hay contragolpe cuerpo a cuerpo'
      : defenderAttack <= 0 ? 'El defensor no tiene Ataque para devolverlo'
      : 'El defensor no puede devolver este golpe'
    notes.push({ label: 'Sin contragolpe', detail, tone: 'good' })
  } else if (preview && preview.retaliationToAttacker > 0) {
    notes.push({ label: 'Contragolpe', detail: `Cuerpo a cuerpo: el defensor devuelve ${preview.retaliationToAttacker} de daño`, tone: 'bad' })
  }
  const shield = defender?.statuses.find((status) => status.kind === 'shielded')
  if (shield?.kind === 'shielded') notes.push({ label: `Escudo ${shield.amount}`, detail: 'Absorbe daño antes de tocar la Vida', tone: 'bad' })
  if (preview && preview.pierceOverkill > 0) notes.push({ label: 'Perforar', detail: `${preview.pierceOverkill} de daño sobrante pasa al Nexo rival`, tone: 'good' })
  if (preview?.pierceLost) notes.push({ label: EMPTY_NEXUS_LABEL, detail: `Su comandante está en la mesa: los ${preview.pierceLost} que sobran de Perforar se pierden`, tone: 'bad' })
  if (keywords.includes('lifelink')) notes.push({ label: 'Vínculo vital', detail: 'Su daño cura su Nexo', tone: 'good' })
  if (keywords.includes('stun') && !input.nexus && !preview?.defenderDies) notes.push({ label: 'Aturdir', detail: 'El golpeado no ataca su próximo turno', tone: 'good' })
  const boost = attackShown(input.attacker, input.attackerCard, input.match) - (input.attackerCard.attack ?? 0)
  if (boost > 0) notes.push({ label: `+${boost} de Ataque`, detail: 'Potenciado por efectos', tone: 'good' })
  return notes
}
