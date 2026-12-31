import { describe, expect, it } from 'vitest';
import { act, byCard, cast, choose, deploy, endTurn, field, find, get, handIds, hit, options, pending, shieldOf, status, step, unit } from './cardTestKit';
import type { FieldOptions } from './cardTestKit';
import { getValidMoves } from './engine';
import { hasGuard, hasKeyword } from './pieceRules';
import type { BoardPiece, MatchState, PlayerId } from './types';

/**
 * Las 56 cartas de Alba y Grillete que solo salen en los sobres, una a una y
 * a partir de su texto. El resto de esos dos pueblos está en
 * `alba-grillete-cartas.test.ts`.
 */
type Options = Omit<FieldOptions, 'faction'>;
const alba = (options: Options) => field({ faction: 'alba', rival: 'grillete', ...options });
const grillete = (options: Options) => field({ faction: 'grillete', rival: 'alba', ...options });
/** Blanco de prácticas: 3 de Ataque, sin texto y con Vida de sobra. */
const dummy = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, 'rodelero', 'ai', x, y, { currentHealth: 30, ...extra });
const ally = (id: string, x: number, y: number, extra: Partial<BoardPiece> = {}) => unit(id, 'lancero-voluntario', 'player', x, y, extra);
const mine = (cardId: string, x = 3, y = 4, extra: Partial<BoardPiece> = {}) => unit('c', cardId, 'player', x, y, extra);
const life = (state: MatchState, id: string) => find(state, id)?.currentHealth;
const nexus = (state: MatchState, owner: PlayerId = 'player') => state.players[owner].nexusHealth;
const rivalTurn = { activePlayer: 'ai' } as const;
const dealt = (state: MatchState, attacker = 'c', defender = 'd') => get(state, defender).currentHealth - (life(hit(state, attacker, defender), defender) ?? 0);
/** Contesta que sí con esa ficha donde se la ofrezcan y pasa de lo demás. */
const answer = (state: MatchState, pieceId: string): MatchState => {
  const decision = pending(state);
  if (!decision) return state;
  if (options(state).includes(pieceId) && decision.reason !== 'oath') return answer(choose(state, { pieceId }), pieceId);
  return decision.optional ? answer(choose(state, { skip: true }), pieceId) : state;
};
const enter = (make: (options: Options) => MatchState, cardId: string, board: readonly BoardPiece[] = [], extra: Options = {}) => deploy(make({ hand: [cardId], board, ...extra }), cardId, 3);
/** Pasos hacia delante que le quedan a una enemiga cuando le toca. */
const reach = (state: MatchState, id = 'd') => Math.max(0, ...getValidMoves(state, id).map(({ x, y }) => Math.abs(x - get(state, id).position.x) + Math.abs(y - get(state, id).position.y)));

