// Mejora 92: pasa las texturas de los modelos de obstáculos a KTX2 (Basis).
//
// En la tarjeta gráfica, una textura JPEG/PNG de 1024² se descomprime a
// 5,3 MB. En KTX2 se queda comprimida en un formato que la GPU lee directamente
// (BC7, ASTC, ETC2…), unas 4–8 veces menos. El juego la transcodifica con el
// `KTX2Loader` de three (`src/battle/ktx2.ts`).
//
// - Color (baseColor y emisivo): ETC1S en sRGB, el modo más compacto.
// - Metal/rugosidad: ETC1S lineal (no sRGB); son datos suaves y sin detalle fino.
// - Normales: ETC1S en modo normal_map y calidad máxima. Comparado en la
//   Fundición con UASTC y con el JPEG original: la diferencia media es 0,14 de
//   255, invisible, y pesa menos que el JPEG.
// Uso: node tools/comprimir_ktx2_obstaculos.mjs [archivo.glb ...]
// Sin argumentos procesa los *-scan.glb versionados en Git. Un modelo ya en
// KTX2 se salta, así que se puede repetir sin estropear nada.
import { execFileSync } from 'node:child_process'
import { statSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { ktx2 } from 'ktx2-encoder/gltf-transform'
import sharp from 'sharp'

const imageDecoder = async (buffer) => {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data: new Uint8Array(data), width: info.width, height: info.height }
}

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : execFileSync('git', ['ls-files', 'public/assets/obstacles'], { encoding: 'utf8' }).split('\n').filter((file) => file.endsWith('-scan.glb'))

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
for (const file of files) {
  const before = statSync(file).size
  const doc = await io.read(file)
  if (doc.getRoot().listExtensionsUsed().some((extension) => extension.extensionName === 'KHR_texture_basisu')) {
    console.log(`${file}: ya está en KTX2`)
    continue
  }
  await doc.transform(
    ktx2({ imageDecoder, slots: /^(baseColorTexture|emissiveTexture)$/, isUASTC: false, qualityLevel: 230, compressionLevel: 2, isPerceptual: true, isSetKTX2SRGBTransferFunc: true, generateMipmap: true }),
    ktx2({ imageDecoder, slots: /^normalTexture$/, isUASTC: false, isNormalMap: true, isPerceptual: false, qualityLevel: 255, compressionLevel: 2, generateMipmap: true }),
    ktx2({ imageDecoder, slots: /^(metallicRoughnessTexture|occlusionTexture)$/, isUASTC: false, isPerceptual: false, qualityLevel: 200, compressionLevel: 2, generateMipmap: true }),
  )
  const left = doc.getRoot().listTextures().filter((texture) => texture.getMimeType() !== 'image/ktx2')
  if (left.length) throw new Error(`${file}: quedan ${left.length} texturas sin convertir`)
  await io.write(file, doc)
  console.log(`${file}: ${(before / 1048576).toFixed(2)} → ${(statSync(file).size / 1048576).toFixed(2)} MB`)
}
