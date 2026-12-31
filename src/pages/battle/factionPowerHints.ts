import type { FactionId, MatchState, PlayerId } from '../../game'
import { tidePhase } from '../../game/marea'
import { runoAttackBonus } from '../../game/kalevala'
import { hordeThresholdCount, isHordeCommander } from '../../game/horda'
import { BOUNTY_INFAMIA_THRESHOLD, MAX_GESTA, isAlbaChampion, isLegend } from '../../game/albaGrillete'
import { CARD_BY_ID } from '../../game/cards'
import { wishesRemaining } from '../../game/geniosLicantropos'

/**
 * Lectura de un poder de facción: el contador breve de la barra y, al
 * pulsarlo, qué es, qué está haciendo ahora y qué falta para el siguiente
 * paso. `stage` cambia solo en los momentos que merecen un aviso grande
 * (umbral cruzado, Mandato que cambia de manos…), y `alert` es ese aviso.
 */
export interface PowerReadout {
  readonly key: string
  /** Dueña del sello; `horda` y `regla` no son facciones y llevan el suyo. */
  readonly faction: FactionId | 'horda' | 'regla'
  readonly label: string
  readonly value: string
  readonly side?: string
  readonly owner?: PlayerId
  readonly what: string
  readonly now: string
  readonly next?: string
  readonly tone: 'good' | 'warn' | 'neutral'
  readonly stage?: string
  readonly alert?: string
}

const TROPHY_STEPS = [3, 6, 10] as const

