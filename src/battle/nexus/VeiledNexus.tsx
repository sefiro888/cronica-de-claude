import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AdditiveBlending, CanvasTexture, type Group, type Sprite } from 'three'
import type { PlayerId } from '../../game'
import { nexusWorldZ } from '../grid/gridCoordinates'
import { glowTexture } from '../textures'
import styles from './Nexus.module.css'

const LEAVE_MS = 1700
const PUFFS = Array.from({ length: 13 }, (_, index) => ({
  x: Math.sin(index * 2.4) * (0.2 + (index % 4) * 0.2), y: 0.32 + (index % 5) * 0.34, z: Math.cos(index * 2.4) * 0.4,
  size: 1.35 + (index % 3) * 0.35, phase: index * 1.7,
}))

const puffTexture = (): CanvasTexture => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    const mist = context.createRadialGradient(64, 64, 0, 64, 64, 64)
    mist.addColorStop(0, 'rgba(44, 50, 72, .92)')
    mist.addColorStop(0.45, 'rgba(26, 30, 46, .6)')
    mist.addColorStop(1, 'rgba(14, 16, 26, 0)')
    context.fillStyle = mist
    context.fillRect(0, 0, 128, 128)
  }
  return new CanvasTexture(canvas)
}

/** El Nexo de un rival tapado: una bruma cerrada que se abre de golpe cuando por fin juega. */
export function VeiledNexus({ playerId, elevation = 0, veiled, reducedMotion }: { playerId: PlayerId; elevation?: number; veiled: boolean; reducedMotion: boolean }) {
  const [gone, setGone] = useState(!veiled)
  const mist = useRef<Group>(null)
  const heart = useRef<Sprite>(null)
  const openedAt = useRef<number | undefined>(undefined)
  const texture = useMemo(() => puffTexture(), [])
  useEffect(() => () => texture.dispose(), [texture])
  useEffect(() => {
    if (veiled) return
    const timer = window.setTimeout(() => setGone(true), reducedMotion ? 0 : LEAVE_MS)
    return () => window.clearTimeout(timer)
  }, [veiled, reducedMotion])
  useFrame(({ clock }) => {
    if (!mist.current || reducedMotion) return
    const now = clock.elapsedTime
    if (!veiled) openedAt.current ??= now
    const open = openedAt.current === undefined ? 0 : Math.min(1, (now - openedAt.current) * 1000 / LEAVE_MS)
    mist.current.children.forEach((puff, index) => {
      const { x, y, z, size, phase } = PUFFS[index]!
      const spread = 1 + open * 2.6
      puff.position.set((x + Math.sin(now * 0.5 + phase) * 0.09) * spread, y + Math.sin(now * 0.7 + phase) * 0.06 + open * 0.5, z * spread)
      puff.scale.setScalar(size * (1 + open * 0.8))
      ;(puff as Sprite).material.opacity = 1 - open
    })
    if (heart.current) heart.current.material.opacity = open ? Math.max(0, 1 - open * 1.3) : 0.3 + Math.sin(now * 1.6) * 0.12
    if (heart.current) heart.current.scale.setScalar(1.7 + open * 5)
  })
  if (gone) return null
  return (
    <group position={[0, elevation, nexusWorldZ(playerId)]}>
      <group ref={mist}>
        {PUFFS.map(({ x, y, z, size }, index) => <sprite key={index} position={[x, y, z]} scale={size} renderOrder={6}><spriteMaterial map={texture} transparent depthWrite={false} /></sprite>)}
      </group>
      <sprite ref={heart} position={[0, 0.95, 0.5]} scale={1.7} renderOrder={7}><spriteMaterial map={glowTexture('arcane')} transparent opacity={0.3} depthWrite={false} blending={AdditiveBlending} /></sprite>
      {veiled && <Html center position={[0, 1, 0.6]} distanceFactor={7} zIndexRange={[14, 0]} className={styles.veiled}><b>?</b><span>NEXO RIVAL</span></Html>}
    </group>
  )
}
