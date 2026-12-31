import { BATTLE_CARD_BY_ID as CARD_BY_ID } from '../../game'
import { BOARD_SIZE } from '../../game/board'
import type { TurnBoard } from './turnBoards'
import styles from './HistoryLog.module.css'

/** Tablero de un turno pasado, en pequeño: cada ficha con su inicial y su Vida (mejora 78). */
export function TurnBoardView({ turn, board }: { turn: number; board: TurnBoard }) {
  const cells = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) => ({ x: index % BOARD_SIZE, y: Math.floor(index / BOARD_SIZE) }))
  return (
    <figure className={styles.turnBoard} data-testid="turn-board" aria-label={`Tablero al final del turno ${turn}`}>
      <figcaption>Nexo rival {board.nexus.ai}</figcaption>
      <div className={styles.turnGrid} style={{ gridTemplateColumns: `repeat(${BOARD_SIZE}, 1fr)` }}>
        {cells.map((cell) => {
          const piece = board.pieces.find((entry) => entry.x === cell.x && entry.y === cell.y)
          const name = piece ? CARD_BY_ID[piece.cardId]?.name ?? '?' : undefined
          return (
            <span key={`${cell.x},${cell.y}`} data-owner={piece?.owner} title={piece ? `${name} · ${piece.hp} de Vida` : undefined}>
              {piece && <><b>{name!.charAt(0)}</b><small>{piece.hp}</small></>}
            </span>
          )
        })}
      </div>
      <figcaption>Tu Nexo {board.nexus.player}</figcaption>
    </figure>
  )
}
