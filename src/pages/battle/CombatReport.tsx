import type { CSSProperties, ReactNode } from 'react'
import { CARD_BY_ID, COMMANDER_BY_ID, FACTION_BY_ID, type PlayerId } from '../../game'
import { combatTraits, duelStory, type CombatExchange, type CombatSide } from '../../battle/presentation'
import { withBase } from '../../utils/assets'
import styles from './CombatReport.module.css'

interface CombatReportProps {
  readonly exchange: CombatExchange
  readonly me: PlayerId
  readonly commanderIds: Readonly<Record<PlayerId, string>>
  readonly nexusHealth: Readonly<Record<PlayerId, number>>
}

type Tone = 'safe' | 'hurt' | 'dead' | 'wait'

interface Effect {
  readonly key: string
  readonly label: string
  readonly detail: string
  readonly tone: 'good' | 'bad' | 'info' | 'gold'
  readonly active: boolean
  readonly who?: string
}

/**
 * Parte de combate: lo mismo que la previsión al apuntar, pero en grande y
 * mientras el golpe ocurre. Reúne en un solo sitio quién ataca, a quién,
 * cuánto daño hace, cómo queda cada uno, qué habilidades actúan y el relato
 * del choque. Antes esa información salía repartida por la pantalla (un
 * cartel arriba, otro en medio, el relato abajo y placas junto a las cartas)
 * y ni el jugador ni quien mira el turno rival sabían dónde leerla.
 */
