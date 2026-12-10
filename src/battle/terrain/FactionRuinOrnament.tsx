import { memo } from 'react'
import { AdditiveBlending, DoubleSide, Shape } from 'three'
import type { FactionId, Position } from '../../game/types'

/**
 * Mejora 99 · obstáculos propios por facción sin modelos nuevos. Junto a cada
 * ruina del escenario de una facción se levanta un remate con su color de
 * acento. Antes, Bastión del Alba, Acrópolis, Corte Solar y Ciudadela
 * compartían exactamente la misma ruina de piedra. Son cuatro o cinco piezas
 * sencillas por obstáculo y no proyectan sombra (coste mínimo).
 */
export type OrnamentKind = 'banner' | 'crystal' | 'runestone' | 'brazier' | 'totem' | 'idol'

export const FACTION_ORNAMENT: Readonly<Record<FactionId, OrnamentKind>> = {
  fury: 'brazier', arcane: 'crystal', nature: 'totem', order: 'banner', shadow: 'runestone', void: 'crystal',
  duna: 'idol', fimbul: 'runestone', samsara: 'idol', jade: 'banner', olimpo: 'banner', sol: 'brazier',
  bestiario: 'totem', plaga: 'runestone', marea: 'idol', forja: 'brazier', goblins: 'totem', tercios: 'banner',
  kalevala: 'runestone', orcos: 'totem', corsarios: 'banner', hongos: 'crystal', enanos: 'runestone',
  centauros: 'banner', minotauros: 'idol', colosos: 'crystal',
}

const STONE = '#5d5750'
const WOOD = '#4a3424'

/** Paño de cola de golondrina, colgado de su borde superior. */
const PENNANT = (() => {
  const shape = new Shape()
  shape.moveTo(0, 0)
  shape.lineTo(.16, 0)
  shape.lineTo(.16, -.26)
  shape.lineTo(.08, -.19)
  shape.lineTo(0, -.26)
  shape.closePath()
  return shape
})()

/** Siempre igual para la misma casilla, distinto entre casillas. */
const side = (position: Position) => ((position.x * 7 + position.y * 3) % 2 === 0 ? 1 : -1)

export const FactionRuinOrnament = memo(function FactionRuinOrnament({ faction, accent, position }: { faction: FactionId; accent: string; position: Position }) {
  const kind = FACTION_ORNAMENT[faction]
  const glow = { color: accent, emissive: accent, emissiveIntensity: .55, roughness: .45 }
  return (
    <group name={`ornamento-${faction}`} position={[side(position) * .3, 0, .26]} scale={1.85} userData={{ ornament: kind }}>
      {kind === 'banner' && <>
        <mesh position={[0, .26, 0]}><cylinderGeometry args={[.012, .016, .52, 6]} /><meshStandardMaterial color={WOOD} roughness={.8} /></mesh>
        <mesh position={[.08, .48, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.008, .008, .18, 6]} /><meshStandardMaterial color={WOOD} roughness={.8} /></mesh>
        <mesh position={[0, .48, 0]} rotation={[0, -.25, 0]}><shapeGeometry args={[PENNANT]} /><meshStandardMaterial {...glow} emissiveIntensity={.22} roughness={.7} side={DoubleSide} /></mesh>
        <mesh position={[0, .53, 0]}><sphereGeometry args={[.022, 8, 6]} /><meshStandardMaterial color="#d8b15c" metalness={.8} roughness={.3} /></mesh>
      </>}
      {kind === 'crystal' && [[0, .13, 0, .1], [.07, .08, .04, .065], [-.06, .07, -.03, .055]].map(([x, y, z, size], index) => (
        <mesh key={index} position={[x!, y!, z!]} rotation={[0, index, index * .25]}><octahedronGeometry args={[size!, 0]} /><meshStandardMaterial {...glow} transparent opacity={.88} flatShading /></mesh>
      ))}
      {kind === 'runestone' && <>
        <mesh position={[0, .17, 0]} rotation={[0, .3, .05]}><boxGeometry args={[.13, .34, .06]} /><meshStandardMaterial color={STONE} roughness={.95} flatShading /></mesh>
        <mesh position={[0, .2, .032]} rotation={[0, .3, .05]}><torusGeometry args={[.035, .009, 6, 16]} /><meshStandardMaterial {...glow} emissiveIntensity={.9} /></mesh>
      </>}
      {kind === 'brazier' && <>
        <mesh position={[0, .1, 0]}><cylinderGeometry args={[.025, .04, .2, 8]} /><meshStandardMaterial color="#2b2622" metalness={.6} roughness={.5} /></mesh>
        <mesh position={[0, .22, 0]}><cylinderGeometry args={[.08, .045, .05, 10]} /><meshStandardMaterial color="#3a302a" metalness={.6} roughness={.5} /></mesh>
        <mesh name="llama" position={[0, .3, 0]}><coneGeometry args={[.055, .16, 10, 1, true]} /><meshBasicMaterial color={accent} transparent opacity={.75} blending={AdditiveBlending} depthWrite={false} /></mesh>
        <mesh position={[0, .28, 0]}><coneGeometry args={[.03, .1, 8, 1, true]} /><meshBasicMaterial color="#ffe6a6" transparent opacity={.9} blending={AdditiveBlending} depthWrite={false} /></mesh>
      </>}
      {kind === 'totem' && <>
        {[0, 1].map((level) => (
          <mesh key={level} position={[0, .07 + level * .13, 0]} rotation={[0, level * .6, 0]}>
            <cylinderGeometry args={[.05 - level * .008, .058 - level * .008, .13, 6]} />
            <meshStandardMaterial color={WOOD} roughness={.85} flatShading />
          </mesh>
        ))}
        <mesh position={[0, .2, .046]}><boxGeometry args={[.09, .018, .02]} /><meshStandardMaterial {...glow} /></mesh>
        <mesh position={[0, .33, 0]}><octahedronGeometry args={[.055, 0]} /><meshStandardMaterial {...glow} emissiveIntensity={.8} flatShading /></mesh>
      </>}
      {kind === 'idol' && <>
        <mesh position={[0, .07, 0]}><cylinderGeometry args={[.06, .075, .14, 8]} /><meshStandardMaterial color={STONE} roughness={.9} /></mesh>
        <mesh position={[0, .2, 0]}><sphereGeometry args={[.06, 12, 10]} /><meshStandardMaterial {...glow} metalness={.4} /></mesh>
      </>}
    </group>
  )
})