describe('Sobres del Alba · campeones', () => {
  it('Borek: Guardia, 1 menos al primer golpe de cada turno y escudo 1 a una aliada al entrar', () => {
    const entered = answer(enter(alba, 'borek-aguanta-la-boveda', [ally('a', 6, 6)]), 'a');
    expect(shieldOf(entered, 'a')).toBe(1);
    const state = alba({ board: [mine('borek-aguanta-la-boveda'), dummy('d', 3, 3), dummy('e', 2, 4)], state: rivalTurn });
    expect(hasGuard(state, get(state, 'c'))).toBe(true);
    const once = hit(state, 'd', 'c');
    expect(life(once, 'c')).toBe(7 - 2);
    expect(life(hit(once, 'e', 'c'), 'c')).toBe(5 - 3);
  });
  it('Harun: otra aliada gana +1 Movimiento este turno, y a él no lo empuja nadie', () => {
    const board = [ally('a', 6, 6)];
    const entered = answer(enter(alba, 'harun-el-que-atraviesa-la-tormenta', board), 'a');
    expect(reach(entered, 'a') - reach(alba({ board }), 'a')).toBe(1);
    const pushed = cast(field({ faction: 'grillete', rival: 'alba', hand: ['reversa-de-la-marea-negra'], board: [unit('h', 'harun-el-que-atraviesa-la-tormenta', 'ai', 3, 3), dummy('d', 5, 3)] }), 'reversa-de-la-marea-negra');
    expect([get(pushed, 'h').position.y, get(pushed, 'd').position.y]).toEqual([3, 2]);
  });
  it('Ruhm: cura 2 a otra aliada al entrar y 1 a tu Nexo cuando destruye', () => {
    expect(life(answer(enter(alba, 'ruhm-el-orco-que-cargo-al-herido', [mine('borek-aguanta-la-boveda', 6, 6, { currentHealth: 3 })]), 'c'), 'c')).toBe(5);
    const kill = hit(alba({ board: [mine('ruhm-el-orco-que-cargo-al-herido'), dummy('d', 3, 3, { currentHealth: 1 })], player: { nexusHealth: 20 } }), 'c', 'd');
    expect([find(kill, 'd'), nexus(kill)]).toEqual([undefined, 21]);
  });
  it('Tarek escruta 2 al entrar', () => {
    expect(pending(enter(alba, 'tarek-el-cartografo-del-abismo'))).toMatchObject({ kind: 'scry', amount: 2 });
  });
  it('Darío empuja 1 casilla hacia atrás a quien ataca', () => {
    const after = hit(alba({ board: [mine('dario-el-arcabucero-sin-bala', 3, 6), dummy('d', 3, 4)] }), 'c', 'd');
    expect(get(after, 'd').position).toEqual({ x: 3, y: 3 });
    // Contra otra ficha no hay sitio donde retroceder.
    const packed = hit(alba({ board: [mine('dario-el-arcabucero-sin-bala', 3, 6), dummy('d', 3, 4), dummy('e', 3, 3)] }), 'c', 'd');
    expect(get(packed, 'd').position).toEqual({ x: 3, y: 4 });
  });
});

