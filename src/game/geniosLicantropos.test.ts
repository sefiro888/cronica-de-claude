import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { act, cast, castAction, choose, deploy, endTurn, field, fullRound, refusal, unit } from './cardTestKit';
import { CARD_BY_ID, CARDS } from './cards';
import { COMMANDERS, STARTER_DECKS, expandDeck } from './decks';
import { applyAction, effectiveCost, getValidMoves, handCardBlockReason } from './engine';
import { currentAttack } from './attack';
import { lycanFormAtStart, wishesRemaining } from './geniosLicantropos';
import { hasKeyword, pieceDefinition } from './pieceRules';
import type { BoardPiece, MatchState } from './types';

const wolf = (extra: Partial<BoardPiece> = {}) => unit('lobo', 'licantropos-campanera-de-hierro', 'player', 3, 5, extra);
const wish = 'genios-deseo-de-vida';

describe('Genios y Licántropos: cartas completas y dos perfiles de la misma unidad', () => {
  it('cada ilustración, fuente y comandante está exportado y ambos mazos respetan 20+30', () => {
    expect(CARDS.filter(card => card.faction === 'genios')).toHaveLength(51);
    expect(CARDS.filter(card => card.faction === 'licantropos')).toHaveLength(54);
    for (const faction of ['genios', 'licantropos'] as const) {
      const deck = STARTER_DECKS.find(deck => deck.faction === faction)!;
      const ids = expandDeck(deck);
      expect(ids).toHaveLength(50);
      expect(ids.filter(id => CARD_BY_ID[id]?.type === 'mana')).toHaveLength(20);
      expect(ids.filter(id => CARD_BY_ID[id]?.type === 'unit')).toHaveLength(20);
      expect(COMMANDERS.filter(leader => leader.faction === faction)).toHaveLength(2);
      for (const entry of deck.cards) expect(entry.count).toBeLessThanOrEqual(CARD_BY_ID[entry.cardId]?.unique ? 1 : CARD_BY_ID[entry.cardId]?.type === 'mana' ? 20 : 4);
      for (const card of [...CARDS.filter(card => card.faction === faction), ...COMMANDERS.filter(leader => leader.faction === faction)]) {
        expect(existsSync(`public${card.art.webp}`), card.id).toBe(true);
        expect(existsSync(`public${card.art.fallback}`), card.id).toBe(true);
        if ('beastForm' in card && card.beastForm) expect(existsSync(`public${card.beastForm.art.webp}`), card.id).toBe(true);
      }
    }
  });

  it('las 28 formas conservan Vida máxima y ninguna supera alcance 3', () => {
    const forms = CARDS.filter(card => card.beastForm);
    expect(forms).toHaveLength(28);
    for (const card of forms) {
      expect(card.beastForm!.health).toBe(card.health);
      expect(card.beastForm!.range).toBeLessThanOrEqual(3);
      expect(card.beastForm!.art.webp).not.toBe(card.art.webp);
    }
  });

  it('la mitad exacta transforma al comienzo propio, nunca al comienzo rival', () => {
    // De día: en los turnos 6, 7, 12 y 13 manda la Luna llena.
    const state = { ...field({ faction: 'licantropos', board: [wolf({ currentHealth: 2 })] }), turn: 8 };
    const rivalTurn = endTurn(state);
    expect(rivalTurn.board[0]!.lycanBeast).not.toBe(true);
    const ownTurn = endTurn(rivalTurn);
    expect(ownTurn.board[0]!.lycanBeast).toBe(true);
    expect(ownTurn.board[0]!.currentHealth).toBe(2);
    expect(pieceDefinition(ownTurn.board[0]!)?.attack).toBe(4);
    expect(pieceDefinition(ownTurn.board[0]!)?.movement).toBe(3);
    expect(pieceDefinition(ownTurn.board[0]!)?.art.webp).toContain('-bestia.webp');
  });

  it('curada por encima de la mitad vuelve humana en la siguiente comprobación', () => {
    // De día: en los turnos 6, 7, 12 y 13 manda la Luna llena.
    const state = { ...field({ faction: 'licantropos', board: [wolf({ currentHealth: 3, lycanBeast: true })] }), turn: 8 };
    const after = fullRound(state).board[0]!;
    expect(after.lycanBeast).toBe(false);
    expect(after.currentHealth).toBe(3);
    expect(pieceDefinition(after)?.attack).toBe(2);
  });

  it('la mitad incluye Vida máxima ganada y Silencio impide un nuevo cambio', () => {
    const card = CARD_BY_ID['licantropos-campanera-de-hierro']!;
    expect(lycanFormAtStart(wolf({ currentHealth: 3, permanentHealthBonus: 2 }), card)).toBe(true);
    expect(lycanFormAtStart(wolf({ currentHealth: 2, statuses: [{ kind: 'silenced', expiresOnTurn: 99 }] }), card)).toBeUndefined();
  });

  it('Fiebre transforma sin curar, recuperar movimiento ni ataque', () => {
    const piece = wolf({ currentHealth: 3, movedThisTurn: true, attackedThisTurn: true, attackModifier: 2 });
    const state = field({ faction: 'licantropos', board: [piece], hand: ['licantropos-fiebre-de-luna'] });
    const after = cast(state, 'licantropos-fiebre-de-luna', piece.instanceId).board[0]!;
    expect(after).toMatchObject({ currentHealth: 3, movedThisTurn: true, attackedThisTurn: true, attackModifier: 2, lycanBeast: true });
    expect(currentAttack(state, after)).toBe(6);
  });

  it.each([
    unit('enemigo', 'licantropos-campanera-de-hierro', 'ai', 3, 2),
    unit('permanente', 'licantropos-lobo-del-salitre', 'player', 3, 5),
    unit('estructura', 'licantropos-menhir-lunar', 'player', 3, 5),
  ])('Fiebre rechaza $instanceId antes de gastar carta o Esencia', piece => {
    const state = field({ faction: 'licantropos', board: [piece], hand: ['licantropos-fiebre-de-luna'] });
    const result = applyAction(state, castAction(state, 'licantropos-fiebre-de-luna', piece.instanceId));
    expect(result.ok).toBe(false);
    expect(result.state).toBe(state);
  });

  it('Luna Adelantada afecta solo a las transformables propias', () => {
    const state = field({ faction: 'licantropos', board: [wolf(), unit('permanente', 'licantropos-lobo-del-salitre', 'player', 4, 5), unit('rival', 'licantropos-campanera-de-hierro', 'ai', 3, 2)], hand: ['licantropos-luna-adelantada'] });
    const next = cast(state, 'licantropos-luna-adelantada');
    expect(next.board.map(piece => Boolean(piece.lycanBeast))).toEqual([true, false, false]);
    expect(next.board[0]!.currentHealth).toBe(4);
  });

  it('el Cazador roba una vez por turno, incluso si cambian varias y vuelve a repetirse el hechizo', () => {
    const state = field({ faction: 'licantropos', player: { commanderId: 'licantropos-el-cazador-mordido' }, board: [wolf(), unit('segunda', 'licantropos-herrero-insomne', 'player', 4, 5)], hand: ['licantropos-luna-adelantada', 'licantropos-luna-adelantada'] });
    const one = cast(state, 'licantropos-luna-adelantada');
    expect(one.players.player.deck.length).toBe(state.players.player.deck.length - 1);
    const two = cast(one, 'licantropos-luna-adelantada');
    expect(two.players.player.deck.length).toBe(one.players.player.deck.length);
  });

  it('la Vieja Alfa cura una vez después de transformar; no cura sin bestias', () => {
    const state = field({ faction: 'licantropos', player: { commanderId: 'licantropos-la-vieja-alfa', nexusHealth: 20 }, board: [wolf({ currentHealth: 2 })] });
    expect(fullRound(state).players.player.nexusHealth).toBe(21);
    expect(fullRound({ ...state, board: [] }).players.player.nexusHealth).toBe(20);
  });

  it('tres Deseos se gastan y un cuarto se rechaza sin coste', () => {
    let state = field({ faction: 'genios', hand: [wish, wish, wish, wish] });
    for (let i = 0; i < 3; i++) state = cast(state, wish);
    expect(wishesRemaining(state.players.player)).toBe(0);
    const instance = state.players.player.hand[0]!;
    expect(handCardBlockReason(state, 'player', CARD_BY_ID[wish]!, instance)).toContain('tres Deseos');
    const result = applyAction(state, castAction(state, wish));
    expect(result.ok).toBe(false);
    expect(result.state).toBe(state);
    expect(fullRound(state).players.player.wishesUsed).toBe(3);
  });

  it('la Guardiana cura exactamente 2 al gastar un Deseo de daño', () => {
    const state = field({ faction: 'genios', player: { commanderId: 'genios-la-guardiana-de-la-lampara', nexusHealth: 20 }, hand: ['genios-deseo-de-arena'], board: [unit('rival', 'oso-forestal', 'ai', 4, 2)] });
    const next = cast(state, 'genios-deseo-de-arena', 'rival');
    expect(next.players.player.nexusHealth).toBe(22);
    expect(next.players.player.wishesUsed).toBe(1);
  });

  it('el Visir descuenta solo genérico de Deseos y nunca el color', () => {
    const state = field({ faction: 'genios', player: { commanderId: 'genios-el-visir-del-trato' } });
    expect(effectiveCost(state, 'player', CARD_BY_ID[wish]!)).toEqual({ generic: 0, colored: { genios: 1 } });
    expect(effectiveCost(state, 'player', CARD_BY_ID['genios-precio-del-deseo']!)).toEqual(CARD_BY_ID['genios-precio-del-deseo']!.cost);
  });

  it.each([0, 3])('recuperar con %s gastados respeta el máximo tres y roba su carta', spent => {
    const state = field({ faction: 'genios', player: { wishesUsed: spent }, hand: ['genios-tres-golpes-a-la-lampara'] });
    const next = cast(state, 'genios-tres-golpes-a-la-lampara');
    expect(wishesRemaining(next.players.player)).toBe(spent === 0 ? 3 : 1);
    expect(next.players.player.hand).toHaveLength(1);
  });

  it('Precio del Deseo roba dos y pierde dos de Vida sin gastar un Deseo', () => {
    const state = field({ faction: 'genios', player: { nexusHealth: 20 }, hand: ['genios-precio-del-deseo'] });
    const next = cast(state, 'genios-precio-del-deseo');
    expect(next.players.player.hand).toHaveLength(2);
    expect(next.players.player.nexusHealth).toBe(18);
    expect(wishesRemaining(next.players.player)).toBe(3);
  });

  it('el daño que dice unidad no acepta una estructura', () => {
    const target = unit('muro', 'genios-lampara-antigua', 'ai', 4, 2);
    const state = field({ faction: 'genios', board: [target], hand: ['genios-corte-del-relampago'] });
    expect(refusal(state, castAction(state, 'genios-corte-del-relampago', 'muro'))).toContain('unidad');
  });

  it('Soberano beneficia a las otras unidades propias, no a sí mismo ni al rival, y el bono no se acumula', () => {
    const king = unit('rey', 'licantropos-soberano-del-eclipse', 'player', 3, 6);
    const state = field({ faction: 'licantropos', board: [king, wolf(), unit('rival', 'oso-forestal', 'ai', 3, 2)] });
    const next = fullRound(state);
    expect(next.board.map(piece => piece.attackModifier)).toEqual([0, 1, 0]);
    expect(fullRound(next).board.map(piece => piece.attackModifier)).toEqual([0, 1, 0]);
  });

  it('Verdugo elige a quién aturdir al entrar', () => {
    const state = field({ faction: 'genios', hand: ['genios-verdugo-del-contrato'], board: [unit('primero', 'oso-forestal', 'ai', 3, 2), unit('elegido', 'oso-forestal', 'ai', 4, 2)] });
    const next = choose(deploy(state, 'genios-verdugo-del-contrato', 3), { pieceId: 'elegido' });
    expect(next.board.find(piece => piece.instanceId === 'elegido')?.statuses.some(status => status.kind === 'stunned')).toBe(true);
    expect(next.board.find(piece => piece.instanceId === 'primero')?.statuses).toEqual([]);
  });

  it('el poder de la Alfa cambia las formas y da Escudo 2, sin curar ni reutilizarse', () => {
    const state = field({ faction: 'licantropos', player: { commanderId: 'licantropos-la-vieja-alfa' }, board: [wolf({ currentHealth: 2, attackedThisTurn: true })] });
    const next = act(state, { type: 'commander-power', playerId: 'player' });
    expect(next.board[0]).toMatchObject({ lycanBeast: true, currentHealth: 2, attackedThisTurn: true });
    expect(next.board[0]!.statuses).toContainEqual(expect.objectContaining({ kind: 'shielded', amount: 2 }));
    expect(applyAction(next, { type: 'commander-power', playerId: 'player' }).ok).toBe(false);
  });

  it('el poder de la Guardiana recupera un Deseo y roba dos, sin activar su curación pasiva', () => {
    const state = field({ faction: 'genios', player: { commanderId: 'genios-la-guardiana-de-la-lampara', wishesUsed: 3, nexusHealth: 20 } });
    const next = act(state, { type: 'commander-power', playerId: 'player' });
    expect(wishesRemaining(next.players.player)).toBe(1);
    expect(next.players.player.hand).toHaveLength(2);
    expect(next.players.player.nexusHealth).toBe(20);
    expect(applyAction(next, { type: 'commander-power', playerId: 'player' }).ok).toBe(false);
  });

  it('el poder del Visir recupera dos Deseos y cura tres sin superar su Vida máxima', () => {
    const state = field({ faction: 'genios', player: { commanderId: 'genios-el-visir-del-trato', wishesUsed: 3, nexusHealth: 33 } });
    const next = act(state, { type: 'commander-power', playerId: 'player' });
    expect(wishesRemaining(next.players.player)).toBe(2);
    expect(next.players.player.nexusHealth).toBe(34);
    expect(applyAction(next, { type: 'commander-power', playerId: 'player' }).ok).toBe(false);
  });

  it('el Cazador daña solo al enemigo elegido y transforma a las propias sin curarlas ni reactivar ataques', () => {
    const target = unit('presa', 'oso-forestal', 'ai', 3, 2, { currentHealth: 9 });
    const other = unit('otra', 'oso-forestal', 'ai', 4, 2);
    const state = field({ faction: 'licantropos', player: { commanderId: 'licantropos-el-cazador-mordido' }, board: [wolf({ currentHealth: 3, attackedThisTurn: true }), target, other] });
    const action = { type: 'commander-power', playerId: 'player', target: { kind: 'piece', pieceId: 'presa' } } as const;
    const next = act(state, action);
    expect(next.board.find(piece => piece.instanceId === 'presa')?.currentHealth).toBe(5);
    expect(next.board.find(piece => piece.instanceId === 'otra')?.currentHealth).toBe(other.currentHealth);
    expect(next.board[0]).toMatchObject({ lycanBeast: true, currentHealth: 3, attackedThisTurn: true });
    expect(next.players.player.hand).toHaveLength(1);
    expect(applyAction(next, action).ok).toBe(false);
  });

  it('guardar y repetir las mismas órdenes mantiene formas, heridas y reserva de Deseos', () => {
    const state = field({ faction: 'licantropos', board: [wolf({ currentHealth: 2 })] });
    const restored = JSON.parse(JSON.stringify(state)) as MatchState;
    expect(fullRound(restored)).toEqual(fullRound(state));
  });
});

