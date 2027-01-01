import { Euler, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type Camera, type Object3D, type ShaderMaterial } from 'three'
import type { Shard } from './arrivalFloor'
import { matterMaterial, pitMaterial, veilMaterial, type MatterMaterial } from './arrivalMatter'
import { Place, type Part, type PitPart, type SetCue, type SlabPart, type SolidPart, type VeilPart } from './arrivalStage'
import { once } from './weaponModels'

/**
 * El reparto de una escena: convierte las piezas de `arrivalStage.ts` en objetos
 * de la mesa y los coloca en cada instante. Lo usan las entradas de los pueblos
 * (`ArrivalScene.tsx`) y los conjuros que barren la mesa (`SpellSpectacle.tsx`).
 */

/** La losa se dibuja la primera y el hueco justo después, encima de ella; todo lo demás va luego y puede asomar por él. */
export const SLAB_FIRST = -2
const PIT_NEXT = -1
/** Grueso de la losa que atraviesa un hueco. */
const SLAB_THICK = 0.10

const settle = <T extends Mesh>(mesh: T, order: number, shade: SolidPart['shade'] = false): T => {
  mesh.visible = false
  mesh.frustumCulled = false
  mesh.renderOrder = order
  mesh.castShadow = shade === true
  mesh.receiveShadow = shade !== false
  mesh.raycast = () => undefined
  return mesh
}
interface SolidActor { readonly kind: 'solid'; readonly part: SolidPart; readonly material: MatterMaterial; readonly mesh: InstancedMesh }
interface VeilActor { readonly kind: 'veil'; readonly part: VeilPart; readonly material: ShaderMaterial; readonly mesh: InstancedMesh }
interface SlabActor { readonly kind: 'slab'; readonly part: SlabPart; readonly material: MatterMaterial; readonly shards: readonly Shard[]; readonly meshes: readonly InstancedMesh[] }
interface PitActor { readonly kind: 'pit'; readonly part: PitPart; readonly material: ShaderMaterial; readonly mesh: Mesh }
export type Actor = SolidActor | VeilActor | SlabActor | PitActor

/** Un cuadrado tumbado donde cabe cualquier hueco: lo que sobra no se pinta. */
const mouth = once(() => new PlaneGeometry(1.4, 1.4).rotateX(-Math.PI / 2))
const actorOf = (part: Part, rim: string): Actor => {
  switch (part.kind) {
    case 'veil': { const material = veilMaterial(part.look); return { kind: part.kind, part, material, mesh: settle(new InstancedMesh(part.model(), material, part.count), part.order) } }
    case 'pit': { const material = pitMaterial(part.look, part.squared ? SLAB_THICK : 0); return { kind: part.kind, part, material, mesh: settle(new Mesh(mouth(), material), PIT_NEXT) } }
    case 'slab': {
      const material = matterMaterial('granite', rim, { floor: 'slab', embers: true }), shards = part.shards()
      return { kind: part.kind, part, material, shards, meshes: shards.map(({ geometry }) => settle(new InstancedMesh(geometry, material, 1), 0, true)) }
    }
    default: { const material = matterMaterial(part.matter, rim, part.made); return { kind: part.kind, part, material, mesh: settle(new InstancedMesh(part.model(), material, part.count), material.transparent ? 4 : 0, part.shade ?? true) } }
  }
}
/** Las piezas de una escena, listas para dibujarse. `rim` es la luz del pueblo en los cantos. */
export const castOf = (parts: readonly Part[], rim: string): readonly Actor[] => parts.map((part) => actorOf(part, rim))
export const bodiesOf = (actor: Actor): readonly Mesh[] => (actor.kind === 'slab' ? actor.meshes : [actor.mesh])
export const dismiss = (cast: readonly Actor[]) => {
  for (const actor of cast) {
    actor.material.dispose()
    for (const mesh of bodiesOf(actor)) if (mesh instanceof InstancedMesh) mesh.dispose()
  }
}

// --- Ensayo --------------------------------------------------------------

const quiet = <T extends MatterMaterial | ShaderMaterial>(material: T): T => { material.colorWrite = false; material.depthWrite = false; return material }
const KEEPERS = {
  solid: once(() => quiet(matterMaterial('granite', '#ffffff'))), clear: once(() => quiet(matterMaterial('ice', '#ffffff'))),
  veil: once(() => quiet(veilMaterial({ solid: 0 }))), pit: once(() => quiet(pitMaterial({ wide: 0.3, deep: 0.3, walls: ['#000000', '#000000'], bottom: '#000000' }))),
}
const witnesses = new Map<string, Mesh>()
/** Testigo de una pieza con el programa que usará: mientras exista, la gráfica no lo olvida. Mide cero, así que ni él ni su sombra se ven. */
const witness = (geometry: BufferGeometry, kind: keyof typeof KEEPERS): Mesh => {
  const key = `${geometry.uuid}·${kind}`
  let made = witnesses.get(key)
  if (!made) {
    if (kind === 'pit') { made = new Mesh(geometry, KEEPERS.pit()); made.scale.setScalar(0.0001) }
    else { const copy = new InstancedMesh(geometry, KEEPERS[kind](), 1); copy.setMatrixAt(0, hidden); made = copy }
    made.castShadow = made.receiveShadow = kind === 'solid' || kind === 'clear'
    witnesses.set(key, made)
  }
  return made
}
const matterMaterialIsClear = ({ matter, made }: SolidPart): boolean => { const probe = matterMaterial(matter, '#ffffff', made), clear = probe.transparent; probe.dispose(); return clear }
/** Lo que hay que tener listo antes de que salga una escena, pieza a pieza (ver strikeWarmup.ts). */
export const rehearsalOf = (parts: readonly Part[]): readonly (() => readonly Object3D[])[] => parts.map((part) => () => {
  switch (part.kind) {
    case 'veil': return [witness(part.model(), 'veil')]
    case 'pit': return [witness(mouth(), 'pit')]
    case 'slab': return part.shards().map(({ geometry }) => witness(geometry, 'solid'))
    default: return [witness(part.model(), matterMaterialIsClear(part) ? 'clear' : 'solid')]
  }
})