export function CombatReport({ exchange, me, commanderIds, nexusHealth, children }: CombatReportProps & { readonly children?: ReactNode }) {
  const { attacker, defender } = exchange
  // Mientras el golpe va en camino se presenta igual que antes de lanzarlo:
  // aún no hay daño que contar y un «0» haría creer que no ha hecho nada.
  const intro = exchange.phase === 'intro' || Boolean(exchange.awaitingHit)
  const flying = exchange.phase === 'clash' && Boolean(exchange.awaitingHit)
  const attackCard = attacker.cardId ? CARD_BY_ID[attacker.cardId] : undefined
  const defendCard = defender.cardId ? CARD_BY_ID[defender.cardId] : undefined
  const nexusCommander = defender.nexus ? COMMANDER_BY_ID[commanderIds[defender.owner]] : undefined
  const melee = (attackCard?.range ?? 1) <= 1
  const mine = attacker.owner === me

  const attack = (attackCard?.attack ?? 0) + (attacker.piece?.attackModifier ?? 0)
  const attackerBefore = attacker.health?.before ?? attacker.piece?.currentHealth
  const attackerAfter = attacker.health?.after ?? attackerBefore
  const nexusNow = defender.nexus ? nexusHealth[defender.owner] : undefined
  const defenderBefore = defender.nexus
    ? (defender.health?.before ?? (nexusNow ?? 0) + (intro ? 0 : defender.damage))
    : defender.health?.before ?? defender.piece?.currentHealth
  const defenderAfter = defender.nexus ? nexusNow : defender.health?.after ?? defenderBefore
  const defenderFalls = defender.destroyed || (!intro && defenderAfter !== undefined && defenderAfter <= 0)

  const attackerVerdict: { tone: Tone; text: string } = intro ? { tone: 'wait', text: flying ? 'Lanza el golpe…' : 'Prepara el golpe' }
    : attacker.destroyed || (attacker.damage > 0 && attackerAfter !== undefined && attackerAfter <= 0)
      ? { tone: 'dead', text: `Cae en el contragolpe (−${attacker.damage})` }
      : attacker.damage > 0 ? { tone: 'hurt', text: `Recibe ${attacker.damage} · queda con ${attackerAfter ?? '?'}` }
        : { tone: 'safe', text: 'Sale ileso' }
  const defenderVerdict: { tone: Tone; text: string } = intro ? { tone: 'wait', text: flying ? 'El golpe va en camino…' : defender.nexus ? 'El Nexo va a recibir el golpe' : 'Va a recibir el golpe' }
    : defender.renacer !== undefined ? { tone: 'dead', text: `Cae y vuelve a la mano (+${defender.renacer}/+${defender.renacer})` }
      : defenderFalls ? { tone: 'dead', text: defender.nexus ? '¡Nexo derribado!' : 'Destruida' }
        : defender.damage === 0 && defender.absorbed > 0 ? { tone: 'safe', text: 'El escudo detiene todo el golpe' }
          : defender.damage === 0 ? { tone: 'safe', text: 'No recibe daño' }
            : { tone: 'hurt', text: `Queda con ${defenderAfter ?? '?'} de ${defender.nexus ? 'Vida del Nexo' : defendCard?.type === 'structure' ? 'Resistencia' : 'Vida'}` }

  const effects: Effect[] = []
  if (exchange.finisher) effects.push({ key: 'finisher', label: 'Golpe decisivo', detail: defender.nexus ? 'El Nexo queda al límite' : 'La defensora no lo resiste', tone: 'gold', active: true })
  if (exchange.attackAbility === 'desafio') effects.push({ key: 'desafio', label: 'Desafío', detail: 'Condición cumplida: ataca a alguien igual o más fuerte', tone: 'gold', active: true })
  for (const [side, role, name] of [[attacker, 'attacker', attacker.name], [defender, 'defender', defender.name]] as const) {
    for (const trait of combatTraits(side as CombatSide, role)) {
      effects.push({ key: `${role}-${trait.id}`, label: trait.label, detail: trait.detail, tone: trait.id === 'shield' || trait.id === 'guard' ? 'info' : 'gold', active: trait.active, who: name })
    }
  }
  if (!intro && defender.absorbed > 0 && !effects.some((effect) => effect.key === 'defender-shield')) {
    effects.push({ key: 'absorbed', label: `${defender.absorbed} absorbidos`, detail: 'Un escudo o una reducción para parte del golpe', tone: 'info', active: true, who: defender.name })
  }
  const excess = defender.excess ?? attacker.excess
  if (!intro && excess !== undefined && excess > 0) effects.push({ key: 'pierce-excess', label: `Perforar · ${excess} al Nexo`, detail: 'El daño que sobra atraviesa hasta el Nexo', tone: 'bad', active: true, who: attacker.name })
  if (!intro && attacker.triggered.includes('lifelink') && defender.damage > 0) effects.push({ key: 'lifelink-heal', label: `Cura ${defender.damage} a su Nexo`, detail: 'Vínculo vital', tone: 'good', active: true, who: attacker.name })
  effects.push(melee && !defender.nexus && defendCard?.attack !== undefined
    ? { key: 'counter', label: 'Contragolpe', detail: 'Cuerpo a cuerpo: la defensora devuelve su Ataque', tone: 'bad', active: !intro && attacker.damage > 0 }
    : { key: 'no-counter', label: 'Sin contragolpe', detail: defender.nexus ? 'El Nexo no devuelve los golpes' : !melee ? 'Ataque a distancia' : 'Las estructuras no devuelven golpes', tone: 'good', active: false })

  const story = duelStory(exchange, nexusNow)
  const portrait = (cardArt?: string) => cardArt ? withBase(cardArt) : undefined
  const accent = (faction?: string) => ({ '--side': FACTION_BY_ID[faction as keyof typeof FACTION_BY_ID]?.accentColor ?? '#d7ad5a' }) as CSSProperties

  return (
    <section className={styles.report} data-phase={exchange.phase} data-mine={mine || undefined} data-finisher={exchange.finisher || undefined}
      aria-label="Parte de combate" data-testid="combat-report">
      <header className={styles.head}>
        <span className={styles.title}><b aria-hidden="true">⚔</b> {mine ? 'Tu bando ataca' : 'El rival ataca'}</span>
        <span className={styles.kind}>{defender.nexus ? 'Ataque al Nexo' : melee ? 'Cuerpo a cuerpo' : `A distancia · Alcance ${attackCard?.range ?? 1}`}</span>
      </header>

      <div className={styles.side} style={accent(attackCard?.faction)} data-verdict={attackerVerdict.tone}>
        {portrait(attackCard?.art.webp) && <img src={portrait(attackCard?.art.webp)} alt="" />}
        <div>
          <small>Ataca · {attacker.owner === me ? 'tu bando' : 'rival'}</small>
          <strong>{attacker.name}</strong>
          <span className={styles.stats}>
            <b>⚔ {attack}</b>
            {attackerBefore !== undefined && <b>♥ {attackerBefore}{!intro && attacker.damage > 0 && <i> → {Math.max(0, attackerAfter ?? 0)}</i>}</b>}
          </span>
          <em>{attackerVerdict.text}</em>
        </div>
      </div>

      <div className={styles.blow} data-lethal={defenderFalls || undefined}>
        <span className={styles.amount} key={`${exchange.phase}-${intro}-${defender.damage}`}>{intro ? attack : defender.damage}</span>
        <span className={styles.arrow} aria-hidden="true" />
        <small>{intro ? 'de Ataque' : 'de daño'}</small>
        {!intro && attacker.damage > 0 && <span className={styles.counter}><span className={styles.arrowBack} aria-hidden="true" />{attacker.damage} de vuelta</span>}
      </div>

      <div className={styles.side} style={accent(defendCard?.faction ?? nexusCommander?.faction)} data-verdict={defenderVerdict.tone} data-defender>
        {portrait((defendCard ?? nexusCommander)?.art.webp) && <img src={portrait((defendCard ?? nexusCommander)?.art.webp)} alt="" />}
        <div>
          <small>{defender.nexus ? 'Nexo' : 'Defiende'} · {defender.owner === me ? 'tu bando' : 'rival'}</small>
          <strong>{defender.nexus ? `Nexo de ${nexusCommander?.name ?? defender.name}` : defender.name}</strong>
          <span className={styles.stats}>
            {defendCard?.attack !== undefined && <b>⚔ {defendCard.attack + (defender.piece?.attackModifier ?? 0)}</b>}
            {defenderBefore !== undefined && <b>♥ {defenderBefore}{!intro && <i> → {Math.max(0, defenderAfter ?? 0)}</i>}</b>}
          </span>
          <em>{defenderVerdict.text}</em>
        </div>
      </div>

      {effects.length > 0 && (
        <ul className={styles.effects} aria-label="Efectos en juego">
          {effects.map((effect) => (
            <li key={effect.key} data-tone={effect.tone} data-active={effect.active || undefined}>
              <b>{effect.label}</b><span>{effect.detail}{effect.who ? ` · ${effect.who}` : ''}</span>
            </li>
          ))}
        </ul>
      )}

      <ol className={styles.story} data-testid="duel-story">
        {story.map((line, index) => (
          <li key={`${exchange.phase}-${index}-${line.text}`} data-tone={line.tone} style={{ '--delay': `${index * 220}ms` } as CSSProperties}>{line.text}</li>
        ))}
      </ol>
      {children}
    </section>
  )
}
