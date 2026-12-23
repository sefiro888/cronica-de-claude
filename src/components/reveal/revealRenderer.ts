import type { FactionId, Rarity } from '../../game/types'
import { REVEAL_PALETTE, revealFragment } from './revealScenes'

/** Cuánto se extiende la escena: una mítica llena la pantalla. */
export const REVEAL_POWER: Readonly<Record<Rarity, number>> = { common: 0.62, uncommon: 0.78, rare: 1, mythic: 1.3 }

const VERTEX = `#version 300 es
in vec2 at; void main(){ gl_Position=vec4(at,0.,1.); }`

const rgb = (hex: string): [number, number, number] => {
  // Se trabaja en el mismo espacio que la pantalla: los colores ya son finales.
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
}

export interface RevealFrame {
  /** Centro y semitamaño de la carta, en píxeles CSS desde arriba a la izquierda. */
  readonly card: { readonly x: number; readonly y: number; readonly halfWidth: number; readonly halfHeight: number }
  readonly seconds: number
  readonly power: number
}

export interface RevealRenderer {
  draw: (frame: RevealFrame) => void
  dispose: () => void
}

/** Prepara el lienzo de una facción. Devuelve `null` si no hay WebGL 2. */
export function createRevealRenderer(canvas: HTMLCanvasElement, faction: FactionId): RevealRenderer | null {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Revelado de ${faction}: ${gl.getShaderInfoLog(shader) ?? ''}`)
    return shader
  }
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, revealFragment(faction)))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Revelado de ${faction}: ${gl.getProgramInfoLog(program) ?? ''}`)
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'at')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const uSize = uniform('uSize')
  const uCard = uniform('uCard')
  const uHalf = uniform('uHalf')
  const uTime = uniform('uTime')
  const uW = uniform('uW')
  REVEAL_PALETTE[faction].forEach((color, index) => gl.uniform3fv(uniform('ABC'[index]!), rgb(color)))
  return {
    draw: ({ card, seconds, power }) => {
      const { width, height } = canvas
      const scale = height / (canvas.clientHeight || height)
      gl.viewport(0, 0, width, height)
      gl.uniform2f(uSize, width, height)
      gl.uniform2f(uCard, card.x * scale, height - card.y * scale)
      gl.uniform2f(uHalf, (card.halfWidth * scale) / height, (card.halfHeight * scale) / height)
      gl.uniform1f(uTime, seconds)
      gl.uniform1f(uW, power)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose: () => {
      gl.deleteProgram(program)
      gl.deleteBuffer(buffer)
      // Solo se suelta el contexto si el lienzo ya no está en la página: en
      // modo estricto React desmonta y vuelve a montar sobre el mismo lienzo.
      if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
