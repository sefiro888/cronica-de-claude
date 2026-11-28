import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createMatch, STARTER_DECKS } from '../../game';
import { GateControls } from './GateControls';

describe('controles de puertas', () => {
  it('permite cambiar una puerta propia e identifica su casilla', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const match = { ...base, gates: [{ id: 'puerta', owner: 'player' as const, position: { x: 2, y: 5 }, open: false }] };
    const onAction = vi.fn();
    render(<GateControls match={match} owner="player" canAct onAction={onAction} />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir puerta en casilla 3, 6' }));
    expect(onAction).toHaveBeenCalledWith({ type: 'toggle-gate', playerId: 'player', gateId: 'puerta' });
  });

  it('desactiva el cierre de una puerta ocupada y no ofrece puertas rivales', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7);
    const match = { ...base, gates: [{ id: 'propia', owner: 'player' as const, position: { x: 2, y: 5 }, open: true },
      { id: 'rival', owner: 'ai' as const, position: { x: 1, y: 5 }, open: false }],
    board: [{ instanceId: 'u', cardId: 'sabueso-brasa', owner: 'player' as const, position: { x: 2, y: 5 },
      currentHealth: 1, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] }] };
    render(<GateControls match={match} owner="player" canAct onAction={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Cerrar puerta en casilla 3, 6' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /casilla 2, 6/ })).toBeNull();
  });
});