export function factionReadouts(match: MatchState, me: PlayerId, ownFaction?: FactionId, rivalFaction?: FactionId): PowerReadout[] {
  const rival: PlayerId = me === 'player' ? 'ai' : 'player'
  const own = match.players[me]
  const enemy = match.players[rival]
  const out: PowerReadout[] = []

  if (ownFaction === 'jade' || rivalFaction === 'jade' || match.mandate) {
    const holder = match.mandate
    out.push({
      key: 'jade', faction: 'jade', label: 'Mandato', owner: holder,
      value: holder === me ? 'Tuyo' : holder ? 'Rival' : 'Libre',
      what: 'Un favor único que solo tiene un dueño a la vez. Las cartas con «Mandato» dan su efecto extra si lo tiene su dueño.',
      now: holder === me ? 'Lo tienes tú: tus cartas con «Mandato» dan su efecto extra.'
        : holder ? 'Lo tiene el rival: sus cartas con «Mandato» dan su efecto extra y las tuyas no.'
          : 'Nadie lo tiene todavía.',
      next: holder === me ? 'El rival puede arrebatártelo con una carta que lo reclame.' : 'Una carta que diga «reclama el Mandato» lo hace tuyo.',
      tone: holder === me ? 'good' : holder ? 'warn' : 'neutral',
      stage: holder ?? 'libre',
      alert: holder === me ? '¡El Mandato es tuyo!' : holder ? '¡El rival se hace con el Mandato!' : 'El Mandato queda libre',
    })
  }

  if (ownFaction === 'marea' || rivalFaction === 'marea') {
    const high = tidePhase(match) === 'high'
    const turnsNow = tidePhase({ ...match, turn: match.turn + 1 }) === tidePhase(match)
    out.push({
      key: 'marea', faction: 'marea', label: high ? 'Pleamar' : 'Bajamar', value: high ? '→ Bajamar' : '→ Pleamar',
      what: 'La marea cambia cada ronda, cuando los dos habéis jugado un turno. La partida empieza en Bajamar.',
      now: `Es ${high ? 'Pleamar' : 'Bajamar'}: funcionan los textos que dicen «En ${high ? 'Pleamar' : 'Bajamar'}».`,
      next: `${turnsNow ? 'Seguirá así en el próximo turno; después llega' : 'En el próximo turno llega'} la ${high ? 'Bajamar' : 'Pleamar'}.`,
      tone: 'neutral',
    })
  }

  if (ownFaction === 'colosos' || rivalFaction === 'colosos' || match.extinction) {
    const ext = match.extinction
    const mine = ext?.owner === me
    out.push({
      key: 'colosos', faction: 'colosos', label: 'Extinción',
      value: ext ? `${ext.remaining} turnos` : 'En calma',
      side: ext ? mine ? 'Tu presagio' : 'Presagio rival' : undefined,
      what: 'Una cuenta atrás. Al llegar a cero desaparecen todas las unidades con 5 o más de Vida actual, de los dos bandos, y eclosionan los Nidos de quien la empezó.',
      now: ext ? `Faltan ${ext.remaining} turnos. La empezó ${mine ? 'tu bando' : 'el rival'}.` : 'No hay ninguna cuenta en marcha.',
      next: ext ? 'Antes de que llegue a cero, deja tus unidades grandes por debajo de 5 de Vida o asume que caerán.' : undefined,
      tone: ext ? ext.remaining <= 1 ? 'warn' : 'neutral' : 'neutral',
      stage: ext ? ext.remaining <= 1 ? 'inminente' : 'cuenta' : 'calma',
      alert: ext ? ext.remaining <= 1 ? '¡La Extinción llega ya!' : '¡Empieza la cuenta de la Extinción!' : 'La Extinción ha pasado',
    })
  }

  for (const [player, faction, side, other, mine] of [[own, ownFaction, 'Tú', enemy, true], [enemy, rivalFaction, 'Rival', own, false]] as const) {
    const who = mine ? 'Tus' : 'Sus'
    if (faction === 'genios' || player.wishesUsed !== undefined) {
      const remaining = wishesRemaining(player)
      out.push({ key: `genios-${side}`, faction: 'genios', label: 'Deseos', value: `${remaining}/3`, side,
        what: 'Dispones de tres Deseos por partida. Solo gastan reserva las cartas que dicen «Deseo: gasta 1»; otras pueden recuperar los gastados.',
        now: `${mine ? 'Te quedan' : 'Le quedan'} ${remaining} Deseos. El cambio de turno no los repone.`,
        next: remaining ? 'Cada Deseo cuesta también la Esencia impresa.' : 'Necesita recuperar un Deseo antes de lanzar otro.', tone: remaining ? 'neutral' : mine ? 'warn' : 'good' })
    }
    if (faction === 'licantropos') {
      const owner = mine ? me : rival
      const changing = match.board.filter(piece => piece.owner === owner && CARD_BY_ID[piece.cardId]?.beastForm)
      const beasts = changing.filter(piece => piece.lycanBeast).length
      out.push({ key: `licantropos-${side}`, faction: 'licantropos', label: 'Transformación', value: `${beasts}/${changing.length}`, side,
        what: 'Al comienzo de su turno, cada unidad con Transformación se vuelve bestia con la mitad de Vida máxima o menos; por encima vuelve humana. No cura ni recupera acciones. Los lobos permanentes nunca cambian.',
        now: `${beasts} en forma bestial de ${changing.length} unidades transformables.`,
        next: 'Los hechizos pueden cambiar la forma hasta la próxima comprobación.', tone: beasts ? mine ? 'good' : 'warn' : 'neutral', stage: String(beasts), alert: beasts ? `${mine ? 'Tu manada' : 'La manada rival'} despierta: ${beasts} en forma bestial` : undefined })
    }
    if (faction === 'sol' || player.sunCount !== undefined) {
      const count = player.sunCount ?? 0
      out.push({
        key: `sol-${side}`, faction: 'sol', label: 'Cuenta del Sol', value: String(count), side,
        what: 'Sube con cada Sacrificio y nunca baja. Varias cartas del Quinto Sol rinden más cuanto más alta está.',
        now: `${mine ? 'Llevas' : 'El rival lleva'} ${count} ${count === 1 ? 'sacrificio' : 'sacrificios'}.`,
        tone: 'neutral',
      })
    }
    if (faction === 'olimpo' || player.hybris !== undefined) {
      const hybris = player.hybris ?? 0
      const ruin = hybris >= 6
      out.push({
        key: `olimpo-${side}`, faction: 'olimpo', label: 'Hybris', value: String(hybris), side,
        what: 'Sube 1 cada vez que una unidad daña al Nexo enemigo, y esa unidad gana +1/+1 para siempre. Con 6 o más, el exceso se paga.',
        now: ruin
          ? `Castigo activo: al final de ${mine ? 'tu' : 'su'} turno, ${mine ? 'tu' : 'su'} Nexo pierde ${Math.floor(hybris / 2)} de Vida.`
          : `${who} unidades crecen al golpear el Nexo. ${mine ? 'Te faltan' : 'Le faltan'} ${6 - hybris} para el castigo.`,
        next: ruin ? 'Cada punto más de Hybris aumenta la pérdida.' : 'Con 6 de Hybris, cada final de turno cuesta la mitad de la Hybris en Vida del Nexo.',
        tone: ruin ? mine ? 'warn' : 'good' : 'neutral',
        stage: ruin ? 'castigo' : 'medida',
        alert: ruin ? mine ? 'Hybris 6: los dioses te pasan factura' : 'El rival cae en la Hybris: perderá Vida cada turno' : 'La Hybris vuelve a la medida',
      })
    }
    if (faction === 'kalevala' || player.runo !== undefined) {
      const runo = player.runo ?? 0
      const bonus = runoAttackBonus(runo)
      out.push({
        key: `kalevala-${side}`, faction: 'kalevala', label: 'Runo', value: `${runo} · +${bonus} ATQ`, side,
        what: 'Cada hechizo lanzado suma Runo. Cada 3 de Runo, todas las unidades de su dueño ganan +1 de Ataque.',
        now: bonus ? `${who} unidades tienen +${bonus} de Ataque.` : `${mine ? 'Tus' : 'Sus'} unidades aún no tienen bono.`,
        next: `${mine ? 'Te faltan' : 'Le faltan'} ${3 - (runo % 3)} de Runo para +${bonus + 1} de Ataque.`,
        tone: bonus ? mine ? 'good' : 'warn' : 'neutral',
        stage: String(bonus),
        alert: bonus ? `Runo ${runo}: ${mine ? 'tus' : 'sus'} unidades, +${bonus} de Ataque` : undefined,
      })
    }
    if (faction === 'alba') {
      const champions = match.board.filter((piece) => piece.owner === (mine ? me : rival) && isAlbaChampion(CARD_BY_ID[piece.cardId]))
      const legends = champions.filter(isLegend)
      const closest = champions.filter((piece) => !isLegend(piece)).sort((a, b) => (b.gestaCount ?? 0) - (a.gestaCount ?? 0))[0]
      const missing = closest ? MAX_GESTA - (closest.gestaCount ?? 0) : 0
      out.push({
        key: `alba-${side}`, faction: 'alba', label: 'Leyendas', value: legends.length ? String(legends.length) : closest ? `${closest.gestaCount ?? 0}/${MAX_GESTA} Gestas` : '0', side,
        what: 'Un Campeón gana 1 Gesta al destruir una unidad enemiga, al dañar el Nexo rival o al aguantar un golpe por Juramento, como mucho una por turno. Con 3 se hace Leyenda: +2/+2 y un texto nuevo.',
        now: legends.length ? `${mine ? 'Tienes' : 'El rival tiene'} ${legends.length} ${legends.length === 1 ? 'Leyenda' : 'Leyendas'}: ${legends.map((piece) => CARD_BY_ID[piece.cardId]?.name.split(',')[0]).join(', ')}.`
          : champions.length ? `${champions.length} ${champions.length === 1 ? 'Campeón' : 'Campeones'} en juego, ninguna Leyenda todavía.` : 'Sin Campeones en juego.',
        next: closest ? `A ${CARD_BY_ID[closest.cardId]?.name.split(',')[0]} ${missing === 1 ? 'le falta 1 Gesta' : `le faltan ${missing} Gestas`}.` : undefined,
        tone: legends.length ? mine ? 'good' : 'warn' : 'neutral',
        stage: String(legends.length),
        alert: legends.length ? mine ? '¡Nace una Leyenda del Alba!' : 'El rival tiene una Leyenda del Alba' : undefined,
      })
    }
    if (faction === 'grillete' || player.infamia) {
      const infamia = player.infamia ?? 0
      const hunted = infamia >= BOUNTY_INFAMIA_THRESHOLD
      const nextStep = [3, 6, 9].find((stepAt) => stepAt > infamia)
      out.push({
        key: `grillete-${side}`, faction: 'grillete', label: 'Infamia', value: `${infamia}/9`, side,
        what: 'Sube 1 al destruir a una enemiga que ya estaba herida y 1, una vez por turno, al dañar el Nexo rival con una Proscrita. Muchas cartas mejoran con 3, 6 o 9.',
        now: hunted ? `Precio por ${mine ? 'tu' : 'su'} cabeza: por la primera unidad ${mine ? 'tuya que cae cada turno, el rival roba' : 'suya que cae cada turno, tú robas'} 1 carta.`
          : `${mine ? 'Tus' : 'Sus'} cartas con Infamia ${infamia >= 3 ? 'ya dan su primer extra' : 'aún no dan su extra'}.`,
        next: nextStep === undefined ? 'Infamia al máximo.' : `${mine ? 'Te faltan' : 'Le faltan'} ${nextStep - infamia} para el umbral de ${nextStep}.${nextStep === 6 ? ` Desde ahí, ${mine ? 'tu' : 'su'} cabeza tiene precio.` : ''}`,
        tone: hunted ? mine ? 'warn' : 'good' : infamia >= 3 ? mine ? 'good' : 'warn' : 'neutral',
        stage: hunted ? 'precio' : infamia >= 3 ? 'temida' : 'nadie',
        alert: hunted ? mine ? 'Infamia 6: tu cabeza tiene precio' : 'La cabeza del rival tiene precio: robas al derribar a los suyos' : infamia >= 3 ? `Infamia 3${mine ? ': tus cartas mejoran' : ' del rival'}` : undefined,
      })
    }
    if (faction === 'duna') {
      const active = player.nexusHealth < other.nexusHealth
      out.push({
        key: `duna-${side}`, faction: 'duna', label: 'Juicio', value: active ? 'Activo' : 'Inactivo', side,
        what: 'Si el Nexo de su dueño tiene MENOS Vida que el del rival, las cartas con «Juicio» hacen su efecto extra. El empate no basta.',
        now: active
          ? `Activo: ${player.nexusHealth} de Vida contra ${other.nexusHealth}. ${who} cartas con «Juicio» dan su extra.`
          : `Inactivo: ${player.nexusHealth} de Vida contra ${other.nexusHealth}.`,
        next: active ? undefined : `${mine ? 'Necesitas' : 'Necesita'} ir ${player.nexusHealth - other.nexusHealth + 1} por debajo para activarlo.`,
        tone: active ? mine ? 'good' : 'warn' : 'neutral',
        stage: active ? 'activo' : 'inactivo',
        alert: active ? mine ? '¡El Tribunal falla a tu favor: Juicio activo!' : 'El rival entra en Juicio' : `Juicio ${mine ? 'tuyo' : 'rival'} desactivado`,
      })
    }
    if (isHordeCommander(player.commanderId) || player.trophies !== undefined) {
      const trophies = player.trophies ?? 0
      const steps = hordeThresholdCount(match, mine ? me : rival)
      const nextStep = TROPHY_STEPS[steps]
      out.push({
        key: `horda-${side}`, faction: 'horda', label: 'Trofeos', value: String(trophies), side,
        what: 'Trofeos reales disponibles: se gana 1 por cada unidad destruida, de cualquier bando. Las cartas de la Horda mejoran al llegar a 3, 6 y 10; algunos efectos añaden Trofeos virtuales que solo cuentan para esos umbrales.',
        now: steps ? `Umbral de ${TROPHY_STEPS[steps - 1]} alcanzado.` : 'Aún sin ningún umbral.',
        next: nextStep ? `Siguiente umbral: ${nextStep}.` : 'Todos los umbrales alcanzados.',
        tone: steps ? mine ? 'good' : 'warn' : 'neutral',
        stage: String(steps),
        alert: steps ? `¡Umbral de ${TROPHY_STEPS[steps - 1]} Trofeos${mine ? '' : ' del rival'}!` : undefined,
      })
    }
  }
  return out
}

/** Avisos que tocan ahora: lecturas cuyo `stage` cambió respecto a la anterior. */
export function powerAlerts(previous: ReadonlyMap<string, string | undefined>, readouts: readonly PowerReadout[]): PowerReadout[] {
  return readouts.filter((readout) => readout.alert && readout.stage !== undefined
    && previous.has(readout.key) && previous.get(readout.key) !== readout.stage)
}
