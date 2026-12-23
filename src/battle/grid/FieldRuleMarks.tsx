import { memo } from 'react'
import { DoubleSide } from 'three'
import { CENTER_CELLS, hasRule, type MatchState } from '../../game'
import { gridToWorldX, gridToWorldZ, TILE_SIZE } from './gridCoordinates'

const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const

/**
 * Alturas y centro de las reglas opcionales. Las alturas llevan cuatro hitos
 * de piedra en las esquinas y un galón en el suelo, no una losa más alta: las
 * fichas se dibujan todas al mismo nivel y una losa levantada las taparía.
 */
export const FieldRuleMarks = memo(function FieldRuleMarks({ rules, highGround, holder }: {
  readonly rules: MatchState['rules']
  readonly highGround: MatchState['highGround']
  /** Quién manda ahora en el centro, para teñir su contorno. */
  readonly holder?: 'own' | 'rival'
}) {
  if (!rules?.length) return null
  const centerX = (gridToWorldX(CENTER_CELLS[0]!.x) + gridToWorldX(CENTER_CELLS[1]!.x)) / 2
  const centerZ = (gridToWorldZ(CENTER_CELLS[0]!.y) + gridToWorldZ(CENTER_CELLS[2]!.y)) / 2
  const color = holder === 'own' ? '#8fe0ae' : holder === 'rival' ? '#ff9a78' : '#f3d489'
  return <group name="field-rule-marks">
    {highGround?.map(({ x, y }) => (
      <group key={`${x}-${y}`} position={[gridToWorldX(x), .06, gridToWorldZ(y)]}>
        {CORNERS.map(([sx, sz]) => (
          <mesh key={`${sx}${sz}`} position={[sx * TILE_SIZE * .41, .1, sz * TILE_SIZE * .41]} rotation={[0, Math.PI / 4, 0]} raycast={() => null} castShadow>
            <cylinderGeometry args={[.035, .1, .2, 4]} />
            <meshStandardMaterial color="#c9bfa8" roughness={.85} emissive="#6a5530" emissiveIntensity={.35} />
          </mesh>
        ))}
        {[0, 1].map((step) => (
          <mesh key={step} position={[0, .012, TILE_SIZE * (.22 - step * .16)]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
            <ringGeometry args={[TILE_SIZE * .19, TILE_SIZE * .25, 2, 1, 0, Math.PI]} />
            <meshBasicMaterial color="#ffe6a8" transparent opacity={.9} depthWrite={false} side={DoubleSide} toneMapped={false} />
          </mesh>
        ))}
      </group>
    ))}
    {hasRule({ rules }, 'center') && (
      <mesh position={[centerX, .07, centerZ]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} raycast={() => null}>
        <ringGeometry args={[TILE_SIZE * Math.SQRT2 * .985, TILE_SIZE * Math.SQRT2 * 1.03, 4]} />
        <meshBasicMaterial color={color} transparent opacity={.92} depthWrite={false} side={DoubleSide} toneMapped={false} />
      </mesh>
    )}
  </group>
})
