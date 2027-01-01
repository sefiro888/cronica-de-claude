import {
  DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Sprite, SpriteMaterial, WebGLRenderTarget,
  type BufferGeometry, type Camera, type Material, type Object3D, type Scene, type WebGLProgram, type WebGLRenderer,
} from 'three'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, commanderCardId, type CardDefinition, type MatchState } from '../game'
import { bladeCoat, bladeFor, bladeModel, crushFor, crushModel, pawModel, talonsModel, toolCoat } from './armoury'
import { attackKindFor, jawFor, type AttackKind } from './attackStyle'
import { elementWarmup, peopleWarmup } from './ElementStrike'
import { assignedEffect } from './elements'
import { JAW_LOOK, jawModel } from './jawModels'
import { REFLECTING_WATER } from './materials/reflectionSkip'
import { mattersOf } from './strikeMatters'
import { glowTexture } from './textures'
import {
  arrowModel, beakModel, birdHeadModel, bodyMaterial, boulderModel, bowModel, bullHeadModel, fletchingModel, hornsModel, musketModel,
  once, quillModel, spearModel, stingModel, streakModel, wingsModel, type Coat,
} from './weaponModels'

/**
 * Ensayo de los golpes: todo lo que puede salir en la partida se prepara antes
 * de que haga falta.
 *
 * Cada espada, cabeza o llamarada necesita un programa de la tarjeta gráfica, y
 * el navegador se para hasta tenerlo: con los efectos nuevos, el primer choque
 * de la partida congelaba la imagen casi un segundo (850 ms medidos en una mesa
 * llena). Los que más pesan son los cuerpos, entre 130 y 220 ms cada uno.
 */

/** Los testigos no se sueltan nunca: si nadie usa un programa, Three lo destruye y el golpe siguiente lo vuelve a compilar. */
const keep = <T extends Material>(material: T): T => {
  // Se dibujan una vez en la mesa de verdad, así que no pueden dejar rastro.
  material.colorWrite = false
  material.depthWrite = false
  return material
}
const bodies = new Map<Coat | 'bare', Material>()
const body = (coat?: Coat): Material => {
  const key = coat ?? 'bare'
  let made = bodies.get(key)
  if (!made) { made = keep(bodyMaterial('#ffffff', { spirit: coat })); bodies.set(key, made) }
  return made
}
/** Luz sin sombra con el color en cada punto: estelas y gargantas. */
const painted = once(() => keep(new MeshBasicMaterial({ vertexColors: true, transparent: true })))
/** Hierro y madera corrientes: la bomba y los plomos de la red. */
const plainSolid = once(() => keep(new MeshStandardMaterial()))

type Piece = readonly [geometry: BufferGeometry, material: Material]
type Striker = Pick<CardDefinition, 'id' | 'faction' | 'subtype' | 'attack' | 'range'>
const panel = new PlaneGeometry(1, 1)
const netCloth = once(() => keep(new MeshBasicMaterial({ map: glowTexture('gold'), transparent: true, side: DoubleSide })))

/** Lo que se ve al golpear así, con su modelo de verdad: también construirlo la primera vez lleva hasta 20 ms (una cabeza de lobo). */
const piecesOf = (kind: AttackKind, striker: Striker): readonly Piece[] => {
  switch (kind) {
    case 'slash': { const blade = bladeFor(striker); return [[bladeModel(blade), body(bladeCoat(blade))]] }
    case 'claw': return [[pawModel(), body('x')], [talonsModel(), body()]]
    case 'bite': {
      const jaw = jawFor(striker)
      const { face, chin, upper, lower, palate, bed, throat, tongue } = jawModel(jaw)
      const hide = body(JAW_LOOK[jaw].coat)
      return [[face, hide], [chin, hide], [throat, painted()], ...[upper, lower, palate, bed, ...(tongue ? [tongue] : [])].map((part): Piece => [part, body()])]
    }
    case 'gore': return [[bullHeadModel(), body('x')], [hornsModel(), body()]]
    case 'peck': return [[birdHeadModel(), body('x')], ...beakModel().map((part): Piece => [part, body()])]
    case 'sting': return [[stingModel(), body()], [wingsModel(), body()]]
    case 'crush': { const tool = crushFor(striker); return [[crushModel(tool), body(toolCoat(tool))]] }
    case 'arrow': return [[bowModel(), body()], [arrowModel(), body()], [fletchingModel(), body()]]
    case 'spear': return [[spearModel(), body()]]
    case 'barbs': return [[quillModel(), body()]]
    case 'shot': return [[musketModel(), body()]]
    case 'rock': return [[boulderModel(), body()]]
    case 'bomb': return [[boulderModel(), body()], [panel, plainSolid()]]
    case 'net': return [[panel, plainSolid()], [panel, netCloth()]]
    default: return []
  }
}

