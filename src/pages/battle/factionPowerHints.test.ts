import { describe, expect, it } from 'vitest'
import { STARTER_DECKS, createMatch, type FactionId, type MatchState } from '../../game'
import { factionReadouts, powerAlerts } from './factionPowerHints'

const deck = (faction: FactionId) => STARTER_DECKS.find((candidate) => candidate.faction === faction)!
const withPlayers = (match: MatchState, player: Partial<MatchState['players']['player']>, ai: Partial<MatchState['players']['ai']> = {}): MatchState => ({
  ...match, players: { player: { ...match.players.player, ...player }, ai: { ...match.players.ai, ...ai } },
})
const stagesOf = (readouts: ReturnType<typeof factionReadouts>) => new Map(readouts.map((r) => [r.key, r.stage]))

describe('factionReadouts', () => {
  it('explica la Hybris antes y después del castigo', () => {
    const base = createMatch(deck('olimpo'), deck('fury'), 11)
    const calm = factionReadouts(withPlayers(base, { hybris: 4 }), 'player', 'olimpo', 'fury').find((r) => r.key === 'olimpo-Tú')!
    expect(calm.now).toContain('Te faltan 2 para el castigo')
    expect(calm.tone).toBe('neutral')
    const ruin = factionReadouts(withPlayers(base, { hybris: 7 }), 'player', 'olimpo', 'fury').find((r) => r.key === 'olimpo-Tú')!
    expect(ruin.now).toContain('pierde 3 de Vida')
    expect(ruin.tone).toBe('warn')
  })

  it('dice cuánto falta para activar el Juicio', () => {
    const base = createMatch(deck('duna'), deck('fury'), 12)
    const off = factionReadouts(withPlayers(base, { nexusHealth: 30 }, { nexusHealth: 28 }), 'player', 'duna', 'fury').find((r) => r.key === 'duna-Tú')!
    expect(off.value).toBe('Inactivo')
    expect(off.next).toContain('ir 3 por debajo')
    const on = factionReadouts(withPlayers(base, { nexusHealth: 20 }, { nexusHealth: 28 }), 'player', 'duna', 'fury').find((r) => r.key === 'duna-Tú')!
    expect(on.value).toBe('Activo')
    expect(on.tone).toBe('good')
  })

  it('avisa del precio por tu cabeza y dice cuánto falta para el siguiente umbral de Infamia', () => {
    const base = createMatch(deck('grillete'), deck('alba'), 16)
    const at = (infamia: number) => factionReadouts(withPlayers(base, { infamia }), 'player', 'grillete', 'alba').find((r) => r.key === 'grillete-Tú')!
    expect(at(2).next).toContain('Te faltan 1 para el umbral de 3')
    expect(at(6).now).toContain('el rival roba')
    expect(at(6).tone).toBe('warn')
    expect(powerAlerts(stagesOf([at(5)]), [at(6)])).toHaveLength(1)
    expect(powerAlerts(stagesOf([at(6)]), [at(7)])).toHaveLength(0)
  })

  it('cuenta Leyendas y señala al Campeón que está más cerca', () => {
    const base = createMatch(deck('alba'), deck('fury'), 17)
    const champion = (id: string, cardId: string, gestaCount: number) => ({ instanceId: id, cardId, owner: 'player' as const, position: { x: 1, y: 6 }, currentHealth: 3, attackModifier: 0,
      movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [], gestaCount })
    const read = (counts: readonly [number, number]) => factionReadouts({ ...base, board: [champion('a', 'nefru-la-escriba-justa', counts[0]), champion('b', 'kyros-el-que-salio-del-laberinto', counts[1])] }, 'player', 'alba', 'fury').find((r) => r.key === 'alba-Tú')!
    expect(read([2, 0]).value).toBe('2/3 Gestas')
    expect(read([2, 0]).next).toBe('A Nefru le falta 1 Gesta.')
    expect(read([3, 0]).now).toContain('Nefru')
    expect(read([3, 0]).alert).toBeTruthy()
  })

  it('cuenta el Runo que falta para el siguiente bono', () => {
    const base = createMatch(deck('kalevala'), deck('fury'), 13)
    const runo = factionReadouts(withPlayers(base, { runo: 4 }), 'player', 'kalevala', 'fury').find((r) => r.key === 'kalevala-Tú')!
    expect(runo.value).toBe('4 · +1 ATQ')
    expect(runo.next).toContain('Te faltan 2 de Runo para +2')
  })

  it('sitúa el Mandato desde el punto de vista de quien mira', () => {
    const base = createMatch(deck('jade'), deck('sol'), 14)
    const mine = factionReadouts({ ...base, mandate: 'player' }, 'player', 'jade', 'sol').find((r) => r.key === 'jade')!
    expect(mine.value).toBe('Tuyo')
    expect(mine.tone).toBe('good')
    const theirs = factionReadouts({ ...base, mandate: 'ai' }, 'player', 'jade', 'sol').find((r) => r.key === 'jade')!
    expect(theirs.value).toBe('Rival')
  })
})

describe('powerAlerts', () => {
  it('avisa solo cuando cambia la etapa, nunca en la primera lectura', () => {
    const base = createMatch(deck('jade'), deck('sol'), 15)
    const first = factionReadouts(base, 'player', 'jade', 'sol')
    expect(powerAlerts(new Map(), first)).toHaveLength(0)
    const same = factionReadouts(base, 'player', 'jade', 'sol')
    expect(powerAlerts(stagesOf(first), same)).toHaveLength(0)
    const claimed = factionReadouts({ ...base, mandate: 'player' }, 'player', 'jade', 'sol')
    const alerts = powerAlerts(stagesOf(first), claimed)
    expect(alerts.map((a) => a.alert)).toEqual(['¡El Mandato es tuyo!'])
  })

  it('no avisa por subir la Cuenta del Sol ni por cambiar la marea', () => {
    const base = createMatch(deck('marea'), deck('sol'), 16)
    const before = factionReadouts(withPlayers(base, {}, { sunCount: 1 }), 'player', 'marea', 'sol')
    const after = factionReadouts(withPlayers({ ...base, turn: base.turn + 1 }, {}, { sunCount: 2 }), 'player', 'marea', 'sol')
    expect(powerAlerts(stagesOf(before), after)).toHaveLength(0)
  })
})
