// Deja los modelos horneados listos para el juego: normales y coordenadas de
// textura en 16 bits (las posiciones no: el derrumbe mueve y escala cada trozo)
// y texturas en KTX2.  node tools/obstaculos/ligero.mjs <carpeta de glb>
import { readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, quantize, weld } from '@gltf-transform/functions'

const from = process.argv[2]
const only = process.argv[3]?.split(',')
const to = 'public/assets/obstacles'
mkdirSync(to, { recursive: true })
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const files = readdirSync(from).filter((file) => file.endsWith('.glb') && (!only || only.some((id) => file.startsWith(id))))
const out = []
for (const file of files) {
  const doc = await io.read(join(from, file))
  await doc.transform(dedup(), weld(), prune(), quantize({ pattern: /^(NORMAL|TEXCOORD_0)$/ }))
  out.push(join(to, file))
  await io.write(join(to, file), doc)
}
// Seis procesos: codificar KTX2 es lo único lento.
const { spawn } = await import('node:child_process')
await Promise.all([0, 1, 2, 3, 4, 5].map((n) => new Promise((done, fail) => {
  const mine = out.filter((_, index) => index % 6 === n)
  if (!mine.length) return done()
  spawn(process.execPath, ['tools/comprimir_ktx2_obstaculos.mjs', ...mine], { stdio: 'inherit' }).on('exit', (code) => (code ? fail(new Error(`KTX2 ${code}`)) : done()))
})))
