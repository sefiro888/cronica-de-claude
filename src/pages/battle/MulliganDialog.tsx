import { useEffect, useId, useRef, type KeyboardEvent } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, type CardInstance, type CommanderDefinition } from '../../game'
import type { ScenarioId } from '../../store/preferences'
import type { Feat } from '../../progress/feats'
import { FactionSigil } from '../../components/FactionSigil'
import { withBase } from '../../utils/assets'
import { totalCost, TYPE_LABELS } from '../../utils/cardLabels'
import { CommanderDuel } from './CommanderDuel'
import styles from '../BattlePage.module.css'
import presentation from './MulliganPresentation.module.css'

interface MulliganDialogProps {
  hand: readonly CardInstance[]
  /** Cartas marcadas para cambiar. */
  selectedIds: readonly string[]
  onToggle: (instanceId: string) => void
  onConfirm: () => void
  ownCommander?: CommanderDefinition
  rivalCommander?: CommanderDefinition
  scenario: Exclude<ScenarioId, 'auto'>
  reducedMotion: boolean
  /** Desafío opcional de esta partida. */
  feat?: Feat
}

/**
 * Mano de salida: deja cambiar cartas una sola vez antes de empezar.
 *
 * La pista de fuentes es el consejo más útil del juego para quien empieza:
 * casi todas las manos malas lo son por tener demasiadas o muy pocas.
 */
export function MulliganDialog({ hand, selectedIds, onToggle, onConfirm, ownCommander, rivalCommander, scenario, reducedMotion, feat }: MulliganDialogProps) {
  const titleId = useId()
  const dialog = useRef<HTMLElement>(null)
  const firstCard = useRef<HTMLButtonElement>(null)
  const confirm = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const frame = requestAnimationFrame(() => (firstCard.current ?? confirm.current)?.focus({ preventScroll: true }))
    return () => {
      cancelAnimationFrame(frame)
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])
  const keepFocus = (event: KeyboardEvent<HTMLElement>) => {
    // E/H/I pertenecen al campo. La preparación mantiene su propio foco y
    // no debe ocultar la mano ni ceder el turno que queda detrás del diálogo.
    event.stopPropagation()
    if (event.key !== 'Tab') return
    const controls = dialog.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])')
    const first = controls?.[0]
    const last = controls?.[controls.length - 1]
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
  }
  const sources = hand.filter((instance) => CARD_BY_ID[instance.cardId]?.type === 'mana').length
  const balanced = sources >= 3 && sources <= 5

  return (
    <div className={styles.resultBackdrop}>
      <section ref={dialog} className={`${styles.mulligan} ${presentation.prepared}`} role="dialog" aria-modal="true"
        aria-labelledby={titleId} onKeyDown={keepFocus}>
        {ownCommander && <CommanderDuel own={ownCommander} opponent={rivalCommander}
          scenario={scenario} reducedMotion={reducedMotion} />}
        <small>Preparación de la crónica</small>
        <h2 id={titleId}>Tu mano inicial</h2>
        <p className={presentation.instruction}>
          Puedes cambiar cartas <strong>una sola vez</strong>. Marca las que quieras devolver al mazo.
        </p>
        <p className={`${styles.mulliganHint} ${presentation.hint}`} data-ok={balanced}>
          Tienes <strong>{sources}</strong> {sources === 1 ? 'fuente' : 'fuentes'} de Esencia.
          {balanced
            ? ' Buen equilibrio para empezar.'
            : sources < 3
              ? ' Con menos de tres te costará pagar tus jugadas.'
              : ' Muchas fuentes: considera buscar unidades o hechizos.'}
        </p>
        {feat && <p className={presentation.feat} data-testid="desafio-mulligan"><strong>Desafío: {feat.title}</strong> {feat.description} <em>{feat.shards} Esquirlas</em></p>}
        <div className={`${styles.mulliganCards} ${presentation.cards}`}>
          {hand.map((instance, index) => {
            const card = CARD_BY_ID[instance.cardId]
            if (!card) return null
            const selected = selectedIds.includes(instance.instanceId)
            return (
              <button
                key={instance.instanceId}
                ref={index === 0 ? firstCard : undefined}
                className={`${styles.mulliganCard} ${presentation.card}`}
                data-selected={selected}
                data-mulligan-card={instance.instanceId}
                aria-pressed={selected}
                onClick={() => onToggle(instance.instanceId)}
              >
                <img src={withBase(card.art.webp)} alt="" />
                {/* Lo que hace falta para decidir: cuánto cuesta, qué es y cómo pega. */}
                <i className={presentation.cost} data-source={card.type === 'mana' || undefined} aria-hidden="true">
                  {card.type === 'mana' ? <FactionSigil faction={card.faction} size="small" decorative /> : totalCost(card.cost.generic, card.cost.colored)}
                </i>
                <strong>{card.name}</strong>
                <small className={presentation.kind} aria-hidden="true">
                  {card.type === 'mana' ? 'Fuente' : TYPE_LABELS[card.type]}{card.attack !== undefined && card.health !== undefined && <b>{card.attack} / {card.health}</b>}
                </small>
                <span>{selected ? 'Cambiar' : 'Conservar'}</span>
              </button>
            )
          })}
        </div>
        <div className={presentation.foot}><button ref={confirm} className={`${styles.confirmMulligan} ${presentation.confirm}`} onClick={onConfirm}>
          {selectedIds.length > 0 ? `Cambiar ${selectedIds.length} ${selectedIds.length === 1 ? 'carta' : 'cartas'}` : hand.length === 10 ? 'Conservar las diez' : `Conservar las ${hand.length} cartas`}
        </button></div>
      </section>
    </div>
  )
}