/** Destellos, ojos, pupilas y estelas: materiales sencillos que comparten casi todos los golpes. */
const sparks = once((): readonly Object3D[] => {
  const glow = { map: glowTexture('gold'), transparent: true }
  return [
    new Sprite(keep(new SpriteMaterial(glow))), new Mesh(panel, keep(new MeshBasicMaterial(glow))),
    new Mesh(panel, keep(new MeshBasicMaterial({ transparent: true }))), new Mesh(streakModel(), painted()),
  ]
})

/** Cartas y comandantes que pueden golpear en esta partida, estén en el mazo, en la mano, en la mesa o ya gastados. */
export const matchSources = ({ players, board }: Pick<MatchState, 'players' | 'board'>): readonly string[] => [...new Set([
  ...Object.values(players).flatMap(({ commanderId, deck, hand, discard }) => [commanderId, commanderCardId(commanderId), ...[...deck, ...hand, ...discard].map((card) => card.cardId)]),
  ...board.map((piece) => piece.cardId),
])].sort()

const pieces = new Map<string, Mesh>()
const sourceOf = (id: string): Striker | undefined => CARD_BY_ID[id] ?? COMMANDER_BY_ID[id]

/** Testigos de todo lo que pueden sacar estas cartas y comandantes: cuerpos, elementos, firmas de pueblo y destellos. */
export const strikeWarmup = (sourceIds: readonly string[]): readonly Object3D[] => {
  const found = new Set<Object3D>()
  for (const id of sourceIds) {
    const source = sourceOf(id)
    if (!source) continue
    const effect = assignedEffect(id)
    const kinds = [
      ...(source.attack === undefined ? [] : [attackKindFor(source, (source.range ?? 1) <= 1)]),
      ...(effect ? [effect] : []),
    ]
    for (const kind of kinds) for (const [geometry, material] of piecesOf(kind, source)) {
      const key = `${geometry.uuid}·${material.uuid}`
      let piece = pieces.get(key)
      if (!piece) { piece = new Mesh(geometry, material); pieces.set(key, piece) }
      found.add(piece)
    }
  }
  const peoples = sourceIds.map((id) => sourceOf(id)?.faction).filter((people) => people !== undefined)
  // Primero los cuerpos, que son los que más tardan.
  return [...found, ...elementWarmup(mattersOf(sourceIds, (id) => CARD_BY_ID[id])), ...peopleWarmup(peoples), ...sparks()]
}

/**
 * Por cada programa nuevo, Three pregunta tres veces a la gráfica si salió bien, y
 * cada pregunta para la imagen hasta que contesta (entre 5 y 40 ms). En desarrollo
 * y en las pruebas hace falta: así se descubre un efecto roto. Publicado, no.
 */
export const SHADER_CHECKS = { checkShaderErrors: import.meta.env.DEV, onShaderError: null } as const

interface Stage { readonly gl: WebGLRenderer; readonly scene: Scene; readonly camera: Camera; readonly invalidate: () => void }

/** Descanso entre pasos y lo que dura cada uno. Pedirlo todo seguido llenaba la gráfica y la mesa recién abierta daba saltos de 200 ms. */
const REST = 40
const SLICE = 4
/** Testigos que se dibujan a la vez. */
const SHOWN_AT_ONCE = 3
/** Si la gráfica no contesta en este tiempo se sigue igual: lo que falte se compilará al usarse. */
const PATIENCE = 12_000