describe('las fichas de cada carta nueva se cumplen al jugar y al comenzar el turno', () => {
  const ally = () => unit('aliada', 'genios-guardia-de-laton', 'player', 3, 5);
  const enemies = () => [unit('e1', 'oso-forestal', 'ai', 3, 2, { currentHealth: 12 }), unit('e2', 'oso-forestal', 'ai', 4, 2, { currentHealth: 12 })];
  const startOwnTurn = (state: MatchState) => act(act(state, { type: 'end-turn', playerId: 'player' }), { type: 'end-turn', playerId: 'ai' });

  it.each([
    ['genios-aprendiz-de-la-lampara', 0, 1], ['genios-escriba-de-clausulas', 0, 2],
    ['genios-portador-del-sello', 0, 1], ['genios-ladrona-de-deseos', 1, 0],
    ['genios-mercader-de-lamparas', 1, 0], ['genios-genio-de-las-nueve-puertas', 2, 0],
    ['genios-nayade-de-la-cisterna', 1, 0], ['genios-oraculo-de-las-siete-voces', 1, 1],
    ['licantropos-vigia-del-campanario', 0, 1], ['licantropos-trampero-arrepentido', 0, 1],
    ['licantropos-acechante-de-la-bruma', 0, 1],
  ] as const)('%s roba %s y ofrece escrutar %s al entrar', (id, draw, scry) => {
    const state = field({ faction: CARD_BY_ID[id]!.faction, hand: [id] });
    const next = deploy(state, id, 3);
    expect(next.players.player.hand).toHaveLength(draw);
    expect(next.players.player.deck).toHaveLength(state.players.player.deck.length - draw);
    expect(next.pendingDecisions?.find(choice => choice.kind === 'scry')?.amount ?? 0).toBe(scry);
  });

  it.each(['genios-tejedora-de-brasas', 'licantropos-curandera-de-raices'])('%s cura dos al entrar', id => {
    const state = field({ faction: CARD_BY_ID[id]!.faction, hand: [id], player: { nexusHealth: 20 } });
    expect(deploy(state, id, 3).players.player.nexusHealth).toBe(22);
  });

  it('genios-acechador-de-espejos deja elegir a quién infligir dos', () => {
    const state = field({ faction: 'genios', hand: ['genios-acechador-de-espejos'], board: enemies() });
    const next = choose(deploy(state, 'genios-acechador-de-espejos', 3), { pieceId: 'e2' });
    expect(next.board.find(piece => piece.instanceId === 'e1')?.currentHealth).toBe(12);
    expect(next.board.find(piece => piece.instanceId === 'e2')?.currentHealth).toBe(10);
  });

  it('genios-sultana-sin-sombra congela a la elegida y licantropos-aullido-del-iceberg la aturde', () => {
    for (const [id, status] of [['genios-sultana-sin-sombra', 'frozen'], ['licantropos-aullido-del-iceberg', 'stunned']] as const) {
      const state = field({ faction: CARD_BY_ID[id]!.faction, hand: [id], board: enemies() });
      const next = choose(deploy(state, id, 3), { pieceId: 'e2' });
      expect(next.board.find(piece => piece.instanceId === 'e2')?.statuses.some(entry => entry.kind === status)).toBe(true);
      expect(next.board.find(piece => piece.instanceId === 'e1')?.statuses).toEqual([]);
    }
  });

  it.each(['genios-reina-del-humo-negro', 'genios-marea-de-espejos'])('%s hace dos a todas las enemigas y respeta a las propias', id => {
    const state = field({ faction: 'genios', hand: [id], board: [ally(), ...enemies()] });
    const next = CARD_BY_ID[id]!.type === 'unit' ? deploy(state, id, 3) : cast(state, id);
    expect(next.board.find(piece => piece.instanceId === 'aliada')?.currentHealth).toBe(5);
    expect(next.board.filter(piece => piece.owner === 'ai').map(piece => piece.currentHealth)).toEqual([10, 10]);
  });

  it('genios-deseo-de-oro roba tres y consume exactamente un Deseo', () => {
    const state = field({ faction: 'genios', hand: ['genios-deseo-de-oro'] });
    const next = cast(state, 'genios-deseo-de-oro');
    expect(next.players.player.hand).toHaveLength(3);
    expect(next.players.player.wishesUsed).toBe(1);
  });

  it.each([['genios-deseo-de-poder', 2], ['licantropos-aullido', 1], ['licantropos-gran-caceria', 2]] as const)('%s da +%s Ataque solo durante el turno', (id, amount) => {
    const state = field({ faction: CARD_BY_ID[id]!.faction, hand: [id], board: [ally(), ...enemies()] });
    const next = cast(state, id);
    expect(next.board.find(piece => piece.instanceId === 'aliada')?.attackModifier).toBe(amount);
    expect(next.board.find(piece => piece.instanceId === 'e1')?.attackModifier).toBe(0);
    expect(endTurn(next).board.find(piece => piece.instanceId === 'aliada')?.attackModifier).toBe(0);
  });

  it.each(['genios-letra-pequena', 'genios-clausula-de-silencio'])('%s silencia a la enemiga elegida', id => {
    const state = field({ faction: 'genios', hand: [id], board: enemies() });
    const next = cast(state, id, 'e2');
    expect(next.board.find(piece => piece.instanceId === 'e2')?.statuses.some(status => status.kind === 'silenced')).toBe(true);
    expect(next.board.find(piece => piece.instanceId === 'e1')?.statuses).toEqual([]);
  });

  it('genios-de-vuelta-a-la-lampara congela dos turnos y roba una', () => {
    const state = field({ faction: 'genios', hand: ['genios-de-vuelta-a-la-lampara'], board: enemies() });
    const next = cast(state, 'genios-de-vuelta-a-la-lampara', 'e1');
    expect(next.board.find(piece => piece.instanceId === 'e1')?.statuses.some(status => status.kind === 'frozen')).toBe(true);
    expect(next.players.player.hand).toHaveLength(1);
    expect(endTurn(next).board.find(piece => piece.instanceId === 'e1')?.statuses.some(status => status.kind === 'frozen')).toBe(true);
  });

  it.each([['genios-espejismo', 'flying'], ['genios-favor-prestado', 'impulse']] as const)('%s presta %s y caduca', (id, keyword) => {
    const state = field({ faction: 'genios', hand: [id], board: [ally()] });
    const next = cast(state, id, 'aliada');
    expect(hasKeyword(next.board[0]!, keyword)).toBe(true);
    expect(hasKeyword(endTurn(next).board[0]!, keyword)).toBe(false);
  });

  it('licantropos-eclipse-de-calma vuelve humana sin recuperar acciones y cura cuatro al Nexo', () => {
    const state = field({ faction: 'licantropos', hand: ['licantropos-eclipse-de-calma'], player: { nexusHealth: 20 }, board: [wolf({ lycanBeast: true, currentHealth: 2, movedThisTurn: true, attackedThisTurn: true })] });
    const next = cast(state, 'licantropos-eclipse-de-calma');
    expect(next.players.player.nexusHealth).toBe(24);
    expect(next.board[0]).toMatchObject({ lycanBeast: false, currentHealth: 2, movedThisTurn: true, attackedThisTurn: true });
  });

  it('licantropos-olor-a-rastro ofrece escrutar dos sin añadir cartas a la mano', () => {
    const next = cast(field({ faction: 'licantropos', hand: ['licantropos-olor-a-rastro'] }), 'licantropos-olor-a-rastro');
    expect(next.pendingDecisions?.[0]).toMatchObject({ kind: 'scry', amount: 2 });
    expect(next.players.player.hand).toHaveLength(0);
  });

  it.each(['licantropos-salto-de-la-manada', 'licantropos-gran-caceria'])('%s permite volver a mover sin devolver el ataque', id => {
    const state = field({ faction: 'licantropos', hand: [id], board: [wolf({ movedThisTurn: true, attackedThisTurn: true })] });
    const next = cast(state, id);
    expect(next.board[0]).toMatchObject({ movedThisTurn: false, attackedThisTurn: true });
  });

  it('licantropos-plata-fria hace tres a la unidad elegida', () => {
    const state = field({ faction: 'licantropos', hand: ['licantropos-plata-fria'], board: enemies() });
    const next = cast(state, 'licantropos-plata-fria', 'e2');
    expect(next.board.find(piece => piece.instanceId === 'e2')?.currentHealth).toBe(9);
    expect(next.board.find(piece => piece.instanceId === 'e1')?.currentHealth).toBe(12);
  });

  it.each([
    ['genios-palacio-flotante', 2], ['genios-jardin-suspendido', 1], ['genios-santuario-del-ultimo-deseo', 1],
    ['licantropos-hoguera-del-clan', 2], ['licantropos-madriguera-honda', 1], ['licantropos-empalizada-del-valle', 1],
  ] as const)('%s cura %s al comienzo propio, no al rival', (id, amount) => {
    const state = field({ faction: CARD_BY_ID[id]!.faction, board: [unit('lugar', id, 'player', 2, 6)], player: { nexusHealth: 20 } });
    expect(endTurn(state).players.player.nexusHealth).toBe(20);
    expect(fullRound(state).players.player.nexusHealth).toBe(20 + amount);
  });

  it.each([['genios-lampara-antigua', 1], ['genios-biblioteca-de-contratos', 2], ['genios-archivo-de-las-deudas', 1], ['licantropos-menhir-lunar', 1]] as const)('%s ofrece escrutar %s al comienzo propio', (id, amount) => {
    const state = field({ faction: CARD_BY_ID[id]!.faction, board: [unit('lugar', id, 'player', 2, 6)] });
    expect(startOwnTurn(state).pendingDecisions?.[0]).toMatchObject({ kind: 'scry', amount });
  });

  it.each(['genios-puerta-de-los-siete-sellos', 'licantropos-campana-de-plata'])('%s da Escudo uno a las propias', id => {
    const state = field({ faction: CARD_BY_ID[id]!.faction, board: [unit('lugar', id, 'player', 2, 6), ally(), ...enemies()] });
    const next = fullRound(state);
    expect(next.board.find(piece => piece.instanceId === 'aliada')?.statuses).toContainEqual(expect.objectContaining({ kind: 'shielded', amount: 1 }));
    expect(next.board.find(piece => piece.instanceId === 'e1')?.statuses).toEqual([]);
  });

  it.each(['genios-zoco-de-medianoche', 'licantropos-casa-de-las-cadenas'])('%s roba solo bajo cinco cartas', id => {
    const check = (cards: number) => {
      const state = field({ faction: CARD_BY_ID[id]!.faction, hand: Array.from({ length: cards }, () => 'oso-forestal'), board: [unit('lugar', id, 'player', 2, 6)] });
      return fullRound(state).players.player.hand.length;
    };
    expect(check(1)).toBe(3);
    expect(check(4)).toBe(5);
  });

  it.each(['genios-trono-de-humo', 'licantropos-claro-del-bosque'])('%s aumenta el movimiento al empezar', id => {
    const state = field({ faction: CARD_BY_ID[id]!.faction, board: [unit('lugar', id, 'player', 2, 6), ally()] });
    expect(getValidMoves(state, 'aliada').some(cell => Math.abs(cell.x - 3) + Math.abs(cell.y - 5) === 2)).toBe(false);
    const next = fullRound(state);
    expect(getValidMoves(next, 'aliada').some(cell => Math.abs(cell.x - 3) + Math.abs(cell.y - 5) === 2)).toBe(true);
  });

  it('genios-forja-de-la-llama-azul suma Ataque al empezar sin acumularlo entre turnos', () => {
    const state = field({ faction: 'genios', board: [unit('forja', 'genios-forja-de-la-llama-azul', 'player', 2, 6), ally()] });
    const once = fullRound(state), twice = fullRound(once);
    expect(once.board.find(piece => piece.instanceId === 'aliada')?.attackModifier).toBe(1);
    expect(twice.board.find(piece => piece.instanceId === 'aliada')?.attackModifier).toBe(1);
  });
});
