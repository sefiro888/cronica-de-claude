import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, DoubleSide, NormalBlending, ShaderMaterial } from 'three'
import type { FactionId } from '../game'
import { FACTION_BY_ID } from '../game/factions'
import { BOARD_WORLD_SIZE } from './grid/gridCoordinates'

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const fragment = /* glsl */ `
varying vec2 vUv;
uniform vec3 playerColor, rivalColor;
uniform float time, intensity;
void main() {
  float drift = sin(vUv.x * 23.0 + time * 1.1) * 0.11;
  float centre = abs(vUv.y - 0.5 + drift);
  float thread = 1.0 - smoothstep(0.06, 0.20, centre);
  float halo = 1.0 - smoothstep(0.25, 0.48, centre);
  float edge = smoothstep(0.0, 0.035, vUv.x) * (1.0 - smoothstep(0.965, 1.0, vUv.x));
  float contest = sin(vUv.x * 15.0 + time * 0.7 + (vUv.y - 0.5) * 2.0);
  vec3 color = mix(rivalColor, playerColor, smoothstep(-0.28, 0.28, contest));
  float alpha = (thread * 0.9 + halo * 0.2) * edge * intensity;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}`

/** Una sola costura: se mezclan las dos facciones sin añadir partículas al tablero lleno. */
export function FactionMidline({ player, rival, fallback, reducedMotion }: {
  player?: FactionId
  rival?: FactionId
  fallback: string
  reducedMotion: boolean
}) {
  const materialRef = useRef<ShaderMaterial>(null)
  const playerColor = FACTION_BY_ID[player ?? 'fury']?.accentColor ?? fallback
  const rivalColor = FACTION_BY_ID[rival ?? 'arcane']?.accentColor ?? fallback
  const material = useMemo(() => new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: NormalBlending,
    uniforms: {
      time: { value: 0 },
      intensity: { value: player === rival ? 0.55 : 0.85 },
      playerColor: { value: new Color(playerColor) },
      rivalColor: { value: new Color(rivalColor) },
    },
  }), [playerColor, rivalColor, player, rival])
  useEffect(() => {
    materialRef.current = material
    return () => { materialRef.current = null; material.dispose() }
  }, [material])
  useFrame(({ clock }) => {
    if (!reducedMotion && materialRef.current) materialRef.current.uniforms.time!.value = clock.elapsedTime
  })
  return <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} material={material} raycast={() => null}>
    <planeGeometry args={[BOARD_WORLD_SIZE, 0.18]} />
  </mesh>
}
