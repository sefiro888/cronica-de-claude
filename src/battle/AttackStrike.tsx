import type { CardDefinition, FactionId } from '../game'
import { attackKindFor, blowFor, breathElementFor, gripFor, jawFor } from './attackStyle'
import type { StyleProps } from './AttackStyles'
import { AttackTrail } from './AttackTrail'
import { bladeFor, crushFor } from './armoury'
import { plumageFor } from './birdModels'
import { BiteStrike, GoreStrike, PeckStrike, StingStrike } from './BodyStrikes'
import { EffectStrike } from './EffectStrike'
import { BLOWS, type BlowKind, type StrikeEffect } from './elements'
import { ELEMENT_LOOK } from './elementShaders'
import { ElementStrike, PeopleLayer, StrikePeople } from './ElementStrike'
import { MatterStrike } from './MatterStrike'
import { TalonStrike } from './TalonStrike'
import { hoofTint, mantisTint, pawFor, shellFor } from './pawModels'
import { ClawStrike, CrushStrike, PincerStrike, SlashStrike } from './WeaponStrikes'

/** El golpe cae cuando la ficha acaba de embestir; los elementos, que tienen que llegar, tardan algo más. */
export const MELEE_HIT = 0.42

interface AttackStrikeProps extends StyleProps {
  readonly card?: CardDefinition
  readonly melee: boolean
  readonly faction?: FactionId
  /** Momento del contacto cuerpo a cuerpo dentro del suceso. */
  readonly hitAt?: number
}

const isBlow = (kind: string): kind is BlowKind => (BLOWS as readonly string[]).includes(kind)

/** El ataque de una carta tal como se ve: lo usan la mesa y el duelo de cartas grandes para que enseñen lo mismo. */
export function AttackStrike({ card, melee, faction = card?.faction, hitAt = MELEE_HIT, ...style }: AttackStrikeProps) {
  const kind = attackKindFor(card, melee)
  if (kind === 'orb') return <AttackTrail from={style.from} to={style.to} tone={style.tone} faction={faction} durationMs={style.durationMs} melee={melee} />
  if (kind !== 'breath' && kind !== 'spectral' && (!melee || !isBlow(kind))) return <EffectStrike effect={kind as StrikeEffect} people={faction} sourceId={card?.id} {...style} />
  const { from, to, durationMs, weight } = style
  const signature = { from, to, durationMs, weight }
  const breath = kind === 'breath' ? breathElementFor(card) : undefined
  return <StrikePeople.Provider value={faction}>
    {breath ? <MatterStrike element={breath} shape="breath" {...style} />
      : kind === 'spectral' ? <ElementStrike element="spirit" {...style} />
        : <Blow card={card} kind={kind as BlowKind} hitAt={hitAt} {...style} />}
    {/* La firma de un ánima llega con el golpe: por el camino taparía la cara. La de un ave, cuando suelta: tapaba la garra. */}
    {faction && (breath ? <PeopleLayer people={faction} shape="breath" arc={ELEMENT_LOOK[breath].arc} {...signature} />
      : <PeopleLayer people={faction} shape="burst" hitAt={kind === 'spectral' ? undefined : kind === 'claw' && gripFor(card) === 'talon' ? hitAt + (1 - hitAt) * 0.36 : hitAt} {...signature} />)}
  </StrikePeople.Provider>
}

/** Golpe de cerca. Lo que lleva encima quien pega también se ve: un sabueso de brasa muerde y quema. Lo que pesa, además, levanta polvo. */
function Blow({ card, kind, hitAt, ...style }: StyleProps & { readonly card?: CardDefinition; readonly kind: BlowKind; readonly hitAt: number }) {
  const { temper } = blowFor(card)
  const raised = temper ?? (kind === 'crush' || kind === 'gore' ? 'sand' : undefined)
  const body = { ...style, hitAt }
  return <>
    {raised && <ElementStrike element={raised} shape="burst" {...body} weight={style.weight * 0.4} spread={0.9} flash={0.3} strength={kind === 'slash' || kind === 'claw' || kind === 'crush' ? 0.7 : 0.5} />}
    {kind === 'bite' ? <BiteStrike jaw={jawFor(card)} {...body} />
      : kind === 'gore' ? <GoreStrike {...body} />
        : kind === 'peck' ? <PeckStrike {...body} />
          : kind === 'sting' ? <StingStrike {...body} />
            : kind === 'claw' ? gripFor(card) === 'talon' ? <TalonStrike plumage={plumageFor(card)} {...body} />
              : gripFor(card) === 'pincer' ? <PincerStrike shell={shellFor(card)} {...body} /> : <ClawStrike paw={pawFor(card)} {...body} />
              : kind === 'crush' ? <CrushStrike tool={crushFor(card)} tint={crushFor(card) === 'hoof' ? hoofTint(card) : undefined} {...body} />
                : <SlashStrike blade={bladeFor(card)} tint={bladeFor(card) === 'mantis' ? mantisTint(card) : undefined} {...body} />}
  </>
}
