import type { CSSProperties } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, FACTION_BY_ID, type AttackNexusPreview, type AttackPiecePreview, type BoardPiece, type MatchState } from '../../game'
import { currentAttack } from '../../game/attack'
import { clashNotes } from '../../battle/ui/battleHints'
import { withBase } from '../../utils/assets'
import styles from './ClashForecast.module.css'

interface ClashForecastProps {
  readonly match: MatchState
  readonly attacker: BoardPiece
  /** Ficha objetivo, o nada si se apunta al Nexo. */
  readonly defender?: BoardPiece
  readonly piecePreview?: AttackPiecePreview
  readonly nexusPreview?: AttackNexusPreview
  /** Comandante y Vida del Nexo objetivo, cuando se apunta a él. */
  readonly nexusCommanderId?: string
  readonly nexusHealth?: number
}

/**
 * Parte de choque: al apuntar, las dos cartas cara a cara con la cuenta del
 * golpe y el porqué. Antes la previsión eran sellos sueltos sobre las cartas
 * del tablero que se montaban unos sobre otros cuando las fichas estaban
 * pegadas; aquí se lee de un vistazo qué pasa con cada una.
 */
export function ClashForecast(props: ClashForecastProps) {
  const attackerCard = CARD_BY_ID[props.attacker.cardId]
  if (!attackerCard) return null
  const defenderCard = props.defender ? CARD_BY_ID[props.defender.cardId] : undefined
  const commander = props.nexusCommanderId ? COMMANDER_BY_ID[props.nexusCommanderId] : undefined
  const piece = props.piecePreview
  const nexus = props.nexusPreview
  const damage = piece?.damageToDefender ?? nexus?.damage ?? 0
  const attackerAttack = currentAttack(props.match, props.attacker)
  const defenderAttack = props.defender && defenderCard?.attack !== undefined ? currentAttack(props.match, props.defender) : undefined
  const defenderHealth = props.defender?.currentHealth ?? props.nexusHealth ?? 0
  const defenderAfter = piece?.defenderHealthAfter ?? nexus?.nexusHealthAfter ?? defenderHealth
  const defenderFalls = piece?.defenderDies ?? nexus?.lethal ?? false
  const notes = clashNotes({ match: props.match, attacker: props.attacker, attackerCard, defender: props.defender, defenderCard, preview: piece, nexus: Boolean(nexus) })
  const accent = (faction?: string) => ({ '--side': FACTION_BY_ID[faction as keyof typeof FACTION_BY_ID]?.accentColor ?? '#d7ad5a' }) as CSSProperties

  const attackerVerdict = !piece || (piece.retaliationToAttacker === 0 && piece.attackerHealthAfter >= props.attacker.currentHealth)
    ? { tone: 'safe', text: 'Sale ileso' }
    : piece.retaliationToAttacker === 0 ? piece.attackerDies ? { tone: 'dead', text: 'Cae en el choque' }
      : { tone: 'hurt', text: `Se hiere en el choque · queda con ${piece.attackerHealthAfter}` }
    : piece.attackerDies ? { tone: 'dead', text: `Cae en el contragolpe (−${piece.retaliationToAttacker})` }
    : { tone: 'hurt', text: `Recibe ${piece.retaliationToAttacker} · queda con ${piece.attackerHealthAfter}` }
  const defenderVerdict = piece?.evades ? { tone: 'hurt', text: 'Esquiva el golpe' }
    : piece?.sinksDefender ? { tone: 'hurt', text: 'Hundida hasta su próximo turno' }
    : defenderFalls ? { tone: 'dead', text: nexus ? '¡Nexo derribado!' : 'Destruida' }
    : { tone: 'hurt', text: `Queda con ${defenderAfter} de Vida` }

  return (
    <section className={styles.forecast} aria-label="Previsión del choque" data-testid="clash-forecast">
      <div className={styles.side} style={accent(attackerCard.faction)} data-verdict={attackerVerdict.tone}>
        <img src={withBase(attackerCard.art.webp)} alt="" />
        <div>
          <small>Ataca</small>
          <strong>{attackerCard.name}</strong>
          <span className={styles.stats}><b>⚔ {attackerAttack}</b><b>♥ {props.attacker.currentHealth}</b></span>
          <em>{attackerVerdict.text}</em>
        </div>
      </div>
      <div className={styles.blow} data-lethal={defenderFalls || undefined}>
        <span className={styles.amount}>{piece?.sinksDefender || piece?.evades ? '—' : damage}</span>
        <span className={styles.arrow} aria-hidden="true" />
        <small>{piece?.evades ? 'esquiva' : piece?.sinksDefender ? 'sin daño' : 'de daño'}</small>
      </div>
      <div className={styles.side} style={accent(defenderCard?.faction ?? commander?.faction)} data-verdict={defenderVerdict.tone} data-defender>
        {(defenderCard ?? commander) && <img src={withBase((defenderCard ?? commander)!.art.webp)} alt="" />}
        <div>
          <small>{nexus ? 'Nexo rival' : 'Defiende'}</small>
          <strong>{defenderCard?.name ?? commander?.name ?? 'Nexo'}</strong>
          <span className={styles.stats}>
            {defenderAttack !== undefined && <b>⚔ {defenderAttack}</b>}
            <b>♥ {defenderHealth}{!piece?.sinksDefender && !piece?.evades && <i> → {Math.max(0, defenderAfter)}</i>}</b>
          </span>
          <em>{defenderVerdict.text}</em>
        </div>
      </div>
      {notes.length > 0 && (
        <ul className={styles.notes}>
          {notes.map((note) => <li key={note.label} data-tone={note.tone}><b>{note.label}</b> {note.detail}</li>)}
        </ul>
      )}
    </section>
  )
}
