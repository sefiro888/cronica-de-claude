import { useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import { withBase } from '../../utils/assets'

/**
 * Mejora 97 · los zócalos de los campos nuevos eran un bloque liso casi negro
 * que desentonaba con el arte pintado. Se tallan ahora en la misma piedra del
 * suelo del escenario (ya precargada para las casillas, así que no hay
 * descarga extra), oscurecida con el color del material para que el tablero
 * siga leyéndose por encima.
 */
export function useSupportMaps(floor: string): { readonly base: Texture; readonly ledge: Texture } {
  const source = useTexture(withBase(`/assets/terrain/${floor}.webp`))
  return useMemo(() => {
    const make = (x: number, y: number) => {
      const map = source.clone()
      map.colorSpace = SRGBColorSpace
      map.wrapS = map.wrapT = RepeatWrapping
      map.repeat.set(x, y)
      map.anisotropy = 4
      map.needsUpdate = true
      return map
    }
    return { base: make(3, 3), ledge: make(1, .35) }
  }, [source])
}