describe('Sobres del Alba · compañeros y santuarios', () => {
  it('Salamandra: 1 más contra estructuras y 1 menos al primer golpe', () => {
    const board = [mine('salamandra-del-ultimo-puente'), dummy('d', 3, 3), unit('s', 'el-puerto-sin-testigos', 'ai', 2, 4, { currentHealth: 20 })];
    expect([dealt(alba({ board }), 'c', 'd'), dealt(alba({ board }), 'c', 's')]).toEqual([4, 5]);
    expect(life(hit(alba({ board, state: rivalTurn }), 'd', 'c'), 'c')).toBe(4 - 2);
  });
  it('Ciervo: al comenzar tu turno cura 2 a la aliada más herida', () => {
    const state = alba({ board: [mine('ciervo-de-las-siete-ramas', 3, 6), unit('grave', 'kyros-el-que-salio-del-laberinto', 'player', 6, 6, { currentHealth: 1 }), unit('leve', 'garran-domador-sin-latigo', 'player', 1, 6, { currentHealth: 4 })], state: rivalTurn });
    const next = endTurn(state);
    expect([life(next, 'grave'), life(next, 'leve')]).toEqual([3, 4]);
  });
  it('Gigante de Coral y Mantarraya escudan a otra adyacente, no a una lejana', () => {
    for (const [cardId, amount] of [['gigante-de-coral-guardian', 2], ['mantarraya-de-la-citadela', 1]] as const) {
      const after = answer(enter(alba, cardId, [ally('junto', 3, 6), ally('lejos', 6, 6)]), 'junto');
      expect([shieldOf(after, 'junto'), shieldOf(after, 'lejos')], cardId).toEqual([amount, 0]);
    }
  });
  it('Gigante de Coral y Cangrejo pinchan 1 al primero que los ataca cuerpo a cuerpo', () => {
    for (const cardId of ['gigante-de-coral-guardian', 'cangrejo-de-la-bodega-hundida']) {
      const state = alba({ board: [mine(cardId), dummy('d', 3, 3), dummy('e', 2, 4)], state: rivalTurn });
      const bare = get(state, 'c');
      const once = hit(state, 'd', 'c');
      const blow = cardId.startsWith('gigante') ? 4 : 3;
      expect(life(once, 'd'), cardId).toBe(30 - 1 - blow);
      // La segunda figura ataca por el flanco: sin contraataque ni otra espina este turno.
      expect(life(hit(once, 'e', 'c'), 'e'), cardId).toBe(30);
      expect(hasKeyword(bare, 'guard')).toBe(true);
    }
  });
  it('El Vuelo del Mensajero: Volador, y roba 1 al entrar', () => {
    const after = enter(alba, 'el-vuelo-del-mensajero-de-ceniza');
    expect([hasKeyword(byCard(after, 'el-vuelo-del-mensajero-de-ceniza'), 'flying'), handIds(after).length]).toEqual([true, 1]);
  });
  it('La Ciudad: tus unidades entran con +1 de Vida, y cura 1 a tu Nexo cada turno', () => {
    const city = unit('s', 'la-ciudad-que-vuelve-a-encenderse', 'player', 6, 6);
    expect(byCard(deploy(alba({ hand: ['escudero-del-alba'], board: [city] }), 'escudero-del-alba', 3), 'escudero-del-alba').currentHealth).toBe(3);
    expect(nexus(endTurn(alba({ board: [city], player: { nexusHealth: 20 }, state: rivalTurn })))).toBe(21);
  });
  it('El Último Escudo: al acabar tu turno, escudo 1 a la que menos Vida tenga de las que no llevan', () => {
    const after = endTurn(alba({ board: [mine('el-ultimo-escudo-bajo-la-lluvia', 7, 7), ally('a', 3, 5, { currentHealth: 1, statuses: [{ kind: 'shielded', amount: 2 }] }), ally('b', 5, 5), unit('k', 'kyros-el-que-salio-del-laberinto', 'player', 1, 5)] }));
    expect([shieldOf(after, 'a'), shieldOf(after, 'b'), shieldOf(after, 'k')]).toEqual([2, 1, 0]);
  });
  it('Caracol: Guardia y 1 menos al primer golpe', () => {
    const state = alba({ board: [mine('caracol-bastion-del-robledal'), dummy('d', 3, 3)], state: rivalTurn });
    expect([hasGuard(state, get(state, 'c')), life(hit(state, 'd', 'c'), 'c')]).toEqual([true, 5]);
  });
  it('Armadillo: Guardia, y no hay quien lo empuje', () => {
    const after = cast(field({ faction: 'grillete', rival: 'alba', hand: ['reversa-de-la-marea-negra'], board: [unit('h', 'armadillo-del-muro-vivo', 'ai', 3, 3)] }), 'reversa-de-la-marea-negra');
    expect([get(after, 'h').position.y, hasGuard(after, get(after, 'h'))]).toEqual([3, true]);
  });
  it('Corcel de la Sal: Impulso, y a su lado nadie se congela', () => {
    const entered = enter(alba, 'corcel-de-la-sal-blanca');
    expect(getValidMoves(entered, 'mano-0').length).toBeGreaterThan(0);
    const frozen = (x: number) => status(cast(field({ faction: 'grillete', rival: 'alba', hand: ['campanas-del-olvido'], board: [unit('h', 'corcel-de-la-sal-blanca', 'ai', 3, 3), dummy('d', x, 3)] }), 'campanas-del-olvido', 'd'), 'd', 'frozen');
    expect([frozen(4), Boolean(frozen(6))]).toEqual([undefined, true]);
  });
  it('Serpiente del Sol Partido cura 2 a tu Nexo al destruir, si sale viva del choque', () => {
    const kill = (y: number) => nexus(hit(alba({ board: [mine('serpiente-del-sol-partido', 3, y), dummy('d', 3, 3, { currentHealth: 1 })], player: { nexusHealth: 20 } }), 'c', 'd'));
    // Por la espalda no hay respuesta y cobra; de frente cae con su presa y no.
    expect([kill(2), kill(4)]).toEqual([22, 20]);
  });
  it('Tortuga de los Caminos: Guardia, y al acabar tu turno cura 1 a la más herida', () => {
    const state = alba({ board: [mine('tortuga-de-los-caminos-hundidos', 3, 6), unit('grave', 'kyros-el-que-salio-del-laberinto', 'player', 6, 6, { currentHealth: 1 }), unit('leve', 'garran-domador-sin-latigo', 'player', 1, 6, { currentHealth: 4 })] });
    const after = endTurn(state);
    expect([hasGuard(state, get(state, 'c')), life(after, 'grave'), life(after, 'leve')]).toEqual([true, 2, 4]);
  });
});

