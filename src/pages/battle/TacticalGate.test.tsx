import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createMatch, STARTER_DECKS } from '../../game';
import { TacticalDialog } from './TacticalDialog';

describe('elección de una puerta', () => {
  it('ofrece casillas válidas y confirma el destino elegido', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 4);
    const match = { ...base, terrain: [], board: [], pendingDecisions: [{ id: 'puerta', owner: 'player' as const,
      sourceCardId: 'sin-carta-real', kind: 'gate' as const, remaining: 1, chosenIds: [], optional: false,
      adjacent: true, anchor: { x: 3, y: 3 } }] };
    const choose = vi.fn();
    render(<TacticalDialog match={match} onChoose={choose} />);
    fireEvent.change(screen.getByLabelText('Casilla de la puerta'), { target: { value: '3,2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar selección' }));
    expect(choose).toHaveBeenCalledWith({ type: 'resolve-choice', playerId: 'player', decisionId: 'puerta', to: { x: 3, y: 2 } });
  });
});
