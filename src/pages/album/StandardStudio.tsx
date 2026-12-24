import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { StandardCloth } from '../../components/standard/StandardCloth'
import { PEOPLE_STANDARD, randomStandard, STANDARD_FIELDS, STANDARD_SHAPES, STANDARD_TINTS, tintHex, type Standard, type StandardTint } from '../../components/standard/standard'
import { FACTION_BY_ID, FACTION_IDS, type FactionId } from '../../game'
import { useKeepsakes } from '../../store/keepsakes'
import { usePreferences } from '../../store/preferences'
import { withBase } from '../../utils/assets'
import { essenceArt } from '../../utils/essences'
import styles from './StandardStudio.module.css'

/** Tu estandarte (G36): el paño que ondea en las esquinas de tu lado y que ve tu amigo en la sala. */
export function StandardStudio({ faction = 'fury' }: { readonly faction?: FactionId }) {
  const standard = useKeepsakes((state) => state.standard)
  const reducedMotion = usePreferences((state) => state.reducedMotion)
  const [editing, setEditing] = useState(false)
  return (
    <section className={styles.studio} aria-labelledby="mi-estandarte" data-testid="estandarte"
      style={{ '--first': tintHex(standard?.first ?? 'pueblo', faction) } as CSSProperties}>
      <span className={styles.pole}><StandardCloth faction={faction} standard={standard} wave={!reducedMotion} label={standard ? 'Tu estandarte' : `Estandarte de ${FACTION_BY_ID[faction].name}`} /></span>
      <div>
        <h2 id="mi-estandarte">Tu estandarte</h2>
        <p>{standard ? 'Ondea en las esquinas de tu lado del tablero, juegues con quien juegues. Tu amigo también lo ve.'
          : 'Ahora ondea el de tu pueblo. Diseña el tuyo: irá contigo a cada partida, también contra tu amigo.'}</p>
        <button type="button" onClick={() => setEditing(true)}>{standard ? 'Cambiar mi estandarte' : 'Diseñar mi estandarte'}</button>
      </div>
      {editing && <StandardEditor faction={faction} reducedMotion={reducedMotion} onClose={() => setEditing(false)} />}
    </section>
  )
}

function Tints({ legend, faction, value, other, onPick }: {
  readonly legend: string
  readonly faction: FactionId
  readonly value: StandardTint
  readonly other: StandardTint
  readonly onPick: (tint: StandardTint) => void
}) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className={styles.tints}>
        {STANDARD_TINTS.map(({ id, label }) => (
          <button key={id} type="button" aria-label={label} title={label} aria-pressed={value === id} data-other={other === id || undefined}
            data-people={id === 'pueblo' || undefined} style={{ '--tint': tintHex(id, faction) } as CSSProperties} onClick={() => onPick(id)} />
        ))}
      </div>
    </fieldset>
  )
}

function StandardEditor({ faction, reducedMotion, onClose }: { readonly faction: FactionId; readonly reducedMotion: boolean; readonly onClose: () => void }) {
  const saved = useKeepsakes((state) => state.standard)
  const save = useKeepsakes((state) => state.setStandard)
  const [draft, setDraft] = useState<Standard>(saved ?? PEOPLE_STANDARD)
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    first.current?.focus()
    return () => { if (previous instanceof HTMLElement) previous.focus() }
  }, [])
  const change = (part: Partial<Standard>) => setDraft((current) => ({ ...current, ...part }))
  const finish = (standard: Standard | undefined) => { save(standard); onClose() }
  return (
    <div className={styles.veil} role="dialog" aria-modal="true" aria-label="Diseñar tu estandarte" data-testid="taller-estandarte"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } }}>
      <div className={styles.workshop} style={{ '--first': tintHex(draft.first, faction) } as CSSProperties}>
        <div className={styles.stage}>
          <span className={styles.pole}><StandardCloth faction={faction} standard={draft} wave={!reducedMotion} label="Así queda" /></span>
          <button type="button" onClick={() => setDraft(randomStandard())}>Sorpréndeme</button>
        </div>
        <div className={styles.choices}>
          <fieldset>
            <legend>Corte</legend>
            <div className={styles.cloths}>
              {STANDARD_SHAPES.map(({ id, label }, index) => (
                <button key={id} ref={index === 0 ? first : undefined} type="button" aria-pressed={draft.shape === id} onClick={() => change({ shape: id })}>
                  <StandardCloth faction={faction} standard={{ ...draft, shape: id }} />{label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Dibujo</legend>
            <div className={styles.cloths}>
              {STANDARD_FIELDS.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={draft.field === id} onClick={() => change({ field: id })}>
                  <StandardCloth faction={faction} standard={{ ...draft, field: id }} />{label}
                </button>
              ))}
            </div>
          </fieldset>
          <div className={styles.pair}>
            <Tints legend="Color principal" faction={faction} value={draft.first} other={draft.second} onPick={(tint) => change({ first: tint })} />
            <Tints legend="Segundo color" faction={faction} value={draft.second} other={draft.first} onPick={(tint) => change({ second: tint })} />
          </div>
          <fieldset>
            <legend>Emblema</legend>
            <div className={styles.emblems}>
              <button type="button" className={styles.own} aria-pressed={draft.emblem === 'pueblo'} onClick={() => change({ emblem: 'pueblo' })}>El de mi mazo</button>
              {FACTION_IDS.map((id) => (
                <button key={id} type="button" aria-pressed={draft.emblem === id} aria-label={FACTION_BY_ID[id].name} title={FACTION_BY_ID[id].name} onClick={() => change({ emblem: id })}>
                  <img src={withBase(essenceArt(id))} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <footer>
          <button type="button" onClick={() => finish(undefined)}>Usar el de mi pueblo</button>
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="button" className={styles.hoist} onClick={() => finish(draft)}>Izar estandarte</button>
        </footer>
      </div>
    </div>
  )
}
