import { LIVING_FRAGMENT, LIVING_VERTEX } from './livingShader'

export interface LivingFrame {
  readonly seconds: number
  /** Hacia dónde mira la cámara, de -1 a 1 en cada eje. */
  readonly look: readonly [number, number]
  /** Qué parte de la pintura manda al recortar, como `object-position` (0 a 1). */
  readonly focus: readonly [number, number]
  readonly zoom: number
  readonly storm: number
  readonly embers: number
  readonly tint: readonly [number, number, number]
}

export interface LivingRenderer {
  draw: (frame: LivingFrame) => void
  dispose: () => void
}

/** Sin ajustes de color ni de alfa: el mapa guarda datos, no una imagen. */
const bitmap = async (url: string, signal: AbortSignal) => {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`No se pudo cargar ${url}`)
  return createImageBitmap(await response.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
}

/** Carga la pintura y su mapa. Devuelve `null` si el equipo no tiene WebGL 2. */
export async function createLivingRenderer(canvas: HTMLCanvasElement, art: string, map: string, signal: AbortSignal): Promise<LivingRenderer | null> {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const [painting, data] = await Promise.all([bitmap(art, signal), bitmap(map, signal)])
  const half = data.height / 2
  const [flow, depth] = await Promise.all([createImageBitmap(data, 0, 0, data.width, half), createImageBitmap(data, 0, half, data.width, half)])
  if (signal.aborted) return null
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Pintura viva: ${gl.getShaderInfoLog(shader) ?? ''}`)
    return shader
  }
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl.VERTEX_SHADER, LIVING_VERTEX))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, LIVING_FRAGMENT))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Pintura viva: ${gl.getProgramInfoLog(program) ?? ''}`)
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'at')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const textures = ([['uArt', painting], ['uFlow', flow], ['uDepth', depth]] as const).map(([name, image], unit) => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    // Los niveles reducidos sirven de desenfoque para halos y resplandores.
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(gl.getUniformLocation(program, name), unit)
    return texture
  })
  gl.uniform2f(gl.getUniformLocation(program, 'uArtSize'), painting.width, painting.height)
  const uniform = Object.fromEntries(['uSize', 'uFocus', 'uLook', 'uTime', 'uStorm', 'uEmbers', 'uZoom', 'uTint'].map((name) => [name, gl.getUniformLocation(program, name)])) as Record<'uSize' | 'uFocus' | 'uLook' | 'uTime' | 'uStorm' | 'uEmbers' | 'uZoom' | 'uTint', WebGLUniformLocation | null>
  return {
    draw: ({ seconds, look, focus, zoom, storm, embers, tint }) => {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uniform.uSize, canvas.width, canvas.height)
      gl.uniform2f(uniform.uFocus, focus[0], focus[1])
      gl.uniform2f(uniform.uLook, look[0], look[1])
      gl.uniform1f(uniform.uTime, seconds)
      gl.uniform1f(uniform.uStorm, storm)
      gl.uniform1f(uniform.uEmbers, embers)
      gl.uniform1f(uniform.uZoom, zoom)
      gl.uniform3f(uniform.uTint, tint[0], tint[1], tint[2])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose: () => {
      textures.forEach((texture) => gl.deleteTexture(texture))
      gl.deleteProgram(program)
      gl.deleteBuffer(buffer)
      if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
