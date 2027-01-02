import { archeryFor, spearFor } from './archery'
import { ArrowVolley } from './ArrowStrike'
import { BarbVolley, GunShot, SpearThrow, type StyleProps } from './AttackStyles'
import type { FactionId } from '../game'
import { ELEMENT_LOOK, HIT } from './elementShaders'
import { PeopleLayer, StrikePeople, type StrikeShape } from './ElementStrike'
import { isElement, type StrikeEffect } from './elements'
import { bladeFor } from './armoury'
import { pawFor } from './pawModels'
import { MatterStrike } from './MatterStrike'
import { BombThrow, NetThrow, RockThrow } from './ThrownStrikes'
import { ClawStrike, SlashStrike } from './WeaponStrikes'

interface EffectStrikeProps extends StyleProps {
  readonly effect: StrikeEffect
  readonly shape?: StrikeShape
  readonly delay?: number
  /** Pueblo de quien lo lanza: lo tiñe de lo suyo y le pone su firma (ver peopleShaders.ts). */
  readonly people?: FactionId
  /** Carta que lo lanza: decide el arma de un tajo, el arco y la lanza. */
  readonly sourceId?: string
}

/** Dibuja lo que lanza una carta, sea un objeto o un elemento (ver elements.ts), con la firma de su pueblo. */
export function EffectStrike({ people, ...strike }: EffectStrikeProps) {
  if (!people) return <PlainStrike {...strike} />
  const { effect, shape = 'travel', from, to, durationMs, weight, delay } = strike
  // Una flecha ya es un objeto: por el camino se ve ella, y la firma llega con el golpe.
  const matter = isElement(effect)
  return <StrikePeople.Provider value={people}>
    <PlainStrike people={people} {...strike} />
    <PeopleLayer people={people} from={from} to={to} durationMs={durationMs} weight={weight} delay={delay} shape={matter ? shape : 'burst'} arc={matter ? ELEMENT_LOOK[effect].arc : undefined} />
  </StrikePeople.Provider>
}

function PlainStrike({ effect, shape = 'travel', delay, people, sourceId = '', ...style }: EffectStrikeProps) {
  if (isElement(effect)) return <MatterStrike element={effect} shape={shape} delay={delay} {...style} />
  const source = people && { id: sourceId, faction: people }
  switch (effect) {
    case 'slash': return <SlashStrike blade={bladeFor(source)} hitAt={HIT} {...style} />
    case 'claw': return <ClawStrike paw={pawFor(source)} hitAt={HIT} {...style} />
    case 'arrow': return <ArrowVolley archery={archeryFor(source)} rain={shape === 'sky' || /lluvia/.test(sourceId)} delay={delay} {...style} />
    case 'spear': return <SpearThrow spear={spearFor(source)} {...style} />
    case 'barbs': return <BarbVolley {...style} />
    case 'net': return <NetThrow {...style} />
    case 'shot': return <GunShot {...style} />
    case 'bomb': return <BombThrow {...style} />
    case 'rock': return <RockThrow {...style} />
  }
}
