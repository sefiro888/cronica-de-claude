import type { FactionId } from '../../game'
import type { AttackKind } from '../../battle/attackStyle'
import { factionBattleSignature } from '../../battle/factionSignatures'
import styles from './FactionBattleArt.module.css'

const ATTACK_TRACES: Record<AttackKind, string> = {
  slash: 'M72 60 132 7 M95 60 145 15',
  claw: 'M70 51 118 10 M87 59 135 18 M106 64 151 27',
  bite: 'M84 12 92 30 100 12 108 30 116 12 124 30 132 12 M84 58 92 40 100 58 108 40 116 58 124 40 132 58',
  gore: 'M78 64Q84 34 108 26 M138 64Q132 34 112 26',
  peck: 'M52 30 112 34 52 42Z M118 22V46 M106 34H130',
  sting: 'M40 34Q70 14 112 34 M112 34a5 5 0 1 0 .1 0 M124 26 134 20 M124 42 134 48',
  crush: 'M75 52 88 42 102 54 119 40 136 53',
  spectral: 'M54 47Q83 6 108 39T163 37',
  arrow: 'M5 46Q102 -8 192 32l-19 -1 8 10',
  shot: 'M5 28 194 33 M39 39 188 35',
  lightning: 'M9 31 64 24 80 42 116 26 143 39 193 34',
  fire: 'M5 38Q40 16 66 36T124 30T190 34 M30 46Q70 30 104 45T176 40',
  frost: 'M6 34 188 34 M150 34 166 20 M150 34 166 48 M112 34 126 22 M112 34 126 46 M74 34 86 24 M74 34 86 44',
  water: 'M4 42Q28 14 54 36T108 34T160 32T196 36',
  poison: 'M6 36Q52 4 104 30T192 36 M128 34a7 7 0 1 0 .1 0 M158 28a5 5 0 1 0 .1 0',
  light: 'M4 34 196 34 M20 28 180 28 M20 40 180 40',
  shadow: 'M4 34Q46 4 84 36T150 30Q178 24 196 40 M10 42Q50 62 92 38T192 32',
  arcane: 'M4 34Q52 2 100 34T196 34 M4 34Q52 66 100 34T196 34',
  sand: 'M6 26 120 24 M30 34 190 33 M12 42 150 44 M70 50 180 48',
  wind: 'M8 30Q96 12 160 26a10 10 0 1 1 -12 8 M20 44Q90 34 186 44',
  nature: 'M4 40Q52 14 100 36T194 32 M58 28 48 16 M104 37 112 50 M146 42 142 28',
  song: 'M40 20Q56 34 40 48 M80 16Q100 34 80 52 M122 12Q146 34 122 56 M164 8Q192 34 164 60',
  spore: 'M14 34a5 5 0 1 0 .1 0 M52 26a7 7 0 1 0 .1 0 M96 38a6 6 0 1 0 .1 0 M140 28a8 8 0 1 0 .1 0 M182 36a6 6 0 1 0 .1 0',
  smoke: 'M6 40Q20 18 44 34Q62 12 88 32Q112 10 136 32Q164 14 190 36',
  spear: 'M4 34 176 34 M196 34 168 26 174 34 168 42Z',
  net: 'M120 12Q156 34 120 58 M146 6Q190 34 146 64 M110 34 188 34 M118 22 182 14 M118 46 182 56',
  bomb: 'M5 46Q92 -14 168 34 M168 34a11 11 0 1 0 .1 0',
  rock: 'M5 46Q92 -10 160 30 M160 24 174 20 186 30 182 44 166 46 156 36Z',
  breath: 'M6 34Q75 22 188 14 M6 34Q95 51 188 54',
  barbs: 'M20 21Q110 10 190 33 M20 49Q110 61 190 35',
  orb: 'M4 34Q83 9 185 34 M185 34a8 8 0 1 0 .1 0',
}

export function FactionBattleArt({ faction, kind, attack, reverse, reducedMotion }: {
  readonly faction: FactionId
  readonly kind: 'seal' | 'strike' | 'spell'
  readonly attack?: AttackKind
  readonly reverse?: boolean
  readonly reducedMotion?: boolean
}) {
  const art = factionBattleSignature(faction)
  return (
    <svg className={styles.art} data-kind={kind} data-faction-art={faction} data-rhythm={art.rhythm}
      data-reverse={reverse || undefined} data-static={reducedMotion || undefined}
      viewBox={kind === 'seal' ? '0 0 70 70' : '0 0 200 68'} preserveAspectRatio={kind === 'seal' ? 'xMidYMid meet' : 'none'}
      style={{ color: art.light, filter: `drop-shadow(0 0 5px ${art.ink})` }} aria-hidden="true">
      {kind === 'seal' ? <path d={art.motif} /> : (
        <>
          <path className={styles.trail} d={art.trail} pathLength="1" />
          {attack && <path className={styles.trace} d={ATTACK_TRACES[attack]} pathLength="1" />}
          <path className={styles.contact} d={art.motif} transform="translate(170 17) scale(.48)" />
        </>
      )}
    </svg>
  )
}
