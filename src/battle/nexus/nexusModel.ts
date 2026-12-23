import { useGLTF } from '@react-three/drei'
import { BufferAttribute, DataTexture, FloatType, RGBAFormat, type BufferGeometry, type Mesh } from 'three'
import type { FactionId } from '../../game'
import { withBase } from '../../utils/assets'
import { nexusModelPath } from './nexusPaths'

/** Números por trozo que viajan en el modelo; ver `escribe` en el generador. */
const PER_PIECE = 16

export interface NexusModel {
  readonly geometry: BufferGeometry
  /** Una fila por trozo: centro y radio · orden, semilla, caída y material · suelo, giro y si flota · eje. */
  readonly pieces: DataTexture
}

const models = new WeakMap<Mesh, NexusModel>()

/**
 * Prepara el modelo una sola vez por facción. Las posiciones vienen en enteros
 * para pesar poco; se deshacen aquí porque el sombreador mueve cada trozo
 * alrededor de su centro y necesita las mismas unidades que la tabla.
 */
export const readNexusModel = (mesh: Mesh): NexusModel => {
  const known = models.get(mesh)
  if (known) return known
  mesh.updateMatrixWorld(true)
  const geometry = mesh.geometry.clone()
  const packed = geometry.getAttribute('position')
  const scale = mesh.scale.x
  const position = new Float32Array(packed.count * 3)
  for (let index = 0; index < packed.count; index += 1) {
    position[index * 3] = packed.getX(index) * scale
    position[index * 3 + 1] = packed.getY(index) * scale
    position[index * 3 + 2] = packed.getZ(index) * scale
  }
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.computeBoundingSphere()
  const rows = (mesh.userData.trozos ?? mesh.geometry.userData.trozos ?? []) as readonly (readonly number[])[]
  const pieces = new DataTexture(new Float32Array(rows.flat()), PER_PIECE / 4, rows.length, RGBAFormat, FloatType)
  pieces.needsUpdate = true
  const model = { geometry, pieces }
  models.set(mesh, model)
  return model
}

export const useNexusModel = (faction: FactionId): NexusModel => {
  const { nodes } = useGLTF(withBase(nexusModelPath(faction)), false, false)
  return readNexusModel(nodes.nexo as Mesh)
}
