/** Guarda un objeto como archivo en el equipo del jugador. No sale nada a la red. */
export const downloadJson = (name: string, data: unknown): void => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Revocar en el acto cancela la descarga en algún navegador.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
