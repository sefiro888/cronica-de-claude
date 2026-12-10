import type { GLTFLoader } from 'three-stdlib'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { withBase } from '../utils/assets'

/**
 * Mejora 92: lector KTX2 compartido para los modelos de obstáculos.
 *
 * Sus texturas viajan en Basis (ver `tools/comprimir_ktx2_obstaculos.mjs`) y
 * se transcodifican al formato comprimido que entienda la tarjeta (BC7, ASTC,
 * ETC2…): ocupan unas cinco veces menos memoria gráfica que un JPEG
 * descomprimido.
 *
 * `detectSupport` necesita saber qué formatos acepta la GPU. En vez del
 * renderizador del tablero (que aún no existe cuando se precargan los
 * modelos desde la elección de mazo), se pregunta a un contexto WebGL de
 * prueba, que se libera al momento: la tarjeta es la misma.
 */
let shared: KTX2Loader | null = null

const probeSupport = () => {
  let gl: WebGL2RenderingContext | WebGLRenderingContext | null = null
  try {
    const canvas = document.createElement('canvas')
    gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
  } catch {
    gl = null
  }
  const extensions = {
    has: (name: string) => Boolean(gl?.getExtension(name)),
    get: (name: string) => gl?.getExtension(name) ?? null,
  }
  return { renderer: { extensions }, release: () => gl?.getExtension('WEBGL_lose_context')?.loseContext() }
}

export const ktx2Loader = (): KTX2Loader => {
  if (shared) return shared
  const loader = new KTX2Loader().setTranscoderPath(withBase('/assets/basis/'))
  const probe = probeSupport()
  loader.detectSupport(probe.renderer as unknown as Parameters<KTX2Loader['detectSupport']>[0])
  probe.release()
  shared = loader
  return loader
}

/** Para `useGLTF(path, false, false, withKtx2)` y su `preload`. */
export const withKtx2 = (loader: GLTFLoader): void => {
  loader.setKTX2Loader(ktx2Loader() as unknown as Parameters<GLTFLoader['setKTX2Loader']>[0])
}