// --- Dónde está cada pieza -----------------------------------------------

const AHEAD = new Vector3(0, 0, 1), SIDE = new Vector3(1, 0, 0)
const facing = new Quaternion(), twist = new Quaternion(), gaze = new Quaternion(), look = new Quaternion()
const euler = new Euler(0, 0, 0, 'YXZ')
const spot = new Vector3(), size = new Vector3(), axis = new Vector3()
const matrix = new Matrix4()
const hidden = new Matrix4().makeScale(0, 0, 0)
const place = new Place()

/** Lo anotado en `place`, como matriz. */
export const placed = (from: Place): Matrix4 => {
  if (from.facing) twist.copy(gaze).multiply(facing.setFromAxisAngle(AHEAD, from.roll))
  else {
    twist.setFromEuler(euler.set(from.pitch, from.yaw, from.roll))
    if (from.spin) twist.multiply(facing.setFromAxisAngle(SIDE, from.spin))
    if (from.tipped) twist.premultiply(facing.setFromAxisAngle(axis.set(Math.sin(from.tipAngle), 0, -Math.cos(from.tipAngle)), from.tipped))
  }
  return matrix.compose(spot.set(from.x, from.y, from.z), twist, size.set(from.sx, from.sy, from.sz))
}

/** Coloca todo el reparto en este instante. Va fuera de los componentes: mueve objetos de la escena, no estado de React. */
export const stage = (cast: readonly Actor[], t: number, now: SetCue) => {
  for (const actor of cast) switch (actor.kind) {
    case 'veil': case 'solid': {
      const { part, mesh } = actor
      mesh.visible = false
      if (actor.kind === 'solid') {
        const { heat, worn, clock } = actor.material.userData.knobs, gone = actor.part.worn?.(t) ?? 0
        heat.value = actor.part.heat?.(t) ?? 0
        worn.value = gone
        clock.value = t
        // La sombra no se deshace con la pieza: se quita cuando ya queda poco de ella.
        mesh.castShadow = (actor.part.shade ?? true) === true && gone < 0.5
        if (gone >= 1) break
      } else {
        actor.material.uniforms.time!.value = t
        actor.material.uniforms.reveal!.value = actor.part.reveal?.(t) ?? 2
      }
      for (let i = 0; i < part.count; i += 1) {
        part.place(t, i, place.clear(), now)
        if (!place.shown) { mesh.setMatrixAt(i, hidden); continue }
        mesh.visible = true
        placed(place)
        if (actor.kind === 'veil') { matrix.elements[3] = place.red; matrix.elements[7] = place.green; matrix.elements[11] = place.blue; matrix.elements[15] = place.alpha }
        mesh.setMatrixAt(i, matrix)
      }
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
      break
    }
    case 'slab':
      actor.material.userData.knobs.heat.value = actor.part.heat?.(t) ?? 0
      actor.meshes.forEach((mesh, i) => {
        actor.part.place(t, actor.shards[i]!, i, place.clear(), now)
        mesh.visible = place.shown
        if (!place.shown) return
        mesh.setMatrixAt(0, placed(place))
        mesh.instanceMatrix.needsUpdate = true
      })
      break
    case 'pit': {
      const { part, mesh, material } = actor, open = part.open(t)
      part.place(t, 0, place.clear(), now)
      mesh.visible = open > 0.01 && place.shown
      material.uniforms.open!.value = open
      material.uniforms.time!.value = t
      mesh.position.set(place.x, place.y, place.z)
      mesh.rotation.set(place.pitch, place.yaw, place.roll, 'YXZ')
      mesh.scale.set(place.sx, place.sy, place.sz)
    }
  }
}
/** Pone un grupo sobre su casilla, mirando hacia donde se le diga, y deja anotado en `gaze` cómo se ve la cámara desde él. */
export const orient = (node: Object3D, angle: number, camera: Camera) => {
  node.rotation.y = angle
  node.getWorldQuaternion(gaze).invert().multiply(camera.getWorldQuaternion(look))
}