describe('Sobres del Alba · hechizos', () => {
  it('El Pacto en el Puente: dos aliadas a tu elección con escudo 2, y robas 1', () => {
    const id = 'el-pacto-en-el-puente-quebrado';
    let after = cast(alba({ hand: [id], board: [ally('a', 2, 5), ally('b', 4, 5), ally('c', 6, 5)] }), id);
    after = choose(choose(after, { pieceId: 'a' }), { pieceId: 'c' });
    expect([shieldOf(after, 'a'), shieldOf(after, 'b'), shieldOf(after, 'c'), handIds(after).length]).toEqual([2, 0, 2, 1]);
  });
  it('Siete Antorchas: escudo 1 y +1 de Ataque a todas, solo este turno', () => {
    const id = 'juramento-de-las-siete-antorchas';
    const board = [ally('c', 3, 4), ally('b', 6, 6), dummy('d', 3, 3)];
    const after = cast(alba({ hand: [id], board }), id);
    expect([shieldOf(after, 'c'), shieldOf(after, 'b'), dealt(after) - dealt(alba({ board }))]).toEqual([1, 1, 1]);
    expect(get(endTurn(after), 'c').attackModifier).toBe(0);
  });
  it('Escudo del Primer Rayo da 3; Cadena de Auxilio, 1 y un paso más este turno', () => {
    const board = [ally('a', 3, 5)];
    expect(shieldOf(cast(alba({ hand: ['escudo-del-primer-rayo'], board }), 'escudo-del-primer-rayo', 'a'), 'a')).toBe(3);
    const chain = cast(alba({ hand: ['cadena-de-auxilio'], board }), 'cadena-de-auxilio', 'a');
    expect([shieldOf(chain, 'a'), reach(chain, 'a') - reach(alba({ board }), 'a'), get(endTurn(chain), 'a').movementModifier ?? 0]).toEqual([1, 1, 0]);
  });
  it('Cura del Suelo Herido: 3 a una aliada y 1 a tu Nexo; Reserva, 4 al Nexo', () => {
    const wounded = alba({ hand: ['cura-del-suelo-herido', 'reserva-del-ultimo-aliento'], board: [mine('borek-aguanta-la-boveda', 3, 5, { currentHealth: 2 })], player: { nexusHealth: 20 } });
    const after = cast(wounded, 'cura-del-suelo-herido', 'c');
    expect([life(after, 'c'), nexus(after)]).toEqual([5, 21]);
    expect(nexus(cast(wounded, 'reserva-del-ultimo-aliento'))).toBe(24);
  });
  it('Llamada de los Puentes: hasta dos aliadas, hasta 2 casillas cada una', () => {
    const id = 'llamada-de-los-puentes';
    let after = cast(alba({ hand: [id], board: [ally('a', 1, 6), ally('b', 4, 6), ally('c', 7, 6)] }), id);
    after = choose(after, { pieceId: 'a', to: { x: 1, y: 4 } });
    after = choose(after, { pieceId: 'b', to: { x: 4, y: 4 } });
    expect([get(after, 'a').position.y, get(after, 'b').position.y, pending(after)]).toEqual([4, 4, undefined]);
  });
  it('Marea de Regreso y Voz de las Campanas quitan 1 de Movimiento al rival en su turno', () => {
    const board = [unit('d', 'garran-domador-sin-latigo', 'ai', 3, 2), unit('e', 'garran-domador-sin-latigo', 'ai', 6, 2)];
    const free = reach(endTurn(alba({ board })));
    for (const [id, nexusGain, damage] of [['marea-de-regreso', 2, 0], ['voz-de-las-campanas-libres', 0, 1]] as const) {
      const after = cast(alba({ hand: [id], board, player: { nexusHealth: 20 } }), id);
      expect([nexus(after) - 20, life(after, 'd'), life(after, 'e')], id).toEqual([nexusGain, 5 - damage, 5 - damage]);
      expect(free - reach(endTurn(after)), id).toBe(1);
      expect(get(endTurn(endTurn(after)), 'd').movementModifier ?? 0, id).toBe(0);
    }
  });
  it('Destello de la Brújula escruta 2 y roba 1', () => {
    const after = cast(alba({ hand: ['destello-de-la-brujula-viva'] }), 'destello-de-la-brujula-viva');
    expect(pending(after)).toMatchObject({ kind: 'scry', amount: 2 });
    const settled = endTurn(after);
    expect(settled.players.player.hand.length).toBe(1);
  });
  it('Amanecer en la Herida del Cielo: 2 a las enemigas, cura 2 a las tuyas y repara 2 a tus estructuras', () => {
    const id = 'amanecer-en-la-herida-del-cielo';
    const after = cast(alba({ hand: [id], board: [mine('borek-aguanta-la-boveda', 3, 5, { currentHealth: 2 }), unit('s', 'salon-de-las-gestas', 'player', 6, 6, { currentHealth: 1 }), dummy('d', 2, 2), dummy('e', 5, 1)] }), id);
    expect([life(after, 'c'), life(after, 's'), life(after, 'd'), life(after, 'e')]).toEqual([4, 3, 28, 28]);
  });
});

