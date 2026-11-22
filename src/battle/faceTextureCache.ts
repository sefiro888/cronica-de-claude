import type { CanvasTexture } from 'three'

interface Entry { texture: CanvasTexture; users: number; timer?: ReturnType<typeof setTimeout> }

/** Varias copias con las mismas cifras pueden compartir imagen. La liberación
 * se difiere un turno para respetar los montajes y desmontajes de React. */
export class FaceTextureCache {
  private readonly entries = new Map<string, Entry>()

  get(key: string, create: () => CanvasTexture): CanvasTexture {
    let entry = this.entries.get(key)
    if (!entry) {
      entry = { texture: create(), users: 0 }
      this.entries.set(key, entry)
    }
    if (entry.timer) { clearTimeout(entry.timer); entry.timer = undefined }
    return entry.texture
  }

  retain(key: string, texture: CanvasTexture): void {
    const entry = this.entries.get(key)
    if (!entry || entry.texture !== texture) return
    if (entry.timer) { clearTimeout(entry.timer); entry.timer = undefined }
    entry.users++
  }

  release(key: string, texture: CanvasTexture): void {
    const entry = this.entries.get(key)
    if (!entry || entry.texture !== texture) return
    entry.users = Math.max(0, entry.users - 1)
    if (entry.users) return
    entry.timer = setTimeout(() => {
      if (entry.users === 0 && this.entries.get(key) === entry) {
        this.entries.delete(key)
        texture.dispose()
      }
    }, 0)
  }

  dispose(): void {
    for (const entry of this.entries.values()) {
      if (entry.timer) clearTimeout(entry.timer)
      entry.texture.dispose()
    }
    this.entries.clear()
  }
}