/** Ensayos en marcha, uno o dos por lienzo: se turnan, porque todos comparten la misma gráfica. Cada paso dice si le queda trabajo. */
const running: (() => boolean)[] = []
let pumping = false
const pump = () => {
  const next = running.shift()
  if (!next) { pumping = false; return }
  if (next()) running.push(next)
  rest()
}
const rest = () => {
  window.setTimeout(() => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(pump, { timeout: 200 })
    else pump()
  }, REST)
}

/** Lo que ya se ensayó en cada lienzo: cada uno tiene sus propios programas. */
const rehearsed = new WeakMap<WebGLRenderer, WeakSet<Object3D>>()

type Program = WebGLProgram & { isReady: () => boolean }
/** Recoge los programas que ya están listos; si no, el primer golpe se paraba a preguntar por cada uno. Devuelve si falta alguno. */
const collect = (gl: WebGLRenderer): boolean => {
  const until = performance.now() + SLICE
  let missing = false
  for (const program of (gl.info.programs ?? []) as unknown as readonly Program[]) {
    if (performance.now() > until) return true
    try {
      if (program.isReady()) program.getUniforms()
      else missing = true
    } catch { /* Un material retirado entre medias se lleva su programa. */ }
  }
  return missing
}

const ask = ({ gl, scene, camera }: Stage, keeper: Object3D) => {
  const group = new Group()
  group.add(keeper.clone())
  try {
    // `compile` y no `compileAsync`: el sondeo de este último falla si un material se libera antes de estar listo (ver ScenePrecompile).
    gl.compile(group, camera, scene)
    // El agua que refleja vuelve a dibujar la escena en una textura, sin tono y con otro espacio de color: son programas distintos.
    if (!scene.getObjectByName(REFLECTING_WATER)) return
    const target = new WebGLRenderTarget(1, 1)
    const previous = gl.getRenderTarget()
    try {
      gl.setRenderTarget(target)
      gl.compile(group, camera, scene)
    } finally {
      gl.setRenderTarget(previous)
      target.dispose()
    }
  } catch { /* Sin esto se dibuja igual, con un tirón la primera vez. */ }
}

/**
 * Pide, recoge y estrena estos testigos poco a poco, en los ratos libres.
 * `strikes` se dibujan además una vez (no dejan rastro, ver `keep`): hasta que
 * no se usa, la gráfica no termina de preparar un programa. `others` solo se
 * piden, porque comparten material con lo que se ve.
 */
export const rehearse = (stage: Stage, strikes: readonly Object3D[], others: readonly Object3D[] = []): (() => void) => {
  const { gl, scene, invalidate } = stage
  const done = rehearsed.get(gl) ?? new WeakSet<Object3D>()
  rehearsed.set(gl, done)
  const asking = [...strikes, ...others].filter((keeper) => !done.has(keeper))
  if (!asking.length) return () => undefined
  const showing = strikes.filter((keeper) => !done.has(keeper))
  const stand = new Group()
  stand.name = 'ensayo-de-golpes'
  let asked = 0
  let frame = -1
  let stopped = false

  const step = (): boolean => {
    if (stopped) return false
    const until = performance.now() + SLICE
    while (asking.length && performance.now() < until) ask(stage, asking.shift()!)
    if (asking.length) return true
    asked ||= performance.now()
    const late = performance.now() - asked > PATIENCE
    // Con la mesa en pausa no hay fotogramas: entonces se queda sin estrenar y ya está.
    if (collect(gl) && !late) return true
    if (stand.children.length && gl.info.render.frame === frame && !late) return true
    scene.remove(stand)
    stand.clear()
    const next = showing.splice(0, SHOWN_AT_ONCE)
    if (!next.length) {
      for (const keeper of [...strikes, ...others]) done.add(keeper)
      return false
    }
    for (const keeper of next) { const copy = keeper.clone(); copy.frustumCulled = false; stand.add(copy) }
    scene.add(stand)
    frame = gl.info.render.frame
    invalidate()
    return true
  }
  running.push(step)
  if (!pumping) { pumping = true; rest() }
  return () => { stopped = true; scene.remove(stand) }
}