describe('Sobres del Grillete · villanos y secuaces', () => {
  it('Vorak perfora y hace 2 más a las estructuras', () => {
    const board = [mine('vorak-rompe-puertas'), dummy('d', 3, 3), unit('s', 'salon-de-las-gestas', 'ai', 2, 4, { currentHealth: 20 })];
    expect([dealt(grillete({ board }), 'c', 'd'), dealt(grillete({ board }), 'c', 's')]).toEqual([6, 8]);
    const pierce = hit(grillete({ board: [mine('vorak-rompe-puertas'), dummy('d', 3, 3, { currentHealth: 2 })], ai: { nexusHealth: 20 } }), 'c', 'd');
    expect(nexus(pierce, 'ai')).toBe(20 - 4);
  });
  it('La Bestia y Soren pegan más a las que ya están heridas', () => {
    for (const [cardId, attack, extra] of [['la-bestia-de-los-eslabones', 5, 1], ['soren-el-verdugo-ciego', 4, 2]] as const) {
      const board = (currentHealth: number) => [mine(cardId), unit('d', 'kyros-el-que-salio-del-laberinto', 'ai', 3, 3, { currentHealth, permanentHealthBonus: 20 })];
      expect([dealt(grillete({ board: board(25) })), dealt(grillete({ board: board(24) }))], cardId).toEqual([attack, attack + extra]);
    }
  });
  it('Escarabajo: Guardia, y roba 1 cuando cae', () => {
    const state = grillete({ board: [mine('escarabajo-del-sello-robado', 3, 4, { currentHealth: 1 }), dummy('d', 3, 3)], state: rivalTurn });
    expect(hasGuard(state, get(state, 'c'))).toBe(true);
    expect(handIds(hit(state, 'd', 'c'))).toHaveLength(1);
  });
  it('Feral hace descartar 1 al dañar, y a un escudo entero no le saca nada', () => {
    const board = (statuses: BoardPiece['statuses']) => [mine('feral-el-corsario-sin-ojos'), dummy('d', 3, 3, { statuses })];
    const rivalHand = (state: MatchState) => state.players.ai.hand.length;
    expect(rivalHand(hit(grillete({ board: board([]) }), 'c', 'd'))).toBe(1);
    expect(rivalHand(hit(grillete({ board: board([{ kind: 'shielded', amount: 9 }]) }), 'c', 'd'))).toBe(2);
  });
  it('Hongo Carnicero: 1 de daño a cada pieza enemiga adyacente al entrar', () => {
    const after = enter(grillete, 'hongo-carnicero-de-la-red', [dummy('d', 2, 7), unit('s', 'salon-de-las-gestas', 'ai', 4, 7), dummy('lejos', 3, 5), ally('a', 3, 6)]);
    expect([life(after, 'd'), life(after, 's'), life(after, 'lejos'), life(after, 'a')]).toEqual([29, 3, 30, 2]);
  });
  it('Baruk y Cocodrilo: 2 de daño y Aturdida a la primera enemiga que se para a su lado cada turno', () => {
    for (const cardId of ['baruk-el-minotauro-de-la-puerta-falsa', 'cocodrilo-del-canal-ciego']) {
      const state = grillete({ board: [mine(cardId), dummy('d', 3, 2), dummy('e', 1, 4)], state: rivalTurn });
      const once = step(state, 'd', 3, 3);
      expect([life(once, 'd'), Boolean(status(once, 'd', 'stunned'))], cardId).toEqual([28, true]);
      const twice = step(once, 'e', 2, 4);
      expect([life(twice, 'e'), Boolean(status(twice, 'e', 'stunned'))], cardId).toEqual([30, false]);
    }
  });
  it('Pez Abismo y El Puerto: robas 1 y eliges qué descartas', () => {
    const fish = enter(grillete, 'pez-abismo-del-mercado-negro', [], { hand: ['pez-abismo-del-mercado-negro', 'rematar'] });
    expect([handIds(fish).length, pending(fish)?.kind]).toEqual([2, 'discard']);
    const port = act(grillete({ hand: ['rematar'], board: [unit('s', 'el-puerto-sin-testigos', 'player', 6, 6)] }), { type: 'end-turn', playerId: 'player' });
    expect([handIds(port).length, pending(port)?.kind]).toEqual([2, 'discard']);
  });
  it('Ulrik y Niebla: el rival descarta 1; Niebla además te da 1', () => {
    expect(enter(grillete, 'ulrik-el-que-apago-la-atalaya').players.ai.hand).toHaveLength(1);
    const fog = cast(grillete({ hand: ['niebla-de-los-nombres-borrados'] }), 'niebla-de-los-nombres-borrados');
    expect([fog.players.ai.hand.length, fog.players.player.hand.length]).toEqual([1, 1]);
  });
  it('El Tribunal: al acabar tu turno, 1 de daño a la unidad enemiga con menos Vida', () => {
    const after = endTurn(grillete({ board: [unit('s', 'el-tribunal-de-las-cadenas-vacias', 'player', 6, 6), dummy('d', 2, 2), dummy('floja', 5, 1, { currentHealth: 2 })] }));
    expect([life(after, 'd'), life(after, 'floja')]).toEqual([30, 1]);
  });
  it('Polilla: Volador, y las enemigas de al lado pegan 1 menos', () => {
    const board = [mine('polilla-de-la-ceniza-enferma', 2, 3), ally('a', 3, 4, { currentHealth: 20 }), dummy('d', 3, 3)];
    expect(hasKeyword(board[0]!, 'flying')).toBe(true);
    expect(dealt(grillete({ board, state: rivalTurn }), 'd', 'a')).toBe(2);
    expect(dealt(grillete({ board: board.slice(1), state: rivalTurn }), 'd', 'a')).toBe(3);
  });
  it('Gusano de Cristal: si aguanta el primer golpe del turno, +1/+1 para siempre', () => {
    const state = grillete({ board: [mine('gusano-de-cristal-roto', 3, 4, { currentHealth: 20, permanentHealthBonus: 20 }), dummy('d', 3, 3), dummy('e', 2, 4)], state: rivalTurn });
    const once = hit(state, 'd', 'c');
    expect([get(once, 'c').permanentAttackBonus, life(once, 'c')]).toEqual([1, 18]);
    const twice = hit(once, 'e', 'c');
    expect([get(twice, 'c').permanentAttackBonus, life(twice, 'c')]).toEqual([1, 15]);
  });
  it('Arácnido: al atacar, todas las enemigas pierden 1 de Movimiento en su turno', () => {
    const board = [mine('aracnido-del-anzuelo-negro', 3, 4), dummy('d', 3, 2), unit('e', 'garran-domador-sin-latigo', 'ai', 6, 2)];
    expect(reach(endTurn(grillete({ board })), 'e') - reach(endTurn(hit(grillete({ board }), 'c', 'd')), 'e')).toBe(1);
  });
});

