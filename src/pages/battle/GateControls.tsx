import type { GameAction, MatchState, PlayerId } from '../../game';
import { extraGateSource } from '../../game/gates';
import styles from '../BattlePage.module.css';

export function GateControls({ match, owner, canAct, onAction }: {
  readonly match: MatchState;
  readonly owner: PlayerId;
  readonly canAct: boolean;
  readonly onAction: (action: GameAction) => unknown;
}) {
  const gates = (match.gates ?? []).filter((gate) => gate.owner === owner);
  if (!gates.length) return null;
  return <section className={styles.gateControls} aria-label="Tus puertas">
    <h3>Puertas del umbral</h3>
    <p>Abre el paso o cierra la defensa.</p>
    {gates.map((gate) => {
      const occupied = gate.open && match.board.some((piece) => piece.position.x === gate.position.x && piece.position.y === gate.position.y);
      const used = gate.toggledOnTurn === match.turn && !extraGateSource(match, owner);
      const disabled = !canAct || occupied || used;
      const description = occupied ? 'La casilla está ocupada.' : used ? 'Ya cambiaste esta puerta en este turno.' : undefined;
      return <div className={styles.gateRow} key={gate.id}>
        <span>Casilla {gate.position.x + 1}, {gate.position.y + 1}<small>{gate.open ? 'Abierta' : 'Cerrada'}</small></span>
        <button disabled={disabled} title={description} aria-label={`${gate.open ? 'Cerrar' : 'Abrir'} puerta en casilla ${gate.position.x + 1}, ${gate.position.y + 1}`}
          onClick={() => onAction({ type: 'toggle-gate', playerId: owner, gateId: gate.id })}>{gate.open ? 'Cerrar' : 'Abrir'}</button>
      </div>;
    })}
  </section>;
}
