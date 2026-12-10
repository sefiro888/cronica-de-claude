import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { CanvasTexture, SRGBColorSpace, type Group } from 'three'
import type { BoardPiece } from '../game/types'

/**
 * Mejora 222 · iconos de estado flotando sobre la ficha. Los estados ya salían
 * en la etiqueta de la carta, pero pequeños y abajo; ahora, además, flotan
 * encima en 3D, con el color de cada uno, para verlos de un vistazo desde
 * cualquier ángulo. Son sprites (siempre de cara a la cámara) con una
 * textura dibujada una sola vez por estado.
 */
export type SigilKind = 'frozen' | 'stunned' | 'shielded' | 'cursed' | 'infected' | 'silenced' | 'anchored' | 'hidden' | 'ambered'

export const SIGIL_LOOK: Readonly<Record<SigilKind, { readonly glyph: string; readonly color: string }>> = {
  frozen: { glyph: '❄', color: '#4fb8ff' },
  stunned: { glyph: '✷', color: '#f2c23a' },
  shielded: { glyph: '⛨', color: '#5f8dff' },
  cursed: { glyph: '☠', color: '#9a5cd6' },
  infected: { glyph: '☣', color: '#6fbf3a' },
  silenced: { glyph: '⊘', color: '#8b8f99' },
  anchored: { glyph: '⚓', color: '#2fa79a' },
  hidden: { glyph: '◌', color: '#5d6175' },
  ambered: { glyph: '◆', color: '#e09a2c' },
}

/** Estados activos de una ficha, en un orden fijo, sin repetir. */
export const activeSigils = (piece: Pick<BoardPiece, 'statuses'>, turn: number): SigilKind[] => {
  const kinds = new Set<SigilKind>()
  for (const status of piece.statuses) {
    if (!(status.kind in SIGIL_LOOK)) continue
    if ('expiresOnTurn' in status && status.expiresOnTurn <= turn) continue
    if (status.kind === 'shielded' && status.amount <= 0) continue
    kinds.add(status.kind as SigilKind)
  }
  return (Object.keys(SIGIL_LOOK) as SigilKind[]).filter((kind) => kinds.has(kind))
}

const textures = new Map<SigilKind, CanvasTexture>()
const textureFor = (kind: SigilKind): CanvasTexture => {
  const cached = textures.get(kind)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')!
  const { glyph, color } = SIGIL_LOOK[kind]
  context.beginPath()
  context.arc(64, 64, 56, 0, Math.PI * 2)
  context.fillStyle = color
  context.fill()
  context.lineWidth = 7
  context.strokeStyle = 'rgba(255,255,255,.9)'
  context.stroke()
  context.fillStyle = '#ffffff'
  context.font = 'bold 70px "Segoe UI Symbol", "Noto Sans Symbols 2", "DejaVu Sans", sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(glyph, 64, 68)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  textures.set(kind, texture)
  return texture
}

export function StatusSigils({ kinds, height, reducedMotion, phase = 0 }: { kinds: readonly SigilKind[]; height: number; reducedMotion: boolean; phase?: number }) {
  const row = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!row.current || reducedMotion) return
    row.current.position.y = height + Math.sin(clock.elapsedTime * 2 + phase) * .025
  })
  if (!kinds.length) return null
  const gap = .34
  return <group ref={row} name="iconos-de-estado" position={[0, height, 0]}>
    {kinds.map((kind, index) => (
      <sprite key={kind} name={`estado-${kind}`} position={[(index - (kinds.length - 1) / 2) * gap, 0, 0]} scale={[.3, .3, 1]} renderOrder={20}>
        <spriteMaterial map={textureFor(kind)} transparent depthTest={false} depthWrite={false} toneMapped={false} />
      </sprite>
    ))}
  </group>
}
