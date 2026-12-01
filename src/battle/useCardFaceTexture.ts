import { useTexture } from '@react-three/drei'
import { createContext, createElement, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { CanvasTexture, SRGBColorSpace, type Texture } from 'three'
import type { CardDefinition } from '../game'
import { cardFrameFor } from '../presentation/cardFrames'
import { withBase } from '../utils/assets'
import { drawCardFace } from './cardFaceTexture'
import { FaceTextureCache } from './faceTextureCache'

const FaceCache = createContext<FaceTextureCache | null>(null)

export function CardFaceTextureProvider({ children }: { children: ReactNode }) {
  const cache = useMemo(() => new FaceTextureCache(), [])
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    return () => { timer.current = setTimeout(() => cache.dispose(), 0) }
  }, [cache])
  return createElement(FaceCache.Provider, { value: cache }, children)
}

export function useCardFaceTexture(card: CardDefinition | undefined, artworkPath: string): Texture {
  const artworkUrl = withBase(artworkPath)
  const artwork = useTexture(artworkUrl)
  const layout = cardFrameFor(card?.faction)
  const frame = useTexture(layout ? withBase(layout.asset) : artworkUrl)
  const cache = useContext(FaceCache)
  // El Ataque y la Vida actuales se muestran en el marcador HTML de la ficha.
  // La impresión de la carta usa sus cifras de catálogo: recibir daño no debe
  // crear y subir otra textura de 512 × 768 a la GPU en mitad del combate.
  const key = JSON.stringify([card?.id, layout?.asset, artwork.uuid, frame.uuid])
  const face = useMemo(() => {
    if (!card || !layout) return undefined
    const art: unknown = artwork.image
    const chassis: unknown = frame.image
    if (!(art instanceof HTMLImageElement) || !(chassis instanceof HTMLImageElement)) return undefined
    const create = () => {
      const canvas = document.createElement('canvas')
      drawCardFace(canvas, chassis, art, layout, card)
      const texture = new CanvasTexture(canvas)
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = 4
      return texture
    }
    return cache ? cache.get(key, create) : create()
  }, [card, artwork, frame, layout, cache, key])
  useLayoutEffect(() => {
    if (!face) return
    if (cache) cache.retain(key, face)
    return () => { if (cache) cache.release(key, face); else face.dispose() }
  }, [cache, key, face])
  return face ?? artwork
}