describe('Sobres del Grillete · hechizos', () => {
  it('El Banquete tras la Traición destruye a la enemiga con más Ataque', () => {
    const id = 'el-banquete-tras-la-traicion';
    const after = cast(grillete({ hand: [id], board: [dummy('d', 2, 2), unit('k', 'kyros-el-que-salio-del-laberinto', 'ai', 5, 2)] }), id);
    expect([find(after, 'k'), life(after, 'd')]).toEqual([undefined, 30]);
  });
  it('Deuda de Hierro: 1 de Vida menos al final de cada turno y un paso menos en el suyo', () => {
    const id = 'deuda-de-hierro';
    const board = [unit('d', 'garran-domador-sin-latigo', 'ai', 3, 2)];
    const after = cast(grillete({ hand: [id], board }), id, 'd');
    const theirs = endTurn(after);
    expect([life(theirs, 'd'), reach(endTurn(grillete({ board }))) - reach(theirs)]).toEqual([4, 1]);
    expect(life(endTurn(theirs), 'd')).toBe(3);
  });
  it('Corte del Juramento: 1 de daño, o 3 si ya estaba herida', () => {
    const cut = (currentHealth: number) => cast(grillete({ hand: ['corte-del-juramento'], board: [unit('d', 'garran-domador-sin-latigo', 'ai', 3, 2, { currentHealth })] }), 'corte-del-juramento', 'd');
    expect([life(cut(5), 'd'), life(cut(4), 'd')]).toEqual([4, 1]);
  });
  it('Motín de las Sombras: +1 de Ataque y +1 de Movimiento, solo este turno', () => {
    const board = [ally('c', 3, 4), dummy('d', 3, 3)];
    const after = cast(grillete({ hand: ['motin-de-las-sombras'], board }), 'motin-de-las-sombras');
    expect([dealt(after) - dealt(grillete({ board })), reach(after, 'c') - reach(grillete({ board }), 'c')]).toEqual([1, 1]);
    const later = get(endTurn(after), 'c');
    expect([later.attackModifier, later.movementModifier ?? 0]).toEqual([0, 0]);
  });
  it('Veneno del Banquete y Hambre del Subsuelo dañan a todas; uno hace descartar, la otra da Infamia', () => {
    const board = [dummy('d', 2, 2), dummy('e', 5, 2), ally('a', 3, 6)];
    const poison = cast(grillete({ hand: ['veneno-del-banquete'], board }), 'veneno-del-banquete');
    expect([life(poison, 'd'), life(poison, 'e'), life(poison, 'a'), poison.players.ai.hand.length]).toEqual([29, 29, 2, 1]);
    const before = grillete({ hand: ['hambre-del-subsuelo'], board });
    const hunger = cast(before, 'hambre-del-subsuelo');
    expect([life(hunger, 'd'), life(hunger, 'e'), (hunger.players.player.infamia ?? 0) - (before.players.player.infamia ?? 0)]).toEqual([28, 28, 1]);
  });
  it('Peaje, Robo y Fractura: el daño y la cura que dicen', () => {
    const table = (id: string) => grillete({ hand: [id], board: [dummy('d', 3, 2)], player: { nexusHealth: 20 }, ai: { nexusHealth: 20 } });
    const toll = cast(table('peaje-del-abismo'), 'peaje-del-abismo');
    expect([nexus(toll), nexus(toll, 'ai')]).toEqual([22, 18]);
    const theft = cast(table('robo-de-la-ultima-chispa'), 'robo-de-la-ultima-chispa', 'd');
    expect([life(theft, 'd'), nexus(theft)]).toEqual([28, 21]);
    expect(life(cast(table('fractura-del-sello'), 'fractura-del-sello', 'd'), 'd')).toBe(27);
  });
  it('Campanas del Olvido congela 1 turno y escruta 1', () => {
    const after = cast(grillete({ hand: ['campanas-del-olvido'], board: [dummy('d', 3, 2)] }), 'campanas-del-olvido', 'd');
    expect([Boolean(status(after, 'd', 'frozen')), pending(after)?.kind]).toEqual([true, 'scry']);
    expect(getValidMoves(endTurn(after), 'd')).toHaveLength(0);
  });
  it('Reversa de la Marea Negra empuja a todas 1 hacia atrás y les quita 1 de Movimiento', () => {
    const board = [unit('d', 'garran-domador-sin-latigo', 'ai', 3, 3), unit('e', 'garran-domador-sin-latigo', 'ai', 6, 0)];
    const after = cast(grillete({ hand: ['reversa-de-la-marea-negra'], board }), 'reversa-de-la-marea-negra');
    // La del borde no tiene adónde retroceder.
    expect([get(after, 'd').position, get(after, 'e').position]).toEqual([{ x: 3, y: 2 }, { x: 6, y: 0 }]);
    expect(get(after, 'd').movementModifier).toBe(1);
  });
});
