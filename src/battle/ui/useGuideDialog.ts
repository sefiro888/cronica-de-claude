import { useEffect, useRef } from 'react'

/** Lo común a las dos guías: el botón de cerrar coge el foco y Esc también cierra. */
export const useGuideDialog = (onClose: () => void) => {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return closeRef
}
