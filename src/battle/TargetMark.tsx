import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import { CanvasTexture, SRGBColorSpace, type Mesh, type Sprite } from 'three'
import { CARD_SCALE, CARD_STAND_RISE } from './cardStandee'

/**
 * Flecha flotante sobre una pieza que hay que señalar: el objetivo de un
 * hechizo o la respuesta a «elige a quién proteges». El resplandor del suelo
 * es luz sumada y queda bajo la carta: en las losas claras del Alba o del
 * Olimpo no se distinguía a quién se podía elegir. La flecha va por encima,
 * con su propio borde oscuro, y no toca la ilustración.
 */
const cache = new Map<string, CanvasTexture>()
const arrow = (color: string): CanvasTexture => {
  const stored = cache.get(color)
  if (stored) return stored
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.beginPath()
    for (const [x, y] of [[14, 24], [48, 46], [82, 24], [82, 46], [48, 80], [14, 46]] as const) pen.lineTo(x, y)
    pen.closePath()
    pen.lineJoin = 'round'
    pen.shadowColor = color
    pen.shadowBlur = 10
    pen.strokeStyle = '#140d06'
    pen.lineWidth = 12
    pen.stroke()
    pen.shadowBlur = 0
    pen.fillStyle = color
    pen.fill()
    pen.strokeStyle = '#ffffffb0'
    pen.lineWidth = 2.5
    pen.stroke()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  cache.set(color, texture)
  return texture
}

const HEIGHT = CARD_STAND_RISE * 2 * CARD_SCALE + .42

export function TargetMark({ follow, mine, reducedMotion }: { readonly follow: RefObject<Mesh | null>; readonly mine: boolean; readonly reducedMotion: boolean }) {
  const sprite = useRef<Sprite>(null)
  const texture = useMemo(() => arrow(mine ? '#8dffbd' : '#ffb347'), [mine])
  useFrame(({ clock }) => {
    if (!sprite.current || !follow.current) return
    // El resplandor del suelo ya sigue a la pieza y sabe la altura de su casilla.
    sprite.current.position.copy(follow.current.position)
    sprite.current.position.y += HEIGHT + (reducedMotion ? 0 : Math.sin(clock.elapsedTime * 4.6) * .07)
  })
  return (
    <sprite ref={sprite} scale={[.5, .5, 1]} renderOrder={9} raycast={() => null}>
      <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  )
}
