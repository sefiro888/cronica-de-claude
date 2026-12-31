import type { BoardPiece } from '../game'
import type { CardStatus } from '../components/Card'

/** Se consulta la copia elegida, no otra con el mismo dibujo: dos unidades
 * iguales pueden llevar protecciones y penalizaciones diferentes. */
export function inspectionStatuses(piece?: BoardPiece): readonly CardStatus[] {
  if (!piece) return []
  const statuses: CardStatus[] = piece.statuses.map((status): CardStatus => {
    switch (status.kind) {
      case 'frozen': return 'frozen'
      case 'stunned': return 'stunned'
      case 'silenced': return { id: 'silenced', label: 'Silenciada', tone: 'negative' }
      case 'anchored': return { id: 'anchored', label: 'Inamovible', tone: 'positive' }
      case 'shielded': return { id: 'shielded', label: `Escudo ${status.amount}` }
      case 'cursed': return { id: 'cursed', label: `Maldición ${status.amount}`, icon: '☠', tone: 'negative' }
      case 'infected': return { id: 'infected', label: 'Infectada', icon: '☣', tone: 'negative' }
      case 'hidden': return { id: 'hidden', label: 'Oculta', tone: 'positive' }
      case 'ambered': return { id: 'ambered', label: 'Atrapada en ámbar', tone: 'negative' }
    }
  })
  // No es la Guardia impresa en la carta: se la ha dado un hechizo o un comandante.
  if (piece.lycanBeast) statuses.push({ id: 'forma-bestial', label: 'Forma bestial', icon: '☾', tone: 'positive' })
  if (piece.grantedGuard) statuses.push({ id: 'granted-guard', label: piece.grantedGuard === 'permanent' ? 'Guardia ganada' : 'Guardia prestada', tone: 'positive' })
  if (piece.attackedThisTurn) statuses.push('exhausted')
  return statuses
}
