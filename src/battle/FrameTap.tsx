import { addAfterEffect, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Vector3 } from 'three'

/** Dónde cae en el fotograma (0 a 1 en cada eje) un punto del campo. */
export type FieldProjector = (x: number, y: number, z: number) => readonly [number, number]
export type FrameTapListener = (frame: HTMLCanvasElement, project: FieldProjector) => void

const point = new Vector3()

/**
 * Entrega cada fotograma del tablero nada más pintarse (G39). Tiene que ser en
 * el mismo instante: sin `preserveDrawingBuffer`, el lienzo se vacía al
 * presentarse y leerlo un momento después devolvería negro.
 */
export function FrameTap({ onFrame }: { readonly onFrame: FrameTapListener }) {
  const gl = useThree((state) => state.gl)
  const camera = useThree((state) => state.camera)
  useEffect(() => addAfterEffect(() => {
    onFrame(gl.domElement, (x, y, z) => {
      point.set(x, y, z).project(camera)
      return [(point.x + 1) / 2, (1 - point.y) / 2]
    })
  }), [gl, camera, onFrame])
  return null
}
