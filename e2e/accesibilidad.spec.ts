import { expect, test } from '@playwright/test'

/**
 * F95 · repaso automático de accesibilidad de las secciones.
 *
 * Son las comprobaciones que fallan sin que se note a simple vista: un botón
 * con solo un dibujo, un desplegable sin nombre, un texto que se confunde con
 * el fondo. Lo demás se mira a mano.
 */
const PAGES = ['/', '/play', '/tower', '/liga', '/atlas', '/gallery', '/illustrations', '/decks', '/album', '/aprender', '/settings', '/hoja-de-ruta', '/licencias', '/battle?leccion=el-choque'] as const

for (const path of PAGES) {
  test(`accesibilidad de ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.addInitScript(() => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      sessionStorage.setItem('cronicas-nexo-presentacion', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { reducedMotion: true, muted: true, graphicsQuality: 'low' }, version: 7 }))
    })
    await page.goto(path)
    if (path.startsWith('/battle')) await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    else await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 25000 })
    await page.evaluate(() => document.fonts.ready.then(() => undefined))

    const faults = await page.evaluate(() => {
      const found: string[] = []
      const visible = (element: Element) => {
        const box = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return box.width > 1 && box.height > 1 && style.visibility !== 'hidden' && style.display !== 'none' && !element.closest('[aria-hidden="true"], [inert]')
      }
      const describe = (element: Element) => `<${element.tagName.toLowerCase()} class="${String(element.getAttribute('class') ?? '').slice(0, 40)}"> ${(element.textContent ?? '').trim().slice(0, 40)}`
      const byId = (ids: string | null) => (ids ?? '').split(/\s+/).map((id) => (id && document.getElementById(id)?.textContent) ?? '').join(' ').trim()
      const nameOf = (element: Element): string => {
        const labels = (element as HTMLInputElement).labels
        return (element.getAttribute('aria-label') ?? '').trim() || byId(element.getAttribute('aria-labelledby'))
          || [...(labels ?? [])].map((label) => label.textContent).join(' ').trim() || (element.textContent ?? '').trim()
          || [...element.querySelectorAll('img[alt], svg title')].map((inner) => inner.getAttribute('alt') ?? inner.textContent).join(' ').trim()
          || (element.getAttribute('title') ?? '').trim() || (element.getAttribute('placeholder') ?? '').trim()
      }

      if (document.documentElement.lang !== 'es') found.push('la página no declara el español')
      const titles = [...document.querySelectorAll('h1')].filter((title) => getComputedStyle(title).display !== 'none')
      if (titles.length !== 1) found.push(`hay ${titles.length} títulos principales`)
      for (const element of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=dialog]')) {
        if (visible(element) && !nameOf(element)) found.push(`sin nombre: ${describe(element)}`)
      }
      for (const image of document.querySelectorAll('img:not([alt])')) if (visible(image)) found.push(`imagen sin alt: ${image.getAttribute('src')?.slice(-50)}`)
      const seen = new Set<string>()
      // Los degradados de las gemas se repiten a propósito: son idénticos y nadie los nombra.
      for (const { id } of [...document.querySelectorAll('[id]')].filter((element) => !element.closest('defs'))) { if (seen.has(id)) found.push(`id repetido: ${id}`); seen.add(id) }
      for (const element of document.querySelectorAll('[aria-labelledby], [aria-describedby], [aria-controls]')) {
        for (const name of ['aria-labelledby', 'aria-describedby']) for (const id of (element.getAttribute(name) ?? '').split(/\s+/)) if (id && !document.getElementById(id)) found.push(`${name} apunta a nada: ${id}`)
      }
      for (const element of document.querySelectorAll('button button, a a, a button, button a')) found.push(`botón dentro de botón: ${describe(element)}`)

      // Contraste: solo donde el fondo es un color liso, que es donde se puede calcular con certeza.
      const parse = (color: string) => (color.match(/[\d.]+/g) ?? []).map(Number)
      const light = ([r = 0, g = 0, b = 0]: number[]) => {
        const [x, y, z] = [r, g, b].map((value) => { const v = value / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
        return 0.2126 * x! + 0.7152 * y! + 0.0722 * z!
      }
      const backdrop = (start: Element): { color: number[]; owner: Element } | undefined => {
        for (let element: Element | null = start; element; element = element.parentElement) {
          const style = getComputedStyle(element)
          if (style.backgroundImage !== 'none' || style.filter !== 'none' || style.mixBlendMode !== 'normal') return undefined
          const color = parse(style.backgroundColor)
          if (!style.backgroundColor.startsWith('rgb')) return undefined
          if ((color[3] ?? 1) > 0.97) return { color, owner: element }
          if ((color[3] ?? 1) > 0) return undefined
        }
        return undefined
      }
      // Una carta pone el dibujo en una capa hermana del texto: ahí el fondo de verdad es la imagen.
      const overPicture = (text: Element, owner: Element) => {
        const box = text.getBoundingClientRect()
        const [x, y] = [box.left + box.width / 2, box.top + box.height / 2]
        return [...owner.querySelectorAll('*')].some((layer) => {
          if (layer === text || text.contains(layer)) return false
          if (!/^(img|canvas|video|svg)$/i.test(layer.tagName) && getComputedStyle(layer).backgroundImage === 'none') return false
          const area = layer.getBoundingClientRect()
          return area.left <= x && area.right >= x && area.top <= y && area.bottom >= y
        })
      }
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const element = walker.currentNode.parentElement
        if (!element || !walker.currentNode.textContent?.trim() || !visible(element) || element.closest('[disabled], [aria-disabled="true"]')) continue
        const style = getComputedStyle(element)
        const ink = parse(style.color)
        const back = backdrop(element)
        if (!back || !style.color.startsWith('rgb') || (ink[3] ?? 1) < 1 || Number(style.opacity) < 1) continue
        const [a, b] = [light(ink), light(back.color)].sort((x, y) => y - x) as [number, number]
        const ratio = (a + 0.05) / (b + 0.05)
        const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.6 && Number(style.fontWeight) >= 700)
        if (ratio < (large ? 3 : 4.5) && !overPicture(element, back.owner)) found.push(`contraste ${ratio.toFixed(1)}: ${describe(element)}`)
      }
      return [...new Set(found)].slice(0, 25)
    })
    expect(faults).toEqual([])
  })
}
