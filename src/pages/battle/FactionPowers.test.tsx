import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMatch, STARTER_DECKS } from '../../game';
import { FactionPowers } from './FactionPowers';

describe('información de Trofeos', () => {
  it('muestra las reservas de ambos bandos y explica que los umbrales pueden tener bonificaciones virtuales', () => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 17);
    const match = { ...base, players: { player: { ...base.players.player, commanderId: 'ghorak-el-que-cuenta-cascos' },
      ai: { ...base.players.ai, trophies: 5 } } };
    render(<FactionPowers match={match} me="player" />);
    const region = screen.getByRole('region', { name: 'Poderes de facción' });
    expect(within(region).getAllByText('Trofeos')).toHaveLength(2);
    expect(within(region).getByText('0')).toBeInTheDocument();
    expect(within(region).getByText('5')).toBeInTheDocument();
    fireEvent.click(within(region).getByRole('button', { name: /^Trofeos \(Rival\)/ }));
    const detail = screen.getByTestId('faction-power-detail');
    expect(detail).toHaveTextContent('Trofeos reales disponibles');
    expect(detail).toHaveTextContent('Trofeos virtuales que solo cuentan para esos umbrales');
    expect(detail).toHaveTextContent('Umbral de 3 alcanzado.');
    expect(detail).toHaveTextContent('Siguiente umbral: 6.');
  });
});
