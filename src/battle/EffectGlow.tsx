import { useFrame, type ThreeElements } from '@react-three/fiber'
import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react'
import { AdditiveBlending, PointLight, type SpriteMaterial } from 'three'
import { glowTexture } from './textures'

/** Las luces que aparecen durante un golpe obligan a recompilar todos los
 * materiales de la escena. Su halo aditivo conserva el pulso y el color del
 * efecto sin alterar la cantidad de luces que usa el renderizador. */
export const EffectGlow = forwardRef<PointLight, Omit<ThreeElements['pointLight'], 'ref'>>(function EffectGlow(props, ref) {
  const source = useMemo(() => {
    const value = new PointLight()
    Object.defineProperty(value, 'isLight', { value: false })
    return value
  }, [])
  const material = useRef<SpriteMaterial>(null)
  useImperativeHandle(ref, () => source, [source])
  useFrame(() => {
    if (!material.current) return
    material.current.color.copy(source.color)
    material.current.opacity = Math.min(0.42, source.intensity / 20)
  })
  return <primitive object={source} {...props}>
    <sprite scale={1.1} renderOrder={4}>
      <spriteMaterial ref={material} map={glowTexture('gold')} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
    </sprite>
  </primitive>
})
